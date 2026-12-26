// What everybody says before a battle, in a cup. Prints what does not fit
export default async ({ page, shot }) => {
  await page.play();
  const ids = Array.from({ length: 16 }, (_, i) => 'p' + String(i + 1).padStart(2, '0'));
  for (let i = 0; i < 16; i += 2)
    for (const n of [0, 1]) {
      const r = await page.eval(
        async (a, b, n) => {
          const { versus } = await import('/js/rip/cup/versus.js'),
            { rival } = await import('/js/rip/cup/rivals.js'),
            V = versus(rip, { seats: [a, b].map((id) => ({ ...rival(id, 'alley'), cpu: true })), title: 'First Cup', records: ['', ''], n, arena: 'hill', secs: 60 }); // prettier-ignore
          rip.ui.replaceChildren(V.root);
          await new Promise((r) => setTimeout(r, 1800));
          return [...V.root.querySelectorAll('.vhi')].map((h) => {
            const q = h.getBoundingClientRect(),
              out =
                q.left < 0 ||
                q.right > innerWidth ||
                h.offsetWidth > 26 * parseFloat(getComputedStyle(h.closest('.cbox')).fontSize); // longer, and it runs over the middle
            return `${out ? 'OUT ' : ''}${h.textContent} [${Math.round(q.width)}x${Math.round(q.height)}]`;
          });
        },
        ids[i],
        ids[i + 1],
        n,
      );
      console.log(ids[i], ids[i + 1], r.join(' | '));
      await shot(`hi-${ids[i]}-${n}`);
    }
};
