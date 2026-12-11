import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { BRAND_LOGO_SRC, type FlavourSpec } from '../data/flavours';

interface HeaderNavProps {
  flavours: readonly FlavourSpec[];
  activeIndex: number;
  cartCount: number;
  onSelectFlavour: (index: number) => void;
  onOpenCart: () => void;
  onOpenRegister: () => void;
}

export function HeaderNav({
  flavours,
  activeIndex,
  cartCount,
  onSelectFlavour,
  onOpenCart,
  onOpenRegister,
}: HeaderNavProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [underline, setUnderline] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const measureIndicator = useCallback(() => {
    const navEl = navRef.current;
    const activeTab = tabRefs.current[activeIndex];
    if (!navEl || !activeTab) return;
    setUnderline({
      left: activeTab.offsetLeft,
      width: activeTab.offsetWidth,
      ready: true,
    });
  }, [activeIndex]);

  useLayoutEffect(() => {
    measureIndicator();
    let mounted = true;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (mounted) measureIndicator();
      });
    }
    const navEl = navRef.current;
    const ro =
      typeof ResizeObserver !== 'undefined' && navEl
        ? new ResizeObserver(measureIndicator)
        : null;
    if (ro && navEl) ro.observe(navEl);
    window.addEventListener('resize', measureIndicator);
    return () => {
      mounted = false;
      window.removeEventListener('resize', measureIndicator);
      ro?.disconnect();
    };
  }, [measureIndicator]);

  return (
    <header
      className="fixed inset-x-0 top-0 z-40 px-4 pt-3 sm:px-7 sm:pt-4 min-[1024px]:px-11 min-[1024px]:pt-6 pointer-events-none"
      aria-label="Primary Header"
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-y-2">
        {/* Top Left Brand Logo */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectFlavour(0);
          }}
          aria-label="AfriPop home"
          className="pointer-events-auto relative inline-flex items-center rounded-lg focus-visible:outline-current transition-transform duration-200 hover:scale-[1.03]"
        >
          {/* Cropped frame matching 1920x1095 logo asset content bounds [27, 111, 1839, 718] */}
          <span className="relative block h-[42px] w-[110px] sm:h-[50px] sm:w-[130px] min-[1024px]:h-[58px] min-[1024px]:w-[150px] overflow-hidden">
            <img
              src={BRAND_LOGO_SRC}
              alt="AfriPop Kenyan Craft Sodas"
              className="pointer-events-none absolute max-w-none select-none drop-shadow-[0_3px_10px_rgba(0,0,0,0.16)]"
              style={{
                width: '104.4%',
                height: '152.5%',
                left: '-1.5%',
                top: '-15.4%',
              }}
            />
          </span>
        </a>

        {/* Top Right Cart Icon + Badge & Register */}
        <div className="pointer-events-auto flex items-center gap-2.5 sm:gap-4 min-[769px]:order-3">
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open shopping bag, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
              className="frosted-glass-btn inline-flex h-11 w-11 items-center justify-center rounded-full cursor-pointer"
            >
              <ShoppingBag className="h-[19px] w-[19px] stroke-[2.1]" aria-hidden="true" />
            </button>
            <span
              data-testid="cart-badge"
              aria-hidden="true"
              className="pointer-events-none absolute -right-0.5 -top-0.5 flex h-[19px] min-w-[19px] items-center justify-center rounded-full border border-white/75 px-1 text-[10px] font-bold leading-none tabular-nums shadow-sm"
              style={{
                backgroundColor: 'var(--pill-bg)',
                color: 'var(--pill-text)',
              }}
            >
              {cartCount}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenRegister}
            className="frosted-glass-btn inline-flex h-11 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-4 sm:px-5 text-[12.5px] sm:text-[13.5px] font-semibold tracking-[0.03em] cursor-pointer"
          >
            Register
          </button>
        </div>

        {/* Center Flavour Nav (moves under logo row cleanly on viewports <= 768px) */}
        <nav
          ref={navRef}
          aria-label="Flavour Selection"
          className="pointer-events-auto relative order-3 flex w-full items-center justify-center gap-2.5 sm:gap-7 pt-1 min-[769px]:order-2 min-[769px]:w-auto min-[769px]:pt-0 min-[1024px]:gap-9"
        >
          {flavours.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectFlavour(idx)}
                className={`relative py-1.5 text-[11.5px] sm:text-[14px] min-[1024px]:text-[15px] tracking-[0.01em] whitespace-nowrap transition-opacity duration-200 cursor-pointer ${
                  isActive ? 'font-bold opacity-100' : 'font-medium opacity-80 hover:opacity-100'
                }`}
              >
                {item.name}
              </button>
            );
          })}

          {/* Smooth sliding underline indicator animating transform only */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-[2.5px] w-[100px] rounded-full origin-left"
            style={{
              backgroundColor: 'currentColor',
              opacity: underline.ready ? 0.92 : 0,
              transform: `translate3d(${underline.left}px, 0, 0) scaleX(${
                underline.width / 100
              })`,
              transition:
                'transform 360ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease',
            }}
          />
        </nav>
      </div>
    </header>
  );
}
