import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Minus, Plus, X } from 'lucide-react';
import { FLAVOURS, type FlavourSpec } from '../data/flavours';

export type ModalKind = 'shop' | 'cart' | 'register' | null;

export interface CartItem {
  flavourId: string;
  qty: number;
}

interface ActionModalProps {
  kind: ModalKind;
  activeFlavour: FlavourSpec;
  cart: Record<string, number>;
  onClose: () => void;
  onAddBottle: (flavourId: string, qty: number) => void;
  onUpdateQty: (flavourId: string, delta: number) => void;
  onClearCart: () => void;
}

export function ActionModal({
  kind,
  activeFlavour,
  cart,
  onClose,
  onAddBottle,
  onUpdateQty,
  onClearCart,
}: ActionModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [packQty, setPackQty] = useState(1);
  const [orderDone, setOrderDone] = useState(false);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDone, setRegDone] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (kind) {
      setPackQty(1);
      setOrderDone(false);
      setRegDone(false);
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [kind, activeFlavour.id]);

  const cartEntries = FLAVOURS.filter((f) => (cart[f.id] ?? 0) > 0);
  const subtotal = cartEntries.reduce(
    (sum, item) => sum + item.priceKes * (cart[item.id] ?? 0),
    0
  );

  const handleRegisterSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim()) return;
    setRegDone(true);
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="afripop-modal-title"
      className="m-auto w-[calc(100%-2rem)] max-w-[440px] rounded-3xl border border-black/10 bg-[#FAF7F3] p-6 sm:p-7 text-[#24130D] shadow-2xl backdrop:bg-black/48"
    >
      {kind === 'shop' && (
        <div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#6E4E42]">
                {activeFlavour.themeWord}
              </p>
              <h2 id="afripop-modal-title" className="mt-0.5 text-2xl font-bold">
                AfriPop {activeFlavour.name}
              </h2>
              <p className="mt-1 text-xs font-medium text-[#6E4E42]">
                {activeFlavour.volumeLabel} · KES {activeFlavour.priceKes}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="frosted-modal-disc inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#462920] cursor-pointer"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#432B23]">
            {activeFlavour.tagline}
          </p>

          <div className="mt-5 flex items-center justify-between rounded-2xl bg-black/[0.04] px-4 py-3">
            <span className="text-sm font-semibold">Quantity</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPackQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease bottle quantity"
                className="frosted-modal-disc flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span className="w-6 text-center text-sm font-bold tabular-nums">{packQty}</span>
              <button
                type="button"
                onClick={() => setPackQty((q) => Math.min(24, q + 1))}
                aria-label="Increase bottle quantity"
                className="frosted-modal-disc flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E4E42]">
                Total
              </p>
              <p className="text-lg font-bold tabular-nums">
                KES {activeFlavour.priceKes * packQty}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onAddBottle(activeFlavour.id, packQty);
                onClose();
              }}
              className="chilled-cta-btn inline-flex min-h-[46px] shrink-0 items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.18em] cursor-pointer"
            >
              <span aria-hidden="true" className="chilled-cta-sheen" />
              <span>Add to Bag</span>
            </button>
          </div>
        </div>
      )}

      {kind === 'cart' && (
        <div>
          <div className="flex items-center justify-between">
            <h2 id="afripop-modal-title" className="text-xl font-bold">
              Your AfriPop Bag
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close bag"
              className="frosted-modal-disc inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#462920] cursor-pointer"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>

          {orderDone ? (
            <div className="mt-6 rounded-2xl bg-emerald-950/5 p-5 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-700 text-white">
                <Check className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-base font-bold">Asante! Order reserved</p>
              <p className="mt-1 text-sm text-[#5A3F35]">
                Your Kenyan craft soda selection is queued for chilled dispatch.
              </p>
            </div>
          ) : cartEntries.length === 0 ? (
            <p className="mt-6 rounded-2xl bg-black/[0.04] px-4 py-6 text-center text-sm text-[#5A3F35]">
              Your bag is empty. Select a flavour and tap Shop Now to add chilled bottles.
            </p>
          ) : (
            <>
              <ul className="mt-5 divide-y divide-black/10">
                {cartEntries.map((item) => {
                  const qty = cart[item.id] ?? 0;
                  return (
                    <li key={item.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="text-sm font-bold">{item.name}</p>
                        <p className="text-xs text-[#6E4E42]">
                          {item.volumeLabel} · KES {item.priceKes}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, -1)}
                          aria-label={`Remove one ${item.name}`}
                          className="frosted-modal-disc flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
                        >
                          <Minus className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <span className="w-5 text-center text-sm font-bold tabular-nums">{qty}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.id, 1)}
                          aria-label={`Add one ${item.name}`}
                          className="frosted-modal-disc flex h-8 w-8 items-center justify-center rounded-full cursor-pointer"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-5 flex items-center justify-between border-t border-black/10 pt-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E4E42]">
                    Subtotal
                  </p>
                  <p className="text-lg font-bold tabular-nums">KES {subtotal}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClearCart();
                    setOrderDone(true);
                  }}
                  className="chilled-cta-btn inline-flex min-h-[46px] shrink-0 items-center justify-center whitespace-nowrap rounded-full px-6 py-3 text-xs font-bold uppercase tracking-[0.18em] cursor-pointer"
                >
                  <span aria-hidden="true" className="chilled-cta-sheen" />
                  <span>Reserve Order</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {kind === 'register' && (
        <div>
          <div className="flex items-center justify-between">
            <h2 id="afripop-modal-title" className="text-xl font-bold">
              Karibu to AfriPop
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close registration modal"
              className="frosted-modal-disc inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#462920] cursor-pointer"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          </div>

          {regDone ? (
            <div className="mt-6 rounded-2xl bg-black/[0.04] p-5 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-700 text-white">
                <Check className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-base font-bold">Welcome aboard, {regName}</p>
              <p className="mt-1 text-sm text-[#5A3F35]">
                Early access alerts will be sent to {regEmail}.
              </p>
            </div>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="mt-4 space-y-4">
              <p className="text-sm text-[#5A3F35]">
                Join our Kenyan community for small batch drops and chilled delivery updates.
              </p>
              <div>
                <label htmlFor="afripop-name" className="block text-xs font-semibold uppercase tracking-[0.12em]">
                  Full Name
                </label>
                <input
                  id="afripop-name"
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Amani Wanjiku"
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="afripop-email" className="block text-xs font-semibold uppercase tracking-[0.12em]">
                  Email Address
                </label>
                <input
                  id="afripop-email"
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="amani@example.co.ke"
                  className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="chilled-cta-btn inline-flex min-h-[46px] w-full items-center justify-center whitespace-nowrap rounded-full py-3 text-xs font-bold uppercase tracking-[0.18em] cursor-pointer"
              >
                <span aria-hidden="true" className="chilled-cta-sheen" />
                <span>Create Account</span>
              </button>
            </form>
          )}
        </div>
      )}
    </dialog>
  );
}
