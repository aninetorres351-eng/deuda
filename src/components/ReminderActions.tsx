import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, Mail, MessageCircle } from 'lucide-react';
import type { AlertSettings } from '../types';
import {
  buildGoogleCalendarUrl,
  buildMailtoUrl,
  buildWhatsAppUrl,
  type ReminderParams,
} from '../utils/alerts';

interface ReminderActionsProps {
  params: ReminderParams;
  alertSettings: AlertSettings;
  compact?: boolean;
}

export function ReminderActions({
  params,
  alertSettings,
  compact = false,
}: ReminderActionsProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const waUrl = buildWhatsAppUrl(alertSettings.whatsappPhone, params);
  const calUrl = buildGoogleCalendarUrl(alertSettings.email, params);
  const mailUrl = buildMailtoUrl(alertSettings.email, params);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuWidth = 228;
    const menuHeight = 104;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < menuHeight + 12 && rect.top > menuHeight;
    const top = openUpward ? rect.top - menuHeight - 6 : rect.bottom + 6;
    const idealLeft = rect.right - menuWidth;
    const left = Math.max(8, Math.min(idealLeft, window.innerWidth - menuWidth - 8));
    setMenuStyle({ top, left });
  };

  useLayoutEffect(() => {
    if (!menuOpen) return;
    updatePosition();
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const handleScrollOrResize = () => setMenuOpen(false);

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
  }, [menuOpen]);

  return (
    <div className="inline-flex items-center gap-1.5 shrink-0">
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={
          alertSettings.whatsappPhone
            ? `Enviar recordatorio por WhatsApp a ${alertSettings.whatsappPhone}`
            : 'Abrir WhatsApp con recordatorio prellenado (configura tu número en Configurar Alertas)'
        }
        aria-label={`Enviar recordatorio por WhatsApp de ${params.entityName} ${params.label}`}
        className={`inline-flex items-center gap-1 rounded-md border border-emerald-600 bg-emerald-600 font-medium text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0 ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
        }`}
      >
        <MessageCircle className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} aria-hidden="true" />
        <span>{compact ? 'WA' : 'WhatsApp'}</span>
      </a>

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        title="Programar en Google Calendar (3 días antes) o enviar por correo"
        aria-label={`Correo o calendario para ${params.entityName} ${params.label}`}
        className={`inline-flex items-center gap-1 rounded-md border border-blue-600 bg-blue-600 font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
        }`}
      >
        <Calendar className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} aria-hidden="true" />
        <span>{compact ? 'Correo' : 'Correo / Calendario'}</span>
      </button>

      {menuOpen &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ top: menuStyle.top, left: menuStyle.left, width: 228 }}
            className="fixed z-[100] overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xl"
          >
            <a
              href={calUrl}
              target="_blank"
              rel="noopener noreferrer"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-blue-50"
            >
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold text-slate-900">
                  Google Calendar
                </span>
                <span className="block text-[11px] leading-tight text-slate-500">
                  Evento 3 días antes del vencimiento
                </span>
              </span>
            </a>
            <a
              href={mailUrl}
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-slate-50"
            >
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold text-slate-900">
                  Enviar por Correo
                </span>
                <span className="block text-[11px] leading-tight text-slate-500">
                  {alertSettings.email ? alertSettings.email : 'Abrir tu app de correo (mailto)'}
                </span>
              </span>
            </a>
          </div>,
          document.body
        )}
    </div>
  );
}
