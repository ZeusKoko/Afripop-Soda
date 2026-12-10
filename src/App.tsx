import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { FLAVOURS } from './data/flavours';
import { HeaderNav } from './components/HeaderNav';
import { FlavourStage } from './components/FlavourStage';
import { ActionModal, type ModalKind } from './components/ActionModal';

export default function App() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [modalKind, setModalKind] = useState<ModalKind>(null);
  const [cart, setCart] = useState<Record<string, number>>({});

  const activeFlavour = FLAVOURS[activeIndex];
  const cartCount = Object.values(cart).reduce((sum, n) => sum + n, 0);

  const selectIndex = useCallback(
    (nextIdx: number) => {
      const normalized =
        ((nextIdx % FLAVOURS.length) + FLAVOURS.length) % FLAVOURS.length;
      if (normalized === activeIndex) return;
      // Pick intuitive shortest wrap direction
      const rawDiff = normalized - activeIndex;
      const forward =
        rawDiff > 0
          ? rawDiff <= FLAVOURS.length / 2
          : rawDiff < -FLAVOURS.length / 2;
      setDirection(forward ? 1 : -1);
      setActiveIndex(normalized);
    },
    [activeIndex]
  );

  const handlePrev = useCallback(() => {
    setDirection(-1);
    setActiveIndex((prev) => (prev - 1 + FLAVOURS.length) % FLAVOURS.length);
  }, []);

  const handleNext = useCallback(() => {
    setDirection(1);
    setActiveIndex((prev) => (prev + 1) % FLAVOURS.length);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (modalKind) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, modalKind]);

  const handleAddBottle = useCallback((flavourId: string, qty: number) => {
    setCart((prev) => ({
      ...prev,
      [flavourId]: (prev[flavourId] ?? 0) + qty,
    }));
  }, []);

  const handleUpdateQty = useCallback((flavourId: string, delta: number) => {
    setCart((prev) => {
      const nextQty = (prev[flavourId] ?? 0) + delta;
      if (nextQty <= 0) {
        const rest = { ...prev };
        delete rest[flavourId];
        return rest;
      }
      return { ...prev, [flavourId]: nextQty };
    });
  }, []);

  const themeVars = {
    '--flavour-bg': activeFlavour.bg,
    '--flavour-glow': activeFlavour.glow,
    '--flavour-text': activeFlavour.text,
    '--pill-bg': activeFlavour.pillBg,
    '--pill-text': activeFlavour.pillText,
    '--cta-shimmer': activeFlavour.ctaShimmer,
    '--cta-rim': activeFlavour.ctaRim,
    '--cta-glow': activeFlavour.ctaGlow,
  } as CSSProperties;

  return (
    <div style={themeVars} className="relative h-[100dvh] w-full overflow-hidden">
      <HeaderNav
        flavours={FLAVOURS}
        activeIndex={activeIndex}
        cartCount={cartCount}
        onSelectFlavour={selectIndex}
        onOpenCart={() => setModalKind('cart')}
        onOpenRegister={() => setModalKind('register')}
      />

      <FlavourStage
        flavour={activeFlavour}
        activeIndex={activeIndex}
        direction={direction}
        onPrev={handlePrev}
        onNext={handleNext}
        onShopNow={() => setModalKind('shop')}
      />

      <ActionModal
        kind={modalKind}
        activeFlavour={activeFlavour}
        cart={cart}
        onClose={() => setModalKind(null)}
        onAddBottle={handleAddBottle}
        onUpdateQty={handleUpdateQty}
        onClearCart={() => setCart({})}
      />
    </div>
  );
}
