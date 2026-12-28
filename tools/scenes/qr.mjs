// The QR codes: large on the title, beside the code of a room, and a guest who comes through the link of that room with no save at all.
//   ONLY=title,room,join,gone
const only = (process.env.ONLY || 'title,room,gone').split(',');
const PUB = 'https://lunchboy.github.io/lil-rippers';
export default async ({ page, shot, wait, log }) => {
  await page.send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await page.until('window.rip?.ready');
  log('BarcodeDetector', await page.eval(`'BarcodeDetector' in window`));
  const look = async (name, s = 0.8) => {
      await page.run(s);
      await wait(300);
      await page.run(0.2);
      await shot(name);
    },
    press = (text) => page.eval((t) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === t).click(), text);
  if (only.includes('title')) {
    await page.play('title');
    await look('title');
    await press('Invite friends');
    await look('title-large');
    await page.key('Escape');
    log('closed by Escape', await page.eval(`!document.querySelector('.scan') && document.activeElement.textContent`));
  }
  if (only.includes('gone')) {
    await page.play('title', { said: 'That room is closed by now. Ask your friend for a new code, or just play.' });
    await look('gone');
  }
  if (only.includes('room')) {
    await page.eval(async (pub) => {
      const { save } = await import('/js/rip/ui/deps.js'),
        { SAMPLES } = await import('/js/rip/words.js');
      rip.save = null;
      save().first('p02', { ...SAMPLES[0], name: 'Pickle' });
      sessionStorage.clear();
      // as if this were the host's computer, with an address everybody can open
      const real = window.fetch;
      window.fetch = async (u, o) => {
        const r = await real(u, o);
        return /net\/hello$/.test(u) ? Response.json({ ...(await r.json()), at: pub, letters: 5 }) : r;
      };
    }, PUB);
    await page.play('online');
    await page.eval(`document.querySelector('[data-k=world]').click()`);
    await page.until(`document.querySelector('.scanme svg')`);
    await look('world');
    await page.eval(`document.querySelector('.scanme').click()`);
    await look('world-large');
    await page.key('Escape');
    log('focus after closing', await page.eval(`!document.querySelector('.scan') && document.activeElement.dataset.k`));
    await page.eval(`document.querySelector('[data-k=cduel]').click()`);
    await page.until(`document.querySelector('.nline') && document.querySelector('.scanme svg')`);
    await look('duel');
    await page.eval(`document.querySelector('.scanme').focus(), document.querySelector('[data-k=cpick]').click()`);
    await wait(300);
    log('drawn again, the focus is on', await page.eval(`document.activeElement.dataset.k`));
    await page.eval(`document.querySelector('[data-k=ccup]').click()`);
    await page.until(`document.querySelector('.ntrophy') && document.querySelector('.scanme svg')`);
    await look('cup');
  }
};
