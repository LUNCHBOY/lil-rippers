// A link with a room code goes straight to the online screen
export default async ({ page, shot }) => {
  await page.play();
  await page.eval(() => location.assign('/?room=zzzz'));
  await new Promise((r) => setTimeout(r, 1000));
  await page.eval(async () => { for (let i = 0; i < 200 && !window.rip?.ready; i++) await new Promise((r) => setTimeout(r, 100)); });
  console.log('screen:', await page.eval(() => rip.name));
  await page.run(1);
  await shot('link');
};
