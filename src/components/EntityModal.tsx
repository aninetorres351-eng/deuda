import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import type { EntityColorKey, EntityDebt, PaymentFrequency } from '../types';
import {
  COLOR_PRESET_LIST,
  formatDateES,
  formatPEN,
  generateScheduleDates,
  getTodayISO,
  parseAmount,
} from '../utils/finance';
import { AmountInput } from './AmountInput';

interface EntityModalProps {
  isOpen: boolean;
  editingEntity: EntityDebt | null;
  onClose: () => void;
  onCreateEntity: (payload: {
    name: string;
    color: EntityColorKey;
    amountPerInstallment: number;
    totalInstallments: number;
    initialCanceledCount: number;
    firstDate: string;
    frequency: PaymentFrequency;
    note?: string;
  }) => void;
  onUpdateEntityMeta: (
    id: string,
    patch: {
      name: string;
      color: EntityColorKey;
      note?: string;
      canceledPrevCount?: number;
    }
  ) => void;
}

function countLeadingCanceled(entity: EntityDebt): number {
  let c = 0;
  for (const inst of entity.installments) {
    if (inst.status === 'canceled_prev') c += 1;
    else break;
  }
  return c;
}

export function EntityModal({
  isOpen,
  editingEntity,
  onClose,
  onCreateEntity,
  onUpdateEntityMeta,
}: EntityModalProps) {
  const isEditing = Boolean(editingEntity);

  const [name, setName] = useState('');
  const [color, setColor] = useState<EntityColorKey>('blue');
  const [amount, setAmount] = useState('');
  const [count, setCount] = useState('3');
  const [initialCanceled, setInitialCanceled] = useState('0');
  const [initialLeadingSnapshot, setInitialLeadingSnapshot] = useState(0);
  const [firstDate, setFirstDate] = useState(getTodayISO());
  const [frequency, setFrequency] = useState<PaymentFrequency>('monthly');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingEntity) {
      const leading = countLeadingCanceled(editingEntity);
      setName(editingEntity.name);
      setColor(editingEntity.color);
      setNote(editingEntity.note || '');
      setInitialCanceled(String(leading));
      setInitialLeadingSnapshot(leading);
    } else {
      setName('');
      setColor('blue');
      setAmount('');
      setCount('3');
      setInitialCanceled('0');
      setInitialLeadingSnapshot(0);
      setFirstDate(getTodayISO());
      setFrequency('monthly');
      setNote('');
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, editingEntity, onClose]);

  const previewDates = useMemo(() => {
    const parsedCount = Math.min(36, Math.max(0, Number.parseInt(count, 10) || 0));
    if (isEditing || parsedCount === 0 || !firstDate) return [];
    return generateScheduleDates(firstDate, parsedCount, frequency);
  }, [isEditing, count, firstDate, frequency]);

  if (!isOpen) return null;

  const parsedAmount = parseAmount(amount);
  const parsedCount = isEditing
    ? editingEntity?.installments.length ?? 0
    : Number.parseInt(count, 10) || 0;
  const parsedCanceled = Math.max(
    0,
    Math.min(parsedCount, Number.parseInt(initialCanceled, 10) || 0)
  );
  const pendingPreviewCount = Math.max(0, parsedCount - parsedCanceled);
  const previewPendingTotal =
    Number.isFinite(parsedAmount) && pendingPreviewCount > 0
      ? parsedAmount * pendingPreviewCount
      : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Ingresa el nombre de la entidad.');
      return;
    }

    if (isEditing && editingEntity) {
      const changedCanceled = parsedCanceled !== initialLeadingSnapshot;
      onUpdateEntityMeta(editingEntity.id, {
        name: name.trim(),
        color,
        note: note.trim() || undefined,
        canceledPrevCount: changedCanceled ? parsedCanceled : undefined,
      });
      onClose();
      return;
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Ingresa un monto por cuota mayor a S/ 0.00.');
      return;
    }
    if (parsedCount < 1 || parsedCount > 60) {
      setError('El número de cuotas debe estar entre 1 y 60.');
      return;
    }
    if (!firstDate) {
      setError('Selecciona la fecha de la primera cuota.');
      return;
    }

    onCreateEntity({
      name: name.trim(),
      color,
      amountPerInstallment: parsedAmount,
      totalInstallments: parsedCount,
      initialCanceledCount: parsedCanceled,
      firstDate,
      frequency,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entity-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="entity-modal-title" className="font-display text-lg font-bold text-slate-900">
            {isEditing ? 'Editar Entidad' : 'Nueva Entidad de Deuda'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label htmlFor="entity-name" className="mb-1 block text-xs font-medium text-slate-700">
              Nombre de la entidad
            </label>
            <input
              id="entity-name"
              type="text"
              autoFocus
              placeholder="Ej. Apurata, Merite, Yape, Solventa, Banco"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <span className="mb-2 block text-xs font-medium text-slate-700">
              Color de encabezado
            </span>
            <div className="grid grid-cols-4 gap-2">
              {COLOR_PRESET_LIST.map((preset) => {
                const selected = color === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => setColor(preset.key)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-all cursor-pointer ${
                      selected
                        ? 'border-slate-900 bg-slate-50 font-semibold text-slate-900 ring-1 ring-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/10"
                      style={{ backgroundColor: preset.swatch }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{preset.label.split(' / ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {!isEditing && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="entity-amount"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Monto por cuota (S/)
                  </label>
                  <AmountInput
                    id="entity-amount"
                    placeholder="250.00"
                    value={amount}
                    onChange={(val) => {
                      setAmount(val);
                      setError('');
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="entity-count"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Número total de cuotas
                  </label>
                  <input
                    id="entity-count"
                    type="number"
                    min="1"
                    max="60"
                    value={count}
                    onChange={(e) => {
                      const nextCount = e.target.value;
                      setCount(nextCount);
                      const maxC = Number.parseInt(nextCount, 10) || 0;
                      if ((Number.parseInt(initialCanceled, 10) || 0) > maxC) {
                        setInitialCanceled(String(Math.max(0, maxC)));
                      }
                      setError('');
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="entity-first-date"
                    className="mb-1 block text-xs font-medium text-slate-700"
                  >
                    Fecha primera cuota
                  </label>
                  <input
                    id="entity-first-date"
                    type="date"
                    value={firstDate}
                    onChange={(e) => setFirstDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
                <div>
                  <span className="mb-1 block text-xs font-medium text-slate-700">
                    Frecuencia de pago
                  </span>
                  <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                    <button
                      type="button"
                      onClick={() => setFrequency('monthly')}
                      className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        frequency === 'monthly'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Mensual
                    </button>
                    <button
                      type="button"
                      onClick={() => setFrequency('biweekly')}
                      className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        frequency === 'biweekly'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Quincenal
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Initial Canceled (Historical) Installments */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <label
                  htmlFor="entity-canceled-count"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Cuotas iniciales ya canceladas (anteriores)
                </label>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Se marcan como <span className="font-medium text-slate-700">Ya Cancelado</span> y no descuentan del saldo disponible.
                </p>
              </div>
              <input
                id="entity-canceled-count"
                type="number"
                min="0"
                max={Math.max(0, parsedCount)}
                value={initialCanceled}
                onChange={(e) => {
                  const val = Math.max(
                    0,
                    Math.min(parsedCount, Number.parseInt(e.target.value, 10) || 0)
                  );
                  setInitialCanceled(e.target.value === '' ? '' : String(val));
                }}
                className="w-20 shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-center font-mono text-sm font-medium text-slate-900 tabular-nums focus:border-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-700/15"
              />
            </div>
            {parsedCount > 0 && parsedCanceled > 0 && (
              <p className="mt-2 text-[11px] font-medium text-slate-700">
                {parsedCanceled === 1
                  ? 'La cuota 1 se marcará como Ya Cancelado.'
                  : `Las cuotas 1 a ${parsedCanceled} se marcarán como Ya Cancelado.`}
              </p>
            )}
          </div>

          {!isEditing && previewDates.length > 0 && Number.isFinite(parsedAmount) && parsedAmount > 0 && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
              <div className="flex items-center justify-between gap-2 font-medium text-slate-800">
                <span>
                  Deuda pendiente inicial ({pendingPreviewCount} de {parsedCount})
                </span>
                <span className="font-mono tabular-nums">{formatPEN(previewPendingTotal)}</span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-slate-500">
                Fechas: {previewDates.slice(0, 4).map(formatDateES).join(' · ')}
                {previewDates.length > 4
                  ? ` · ... (${formatDateES(previewDates[previewDates.length - 1])})`
                  : ''}
              </p>
            </div>
          )}

          <div>
            <label htmlFor="entity-note" className="mb-1 block text-xs font-medium text-slate-700">
              Nota (opcional)
            </label>
            <input
              id="entity-note"
              type="text"
              placeholder="Ej. Pago por débito automático, recordatorio..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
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
              {isEditing ? 'Guardar Cambios' : 'Crear Entidad'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
