import React, { useEffect, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { IncomeEntry } from '../types';
import {
  formatAmountInitial,
  formatDateES,
  formatPEN,
  getTodayISO,
  parseAmount,
} from '../utils/finance';
import { AmountInput } from './AmountInput';

interface IncomeModalProps {
  isOpen: boolean;
  incomes: IncomeEntry[];
  totalIncomes: number;
  initialFocusAdd?: boolean;
  onClose: () => void;
  onAddIncome: (entry: Omit<IncomeEntry, 'id'>) => void;
  onEditIncome: (id: string, patch: Partial<Omit<IncomeEntry, 'id'>>) => void;
  onDeleteIncome: (id: string) => void;
}

export function IncomeModal({
  isOpen,
  incomes,
  totalIncomes,
  initialFocusAdd = false,
  onClose,
  onAddIncome,
  onEditIncome,
  onDeleteIncome,
}: IncomeModalProps) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editDesc, setEditDesc] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setFormError('');
    setEditingId(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseAmount(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setFormError('Ingresa un monto válido mayor a S/ 0.00.');
      return;
    }
    if (!date) {
      setFormError('Selecciona una fecha.');
      return;
    }
    onAddIncome({
      amount: parsed,
      date,
      description: description.trim() || 'Ingreso registrado',
    });
    setAmount('');
    setDescription('');
    setDate(getTodayISO());
    setFormError('');
  };

  const startEdit = (item: IncomeEntry) => {
    setEditingId(item.id);
    setEditAmount(formatAmountInitial(item.amount));
    setEditDate(item.date);
    setEditDesc(item.description);
  };

  const saveEdit = (id: string) => {
    const parsed = parseAmount(editAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    onEditIncome(id, {
      amount: parsed,
      date: editDate || getTodayISO(),
      description: editDesc.trim() || 'Ingreso registrado',
    });
    setEditingId(null);
  };

  const sortedIncomes = [...incomes].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="income-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="income-modal-title" className="font-display text-lg font-bold text-slate-900">
              Gestión de Ingresos
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Total acumulado:{' '}
              <span className="font-mono font-semibold text-teal-800 tabular-nums">
                {formatPEN(totalIncomes)}
              </span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              {incomes.length} {incomes.length === 1 ? 'registro' : 'registros'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar gestión de ingresos"
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Add Income Form */}
        <form onSubmit={handleSubmit} className="border-b border-slate-200 bg-slate-50/70 px-6 py-4">
          <p className="mb-3 text-xs font-semibold text-slate-700">Nuevo ingreso</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-3">
              <label htmlFor="income-amount" className="mb-1 block text-xs text-slate-600">
                Monto (S/)
              </label>
              <AmountInput
                id="income-amount"
                autoFocus={initialFocusAdd}
                placeholder="0.00"
                value={amount}
                onChange={(val) => {
                  setAmount(val);
                  setFormError('');
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
            <div className="sm:col-span-4">
              <label htmlFor="income-date" className="mb-1 block text-xs text-slate-600">
                Fecha
              </label>
              <input
                id="income-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
            <div className="sm:col-span-5">
              <label htmlFor="income-desc" className="mb-1 block text-xs text-slate-600">
                Descripción (opcional)
              </label>
              <input
                id="income-desc"
                type="text"
                placeholder="Ej. Sueldo, bono, transferencia"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>
          {formError && <p className="mt-2 text-xs text-rose-700">{formError}</p>}
          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Registrar Ingreso</span>
            </button>
          </div>
        </form>

        {/* Income List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {sortedIncomes.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-700">Aún no hay ingresos registrados</p>
              <p className="mt-1 text-xs text-slate-500">
                Agrega tu primer ingreso arriba para calcular tu saldo disponible.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-2 pr-3">Descripción</th>
                    <th className="py-2 px-3">Fecha</th>
                    <th className="py-2 px-3 text-right">Monto</th>
                    <th className="py-2 pl-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedIncomes.map((item) => {
                    const isEditing = editingId === item.id;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        {isEditing ? (
                          <>
                            <td className="py-2 pr-2">
                              <input
                                type="text"
                                value={editDesc}
                                onChange={(e) => setEditDesc(e.target.value)}
                                className="w-full rounded border border-teal-500 bg-white px-2 py-1 text-sm focus:outline-none"
                                aria-label="Editar descripción"
                              />
                            </td>
                            <td className="py-2 px-2">
                              <input
                                type="date"
                                value={editDate}
                                onChange={(e) => setEditDate(e.target.value)}
                                className="rounded border border-teal-500 bg-white px-2 py-1 font-mono text-xs focus:outline-none"
                                aria-label="Editar fecha"
                              />
                            </td>
                            <td className="py-2 px-2 text-right">
                              <AmountInput
                                value={editAmount}
                                onChange={setEditAmount}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') saveEdit(item.id);
                                  if (e.key === 'Escape') setEditingId(null);
                                }}
                                className="w-28 rounded border border-teal-500 bg-white px-2 py-1 text-right font-mono text-sm tabular-nums focus:outline-none"
                                aria-label="Editar monto"
                              />
                            </td>
                            <td className="py-2 pl-2 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => saveEdit(item.id)}
                                aria-label="Guardar cambio"
                                className="mr-1 rounded p-1.5 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                              >
                                <Check className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                aria-label="Cancelar edición"
                                className="rounded p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="py-2.5 pr-3 text-slate-800">{item.description}</td>
                            <td className="py-2.5 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                              {formatDateES(item.date)}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                              {formatPEN(item.amount)}
                            </td>
                            <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => startEdit(item)}
                                aria-label={`Editar ${item.description}`}
                                className="mr-1 rounded p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteIncome(item.id)}
                                aria-label={`Eliminar ${item.description}`}
                                className="rounded p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
