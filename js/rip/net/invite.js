// The address a friend opens: in "Copy link" and in the QR codes. The code of the room and nothing else goes into it.
// On desktop (Steam/Electron), avoid emitting broken app://game/index.html?room=... links; share the 5-letter code
// and update Steam Rich Presence via window.desktop?.setRichPresence when available.
export const PUBLIC = 'https://lunchboy.github.io/lil-rippers/';
export const HERE = /^(localhost|127\.0\.0\.1|\[::1\])$/;
const HOUSE = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|\.local$/;
export function invite(code, server, page = location) {
  if (!code) return PUBLIC;
  const desktop = globalThis.window?.desktop;
  if (desktop?.isDesktop) {
    try {
      desktop.setRichPresence?.('In Room', code, 1);
    } catch {}
    // Never emit broken app://game/index.html?room=... links; return plain remote URL if known, else empty (UI shares code)
    return server?.at && /^https?:/.test(server.at) ? `${server.at.replace(/\/$/, '')}/?room=${code}` : '';
  }
  const own = new URL('.', page.origin + page.pathname).href,
    here = HERE.test(page.hostname),
    near = here || HOUSE.test(page.hostname);
  // Whoever opens the same public page finds the same server. At home it is the server of this house that has the room: the public page would
  // not find it there, so its own address goes out, the one of its tunnel if it has one
  const at = !near ? own : server?.at || (here ? server?.lan?.[0] : own);
  return at ? `${at.replace(/\/$/, '')}/?room=${code}` : '';
}
