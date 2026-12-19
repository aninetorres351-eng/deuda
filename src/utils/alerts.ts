import type { AppData, UpcomingAlert } from '../types';
import { formatDateES, getTodayISO } from './finance';

export interface ReminderParams {
  entityName: string;
  label: string; // e.g. "2/8" or concept name
  amount: number;
  date: string; // YYYY-MM-DD
  isPersonal?: boolean;
}

function parseISOLocal(isoDate: string): Date | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toCompactICSDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function getDaysUntil(isoDate: string): number {
  const target = parseISOLocal(isoDate);
  if (!target) return 9999;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / 86_400_000);
}

export function formatRelativeDue(daysUntil: number): string {
  if (daysUntil < -1) return `Vencida hace ${Math.abs(daysUntil)} días`;
  if (daysUntil === -1) return 'Vencida ayer';
  if (daysUntil === 0) return 'Vence hoy';
  if (daysUntil === 1) return 'Vence mañana';
  return `En ${daysUntil} días`;
}

export function formatPlainPEN(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function buildReminderMessage(params: ReminderParams): string {
  const formattedAmount = formatPlainPEN(params.amount);
  const formattedDate = formatDateES(params.date);
  if (params.isPersonal) {
    return `Recordatorio Cuentas Claras: Tu pago pendiente "${params.label}" (${params.entityName}) por S/ ${formattedAmount} vence el ${formattedDate}.`;
  }
  return `Recordatorio Cuentas Claras: Tu cuota ${params.label} de ${params.entityName} por S/ ${formattedAmount} vence el ${formattedDate}.`;
}

export function buildWhatsAppUrl(phone: string, params: ReminderParams): string {
  const digits = phone.replace(/[^\d]/g, '');
  const message = encodeURIComponent(buildReminderMessage(params));
  if (digits.length >= 6) {
    return `https://wa.me/${digits}?text=${message}`;
  }
  return `https://wa.me/?text=${message}`;
}

export function buildGoogleCalendarUrl(email: string, params: ReminderParams): string {
  const dueDate = parseISOLocal(params.date) ?? parseISOLocal(getTodayISO())!;
  // Schedule reminder 3 days before due date; if that's already in the past, use today
  const reminderStart = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate() - 3);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const eventStart = reminderStart < today ? today : reminderStart;
  const eventEnd = new Date(eventStart.getFullYear(), eventStart.getMonth(), eventStart.getDate() + 1);

  const formattedAmount = formatPlainPEN(params.amount);
  const formattedDate = formatDateES(params.date);

  const title = params.isPersonal
    ? `Pago pendiente: ${params.label} (S/ ${formattedAmount})`
    : `Pago ${params.entityName} cuota ${params.label} (S/ ${formattedAmount})`;

  const details =
    `${buildReminderMessage(params)}\n\n` +
    `Fecha real de vencimiento: ${formattedDate}\n` +
    `Recordatorio programado 3 días antes desde Cuentas Claras.`;

  const searchParams = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${toCompactICSDate(eventStart)}/${toCompactICSDate(eventEnd)}`,
    details,
  });

  if (email.trim()) {
    searchParams.set('add', email.trim());
  }

  return `https://calendar.google.com/calendar/render?${searchParams.toString()}`;
}

export function buildMailtoUrl(email: string, params: ReminderParams): string {
  const formattedAmount = formatPlainPEN(params.amount);
  const formattedDate = formatDateES(params.date);
  const subject = params.isPersonal
    ? `Recordatorio de pago: ${params.label} — S/ ${formattedAmount}`
    : `Recordatorio ${params.entityName}: Cuota ${params.label} — S/ ${formattedAmount}`;

  const body =
    `${buildReminderMessage(params)}\n\n` +
    `Entidad: ${params.entityName}\n` +
    `Referencia: ${params.label}\n` +
    `Monto: S/ ${formattedAmount}\n` +
    `Fecha de vencimiento: ${formattedDate}`;

  const target = email.trim();
  return `mailto:${encodeURIComponent(target)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function collectUpcomingAlerts(
  data: AppData,
  maxDaysAhead = 3
): UpcomingAlert[] {
  const alerts: UpcomingAlert[] = [];

  for (const ent of data.entities) {
    for (const inst of ent.installments) {
      if (inst.status !== 'pending') continue;
      const daysUntil = getDaysUntil(inst.date);
      if (daysUntil <= maxDaysAhead) {
        alerts.push({
          id: `ent_${ent.id}_${inst.id}`,
          sourceType: 'entity',
          sourceId: ent.id,
          itemId: inst.id,
          entityName: ent.name,
          label: inst.label,
          amount: inst.amount,
          date: inst.date,
          daysUntil,
        });
      }
    }
  }

  for (const debt of data.personalDebts) {
    if (debt.status !== 'pending') continue;
    const daysUntil = getDaysUntil(debt.date);
    if (daysUntil <= maxDaysAhead) {
      alerts.push({
        id: `per_${debt.id}`,
        sourceType: 'personal',
        sourceId: debt.id,
        itemId: debt.id,
        entityName: 'DEUDA PERSONAL',
        label: debt.concept,
        amount: debt.amount,
        date: debt.date,
        daysUntil,
      });
    }
  }

  return alerts.sort((a, b) => a.date.localeCompare(b.date) || a.daysUntil - b.daysUntil);
}
