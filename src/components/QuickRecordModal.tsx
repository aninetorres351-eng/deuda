import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Check,
  Mic,
  MicOff,
  X,
} from 'lucide-react';
import { getTodayISO, formatAmountInput, parseAmount } from '../utils/finance';
import { AmountInput } from './AmountInput';

type QuickType = 'income' | 'expense';

interface QuickRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveIncome: (entry: { amount: number; date: string; description: string }) => void;
  onSaveExpense: (entry: {
    concept: string;
    amount: number;
    date: string;
    status: 'pending' | 'paid';
  }) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function parseSpokenMovement(rawTranscript: string): {
  type: QuickType | null;
  amountText: string | null;
  description: string;
} {
  const text = rawTranscript.trim();
  const lower = text.toLowerCase();

  let type: QuickType | null = null;
  if (
    /\b(ingreso|ingresó|ingrese|recib[ií]|sueldo|cobro|cobr[eé]|dep[oó]sito|abono a favor)\b/i.test(
      lower
    )
  ) {
    type = 'income';
  } else if (
    /\b(gasto|gast[eé]|pag[oé]|pago|pagu[eé]|compr[eé]|compra|deuda|pr[eé]stamo|cuenta|servicio)\b/i.test(
      lower
    )
  ) {
    type = 'expense';
  }

  // Extract first monetary number (supports 1,250.50 or 250.50 or 250,50 or 250)
  const numMatch = text.match(/(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)/);
  let amountText: string | null = null;
  if (numMatch) {
    let rawNum = numMatch[1];
    // Handle decimal comma like "45,50" when there is no dot
    if (rawNum.includes(',') && !rawNum.includes('.')) {
      const parts = rawNum.split(',');
      if (parts.length === 2 && parts[1].length <= 2) {
        rawNum = `${parts[0]}.${parts[1]}`;
      } else {
        rawNum = rawNum.replace(/,/g, '');
      }
    }
    amountText = formatAmountInput(rawNum);
  }

  // Clean description by stripping filler keywords and currency words
  let description = text
    .replace(numMatch?.[0] ?? '', ' ')
    .replace(
      /\b(soles|sol|nuevo sol|nuevos soles|por|de|en|un|una|el|la|ingreso|gasto|gasté|pagué|pago|compré|recibí)\b/gi,
      ' '
    )
    .replace(/\s{2,}/g, ' ')
    .replace(/^[,.\-:\s]+|[,.\-:\s]+$/g, '')
    .trim();

  if (description) {
    description = description.charAt(0).toUpperCase() + description.slice(1);
  }

  return { type, amountText, description };
}

export function QuickRecordModal({
  isOpen,
  onClose,
  onSaveIncome,
  onSaveExpense,
}: QuickRecordModalProps) {
  const [type, setType] = useState<QuickType>('income');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [markAsPaid, setMarkAsPaid] = useState(true);
  const [error, setError] = useState('');

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [voiceMessage, setVoiceMessage] = useState('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const speechSupported = Boolean(getSpeechRecognitionCtor());

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore if already stopped
    }
    setIsListening(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopListening();
      return;
    }
    setAmount('');
    setDescription('');
    setDate(getTodayISO());
    setTranscript('');
    setVoiceMessage('');
    setError('');
    setMarkAsPaid(true);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopListening();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stopListening();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleVoice = () => {
    if (isListening) {
      stopListening();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceMessage(
        'Tu navegador no admite dictado por voz. Puedes escribir el movimiento manualmente.'
      );
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'es-PE';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognitionRef.current = recognition;

      setVoiceMessage('Escuchando... Di por ejemplo: "Ingreso 250 bono trabajo" o "Gasto 45 almuerzo".');
      setTranscript('');
      setError('');
      setIsListening(true);

      recognition.onresult = (event) => {
        let combined = '';
        let finalReached = false;
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalReached = true;
          }
        }
        setTranscript(combined.trim());

        if (finalReached) {
          const parsed = parseSpokenMovement(combined);
          if (parsed.type) setType(parsed.type);
          if (parsed.amountText) setAmount(parsed.amountText);
          if (parsed.description) setDescription(parsed.description);
          setVoiceMessage('Dictado aplicado. Revisa los datos y presiona Guardar Movimiento.');
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceMessage('Permiso de micrófono denegado. Habilítalo en tu navegador para dictar.');
        } else if (event.error === 'no-speech') {
          setVoiceMessage('No se detectó voz. Intenta presionar el micrófono nuevamente.');
        } else {
          setVoiceMessage('No se pudo completar el dictado. Puedes escribir los datos abajo.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceMessage('No se pudo iniciar el micrófono en este dispositivo.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    stopListening();

    const parsedAmount = parseAmount(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Ingresa un monto válido mayor a S/ 0.00.');
      return;
    }

    const cleanDesc =
      description.trim() || (type === 'income' ? 'Ingreso rápido' : 'Gasto rápido');

    if (type === 'income') {
      onSaveIncome({
        amount: parsedAmount,
        date: date || getTodayISO(),
        description: cleanDesc,
      });
    } else {
      onSaveExpense({
        concept: cleanDesc,
        amount: parsedAmount,
        date: date || getTodayISO(),
        status: markAsPaid ? 'paid' : 'pending',
      });
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-record-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          stopListening();
          onClose();
        }
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Obsidian Header */}
        <div className="flex items-center justify-between bg-[#0F172A] px-6 py-4 text-white">
          <div>
            <h2 id="quick-record-title" className="font-display text-base font-bold">
              Guardar Movimiento Rápido
            </h2>
            <p className="text-xs text-slate-400">
              Escribe o dicta por voz en español
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              stopListening();
              onClose();
            }}
            aria-label="Cerrar grabación rápida"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {/* Voice Capture Panel */}
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <button
              type="button"
              onClick={toggleVoice}
              aria-pressed={isListening}
              aria-label={isListening ? 'Detener dictado' : 'Iniciar dictado por voz'}
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                isListening
                  ? 'bg-[#E11D48] text-white ring-4 ring-rose-200 focus-visible:ring-rose-500'
                  : speechSupported
                    ? 'bg-[#0F172A] text-[#34D399] hover:bg-slate-800 focus-visible:ring-emerald-500'
                    : 'bg-slate-300 text-slate-500'
              }`}
            >
              {isListening ? (
                <MicOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Mic className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900">
                {isListening ? 'Grabando voz...' : 'Dictar por voz (es-PE)'}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                {transcript
                  ? `"${transcript}"`
                  : voiceMessage ||
                    'Pulsa el micrófono y di: "Ingreso 350 bono" o "Gasto 45.50 cena".'}
              </p>
            </div>
          </div>

          {/* Type Selector: Ingreso (#10B981) vs Gasto/Deuda (#2563EB / #D97706) */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setType('income')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                type === 'income'
                  ? 'border-[#10B981] bg-[#10B981] text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
              }`}
            >
              <ArrowUpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Ingreso</span>
            </button>

            <button
              type="button"
              onClick={() => setType('expense')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                type === 'expense'
                  ? 'border-[#D97706] bg-[#D97706] text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-amber-50 hover:text-amber-800'
              }`}
            >
              <ArrowDownCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Gasto / Deuda</span>
            </button>
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-12 gap-3">
            <div className="col-span-6">
              <label
                htmlFor="quick-amount"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Monto (S/)
              </label>
              <AmountInput
                id="quick-amount"
                placeholder="0.00"
                autoFocus
                value={amount}
                onChange={(val) => {
                  setAmount(val);
                  setError('');
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-base font-bold text-[#0F172A] tabular-nums focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
            </div>
            <div className="col-span-6">
              <label
                htmlFor="quick-date"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Fecha
              </label>
              <input
                id="quick-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-slate-900/15"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="quick-desc"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              {type === 'income' ? 'Descripción del ingreso' : 'Concepto del gasto o deuda'}
            </label>
            <input
              id="quick-desc"
              type="text"
              placeholder={
                type === 'income' ? 'Ej. Venta, sueldo, transferencia' : 'Ej. Almuerzo, taxi, préstamo'
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-slate-900/15"
            />
          </div>

          {/* Expense Status Choice */}
          {type === 'expense' && (
            <button
              type="button"
              onClick={() => setMarkAsPaid((prev) => !prev)}
              aria-pressed={markAsPaid}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                markAsPaid
                  ? 'border-[#2563EB] bg-blue-50 text-blue-900'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              <span>
                {markAsPaid
                  ? 'Registrar como Pagado (descuenta del saldo disponible)'
                  : 'Registrar como Pendiente (suma a deuda pendiente)'}
              </span>
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                  markAsPaid
                    ? 'border-[#2563EB] bg-[#2563EB] text-white'
                    : 'border-amber-500 bg-white'
                }`}
                aria-hidden="true"
              >
                {markAsPaid && <Check className="h-3 w-3" />}
              </span>
            </button>
          )}

          {error && <p className="text-xs font-medium text-[#E11D48]">{error}</p>}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => {
                stopListening();
                onClose();
              }}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer ${
                type === 'income'
                  ? 'bg-[#10B981] hover:bg-[#059669]'
                  : markAsPaid
                    ? 'bg-[#2563EB] hover:bg-[#1D4ED8]'
                    : 'bg-[#D97706] hover:bg-[#B45309]'
              }`}
            >
              Guardar Movimiento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
