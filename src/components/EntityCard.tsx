import React, { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import type {
  AlertSettings,
  EntityDebt,
  Installment,
  PaymentStatus,
  StatusFilter,
} from '../types';
import { formatRelativeDue, getDaysUntil } from '../utils/alerts';
import {
  ENTITY_COLOR_PRESETS,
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

interface EntityCardProps {
  entity: EntityDebt;
  statusFilter: StatusFilter;
  searchQuery: string;
  alertSettings: AlertSettings;
  showEmptyState?: boolean;
  onSetInstallmentStatus: (
    entityId: string,
    installmentId: string,
    status: PaymentStatus
  ) => void;
  onEditInstallment: (
    entityId: string,
    installmentId: string,
    patch: Partial<Omit<Installment, 'id'>>
  ) => void;
  onAddInstallment: (entityId: string, entry: Omit<Installment, 'id'>) => void;
  onDeleteInstallment: (entityId: string, installmentId: string) => void;
  onEditEntity: (entity: EntityDebt) => void;
  onRequestDeleteEntity: (entity: EntityDebt) => void;
}

export function EntityCard({
  entity,
  statusFilter,
  searchQuery,
  alertSettings,
  showEmptyState = false,
  onSetInstallmentStatus,
  onEditInstallment,
  onAddInstallment,
  onDeleteInstallment,
  onEditEntity,
  onRequestDeleteEntity,
}: EntityCardProps) {
  const preset = ENTITY_COLOR_PRESETS[entity.color] || ENTITY_COLOR_PRESETS.blue;

  const [editingCell, setEditingCell] = useState<{
    id: string;
    field: 'amount' | 'date';
    value: string;
  } | null>(null);

  const [showAddRow, setShowAddRow] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newDate, setNewDate] = useState(getTodayISO());

  const totalAmount = roundCurrency(
    entity.installments.reduce((sum, i) => sum + i.amount, 0)
  );
  const pendingAmount = roundCurrency(
    entity.installments
      .filter((i) => i.status === 'pending')
      .reduce((sum, i) => sum + i.amount, 0)
  );
  const paidAmount = roundCurrency(
    entity.installments
      .filter((i) => i.status === 'paid')
      .reduce((sum, i) => sum + i.amount, 0)
  );
  const canceledAmount = roundCurrency(
    entity.installments
      .filter((i) => i.status === 'canceled_prev')
      .reduce((sum, i) => sum + i.amount, 0)
  );

  const paidCount = entity.installments.filter((i) => i.status === 'paid').length;
  const canceledCount = entity.installments.filter((i) => i.status === 'canceled_prev').length;
  const totalCount = entity.installments.length;
  const paidPct = totalAmount > 0 ? Math.min(100, (paidAmount / totalAmount) * 100) : 0;
  const canceledPct =
    totalAmount > 0 ? Math.min(100 - paidPct, (canceledAmount / totalAmount) * 100) : 0;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const entityMatchesQuery =
    !normalizedQuery || entity.name.toLowerCase().includes(normalizedQuery);

  const visibleInstallments = entity.installments.filter((inst) => {
    if (statusFilter !== 'all' && inst.status !== statusFilter) return false;
    if (!entityMatchesQuery) {
      const dateText = formatDateES(inst.date).toLowerCase();
      return (
        inst.label.toLowerCase().includes(normalizedQuery) ||
        dateText.includes(normalizedQuery) ||
        inst.amount.toFixed(2).includes(normalizedQuery)
      );
    }
    return true;
  });

  if (
    !showEmptyState &&
    visibleInstallments.length === 0 &&
    (statusFilter !== 'all' || !entityMatchesQuery)
  ) {
    return null;
  }

  const commitEdit = () => {
    if (!editingCell) return;
    const { id, field, value } = editingCell;
    if (field === 'amount') {
      const parsed = parseAmount(value);
      if (Number.isFinite(parsed) && parsed >= 0) {
        onEditInstallment(entity.id, id, { amount: parsed });
      }
    } else if (field === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      onEditInstallment(entity.id, id, { date: value });
    }
    setEditingCell(null);
  };

  const handleOpenAddRow = () => {
    const nextIdx = entity.installments.length + 1;
    const lastAmount =
      entity.installments[entity.installments.length - 1]?.amount ?? 0;
    setNewLabel(`${nextIdx}/${nextIdx}`);
    setNewAmount(lastAmount > 0 ? formatAmountInitial(lastAmount) : '');
    setNewDate(getTodayISO());
    setShowAddRow(true);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseAmount(newAmount);
    if (!Number.isFinite(parsed) || parsed <= 0 || !newDate) return;
    onAddInstallment(entity.id, {
      label: newLabel.trim() || `${entity.installments.length + 1}`,
      amount: parsed,
      date: newDate,
      status: 'pending',
    });
    setShowAddRow(false);
  };

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white/85 backdrop-blur-sm shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)]">
      {/* Colored Entity Header */}
      <header className={`${preset.headerBg} border-b ${preset.border} px-5 py-4`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3
              className={`font-display text-base font-bold tracking-tight truncate ${preset.headerText}`}
            >
              {entity.name}
            </h3>
            <p className={`mt-0.5 text-xs ${preset.headerMuted}`}>
              {paidCount + canceledCount}/{totalCount}{' '}
              {totalCount === 1 ? 'cuota cubierta' : 'cuotas cubiertas'}
              {canceledCount > 0 && (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  {canceledCount} ant.
                </>
              )}
              <span className="mx-1.5" aria-hidden="true">·</span>
              Total <span className="font-mono tabular-nums">{formatPEN(totalAmount)}</span>
            </p>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={handleOpenAddRow}
              title="Agregar cuota"
              aria-label={`Agregar cuota a ${entity.name}`}
              className={`rounded-lg p-1.5 transition-colors hover:bg-black/8 cursor-pointer ${preset.headerText}`}
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onEditEntity(entity)}
              title="Editar entidad y cuotas canceladas"
              aria-label={`Editar ${entity.name}`}
              className={`rounded-lg p-1.5 transition-colors hover:bg-black/8 cursor-pointer ${preset.headerText}`}
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onRequestDeleteEntity(entity)}
              title="Eliminar entidad"
              aria-label={`Eliminar ${entity.name}`}
              className={`rounded-lg p-1.5 transition-colors hover:bg-rose-600/15 hover:text-rose-800 cursor-pointer ${preset.headerText}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <span className={`text-xs font-medium ${preset.headerMuted}`}>
            Deuda pendiente
          </span>
          <span
            className={`font-mono text-xl font-semibold tracking-tight tabular-nums ${preset.headerText}`}
          >
            {formatPEN(pendingAmount)}
          </span>
        </div>
        <div
          className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-white/65"
          title={`Ya canceladas: ${formatPEN(canceledAmount)} · Pagadas (mes): ${formatPEN(paidAmount)}`}
        >
          <div
            className="h-full bg-slate-500 transition-all duration-300"
            style={{ width: `${canceledPct}%` }}
          />
          <div
            className={`h-full transition-all duration-300 ${preset.progressFill}`}
            style={{ width: `${paidPct}%` }}
          />
        </div>
      </header>

      {/* Optional Add Cuota Inline Form */}
      {showAddRow && (
        <form
          onSubmit={handleAddSubmit}
          className="border-b border-slate-200 bg-slate-50 px-4 py-3"
        >
          <div className="grid grid-cols-12 gap-2">
            <input
              type="text"
              placeholder="N° (ej. 9/9)"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              aria-label="Número de cuota"
              className="col-span-3 rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs focus:border-teal-600 focus:outline-none"
            />
            <AmountInput
              placeholder="Monto"
              value={newAmount}
              onChange={setNewAmount}
              aria-label="Monto de cuota"
              className="col-span-4 rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs tabular-nums focus:border-teal-600 focus:outline-none"
              autoFocus
            />
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              aria-label="Fecha de cuota"
              className="col-span-5 rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs focus:border-teal-600 focus:outline-none"
            />
          </div>
          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddRow(false)}
              className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/70 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-md bg-teal-700 px-3 py-1 text-xs font-medium text-white hover:bg-teal-800 cursor-pointer"
            >
              Agregar cuota
            </button>
          </div>
        </form>
      )}

      {/* Installments Table */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <th className="py-2.5 pl-4 pr-2 text-right">Monto</th>
              <th className="py-2.5 px-2">Fecha</th>
              <th className="py-2.5 px-2 text-center">N° Cuota</th>
              <th className="py-2.5 px-2 text-right">Recordatorio</th>
              <th className="py-2.5 pl-2 pr-4 text-right">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visibleInstallments.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500">
                  No hay cuotas que coincidan con el filtro o búsqueda actual.
                </td>
              </tr>
            )}
            {visibleInstallments.map((inst) => {
              const isPaid = inst.status === 'paid';
              const isCanceledPrev = inst.status === 'canceled_prev';
              const isEditingAmount =
                editingCell?.id === inst.id && editingCell.field === 'amount';
              const isEditingDate =
                editingCell?.id === inst.id && editingCell.field === 'date';

              const rowClass = isPaid
                ? 'bg-blue-50/85 hover:bg-blue-100/70'
                : isCanceledPrev
                  ? 'bg-slate-100/80 hover:bg-slate-200/60'
                  : 'hover:bg-slate-50';

              return (
                <tr key={inst.id} className={`group transition-colors duration-150 ${rowClass}`}>
                  {/* Monto */}
                  <td className="py-2 pl-4 pr-2 text-right whitespace-nowrap">
                    {isEditingAmount ? (
                      <AmountInput
                        value={editingCell.value}
                        autoFocus
                        onChange={(val) =>
                          setEditingCell({ ...editingCell, value: val })
                        }
                        onBlur={commitEdit}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit();
                          if (e.key === 'Escape') setEditingCell(null);
                        }}
                        aria-label={`Editar monto cuota ${inst.label}`}
                        className="w-24 rounded border border-teal-600 bg-white px-1.5 py-0.5 text-right font-mono text-xs font-medium text-slate-900 tabular-nums focus:outline-none"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingCell({
                            id: inst.id,
                            field: 'amount',
                            value: formatAmountInitial(inst.amount),
                          })
                        }
                        title="Haz clic para editar el monto"
                        className={`font-mono text-[13px] font-medium tabular-nums rounded px-1 py-0.5 transition-colors hover:bg-black/5 cursor-pointer ${
                          isPaid
                            ? 'text-[#1E3A8A] font-semibold'
                            : isCanceledPrev
                              ? 'text-slate-500 line-through decoration-slate-400'
                              : 'text-slate-900'
                        }`}
                      >
                        {formatPEN(inst.amount)}
                      </button>
                    )}
                  </td>

                  {/* Fecha */}
                  <td className="py-2 px-2 whitespace-nowrap">
                    {isEditingDate ? (
                      <input
                        type="date"
                        value={editingCell.value}
                        autoFocus
                        onChange={(e) =>
                          setEditingCell({ ...editingCell, value: e.target.value })
                        }
                        onBlur={commitEdit}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit();
                          if (e.key === 'Escape') setEditingCell(null);
                        }}
                        aria-label={`Editar fecha cuota ${inst.label}`}
                        className="rounded border border-teal-600 bg-white px-1 py-0.5 font-mono text-xs text-slate-900 focus:outline-none"
                      />
                    ) : (
                      <div className="flex flex-col items-start">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingCell({
                              id: inst.id,
                              field: 'date',
                              value: inst.date,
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
                          {formatDateES(inst.date)}
                        </button>
                        {!isPaid && !isCanceledPrev && (() => {
                          const d = getDaysUntil(inst.date);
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

                  {/* N° Cuota */}
                  <td
                    className={`py-2 px-2 text-center font-mono text-xs tabular-nums whitespace-nowrap ${
                      isPaid
                        ? 'text-[#2563EB] font-semibold'
                        : isCanceledPrev
                          ? 'text-slate-500 line-through decoration-slate-400'
                          : 'text-slate-600'
                    }`}
                  >
                    {inst.label}
                  </td>

                  {/* Recordatorio (solo pendientes) */}
                  <td className="py-2 px-2 text-right whitespace-nowrap">
                    {!isPaid && !isCanceledPrev ? (
                      <ReminderActions
                        compact
                        alertSettings={alertSettings}
                        params={{
                          entityName: entity.name,
                          label: inst.label,
                          amount: inst.amount,
                          date: inst.date,
                        }}
                      />
                    ) : (
                      <span className="text-[11px] text-slate-400">—</span>
                    )}
                  </td>

                  {/* Estado + Delete subtle action */}
                  <td className="py-2 pl-2 pr-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <StatusPickerButton
                        status={inst.status}
                        ariaLabel={`Estado cuota ${inst.label} de ${entity.name}`}
                        onChange={(next) =>
                          onSetInstallmentStatus(entity.id, inst.id, next)
                        }
                      />
                      {entity.installments.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteInstallment(entity.id, inst.id)}
                          aria-label={`Eliminar cuota ${inst.label} de ${entity.name}`}
                          title="Eliminar cuota"
                          className="rounded p-1 text-slate-400 opacity-70 transition-opacity hover:bg-rose-50 hover:text-rose-700 hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Subtle footer helper */}
      {entity.note && (
        <div className="border-t border-slate-100 bg-slate-50/40 px-4 py-2 text-[11px] text-slate-500">
          {entity.note}
        </div>
      )}
    </article>
  );
}
