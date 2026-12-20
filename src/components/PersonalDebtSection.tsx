import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { AlertSettings, PaymentStatus, PersonalDebt, StatusFilter } from '../types';
import { formatRelativeDue, getDaysUntil } from '../utils/alerts';
import {
  formatAmountInitial,
  formatDateES,
  formatPEN,
  getTodayISO,
  parseAmount,
  roundCurrency,
} from '../utils/finance';
import { AmountInput } from './AmountInput';
import { ReminderActions } from './ReminderActions';
import { StatusPickerButton } from './StatusPickerButton';

interface PersonalDebtSectionProps {
  debts: PersonalDebt[];
  statusFilter: StatusFilter;
  searchQuery: string;
  alertSettings: AlertSettings;
  onAddDebt: (entry: Omit<PersonalDebt, 'id'>) => void;
  onSetStatus: (id: string, status: PaymentStatus) => void;
  onEditDebt: (id: string, patch: Partial<Omit<PersonalDebt, 'id'>>) => void;
  onDeleteDebt: (id: string) => void;
}

export function PersonalDebtSection({
  debts,
  statusFilter,
  searchQuery,
  alertSettings,
  onAddDebt,
  onSetStatus,
  onEditDebt,
  onDeleteDebt,
}: PersonalDebtSectionProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [concept, setConcept] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [error, setError] = useState('');

  const [editingCell, setEditingCell] = useState<{
    id: string;
    field: 'concept' | 'amount' | 'date';
    value: string;
  } | null>(null);

  const totalAmount = roundCurrency(debts.reduce((acc, d) => acc + d.amount, 0));
  const pendingAmount = roundCurrency(
    debts.filter((d) => d.status === 'pending').reduce((acc, d) => acc + d.amount, 0)
  );
  const paidAmount = roundCurrency(
    debts.filter((d) => d.status === 'paid').reduce((acc, d) => acc + d.amount, 0)
  );
  const canceledAmount = roundCurrency(
    debts
      .filter((d) => d.status === 'canceled_prev')
      .reduce((acc, d) => acc + d.amount, 0)
  );
  const paidCount = debts.filter((d) => d.status === 'paid').length;
  const canceledCount = debts.filter((d) => d.status === 'canceled_prev').length;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleDebts = debts.filter((d) => {
    if (statusFilter !== 'all' && d.status !== statusFilter) return false;
    if (!normalizedQuery) return true;
    return (
      d.concept.toLowerCase().includes(normalizedQuery) ||
      formatDateES(d.date).toLowerCase().includes(normalizedQuery) ||
      d.amount.toFixed(2).includes(normalizedQuery)
    );
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!concept.trim()) {
      setError('Ingresa un concepto o nombre.');
      return;
    }
    const parsed = parseAmount(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Ingresa un monto mayor a S/ 0.00.');
      return;
    }
    onAddDebt({
      concept: concept.trim(),
      amount: parsed,
      date: date || getTodayISO(),
      status: 'pending',
    });
    setConcept('');
    setAmount('');
    setDate(getTodayISO());
    setError('');
    setShowAddForm(false);
  };

  const commitEdit = () => {
    if (!editingCell) return;
    const { id, field, value } = editingCell;
    if (field === 'concept' && value.trim()) {
      onEditDebt(id, { concept: value.trim() });
    } else if (field === 'amount') {
      const parsed = parseAmount(value);
      if (Number.isFinite(parsed) && parsed >= 0) {
        onEditDebt(id, { amount: parsed });
      }
    } else if (field === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      onEditDebt(id, { date: value });
    }
    setEditingCell(null);
  };

  return (
    <section id="personal" aria-labelledby="personal-debt-title" className="scroll-mt-20">
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white/85 backdrop-blur-sm shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)]">
        {/* Green Header */}
        <header className="flex flex-col gap-3 border-b border-[#A7F3C0] bg-[#DCFCE7] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="personal-debt-title"
              className="font-display text-base font-bold tracking-tight text-[#14532D]"
            >
              DEUDA PERSONAL
            </h2>
            <p className="mt-0.5 text-xs text-[#166534]/85">
              {paidCount}/{debts.length} pagadas (mes)
              {canceledCount > 0 && (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {canceledCount} ant. (<span className="font-mono tabular-nums">{formatPEN(canceledAmount)}</span>)
                </>
              )}
              <span className="mx-1.5" aria-hidden="true">·</span>
              Pagado <span className="font-mono tabular-nums">{formatPEN(paidAmount)}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              Pendiente{' '}
              <span className="font-mono font-semibold text-[#14532D] tabular-nums">
                {formatPEN(pendingAmount)}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowAddForm((prev) => !prev);
              setError('');
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#166534] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#14532D] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Agregar Deuda Personal</span>
          </button>
        </header>

        {/* Quick Inline Add Form */}
        {showAddForm && (
          <form
            onSubmit={handleSubmit}
            className="border-b border-slate-200 bg-slate-50 px-5 py-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label htmlFor="personal-concept" className="mb-1 block text-xs text-slate-600">
                  Concepto
                </label>
                <input
                  id="personal-concept"
                  type="text"
                  autoFocus
                  placeholder="Ej. Préstamo, servicio, familiar"
                  value={concept}
                  onChange={(e) => {
                    setConcept(e.target.value);
                    setError('');
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="personal-amount" className="mb-1 block text-xs text-slate-600">
                  Monto (S/)
                </label>
                <AmountInput
                  id="personal-amount"
                  placeholder="0.00"
                  value={amount}
                  onChange={(val) => {
                    setAmount(val);
                    setError('');
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                />
              </div>
              <div className="sm:col-span-4">
                <label htmlFor="personal-date" className="mb-1 block text-xs text-slate-600">
                  Fecha
                </label>
                <input
                  id="personal-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                />
              </div>
            </div>
            {error && <p className="mt-2 text-xs text-rose-700">{error}</p>}
            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#166534] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#14532D] cursor-pointer"
              >
                Guardar Registro
              </button>
            </div>
          </form>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          {visibleDebts.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                {debts.length === 0
                  ? 'Sin deudas personales registradas'
                  : 'No hay registros que coincidan con el filtro'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {debts.length === 0
                  ? 'Usa "+ Agregar Deuda Personal" para registrar un nuevo pago.'
                  : 'Prueba cambiando el filtro de estado o limpiando la búsqueda.'}
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pl-5 pr-3">Concepto</th>
                  <th className="py-2.5 px-3 text-right">Monto</th>
                  <th className="py-2.5 px-3">Fecha</th>
                  <th className="py-2.5 px-3 text-right">Recordatorio</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleDebts.map((debt) => {
                  const isPaid = debt.status === 'paid';
                  const isCanceledPrev = debt.status === 'canceled_prev';
                  const isEditingConcept =
                    editingCell?.id === debt.id && editingCell.field === 'concept';
                  const isEditingAmount =
                    editingCell?.id === debt.id && editingCell.field === 'amount';
                  const isEditingDate =
                    editingCell?.id === debt.id && editingCell.field === 'date';

                  const rowClass = isPaid
                    ? 'bg-blue-50/85 hover:bg-blue-100/70'
                    : isCanceledPrev
                      ? 'bg-slate-100/80 hover:bg-slate-200/60'
                      : 'hover:bg-slate-50';

                  return (
                    <tr
                      key={debt.id}
                      className={`group transition-colors duration-150 ${rowClass}`}
                    >
                      {/* Concepto */}
                      <td className="py-2.5 pl-5 pr-3">
                        {isEditingConcept ? (
                          <input
                            type="text"
                            autoFocus
                            value={editingCell.value}
                            onChange={(e) =>
                              setEditingCell({ ...editingCell, value: e.target.value })
                            }
                            onBlur={commitEdit}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitEdit();
                              if (e.key === 'Escape') setEditingCell(null);
                            }}
                            aria-label={`Editar concepto ${debt.concept}`}
                            className="w-full max-w-xs rounded border border-emerald-600 bg-white px-2 py-0.5 text-sm text-slate-900 focus:outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingCell({
                                id: debt.id,
                                field: 'concept',
                                value: debt.concept,
                              })
                            }
                            title="Haz clic para editar el concepto"
                            className={`text-left text-sm font-medium rounded px-1 py-0.5 transition-colors hover:bg-black/5 cursor-pointer ${
                              isPaid
                                ? 'text-[#1E3A8A] font-semibold'
                                : isCanceledPrev
                                  ? 'text-slate-500 line-through decoration-slate-400'
                                  : 'text-slate-900'
                            }`}
                          >
                            {debt.concept}
                          </button>
                        )}
                      </td>

                      {/* Monto */}
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        {isEditingAmount ? (
                          <AmountInput
                            autoFocus
                            value={editingCell.value}
                            onChange={(val) =>
                              setEditingCell({ ...editingCell, value: val })
                            }
                            onBlur={commitEdit}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitEdit();
                              if (e.key === 'Escape') setEditingCell(null);
                            }}
                            aria-label={`Editar monto ${debt.concept}`}
                            className="w-28 rounded border border-emerald-600 bg-white px-2 py-0.5 text-right font-mono text-sm tabular-nums focus:outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setEditingCell({
                                id: debt.id,
                                field: 'amount',
                                value: formatAmountInitial(debt.amount),
                              })
                            }
                            title="Haz clic para editar el monto"
                            className={`font-mono text-sm font-medium tabular-nums rounded px-1 py-0.5 transition-colors hover:bg-black/5 cursor-pointer ${
                              isPaid
                                ? 'text-[#1E3A8A] font-semibold'
                                : isCanceledPrev
                                  ? 'text-slate-500 line-through decoration-slate-400'
                                  : 'text-slate-900'
                            }`}
                          >
                            {formatPEN(debt.amount)}
                          </button>
                        )}
                      </td>

                      {/* Fecha */}
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {isEditingDate ? (
                          <input
                            type="date"
                            autoFocus
                            value={editingCell.value}
                            onChange={(e) =>
                              setEditingCell({ ...editingCell, value: e.target.value })
                            }
                            onBlur={commitEdit}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitEdit();
                              if (e.key === 'Escape') setEditingCell(null);
                            }}
                            aria-label={`Editar fecha ${debt.concept}`}
                            className="rounded border border-emerald-600 bg-white px-1.5 py-0.5 font-mono text-xs focus:outline-none"
                          />
                        ) : (
                          <div className="flex flex-col items-start">
                            <button
                              type="button"
                              onClick={() =>
                                setEditingCell({
                                  id: debt.id,
                                  field: 'date',
                                  value: debt.date,
                                })
                              }
                              title="Haz clic para editar la fecha"
                              className={`font-mono text-xs tabular-nums rounded px-1 py-0.5 transition-colors hover:bg-black/5 cursor-pointer ${
                                isPaid
                                  ? 'text-[#2563EB]'
                                  : isCanceledPrev
                                    ? 'text-slate-500 line-through decoration-slate-400'
                                    : 'text-slate-600'
                              }`}
                            >
                              {formatDateES(debt.date)}
                            </button>
                            {!isPaid && !isCanceledPrev && (() => {
                              const d = getDaysUntil(debt.date);
                              if (d > 3) return null;
                              return (
                                <span
                                  className={`px-1 text-[10px] font-semibold ${
                                    d < 0 ? 'text-[#E11D48]' : 'text-[#D97706]'
                                  }`}
                                >
                                  {formatRelativeDue(d)}
                                </span>
                              );
                            })()}
                          </div>
                        )}
                      </td>

                      {/* Recordatorio (solo pendientes) */}
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        {!isPaid && !isCanceledPrev ? (
                          <ReminderActions
                            compact
                            alertSettings={alertSettings}
                            params={{
                              entityName: 'DEUDA PERSONAL',
                              label: debt.concept,
                              amount: debt.amount,
                              date: debt.date,
                              isPersonal: true,
                            }}
                          />
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>

                      {/* Estado + Delete */}
                      <td className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <StatusPickerButton
                            status={debt.status}
                            ariaLabel={`Estado de ${debt.concept}`}
                            onChange={(next) => onSetStatus(debt.id, next)}
                          />
                          <button
                            type="button"
                            onClick={() => onDeleteDebt(debt.id)}
                            aria-label={`Eliminar ${debt.concept}`}
                            title="Eliminar registro"
                            className="rounded p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50/60 text-xs font-semibold text-slate-700">
                  <td className="py-2.5 pl-5 pr-3">Total Deuda Personal</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                    {formatPEN(totalAmount)}
                  </td>
                  <td
                    colSpan={3}
                    className="py-2.5 pl-3 pr-5 text-right font-mono tabular-nums text-emerald-800"
                  >
                    Pendiente: {formatPEN(pendingAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
