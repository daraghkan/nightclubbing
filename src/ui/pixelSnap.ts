// Pixel text is only sharp when each glyph starts on a whole screen pixel. Text centred in a box of
// odd width starts on a half pixel, and on a 3x phone that blurs a column of every letter. After
// each change to the page this wraps such text in a <px-snap> element nudged back by the fraction.
// A custom element, so no span or b selector in the style sheets ever matches the wrapper.

const TAG = 'px-snap';
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'OPTION', 'SELECT']);

type Nudge = { node: Text; holder: HTMLElement | null; x: number; y: number };

// Layout works in 64ths of a pixel, so pick the 64th that lands nearest a whole screen pixel.
const offset = (position: number, ratio: number): number => {
  const miss = (shift: number): number => {
    const device = (position - shift) * ratio;
    return Math.abs(device - Math.round(device));
  };
  const device = position * ratio;
  const exact = Math.round((device - Math.round(device)) / ratio * 64);
  const best = [exact - 1, exact, exact + 1].reduce((a, b) => (miss(b / 64) < miss(a / 64) ? b : a));
  return best / 64;
};

const measure = (root: HTMLElement, ratio: number): Nudge[] => {
  const range = document.createRange();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nudges: Nudge[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node as Text;
    const parent = text.parentElement;
    if (!parent || SKIP.has(parent.tagName) || !text.data.trim()) continue;
    const holder = parent.tagName === TAG.toUpperCase() ? parent : null;
    // Measure from where the text would sit without an earlier nudge.
    const pastX = holder ? Number.parseFloat(holder.style.left || '0') : 0;
    const pastY = holder ? Number.parseFloat(holder.style.top || '0') : 0;
    range.selectNodeContents(text);
    const box = range.getClientRects()[0];
    if (!box || box.width === 0) continue;
    const x = offset(box.left - pastX, ratio);
    const y = offset(box.top - pastY, ratio);
    if (holder || Math.abs(x) > 0.01 || Math.abs(y) > 0.01) nudges.push({ node: text, holder, x, y });
  }
  return nudges;
};

const apply = (nudges: readonly Nudge[]): void => {
  for (const { node, holder, x, y } of nudges) {
    const target = holder ?? document.createElement(TAG);
    if (!holder) {
      target.style.position = 'relative';
      node.replaceWith(target);
      target.append(node);
    }
    target.style.left = Math.abs(x) > 0.01 ? `${-x}px` : '';
    target.style.top = Math.abs(y) > 0.01 ? `${-y}px` : '';
  }
};

export const keepTextOnPixels = (root: HTMLElement): void => {
  let queued = false;
  const watch = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden'] };
  const run = (): void => {
    queued = false;
    observer.disconnect();
    apply(measure(root, window.devicePixelRatio || 1));
    // Wrapping text is a change too: drop those records so it does not schedule another pass.
    observer.takeRecords();
    observer.observe(root, watch);
  };
  const schedule = (): void => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(run);
  };
  const observer = new MutationObserver(schedule);
  observer.observe(root, watch);
  window.addEventListener('resize', schedule);
  // A window that slides or pops in is measured mid-move; measure again once it settles.
  root.addEventListener('animationend', schedule);
  root.addEventListener('transitionend', schedule);
  document.fonts.ready.then(schedule, (error: unknown) => console.warn('Fonts did not load; text may sit between pixels.', error));
  schedule();
};
