// A telephone or a tablet: the page is only a frame, and the game runs inside it as if in a window that lies on its side. Held upright the frame is
// turned with CSS, held sideways it lies as it is. The game inside is never loaded again for that: it sees its window change size, at most.
// index.html decides who gets this. Computers never do. What the game itself does on a telephone is in phone.js
//   ?room= and all the rest of the address goes in, and phone.js keeps this address the same as the one inside
const CSS = `
html,body{position:fixed;inset:0;margin:0;overflow:hidden;background:#1e1b45;overscroll-behavior:none;touch-action:none}
#game{position:absolute;border:0;background:#1e1b45;left:50%;top:50%;
  --l:env(safe-area-inset-left,0px);--r:env(safe-area-inset-right,0px);--t:env(safe-area-inset-top,0px);--b:env(safe-area-inset-bottom,0px)}
/* sideways: beside the notch */
@media(min-aspect-ratio:1/1){#game{width:calc(100% - var(--l) - var(--r));height:100%;transform:translate(-50%,-50%) translateX(calc((var(--l) - var(--r))/2))}}
/* upright: its upper edge is on the right, as when the telephone is laid down to the left. As long as the page is high */
@media(max-aspect-ratio:999/1000){#game{width:calc(100vh - var(--t) - var(--b));width:calc(100dvh - var(--t) - var(--b));height:100vw;transform:translate(-50%,-50%) translateY(calc((var(--t) - var(--b))/2)) rotate(90deg)}}`;
const here = new URL(location.href),
  game = document.createElement('iframe'),
  style = document.createElement('style');
style.textContent = CSS;
here.searchParams.set('framed', ''); // a page inside itself needs an address of its own
game.id = 'game';
game.title = 'Lil Rippers';
game.allow = 'fullscreen; autoplay; gamepad; clipboard-write; screen-wake-lock; web-share';
game.src = here.href;
game.onload = () => game.contentWindow.focus();
document.head.append(style);
document.body.replaceChildren(game);
document.documentElement.classList.remove('frame');
// a pinch beside the game must not zoom the page either
addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
