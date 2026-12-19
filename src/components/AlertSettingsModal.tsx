import React, { useEffect, useState } from 'react';
import { Bell, Mail, MessageCircle, X } from 'lucide-react';
import type { AlertSettings } from '../types';

interface AlertSettingsModalProps {
  isOpen: boolean;
  settings: AlertSettings;
  onClose: () => void;
  onSave: (next: AlertSettings) => void;
}

export function AlertSettingsModal({
  isOpen,
  settings,
  onClose,
  onSave,
}: AlertSettingsModalProps) {
  const [whatsappPhone, setWhatsappPhone] = useState(settings.whatsappPhone);
  const [email, setEmail] = useState(settings.email);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setWhatsappPhone(settings.whatsappPhone);
    setEmail(settings.email);
    setError('');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, settings, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPhone = whatsappPhone.trim();
    const cleanedEmail = email.trim();

    if (cleanedPhone) {
      const digits = cleanedPhone.replace(/[^\d]/g, '');
      if (digits.length < 8) {
        setError('Ingresa un número de WhatsApp válido con código de país (ej. +51987654321).');
        return;
      }
    }

    if (cleanedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
      setError('Ingresa un correo electrónico válido.');
      return;
    }

    onSave({
      whatsappPhone: cleanedPhone,
      email: cleanedEmail,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="alert-settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <h2 id="alert-settings-title" className="font-display text-lg font-bold text-slate-900">
              Configurar Alertas
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración de alertas"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <p className="text-xs leading-relaxed text-slate-600">
            Estos datos se usan para prellenar tus recordatorios de vencimiento (3 días antes) por
            WhatsApp, Google Calendar y correo electrónico. Se guardan localmente en tu navegador.
          </p>

          <div>
            <label
              htmlFor="alert-whatsapp"
              className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              <span>Número de WhatsApp (con código de país)</span>
            </label>
            <input
              id="alert-whatsapp"
              type="tel"
              placeholder="+51987654321"
              value={whatsappPhone}
              onChange={(e) => {
                setWhatsappPhone(e.target.value);
                setError('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Para Perú usa <span className="font-mono">+51</span> seguido de tu número de 9 dígitos.
            </p>
          </div>

          <div>
            <label
              htmlFor="alert-email"
              className="mb-1 flex items-center gap-1.5 text-xs font-medium text-slate-700"
            >
              <Mail className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
              <span>Correo electrónico</span>
            </label>
            <input
              id="alert-email"
              type="email"
              placeholder="tu-correo@ejemplo.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Se añadirá al evento de Google Calendar y al enlace de correo.
            </p>
          </div>

          {error && <p className="text-xs font-medium text-rose-700">{error}</p>}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 cursor-pointer"
            >
              Guardar Alertas
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
