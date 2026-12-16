// The game is drawn at 195 x 422 art pixels and scaled by a whole number of device pixels only: the
// largest that fits the screen inside the safe areas (6x on most iPhones, 5x in Safari with its bar
// showing). The edge left over is the page background, #090d20. Never stretched, never smoothed.
// Layout inside the stage is in design pixels, two to an art pixel (390 x 844), so --px is 2px.

export const ART_WIDTH = 195;
export const ART_HEIGHT = 422;
export const DESIGN_SCALE = 2;

export interface StageFit {
  // Device pixels per art pixel.
  scale: number;
  left: number;
  top: number;
}

const probe = (): HTMLDivElement => {
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText =
    'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;' +
    'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.append(el);
  return el;
};

const snap = (value: number, ratio: number): number => Math.round(value * ratio) / ratio;

export const fitStage = (
  view: { width: number; height: number },
  insets: { top: number; right: number; bottom: number; left: number },
  ratio: number,
): StageFit => {
  const width = Math.max(0, view.width - insets.left - insets.right);
  const height = Math.max(0, view.height - insets.top - insets.bottom);
  const scale = Math.max(1, Math.floor(Math.min((width * ratio) / ART_WIDTH, (height * ratio) / ART_HEIGHT)));
  const cssWidth = (ART_WIDTH * scale) / ratio;
  const cssHeight = (ART_HEIGHT * scale) / ratio;
  return {
    scale,
    left: snap(insets.left + Math.max(0, (width - cssWidth) / 2), ratio),
    top: snap(insets.top + Math.max(0, (height - cssHeight) / 2), ratio),
  };
};

// Sizes and places the stage now and whenever the window, the visual viewport or the device pixel
// ratio changes (rotation, Safari's bar, zoom, moving to another screen).
export const mountStage = (stage: HTMLElement): void => {
  const insetsEl = probe();
  let current = '';
  const apply = (): void => {
    const ratio = window.devicePixelRatio || 1;
    const viewport = window.visualViewport;
    const view = { width: viewport?.width ?? window.innerWidth, height: viewport?.height ?? window.innerHeight };
    const style = window.getComputedStyle(insetsEl);
    const insets = {
      top: Number.parseFloat(style.paddingTop) || 0,
      right: Number.parseFloat(style.paddingRight) || 0,
      bottom: Number.parseFloat(style.paddingBottom) || 0,
      left: Number.parseFloat(style.paddingLeft) || 0,
    };
    const fit = fitStage(view, insets, ratio);
    const zoom = fit.scale / (DESIGN_SCALE * ratio);
    const key = `${fit.scale}|${fit.left}|${fit.top}|${ratio}`;
    if (key === current) return;
    current = key;
    stage.style.transform = `translate(${fit.left}px, ${fit.top}px) scale(${zoom})`;
    stage.dataset.scale = String(fit.scale);
  };
  apply();
  window.addEventListener('resize', apply);
  window.visualViewport?.addEventListener('resize', apply);
  window.addEventListener('orientationchange', apply);
  let media: MediaQueryList | null = null;
  const watchRatio = (): void => {
    media?.removeEventListener('change', onRatio);
    media = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    media.addEventListener('change', onRatio);
  };
  const onRatio = (): void => {
    apply();
    watchRatio();
  };
  watchRatio();
};
