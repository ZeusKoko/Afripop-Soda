import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import gsap from 'gsap';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  BOTTLE_PARALLAX_DEPTH,
  FLAVOURS,
  type FlavourSpec,
  type FloatingElementSpec,
} from '../data/flavours';
import {
  computeBottleCropLayout,
  computeDynamicShadow,
  computeStageMetrics,
  computeUniformWordLayout,
  lerpParallax,
} from '../utils/heroMath';

interface FlavourStageProps {
  flavour: FlavourSpec;
  activeIndex: number;
  direction: 1 | -1;
  onPrev: () => void;
  onNext: () => void;
  onShopNow: () => void;
}

interface OutgoingBottleState {
  flavour: FlavourSpec;
  bottleHeight: number;
  centerY: number;
  dir: 1 | -1;
  key: string;
}

export function FlavourStage({
  flavour,
  activeIndex,
  direction,
  onPrev,
  onNext,
  onShopNow,
}: FlavourStageProps) {
  const stageRef = useRef<HTMLElement | null>(null);
  const incomingBottleRef = useRef<HTMLDivElement | null>(null);
  const incomingBottleParallaxRef = useRef<HTMLDivElement | null>(null);
  const incomingShadowRef = useRef<HTMLDivElement | null>(null);
  const outgoingBottleRef = useRef<HTMLDivElement | null>(null);
  const wordContainerRef = useRef<HTMLDivElement | null>(null);
  const floatEnterRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const floatMotionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const floatShadowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [viewport, setViewport] = useState<{ vw: number; vh: number }>(() => ({
    vw: typeof window !== 'undefined' ? window.innerWidth : 1440,
    vh: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const [outgoing, setOutgoing] = useState<OutgoingBottleState | null>(null);
  const prevFlavourRef = useRef<{
    flavour: FlavourSpec;
    bottleHeight: number;
    centerY: number;
  } | null>(null);
  const firstRenderRef = useRef(true);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  // Parallax pointer state (updated via window listener + smoothed in rAF)
  const pointerTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerCurrentRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const visibleElementsRef = useRef<readonly FloatingElementSpec[]>([]);
  const stageScaleRef = useRef<number>(1);
  const stageVwRef = useRef<number>(1440);
  const isCompactRef = useRef<boolean>(false);

  useEffect(() => {
    const updateSize = () => {
      const el = stageRef.current;
      const w = el ? el.clientWidth : window.innerWidth;
      const h = el ? el.clientHeight : window.innerHeight;
      setViewport((prev) => (prev.vw === w && prev.vh === h ? prev : { vw: w, vh: h }));
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    const mq768 = window.matchMedia('(max-width: 768px)');
    mq768.addEventListener('change', updateSize);
    const ro =
      typeof ResizeObserver !== 'undefined' && stageRef.current
        ? new ResizeObserver(updateSize)
        : null;
    if (ro && stageRef.current) ro.observe(stageRef.current);
    return () => {
      window.removeEventListener('resize', updateSize);
      mq768.removeEventListener('change', updateSize);
      ro?.disconnect();
    };
  }, []);

  const metrics = useMemo(
    () => computeStageMetrics(viewport.vw, viewport.vh),
    [viewport.vw, viewport.vh]
  );

  // Prominent bottle height proportional to viewport height & width
  const bottleHeightPx = useMemo(() => {
    if (metrics.isMobile) {
      return Math.round(Math.min(metrics.vh * 0.37, Math.max(225, 290 * metrics.scale)));
    }
    if (metrics.isCompactNav) {
      return Math.round(Math.min(metrics.vh * 0.43, 390 * metrics.scale));
    }
    return Math.round(Math.min(metrics.vh * 0.56, 512 * metrics.scale));
  }, [metrics]);

  const bottleCrop = useMemo(
    () => computeBottleCropLayout(flavour.bottleBox, bottleHeightPx),
    [flavour.bottleBox, bottleHeightPx]
  );

  const wordLayout = useMemo(
    () => computeUniformWordLayout(flavour, metrics.vw, metrics.vh, bottleCrop.width),
    [flavour, metrics.vw, metrics.vh, bottleCrop.width]
  );

  // On viewports <= 768px reduce to ~4 smaller elements cleanly framing the bottle
  const visibleElements = useMemo(() => {
    return metrics.isCompactNav
      ? flavour.elements.filter((el) => el.mobileVisible)
      : flavour.elements;
  }, [flavour.elements, metrics.isCompactNav]);

  visibleElementsRef.current = visibleElements;
  stageScaleRef.current = metrics.scale;
  stageVwRef.current = metrics.vw;
  isCompactRef.current = metrics.isCompactNav;

  // Preload adjacent flavour assets for instant transitions
  useEffect(() => {
    const nextIdx = (activeIndex + 1) % FLAVOURS.length;
    const prevIdx = (activeIndex - 1 + FLAVOURS.length) % FLAVOURS.length;
    const toPreload = new Set<string>();
    for (const idx of [nextIdx, prevIdx]) {
      const f = FLAVOURS[idx];
      toPreload.add(f.bottleSrc);
      for (const el of f.elements) {
        toPreload.add(el.src);
      }
    }
    toPreload.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [activeIndex]);

  // GSAP Flavour Switch Animations
  useLayoutEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const prevSnapshot = prevFlavourRef.current;
    prevFlavourRef.current = {
      flavour,
      bottleHeight: bottleHeightPx,
      centerY: metrics.centerY,
    };

    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      if (reduced) return;

      const ctx = gsap.context(() => {
        const chars = wordContainerRef.current?.querySelectorAll('.word-char');
        if (chars && chars.length > 0) {
          gsap.fromTo(
            chars,
            { y: 26, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.6,
              stagger: 0.028,
              ease: 'power3.out',
            }
          );
        }

        if (incomingBottleRef.current) {
          gsap.fromTo(
            incomingBottleRef.current,
            { y: 24, opacity: 0, scale: 0.94 },
            { y: 0, opacity: 1, scale: 1, duration: 0.68, ease: 'power3.out' }
          );
        }

        const floatTargets = visibleElements
          .map((el) => floatEnterRefs.current[el.id])
          .filter(Boolean);
        if (floatTargets.length > 0) {
          gsap.fromTo(
            floatTargets,
            { opacity: 0, scale: 0.78 },
            {
              opacity: 1,
              scale: 1,
              duration: 0.64,
              stagger: 0.036,
              ease: 'power3.out',
            }
          );
        }
      }, stageRef);
      return () => ctx.revert();
    }

    if (prevSnapshot && prevSnapshot.flavour.id !== flavour.id && !reduced) {
      setOutgoing({
        flavour: prevSnapshot.flavour,
        bottleHeight: prevSnapshot.bottleHeight,
        centerY: prevSnapshot.centerY,
        dir: direction,
        key: `${prevSnapshot.flavour.id}-${Date.now()}`,
      });
    } else {
      setOutgoing(null);
    }

    if (reduced) return;

    const ctx = gsap.context(() => {
      // Letter-by-letter staggered giant flavour word animation
      const chars = wordContainerRef.current?.querySelectorAll('.word-char');
      if (chars && chars.length > 0) {
        gsap.fromTo(
          chars,
          { y: 34, x: direction * 26, opacity: 0, scale: 0.94 },
          {
            y: 0,
            x: 0,
            opacity: 1,
            scale: 1,
            duration: 0.56,
            stagger: 0.032,
            ease: 'power3.out',
            clearProps: 'transform',
          }
        );
      }

      // Incoming bottle slides & rotates smoothly in
      if (incomingBottleRef.current) {
        gsap.fromTo(
          incomingBottleRef.current,
          {
            x: direction * Math.min(240, metrics.vw * 0.22),
            rotation: direction * 14,
            scale: 0.88,
            opacity: 0,
          },
          {
            x: 0,
            rotation: 0,
            scale: 1,
            opacity: 1,
            duration: 0.56,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }
        );
      }

      if (incomingShadowRef.current) {
        gsap.fromTo(
          incomingShadowRef.current,
          { scale: 0.65, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.66, ease: 'power3.out' }
        );
      }

      // Staggered fade + scale for floating elements
      const floatTargets = visibleElements
        .map((el) => floatEnterRefs.current[el.id])
        .filter(Boolean);
      if (floatTargets.length > 0) {
        gsap.fromTo(
          floatTargets,
          { opacity: 0, scale: 0.72 },
          {
            opacity: 1,
            scale: 1,
            duration: 0.62,
            stagger: 0.038,
            ease: 'power3.out',
          }
        );
      }
    }, stageRef);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flavour.id]);

  // Animate outgoing bottle sliding & rotating out cleanly
  const outgoingKey = outgoing?.key ?? null;
  const outgoingDir = outgoing?.dir ?? 1;
  useEffect(() => {
    if (!outgoingKey || !outgoingBottleRef.current) return;
    const shiftOut = Math.min(260, stageVwRef.current * 0.24);
    const clearIfMatch = () =>
      setOutgoing((curr) => (curr && curr.key === outgoingKey ? null : curr));

    const tween = gsap.to(outgoingBottleRef.current, {
      x: -outgoingDir * shiftOut,
      rotation: -outgoingDir * 14,
      scale: 0.86,
      opacity: 0,
      duration: 0.46,
      ease: 'power2.inOut',
      onComplete: clearIfMatch,
    });
    const safetyTimer = window.setTimeout(clearIfMatch, 620);
    return () => {
      window.clearTimeout(safetyTimer);
      tween.kill();
    };
  }, [outgoingKey, outgoingDir]);

  // Single 60fps requestAnimationFrame loop for eased-lerp mouse parallax + organic idle float + dynamic shadows
  useEffect(() => {
    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarseQuery = window.matchMedia('(pointer: coarse)');
    let reduced = reducedQuery.matches;
    let isCoarse = coarseQuery.matches;

    const resetAllTransforms = () => {
      pointerTargetRef.current = { x: 0, y: 0 };
      pointerCurrentRef.current = { x: 0, y: 0 };
      if (incomingBottleParallaxRef.current) {
        incomingBottleParallaxRef.current.style.transform = 'translate3d(0px, 0px, 0px)';
      }
      for (const el of visibleElementsRef.current) {
        const node = floatMotionRefs.current[el.id];
        if (node) {
          node.style.transform = `translate3d(0px, 0px, 0px) rotate(${el.rot}deg)${
            el.mirror ? ' scaleX(-1)' : ''
          }`;
        }
        const shadowNode = floatShadowRefs.current[el.id];
        if (shadowNode) {
          shadowNode.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';
          shadowNode.style.opacity = '0.18';
        }
      }
    };

    const onReducedChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
      if (reduced) resetAllTransforms();
    };
    const onCoarseChange = (e: MediaQueryListEvent) => {
      isCoarse = e.matches;
      if (isCoarse) pointerTargetRef.current = { x: 0, y: 0 };
    };

    reducedQuery.addEventListener('change', onReducedChange);
    coarseQuery.addEventListener('change', onCoarseChange);

    const onPointerMove = (e: PointerEvent) => {
      if (reduced || isCoarse || e.pointerType === 'touch') return;
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      pointerTargetRef.current = {
        x: Math.max(-1, Math.min(1, nx)),
        y: Math.max(-1, Math.min(1, ny)),
      };
    };

    const onPointerLeave = () => {
      pointerTargetRef.current = { x: 0, y: 0 };
    };

    // Subtle device tilt on touch devices when sensor events are available
    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (reduced || !isCoarse) return;
      if (e.gamma == null || e.beta == null) return;
      const nx = Math.max(-1, Math.min(1, e.gamma / 28));
      const ny = Math.max(-1, Math.min(1, (e.beta - 38) / 28));
      pointerTargetRef.current = { x: nx, y: ny };
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.max(0.001, Math.min(0.05, (now - lastTime) / 1000));
      lastTime = now;

      if (!reduced) {
        const cur = pointerCurrentRef.current;
        const tgt = pointerTargetRef.current;
        cur.x = lerpParallax(cur.x, tgt.x, dtSec, 7.2);
        cur.y = lerpParallax(cur.y, tgt.y, dtSec, 7.2);

        const stageScale = stageScaleRef.current;
        const maxShift = (isCompactRef.current ? 18 : 42) * stageScale;
        const tSec = now / 1000;

        // Bottle stays anchored: smallest parallax depth (~0.08) + gentle vertical breathing
        const bottleShiftX = -cur.x * maxShift * BOTTLE_PARALLAX_DEPTH;
        const bottleShiftY =
          -cur.y * maxShift * BOTTLE_PARALLAX_DEPTH + Math.sin(tSec * 1.15) * 2.5 * stageScale;
        if (incomingBottleParallaxRef.current) {
          incomingBottleParallaxRef.current.style.transform = `translate3d(${bottleShiftX.toFixed(
            2
          )}px, ${bottleShiftY.toFixed(2)}px, 0px)`;
        }

        // Update floating elements on all 3 depth layers
        for (const el of visibleElementsRef.current) {
          const motionNode = floatMotionRefs.current[el.id];
          if (!motionNode) continue;

          const phaseAngle = tSec * ((2 * Math.PI) / el.floatDur) + el.phase;
          const floatAmpScale = isCompactRef.current ? 0.62 : stageScale;
          const floatY = Math.sin(phaseAngle) * el.ampY * floatAmpScale;
          const rotDelta = Math.sin(phaseAngle * 0.78 + 0.6) * el.ampRot;

          const pX = -cur.x * maxShift * el.depth;
          const pY = -cur.y * maxShift * el.depth;

          motionNode.style.transform = `translate3d(${pX.toFixed(2)}px, ${(
            pY + floatY
          ).toFixed(2)}px, 0px) rotate(${(el.rot + rotDelta).toFixed(2)}deg)${
            el.mirror ? ' scaleX(-1)' : ''
          }`;

          const shadowNode = floatShadowRefs.current[el.id];
          if (shadowNode) {
            const dyn = computeDynamicShadow(floatY, el.ampY * floatAmpScale);
            shadowNode.style.transform = `translate3d(${(pX * 0.7).toFixed(
              2
            )}px, 0px, 0px) scale(${dyn.scale})`;
            shadowNode.style.opacity = String(dyn.opacity);
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    if (reduced) {
      resetAllTransforms();
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      reducedQuery.removeEventListener('change', onReducedChange);
      coarseQuery.removeEventListener('change', onCoarseChange);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
    };
  }, [flavour.id]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button, a, dialog')) return;
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0) onNext();
      else onPrev();
    }
  };

  const outgoingCrop = outgoing
    ? computeBottleCropLayout(outgoing.flavour.bottleBox, outgoing.bottleHeight)
    : null;

  const counterText = `${String(activeIndex + 1).padStart(2, '0')} / ${String(
    FLAVOURS.length
  ).padStart(2, '0')}`;

  return (
    <main
      ref={stageRef}
      data-testid="hero-stage"
      data-flavour={flavour.id}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className="afripop-stage relative h-[100dvh] w-full overflow-hidden select-none touch-pan-y"
    >
      {/* Subtle radial glow centered behind the bottle for separation */}
      <div
        aria-hidden="true"
        className="afripop-radial-glow pointer-events-none absolute inset-0"
      />

      {/* Fine subtle film grain texture */}
      <div aria-hidden="true" className="film-grain fixed inset-0 z-10" />

      {/* Live politeness region for screen readers when flavour switches */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {flavour.name}, {flavour.themeWord}. {flavour.tagline} Slide {activeIndex + 1} of{' '}
        {FLAVOURS.length}.
      </div>

      {/* Giant Flavour Typography Layer (Behind Bottle) */}
      <div
        ref={wordContainerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 z-10 flex items-center justify-center px-3"
        style={{
          top: `${metrics.centerY}px`,
          transform: 'translate3d(0, -52%, 0)',
        }}
      >
        <h1
          key={`word-${flavour.id}`}
          className={`word-display m-0 text-center whitespace-nowrap ${
            wordLayout.isSplit ? 'grid w-full items-center' : 'flex items-center justify-center'
          }`}
          style={{
            fontSize: `${wordLayout.fontSizePx}px`,
            letterSpacing: wordLayout.letterSpacing,
            gridTemplateColumns: wordLayout.isSplit
              ? `1fr ${wordLayout.splitGapPx}px 1fr`
              : undefined,
          }}
        >
          {wordLayout.isSplit && flavour.splitWords ? (
            <>
              <span className="inline-flex justify-self-end">
                {flavour.splitWords[0].split('').map((ch, i) => (
                  <span key={`l-${i}`} className="word-char">
                    {ch}
                  </span>
                ))}
              </span>
              <span aria-hidden="true" />
              <span className="inline-flex justify-self-start">
                {flavour.splitWords[1].split('').map((ch, i) => (
                  <span key={`r-${i}`} className="word-char">
                    {ch}
                  </span>
                ))}
              </span>
            </>
          ) : (
            flavour.name.split('').map((ch, i) => (
              <span key={`c-${i}`} className="word-char">
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            ))
          )}
        </h1>
      </div>

      {/* Screen-reader accessible real H1 for document semantics */}
      <h1 className="sr-only">
        AfriPop {flavour.name}: {flavour.themeWord}
      </h1>

      {/* Center Stage Anchor for Bottle & Floating Cutouts */}
      <div
        className="pointer-events-none absolute left-1/2 z-20"
        style={{
          top: `${metrics.centerY}px`,
        }}
      >
        {/* Outgoing Bottle (slides & rotates out cleanly during flavour switch) */}
        {outgoing && outgoingCrop && (
          <div
            key={outgoing.key}
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2"
          >
            <div ref={outgoingBottleRef}>
              <div
                className="relative overflow-hidden bottle-rim-aura"
                style={{
                  width: `${outgoingCrop.width}px`,
                  height: `${outgoingCrop.height}px`,
                }}
              >
                <img
                  src={outgoing.flavour.bottleSrc}
                  alt=""
                  className="pointer-events-none absolute max-w-none"
                  style={{
                    width: `${outgoingCrop.imgWidth}px`,
                    height: `${outgoingCrop.imgHeight}px`,
                    left: `${outgoingCrop.offsetX}px`,
                    top: `${outgoingCrop.offsetY}px`,
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Grounded Soft Contact Shadow Directly Under Bottle Base */}
        <div
          ref={incomingShadowRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-0 -translate-x-1/2 -translate-y-1/2"
          style={{
            top: `${bottleCrop.height / 2 + Math.max(4, bottleCrop.height * 0.014)}px`,
          }}
        >
          <div
            className="bottle-contact-penumbra rounded-full"
            style={{
              width: `${Math.round(bottleCrop.width * 1.56 * flavour.shadowSpread)}px`,
              height: `${Math.round(Math.max(20, bottleCrop.height * 0.068))}px`,
            }}
          />
          <div
            className="bottle-contact-umbra absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              width: `${Math.round(bottleCrop.width * 0.96 * flavour.shadowSpread)}px`,
              height: `${Math.round(Math.max(12, bottleCrop.height * 0.036))}px`,
            }}
          />
        </div>

        {/* Faint Rim-Light Halo Behind Bottle Silhouette */}
        <div
          aria-hidden="true"
          className="bottle-rim-highlight pointer-events-none absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            width: `${Math.round(bottleCrop.width * 1.55)}px`,
            height: `${Math.round(bottleCrop.height * 1.05)}px`,
          }}
        />

        {/* Incoming Active Bottle */}
        <div
          key={`bottle-${flavour.id}`}
          data-testid="active-bottle"
          className="pointer-events-none relative -translate-x-1/2 -translate-y-1/2"
        >
          <div ref={incomingBottleRef}>
            <div ref={incomingBottleParallaxRef} className="relative will-change-transform">
              <div
                className="relative overflow-hidden bottle-rim-aura"
                style={{
                  width: `${bottleCrop.width}px`,
                  height: `${bottleCrop.height}px`,
                }}
              >
                <img
                  src={flavour.bottleSrc}
                  alt={flavour.bottleAlt}
                  draggable={false}
                  className="pointer-events-none absolute max-w-none select-none"
                  style={{
                    width: `${bottleCrop.imgWidth}px`,
                    height: `${bottleCrop.imgHeight}px`,
                    left: `${bottleCrop.offsetX}px`,
                    top: `${bottleCrop.offsetY}px`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Floating Elements Layer (3 Depth Layers: far small sharp, mid sharp, near blurred corners) */}
      </div>

      {/* Full-width Floating Cutout Layer so positive-X elements never shrink-to-fit inside bottle box */}
      <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
        {visibleElements.map((el) => {
          const isMobileCompact = metrics.isCompactNav;
          const posX =
            isMobileCompact && typeof el.mobileX === 'number'
              ? el.mobileX * (metrics.vw / 390)
              : el.x * metrics.scale;
          const posY =
            isMobileCompact && typeof el.mobileY === 'number'
              ? el.mobileY * (metrics.vh / 720)
              : el.y * metrics.scale;
          const elWidth = isMobileCompact
            ? el.size * (el.mobileScale ?? 0.56) * (metrics.vw / 390)
            : el.size * metrics.scale;
          const blurPx = el.blur > 0 ? Math.max(3, Math.round(el.blur * 0.65 * metrics.scale)) : 0;
          const zIndexClass =
            el.layer === 'near' ? 'z-30' : el.layer === 'mid' ? 'z-20' : 'z-10';

          return (
            <div
              key={`${flavour.id}-${el.id}`}
              data-testid={`float-item-${el.layer}`}
              data-depth={el.depth}
              className={`pointer-events-none absolute w-max ${zIndexClass}`}
              style={{
                left: `calc(50% + ${posX.toFixed(1)}px)`,
                top: `${(metrics.centerY + posY).toFixed(1)}px`,
                transform: 'translate3d(-50%, -50%, 0)',
              }}
            >
              <div
                ref={(node) => {
                  floatEnterRefs.current[el.id] = node;
                }}
              >
                <div
                  ref={(node) => {
                    floatMotionRefs.current[el.id] = node;
                  }}
                  className="will-change-transform"
                  style={{
                    transform: `rotate(${el.rot}deg)${el.mirror ? ' scaleX(-1)' : ''}`,
                  }}
                >
                  <img
                    src={el.src}
                    alt={el.alt}
                    draggable={false}
                    className="block h-auto max-w-none select-none"
                    style={{
                      width: `${Math.round(elWidth)}px`,
                      filter: blurPx > 0 ? `blur(${blurPx}px)` : undefined,
                      opacity: el.layer === 'near' ? 0.92 : 1,
                    }}
                  />
                </div>

                {el.hasShadow && el.y >= 10 && !isMobileCompact && (
                  <div
                    ref={(node) => {
                      floatShadowRefs.current[el.id] = node;
                    }}
                    aria-hidden="true"
                    className="float-shadow-disc mx-auto mt-2 rounded-full"
                    style={{
                      width: `${Math.round(elWidth * 0.78)}px`,
                      height: `${Math.round(Math.max(10, elWidth * 0.18))}px`,
                      opacity: 0.16,
                    }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Controls & Editorial Copy Bar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-4 sm:px-7 sm:pb-6 min-[1024px]:px-11 min-[1024px]:pb-8">
        <div className="mx-auto grid max-w-[1440px] grid-cols-[auto_1fr_auto] items-end gap-x-3 gap-y-3 min-[769px]:grid-cols-[1fr_auto_1fr] min-[769px]:items-center">
          {/* Previous Arrow Button */}
          <div className="pointer-events-auto flex items-center gap-3 min-[769px]:gap-5">
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous flavour"
              className="frosted-glass-btn group inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full cursor-pointer"
            >
              <ChevronLeft
                className="h-5 w-5 stroke-[2.1] transition-transform duration-180 group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
            </button>

            {/* Counter + Feature Label + Tagline on Desktop/Tablet */}
            <div className="hidden min-[769px]:block max-w-[330px]">
              <div className="flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.2em]">
                <span data-testid="slide-counter" className="tabular-nums opacity-85">
                  {counterText}
                </span>
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
                <span data-testid="feature-word">{flavour.themeWord}</span>
              </div>
              <p
                data-testid="flavour-tagline"
                className="mt-1 text-[13px] min-[1024px]:text-[14px] font-medium leading-snug"
              >
                {flavour.tagline}
              </p>
            </div>
          </div>

          {/* Center Copy Stack (<= 768px) + Shop Now Pill Button */}
          <div className="pointer-events-auto flex flex-col items-center text-center">
            <div className="mb-2.5 max-w-[290px] min-[769px]:hidden">
              <div className="flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em]">
                <span data-testid="slide-counter-mobile" className="tabular-nums opacity-85">
                  {counterText}
                </span>
                <span aria-hidden="true" className="opacity-45">
                  ·
                </span>
                <span>{flavour.themeWord}</span>
              </div>
              <p className="mt-1 text-[12px] font-medium leading-snug">
                {flavour.tagline}
              </p>
            </div>

            <button
              type="button"
              onClick={onShopNow}
              className="chilled-cta-btn group inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-8 py-3 sm:px-10 text-[11.5px] sm:text-[12px] font-bold uppercase tracking-[0.2em] cursor-pointer"
            >
              <span aria-hidden="true" className="chilled-cta-sheen">
                <span className="chilled-cta-fizz-dot bottom-1.5 left-7 h-1 w-1" />
                <span className="chilled-cta-fizz-dot bottom-2 left-12 h-1.5 w-1.5 [animation-delay:90ms]" />
                <span className="chilled-cta-fizz-dot bottom-2 right-11 h-1 w-1 [animation-delay:140ms]" />
                <span className="chilled-cta-fizz-dot bottom-1.5 right-6 h-1.5 w-1.5 [animation-delay:50ms]" />
              </span>
              <span>Shop Now</span>
              <ArrowRight
                className="h-4 w-4 shrink-0 stroke-[2.2] transition-transform duration-180 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Right Arrow Button */}
          <div className="pointer-events-auto flex items-center justify-end">
            <button
              type="button"
              onClick={onNext}
              aria-label="Next flavour"
              className="frosted-glass-btn group inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full cursor-pointer"
            >
              <ChevronRight
                className="h-5 w-5 stroke-[2.1] transition-transform duration-180 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
