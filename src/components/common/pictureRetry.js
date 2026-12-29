/* A Pokémon's picture the network refused is asked for again. The site's edge refuses a network that asks for too much at once (429,
   docs/SECURITY_OPERATIONS.md 3) for longer than one quick try, and a place left empty then stayed empty (2026-12-30: a Pokémon missing
   from the stage for a whole battle). A picture that is not there at all is given up on after the last wait */
const WAITS = [400, 2000, 5000, 10000, 20000];
const asked = new WeakMap();
export function askAgain(img, wanted = () => true) {
  const src = img.src, last = asked.get(img), n = last?.src === src ? last.n : 0;
  if (n >= WAITS.length) return;
  asked.set(img, { src, n: n + 1 });
  setTimeout(() => { if (img.src === src && wanted()) img.src = src; }, WAITS[n]);
}
// every picture on a page, whoever drew it: neither event bubbles, so both are taken on the way down
export function watchPictures() {
  const ours = e => e.target.tagName === "IMG" && e.target.src.includes("/sprites/");
  document.addEventListener("error", e => { if (ours(e)) askAgain(e.target, () => e.target.isConnected); }, true);
  // the screens hide a picture that failed (onSpriteError)
  document.addEventListener("load", e => { if (ours(e) && asked.delete(e.target)) e.target.style.visibility = ""; }, true);
}
