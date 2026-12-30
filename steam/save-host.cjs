'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');

const DEFAULT_SAVE_KEY = 'lil-rippers';
const MAX_ASIDE = 9;
const BACKUP_FILE = 'save.json.bak';
const SAVE_FILE = 'save.json';

function sanitizeSegment(raw, fallback = 'default') {
  const s = String(raw ?? '').replace(/[^a-zA-Z0-9_-]/g, '');
  return s || fallback;
}

function isValidEnvelopeText(text) {
  if (typeof text !== 'string' || !text.length) return false;
  try {
    const q = JSON.parse(text);
    return (
      !!q &&
      typeof q === 'object' &&
      !Array.isArray(q) &&
      Number.isInteger(q.v) &&
      q.v >= 1 &&
      !!q.data &&
      typeof q.data === 'object' &&
      !Array.isArray(q.data)
    );
  } catch {
    return false;
  }
}

function keyToFileName(key, saveKey) {
  if (key === saveKey) return SAVE_FILE;
  const asideMatch = new RegExp(`^${saveKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-aside-([1-${MAX_ASIDE}])$`).exec(key);
  if (asideMatch) return `aside-${asideMatch[1]}.json`;
  const hash = crypto.createHash('sha1').update(String(key)).digest('hex').slice(0, 12);
  return `extra-${hash}.json`;
}

async function atomicWriteFile(filePath, text, { backupPath = null } = {}) {
  const dir = path.dirname(filePath);
  await fs.promises.mkdir(dir, { recursive: true });
  const tmpPath = `${filePath}.tmp.${process.pid}.${Date.now()}.${Math.floor(Math.random() * 1e6)}`;
  const buf = Buffer.from(text, 'utf8');
  let fh = null;
  try {
    fh = await fs.promises.open(tmpPath, 'w');
    await fh.writeFile(buf);
    await fh.sync();
    await fh.close();
    fh = null;

    if (backupPath && fs.existsSync(filePath)) {
      try {
        const existing = await fs.promises.readFile(filePath, 'utf8');
        if (isValidEnvelopeText(existing)) {
          const bakTmp = `${backupPath}.tmp.${process.pid}.${Date.now()}`;
          const bfh = await fs.promises.open(bakTmp, 'w');
          try {
            await bfh.writeFile(Buffer.from(existing, 'utf8'));
            await bfh.sync();
          } finally {
            await bfh.close();
          }
          await fs.promises.rename(bakTmp, backupPath);
        }
      } catch {
        // Keep writing the new save even if backup rotation fails.
      }
    }

    await fs.promises.rename(tmpPath, filePath);
  } catch (err) {
    if (fh) {
      await fh.close().catch(() => {});
    }
    await fs.promises.unlink(tmpPath).catch(() => {});
    throw err;
  }
}

function readTextSync(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

/**
 * Create a crash-proof, atomic disk save host with optional Steam Cloud 3-way merge.
 * Stores data in `<baseDir>/saves/<accountId>/`.
 */
function createSaveHost({
  baseDir,
  accountId = 'default',
  steamClient = null,
  saveKey = DEFAULT_SAVE_KEY,
  saveModulePath = null,
  mergeFn = null,
  logger = () => {},
} = {}) {
  const acct = sanitizeSegment(accountId, 'default');
  const saveDir = path.join(baseDir, 'saves', acct);
  fs.mkdirSync(saveDir, { recursive: true });

  const savePath = path.join(saveDir, SAVE_FILE);
  const backupPath = path.join(saveDir, BACKUP_FILE);
  const cache = new Map();

  let writeChain = Promise.resolve(true);
  let lastError = null;
  let recoveredFromBackup = false;
  let mergedFromCloud = false;

  // Load main save synchronously with automatic backup recovery.
  const rawMain = readTextSync(savePath);
  if (rawMain !== null) {
    if (isValidEnvelopeText(rawMain)) {
      cache.set(saveKey, rawMain);
    } else {
      const bak = readTextSync(backupPath);
      if (bak !== null && isValidEnvelopeText(bak)) {
        cache.set(saveKey, bak);
        recoveredFromBackup = true;
        logger('save-host', 'save.json was corrupted; recovered from save.json.bak');
        // Restore save.json immediately (synchronously via tmp+rename so crash safety holds).
        try {
          const tmp = `${savePath}.restore.${process.pid}`;
          const fd = fs.openSync(tmp, 'w');
          try {
            fs.writeSync(fd, bak, 0, 'utf8');
            fs.fsyncSync(fd);
          } finally {
            fs.closeSync(fd);
          }
          fs.renameSync(tmp, savePath);
        } catch (err) {
          logger('save-host', `backup restore failed: ${err.message}`);
        }
      } else {
        // Keep unreadable file in cache? No — omit so save.js starts clean, but never delete save.json on disk.
        logger('save-host', 'save.json was corrupted and no valid backup exists');
      }
    }
  } else {
    // Missing save.json but backup exists.
    const bak = readTextSync(backupPath);
    if (bak !== null && isValidEnvelopeText(bak)) {
      cache.set(saveKey, bak);
      recoveredFromBackup = true;
      logger('save-host', 'save.json missing; recovered from save.json.bak');
    }
  }

  // Load aside-1..9.json synchronously.
  for (let i = 1; i <= MAX_ASIDE; i++) {
    const asidePath = path.join(saveDir, `aside-${i}.json`);
    const text = readTextSync(asidePath);
    if (text !== null) cache.set(`${saveKey}-aside-${i}`, text);
  }

  function writeToCloud(text) {
    const cloud = steamClient?.cloud;
    if (!cloud || typeof cloud.writeFile !== 'function') return;
    try {
      const buf = Buffer.from(text, 'utf8');
      cloud.writeFile(SAVE_FILE, buf);
    } catch (err) {
      logger('steam-cloud', `writeFile failed: ${err?.message || err}`);
    }
  }

  function readFromCloud() {
    const cloud = steamClient?.cloud;
    if (!cloud || typeof cloud.readFile !== 'function') return null;
    try {
      if (typeof cloud.fileExists === 'function' && !cloud.fileExists(SAVE_FILE)) return null;
      const data = cloud.readFile(SAVE_FILE);
      if (data === null || data === undefined) return null;
      const text = Buffer.isBuffer(data) ? data.toString('utf8') : String(data);
      return isValidEnvelopeText(text) ? text : null;
    } catch (err) {
      logger('steam-cloud', `readFile failed: ${err?.message || err}`);
      return null;
    }
  }

  function enqueue(op) {
    const next = writeChain.then(op, op).catch((err) => {
      lastError = err;
      logger('save-host', `write error: ${err?.message || err}`);
      return false;
    });
    writeChain = next;
    return next;
  }

  function setItem(key, value) {
    const k = String(key);
    const v = String(value);
    cache.set(k, v);
    const fileName = keyToFileName(k, saveKey);
    const target = path.join(saveDir, fileName);
    const isMain = k === saveKey;
    return enqueue(async () => {
      await atomicWriteFile(target, v, { backupPath: isMain ? backupPath : null });
      if (isMain && isValidEnvelopeText(v)) writeToCloud(v);
      return true;
    });
  }

  function removeItem(key) {
    const k = String(key);
    cache.delete(k);
    const fileName = keyToFileName(k, saveKey);
    const target = path.join(saveDir, fileName);
    return enqueue(async () => {
      await fs.promises.unlink(target).catch((err) => {
        if (err.code !== 'ENOENT') throw err;
      });
      return true;
    });
  }

  function getItem(key) {
    const k = String(key);
    return cache.has(k) ? cache.get(k) : null;
  }

  function getAll() {
    const out = {};
    for (const [k, v] of cache.entries()) out[k] = v;
    return out;
  }

  async function flush() {
    try {
      const ok = await writeChain;
      return ok !== false && !lastError;
    } catch {
      return false;
    } finally {
      lastError = null;
    }
  }

  async function loadMerger() {
    if (typeof mergeFn === 'function') return mergeFn;
    const bundledCandidates = [
      path.join(__dirname, 'save-merge.cjs'),
      path.join(__dirname, 'app-stage', 'save-merge.cjs'),
    ];
    for (const candidate of bundledCandidates) {
      try {
        const mod = require(candidate);
        if (typeof mod?.mergeEnvelopes === 'function') return mod.mergeEnvelopes;
      } catch (err) {
        if (err && err.code !== 'MODULE_NOT_FOUND') {
          logger('save-host', `failed to load bundled save-merge.cjs (${candidate}): ${err?.message || err}`);
        }
      }
    }
    if (!saveModulePath || !fs.existsSync(saveModulePath)) return null;
    logger('save-host', `save-merge.cjs unavailable; falling back to dynamic ESM import (${saveModulePath})`);
    try {
      const mod = await import(pathToFileURL(saveModulePath).href);
      return typeof mod.mergeEnvelopes === 'function' ? mod.mergeEnvelopes : null;
    } catch (err) {
      logger('save-host', `failed to load mergeEnvelopes: ${err?.message || err}`);
      return null;
    }
  }

  /**
   * Reconcile local save.json with Steam Cloud save.json using mergeEnvelopes.
   * Safe to call on boot when Steam is active.
   */
  async function syncCloud() {
    const cloudText = readFromCloud();
    const diskText = cache.has(saveKey) ? cache.get(saveKey) : null;
    if (!cloudText && !diskText) return { changed: false, source: 'none' };
    if (!cloudText && diskText && isValidEnvelopeText(diskText)) {
      writeToCloud(diskText);
      return { changed: false, source: 'disk->cloud' };
    }
    if (cloudText && !diskText) {
      await setItem(saveKey, cloudText);
      await flush();
      mergedFromCloud = true;
      return { changed: true, source: 'cloud->disk' };
    }
    if (cloudText === diskText) return { changed: false, source: 'equal' };

    const merger = await loadMerger();
    let merged = null;
    if (merger) {
      merged = merger(diskText, cloudText);
    } else {
      // Fallback if save.js cannot be imported: pick newer envelope timestamp.
      const a = JSON.parse(diskText);
      const b = JSON.parse(cloudText);
      merged = (b.at || 0) > (a.at || 0) ? cloudText : diskText;
    }
    if (!merged || !isValidEnvelopeText(merged)) return { changed: false, source: 'invalid' };
    if (merged !== diskText) {
      await setItem(saveKey, merged);
      await flush();
      mergedFromCloud = true;
      return { changed: true, source: 'merged' };
    }
    if (merged !== cloudText) writeToCloud(merged);
    return { changed: false, source: 'disk-kept' };
  }

  return {
    saveDir,
    savePath,
    backupPath,
    saveKey,
    get recoveredFromBackup() {
      return recoveredFromBackup;
    },
    get mergedFromCloud() {
      return mergedFromCloud;
    },
    getItem,
    setItem,
    removeItem,
    getAll,
    flush,
    loadMerger,
    syncCloud,
  };
}

module.exports = {
  createSaveHost,
  atomicWriteFile,
  isValidEnvelopeText,
  DEFAULT_SAVE_KEY,
  SAVE_FILE,
  BACKUP_FILE,
};
