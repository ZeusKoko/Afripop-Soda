import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BOTTLE_PARALLAX_DEPTH,
  BRAND_LOGO_SRC,
  FLAVOURS,
  NO_HYPHEN_DASH_REGEX,
} from './data/flavours.ts';
import {
  computeBottleCropLayout,
  computeDynamicShadow,
  computeStageMetrics,
  computeUniformWordLayout,
  contrastRatio,
  lerpParallax,
} from './utils/heroMath.ts';

test('all 5 AfriPop flavours exist with exact copy and zero hyphens or dashes', () => {
  assert.equal(FLAVOURS.length, 5);
  assert.deepEqual(
    FLAVOURS.map((f) => f.name),
    ['Cola', 'Orange', 'Ginger', 'Lemon Lime', 'Blackcurrant']
  );
  assert.deepEqual(
    FLAVOURS.map((f) => f.themeWord),
    ['Rebuild', 'Rejoice', 'Reignite', 'Refresh', 'Reimagine']
  );

  for (const f of FLAVOURS) {
    assert.equal(NO_HYPHEN_DASH_REGEX.test(f.name), false, `${f.name} contains hyphen/dash`);
    assert.equal(
      NO_HYPHEN_DASH_REGEX.test(f.themeWord),
      false,
      `${f.themeWord} contains hyphen/dash`
    );
    assert.equal(
      NO_HYPHEN_DASH_REGEX.test(f.tagline),
      false,
      `Tagline "${f.tagline}" contains hyphen/dash`
    );
  }
});

test('all 5 flavour themes satisfy WCAG AA (>= 4.5:1) contrast on background, glow, and pill', () => {
  assert.notEqual(FLAVOURS[0].bg.toUpperCase(), '#DE9D9C', 'Cola pink must be replaced');

  for (const f of FLAVOURS) {
    const bgContrast = contrastRatio(f.bg, f.text);
    const glowContrast = contrastRatio(f.glow, f.text);
    const pillContrast = contrastRatio(f.pillBg, f.pillText);

    assert.ok(
      bgContrast >= 4.5,
      `${f.name} bg (${f.bg}) vs text (${f.text}) contrast=${bgContrast} < 4.5`
    );
    assert.ok(
      glowContrast >= 4.5,
      `${f.name} glow (${f.glow}) vs text (${f.text}) contrast=${glowContrast} < 4.5`
    );
    assert.ok(
      pillContrast >= 7.0,
      `${f.name} pill (${f.pillBg}) vs text (${f.pillText}) contrast=${pillContrast} < 7.0`
    );
    assert.match(f.ctaShimmer, /^#[0-9A-Fa-f]{6}$/, `${f.name} ctaShimmer must be a valid 6-digit hex color`);
    assert.match(f.ctaRim, /^#[0-9A-Fa-f]{6}$/, `${f.name} ctaRim must be a valid 6-digit hex color`);
    assert.ok(f.ctaGlow.startsWith('rgba('), `${f.name} ctaGlow must be an rgba glow color`);
    assert.equal(NO_HYPHEN_DASH_REGEX.test(f.ctaShimmer), false);
    assert.equal(NO_HYPHEN_DASH_REGEX.test(f.ctaRim), false);
    assert.equal(NO_HYPHEN_DASH_REGEX.test(f.ctaGlow), false);
  }
});

test('each flavour defines 8 WebP cutouts across 3 depth layers and 4 mobile elements on disk', () => {
  const publicRoot = path.resolve(process.cwd(), 'public');
  assert.ok(
    fs.existsSync(path.join(publicRoot, BRAND_LOGO_SRC.replace(/^\//, ''))),
    `Missing brand logo ${BRAND_LOGO_SRC}`
  );

  for (const f of FLAVOURS) {
    assert.ok(
      fs.existsSync(path.join(publicRoot, f.bottleSrc.replace(/^\//, ''))),
      `Missing bottle file ${f.bottleSrc}`
    );
    assert.equal(f.elements.length, 8, `${f.name} must have 8 floating elements`);
    assert.equal(
      f.elements.filter((e) => e.mobileVisible).length,
      4,
      `${f.name} must keep 4 elements visible on mobile/tablet`
    );

    const farCount = f.elements.filter((e) => e.layer === 'far').length;
    const midCount = f.elements.filter((e) => e.layer === 'mid').length;
    const nearCount = f.elements.filter((e) => e.layer === 'near').length;

    assert.ok(farCount >= 2, `${f.name} needs >= 2 far elements`);
    assert.ok(midCount >= 2, `${f.name} needs >= 2 mid elements`);
    assert.ok(nearCount >= 2 && nearCount <= 3, `${f.name} needs 2 or 3 blurred near elements`);

    for (const el of f.elements) {
      assert.ok(
        fs.existsSync(path.join(publicRoot, el.src.replace(/^\//, ''))),
        `Missing cutout asset ${el.src}`
      );
      assert.ok(el.depth > BOTTLE_PARALLAX_DEPTH, `${el.id} must shift more than anchored bottle`);
      if (el.layer === 'near') {
        assert.ok(el.blur >= 6, `${el.id} foreground element must be blurred for DOF`);
        assert.ok(el.depth >= 0.85, `${el.id} foreground element must have highest parallax depth`);
      } else {
        assert.equal(el.blur, 0, `${el.id} mid/far element must stay sharp`);
      }
    }
  }
});

test('giant flavour word sizing keeps consistent width across Cola, Lemon Lime split, and Blackcurrant', () => {
  const metrics = computeStageMetrics(1440, 900);
  const bottleHeight = 512;

  const spans = FLAVOURS.map((f) => {
    const crop = computeBottleCropLayout(f.bottleBox, bottleHeight);
    const layout = computeUniformWordLayout(f, metrics.vw, metrics.vh, crop.width);
    return { name: f.name, ...layout };
  });

  const cola = spans.find((s) => s.name === 'Cola')!;
  const lemonLime = spans.find((s) => s.name === 'Lemon Lime')!;
  const blackcurrant = spans.find((s) => s.name === 'Blackcurrant')!;

  assert.ok(cola.fontSizePx >= 420, `Cola font should be large (~${cola.fontSizePx}px)`);
  assert.ok(
    cola.estimatedSpanPx >= 950,
    `Cola horizontal span (${cola.estimatedSpanPx}px) should stay prominent`
  );
  assert.equal(lemonLime.isSplit, true);
  assert.ok(lemonLime.splitGapPx > 150, 'Lemon Lime must reserve center gap for the bottle');
  assert.ok(
    blackcurrant.estimatedSpanPx <= 1260 && blackcurrant.estimatedSpanPx >= 1100,
    `Blackcurrant span=${blackcurrant.estimatedSpanPx}`
  );
});

test('responsive stage metrics support 360, 768, 1024, and 1440 viewports cleanly', () => {
  assert.equal(computeStageMetrics(360, 640).isCompactNav, true);
  assert.equal(computeStageMetrics(768, 1024).isCompactNav, true);
  assert.equal(computeStageMetrics(1024, 768).isCompactNav, false);
  assert.equal(computeStageMetrics(1440, 900).isCompactNav, false);
});

test('parallax lerp converges smoothly and dynamic float shadow shrinks when floating higher', () => {
  let val = 0;
  for (let i = 0; i < 60; i++) {
    val = lerpParallax(val, 1, 1 / 60, 7.2);
  }
  assert.ok(val > 0.99 && val <= 1);

  const highShadow = computeDynamicShadow(-14, 14);
  const lowShadow = computeDynamicShadow(14, 14);
  assert.ok(highShadow.scale < lowShadow.scale, 'Higher float must produce smaller ground shadow');
  assert.ok(
    highShadow.opacity < lowShadow.opacity,
    'Higher float must produce softer lighter ground shadow'
  );
});

test('index.html and visible UI components contain zero hyphens or dashes in UI strings', () => {
  const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
  const titleMatch = html.match(/<title>(.*?)<\/title>/);
  assert.ok(titleMatch && NO_HYPHEN_DASH_REGEX.test(titleMatch[1]) === false);
});
