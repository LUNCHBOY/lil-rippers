// The tour's own sheet of styles. index.html does not know it, so whoever needs it asks for it here, once.
let there = null;
export const styled = () =>
  (there ||= new Promise((ok) => {
    if (document.querySelector('link[href*="rip/tour.css"]')) return ok();
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.onload = l.onerror = () => ok();
    l.href = new URL('../../../css/rip/tour.css', import.meta.url).href;
    document.head.append(l);
  }));
