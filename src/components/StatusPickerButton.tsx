import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Clock, History } from 'lucide-react';
import type { PaymentStatus } from '../types';

interface StatusPickerButtonProps {
  status: PaymentStatus;
  onChange: (nextStatus: PaymentStatus) => void;
  ariaLabel?: string;
}

const STATUS_OPTIONS: {
  value: PaymentStatus;
  label: string;
  hint: string;
  buttonClass: string;
  dotClass: string;
}[] = [
  {
    value: 'pending',
    label: 'Pendiente',
    hint: 'Suma a deuda pendiente',
    buttonClass:
      'border-slate-300 bg-white text-slate-700 hover:border-amber-400 hover:bg-amber-50/40',
    dotClass: 'bg-[#D97706]',
  },
  {
    value: 'paid',
    label: 'Pagado',
    hint: 'Descuenta del saldo actual',
    buttonClass:
      'border-[#2563EB] bg-[#2563EB] text-white hover:bg-[#1D4ED8]',
    dotClass: 'bg-[#2563EB]',
  },
  {
    value: 'canceled_prev',
    label: 'Ya Cancelado',
    hint: 'Histórico · no descuenta saldo',
    buttonClass:
      'border-[#475569] bg-[#475569] text-white hover:bg-[#334155]',
    dotClass: 'bg-[#475569]',
  },
];

export function StatusPickerButton({
  status,
  onChange,
  ariaLabel,
}: StatusPickerButtonProps) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const current =
    STATUS_OPTIONS.find((opt) => opt.value === status) ?? STATUS_OPTIONS[0];

  const updatePosition = () => {
    const el = buttonRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuWidth = 212;
    const menuHeight = 148;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < menuHeight + 12 && rect.top > menuHeight;
    const top = openUpward ? rect.top - menuHeight - 6 : rect.bottom + 6;
    const idealLeft = rect.right - menuWidth;
    const left = Math.max(8, Math.min(idealLeft, window.innerWidth - menuWidth - 8));
    setMenuStyle({ top, left });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        buttonRef.current &&
        !buttonRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleScrollOrResize = () => setOpen(false);

    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open]);

  const renderIcon = (value: PaymentStatus, className: string) => {
    if (value === 'paid') return <Check className={className} aria-hidden="true" />;
    if (value === 'canceled_prev') return <History className={className} aria-hidden="true" />;
    return <Clock className={className} aria-hidden="true" />;
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel ? `${ariaLabel}: ${current.label}` : `Estado: ${current.label}`}
        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${current.buttonClass}`}
      >
        {renderIcon(status, 'h-3 w-3 shrink-0')}
        <span>{current.label}</span>
        <ChevronDown
          className={`h-3 w-3 shrink-0 opacity-75 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {open &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ top: menuStyle.top, left: menuStyle.left, width: 212 }}
            className="fixed z-[100] overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xl"
          >
            {STATUS_OPTIONS.map((opt) => {
              const isSelected = opt.value === status;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${opt.dotClass}`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-900">
                      <span>{opt.label}</span>
                      {isSelected && (
                        <Check className="h-3 w-3 shrink-0 text-teal-700" aria-hidden="true" />
                      )}
                    </span>
                    <span className="block text-[11px] leading-tight text-slate-500">
                      {opt.hint}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
