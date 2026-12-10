import type { FlavourSpec } from '../data/flavours';

export interface StageMetrics {
  vw: number;
  vh: number;
  isCompactNav: boolean;
  isMobile: boolean;
  /** Uniform visual scale factor relative to 1440x900 desktop stage */
  scale: number;
  /** Bottle visual center Y in viewport pixels */
  centerY: number;
}

export interface WordLayout {
  fontSizePx: number;
  letterSpacing: string;
  isSplit: boolean;
  splitGapPx: number;
  estimatedSpanPx: number;
}

export interface BottleCropLayout {
  /** Rendered ink width inside cropped frame (px) */
  width: number;
  /** Rendered ink height inside cropped frame (px) */
  height: number;
  /** Full uncropped <img> width (px) */
  imgWidth: number;
  /** Full uncropped <img> height (px) */
  imgHeight: number;
  /** Negative offset left to align bottle content edge (px) */
  offsetX: number;
  /** Negative offset top to align bottle content edge (px) */
  offsetY: number;
}

export interface DynamicShadowMetrics {
  scale: number;
  opacity: number;
  blurPx: number;
}

export function computeStageMetrics(vw: number, vh: number): StageMetrics {
  const safeW = Math.max(320, vw);
  const safeH = Math.max(480, vh);
  const isCompactNav = safeW <= 768;
  const isMobile = safeW <= 640;

  // Scale gracefully across 360, 768, 1024, 1440 while respecting short landscape screens
  const widthScale = safeW / 1440;
  const heightScale = safeH / 900;
  const scale = isMobile
    ? Math.max(0.46, Math.min(safeW / 640, safeH / 760))
    : Math.max(0.56, Math.min(1.06, Math.min(widthScale * 1.08, heightScale)));

  const centerY = isCompactNav ? safeH * 0.49 : safeH * 0.47;

  return {
    vw: safeW,
    vh: safeH,
    isCompactNav,
    isMobile,
    scale,
    centerY,
  };
}

/**
 * Computes cropped <img> geometry around the transparent bottle asset bounding box
 * so the bottle occupies consistent prominent height on any viewport without huge padding.
 */
export function computeBottleCropLayout(
  bottleBox: [number, number, number, number],
  targetHeightPx: number,
  sheetW = 447,
  sheetH = 559
): BottleCropLayout {
  const [minX, minY, contentW, contentH] = bottleBox;
  const ratio = targetHeightPx / contentH;
  return {
    width: contentW * ratio,
    height: targetHeightPx,
    imgWidth: sheetW * ratio,
    imgHeight: sheetH * ratio,
    offsetX: -minX * ratio,
    offsetY: -minY * ratio,
  };
}

/**
 * Scales the giant flavour word so every flavour spans roughly the same width (~82-90% of viewport),
 * preventing Cola from looking tiny next to Blackcurrant.
 * For Lemon Lime, reserves a clean gap in the middle so the bottle sits between "Lemon" and "Lime".
 */
export function computeUniformWordLayout(
  flavour: Pick<FlavourSpec, 'name' | 'splitWords' | 'inkWidthAt100' | 'letterSpacing'>,
  vw: number,
  vh: number,
  bottleWidthPx: number
): WordLayout {
  const isMobile = vw <= 640;
  const isSplit = Boolean(flavour.splitWords && flavour.splitWords.length === 2);

  // Target horizontal coverage: ~84% on desktop/tablet, ~91% on narrow mobile
  const targetSpanPx = Math.min(vw * (isMobile ? 0.91 : 0.85), 1260);
  // Reserve centered gap around the bottle when Lemon Lime splits left & right
  const splitGapPx = isSplit
    ? Math.round(bottleWidthPx + Math.max(26, Math.min(64, vw * 0.04)))
    : 0;

  const textTargetSpan = Math.max(170, targetSpanPx - (isSplit ? splitGapPx : 0));
  const rawFont = (textTargetSpan * 100) / flavour.inkWidthAt100;

  // Keep short 4-letter word ("Cola") tall enough to feel monumental without blowing vertically past stage
  const maxVerticalFont = Math.min(vh * (isMobile ? 0.34 : 0.62), isMobile ? 168 : 540);
  const minFont = isMobile ? 46 : 112;
  const fontSizePx = Math.round(Math.max(minFont, Math.min(maxVerticalFont, rawFont)));

  const estimatedSpanPx = Math.round(
    (flavour.inkWidthAt100 * fontSizePx) / 100 + splitGapPx
  );

  return {
    fontSizePx,
    letterSpacing: flavour.letterSpacing,
    isSplit,
    splitGapPx,
    estimatedSpanPx,
  };
}

/**
 * Smooth exponential lerp for mouse parallax so elements never snap or jump.
 */
export function lerpParallax(
  current: number,
  target: number,
  dtSec: number,
  smoothing = 7.5
): number {
  const factor = 1 - Math.exp(-smoothing * Math.max(0, Math.min(0.1, dtSec)));
  return current + (target - current) * factor;
}

/**
 * Computes floating element ground shadow scale & opacity from current vertical idle float offset.
 * Negative floatY means the element has risen higher -> shadow shrinks and fades gently.
 */
export function computeDynamicShadow(
  floatY: number,
  ampY: number
): DynamicShadowMetrics {
  const norm = ampY > 0 ? Math.max(-1, Math.min(1, floatY / ampY)) : 0;
  // norm = -1 (highest point) -> elevation = 1; norm = +1 (lowest point) -> elevation = 0
  const elevation = (1 - norm) * 0.5;
  return {
    scale: Number((1.06 - elevation * 0.34).toFixed(4)),
    opacity: Number((0.22 - elevation * 0.13).toFixed(4)),
    blurPx: Number((6 + elevation * 6).toFixed(2)),
  };
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const brighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((brighter + 0.05) / (darker + 0.05)).toFixed(2));
}
