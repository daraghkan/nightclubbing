// Pixel text is only sharp when each glyph starts on a whole art pixel. Text centred in a box can
// start half an art pixel out, which at 5x blurs a column of every letter. After
// each change to the page this wraps such text in a <px-snap> element nudged back by the fraction.
// A custom element, so no span or b selector in the style sheets ever matches the wrapper.

const TAG = 'px-snap';
const ART = 2;
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'OPTION', 'SELECT']);

type Nudge = { node: Text; holder: HTMLElement | null; x: number; y: number };

// Boxes centred in a space an odd number of design pixels wide or tall (dialogs, the pass, the title
// lettering, small bars) are nudged the same way, as a whole, before their text is measured.
const BOXES = '.menu-card, .pass, .title-logo, .name-face, .howto-dots, .cmd-xp, .howto .px-icon, .street-row .btn';

const snapBoxes = (root: HTMLElement, frame: DOMRect, zoom: number): void => {
  // In page order, so a box inside a nudged box is measured after its parent has moved.
  root.querySelectorAll<HTMLElement>(BOXES).forEach((el) => {
    const [pastX = 0, pastY = 0] = (el.dataset.snap ?? '0 0').split(' ').map(Number);
    const box = el.getBoundingClientRect();
    const x = offset((box.left - frame.left) / zoom + pastX);
    const y = offset((box.top - frame.top) / zoom + pastY);
    el.dataset.snap = `${x} ${y}`;
    el.style.translate = x === 0 && y === 0 ? '' : `${-x}px ${-y}px`;
  });
};

// Text is measured in design pixels inside the stage (two to an art pixel) and nudged back onto
// the art grid, the nearest even design pixel.
const offset = (position: number): number => {
  const miss = position - Math.round(position / ART) * ART;
  return Math.abs(miss) < 0.01 ? 0 : Math.round(miss * 64) / 64;
};

const measure = (root: HTMLElement): Nudge[] => {
  const frame = root.getBoundingClientRect();
  const zoom = frame.width / root.offsetWidth || 1;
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
    const x = offset((box.left - frame.left) / zoom - pastX);
    const y = offset((box.top - frame.top) / zoom - pastY);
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
    const frame = root.getBoundingClientRect();
    snapBoxes(root, frame, frame.width / root.offsetWidth || 1);
    apply(measure(root));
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
