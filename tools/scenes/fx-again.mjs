// When the graphics card throws the picture away (a paint shader did that once, for half an hour), the game then loads itself anew (ui/phone.js). A scene
// that is wrapped in this waits for that and goes on, instead of losing its turn:   export default again(async ({ page, .. }, done) => { .. })
// done: a Set that outlives the attempt, for what need not be done twice
export const again =
  (scene, most = 3) =>
  async (o) => {
    const done = new Set();
    for (let i = 1; ; i++)
      try {
        return await scene(o, done);
      } catch (e) {
        if (i >= most || !/navigated|context was destroyed|Cannot find context/.test(e.message)) throw e;
        o.log('the graphics card let go: once more');
        await o.wait(1500);
      }
  };
