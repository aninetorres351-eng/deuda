import type { AppData, EntityColorKey, PaymentFrequency } from '../types';

export interface ColorPreset {
  key: EntityColorKey;
  label: string;
  headerBg: string;
  headerText: string;
  headerMuted: string;
  border: string;
  swatch: string;
  progressFill: string;
}

export const ENTITY_COLOR_PRESETS: Record<EntityColorKey, ColorPreset> = {
  blue: {
    key: 'blue',
    label: 'Azul claro',
    headerBg: 'bg-[#DFF0FF]',
    headerText: 'text-[#0F3A68]',
    headerMuted: 'text-[#1E4F87]/80',
    border: 'border-[#B8D9FA]',
    swatch: '#7CC0F8',
    progressFill: 'bg-[#2563EB]',
  },
  rose: {
    key: 'rose',
    label: 'Rosa',
    headerBg: 'bg-[#FCE4EC]',
    headerText: 'text-[#7A1E43]',
    headerMuted: 'text-[#8E2A52]/80',
    border: 'border-[#F5BDD0]',
    swatch: '#EC6D98',
    progressFill: 'bg-[#DB2777]',
  },
  amber: {
    key: 'amber',
    label: 'Naranja / Ámbar',
    headerBg: 'bg-[#FFEDD5]',
    headerText: 'text-[#7C2D12]',
    headerMuted: 'text-[#9A3412]/80',
    border: 'border-[#FCD2A4]',
    swatch: '#F59E0B',
    progressFill: 'bg-[#D97706]',
  },
  cyan: {
    key: 'cyan',
    label: 'Celeste',
    headerBg: 'bg-[#CFFAFE]',
    headerText: 'text-[#155E75]',
    headerMuted: 'text-[#0E7490]/80',
    border: 'border-[#9CECF5]',
    swatch: '#22B8CF',
    progressFill: 'bg-[#0891B2]',
  },
  emerald: {
    key: 'emerald',
    label: 'Verde',
    headerBg: 'bg-[#DCFCE7]',
    headerText: 'text-[#14532D]',
    headerMuted: 'text-[#166534]/80',
    border: 'border-[#A7F3C0]',
    swatch: '#22C55E',
    progressFill: 'bg-[#16A34A]',
  },
  indigo: {
    key: 'indigo',
    label: 'Lavanda',
    headerBg: 'bg-[#E0E7FF]',
    headerText: 'text-[#312E81]',
    headerMuted: 'text-[#3730A3]/80',
    border: 'border-[#C7D2FE]',
    swatch: '#6366F1',
    progressFill: 'bg-[#4F46E5]',
  },
  coral: {
    key: 'coral',
    label: 'Coral',
    headerBg: 'bg-[#FFE4E1]',
    headerText: 'text-[#7F1D1D]',
    headerMuted: 'text-[#991B1B]/80',
    border: 'border-[#FECACA]',
    swatch: '#EF4444',
    progressFill: 'bg-[#DC2626]',
  },
  slate: {
    key: 'slate',
    label: 'Grafito',
    headerBg: 'bg-[#E2E8F0]',
    headerText: 'text-[#0F172A]',
    headerMuted: 'text-[#334155]/80',
    border: 'border-[#CBD5E1]',
    swatch: '#64748B',
    progressFill: 'bg-[#475569]',
  },
};

export const COLOR_PRESET_LIST = Object.values(ENTITY_COLOR_PRESETS);

export function formatPEN(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(safe));
  return `${safe < 0 ? '-' : ''}S/ ${formatted}`;
}

export function formatDateES(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '—';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

const MONTHS_ES_SHORT = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

export function formatMonthShortES(yearMonth: string): string {
  if (!/^\d{4}-\d{2}$/.test(yearMonth)) return yearMonth;
  const [y, m] = yearMonth.split('-').map(Number);
  const name = MONTHS_ES_SHORT[m - 1] ?? String(m);
  return `${name} ${y}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatAmountInput(raw: string): string {
  // Keep only digits, dots, and commas
  const sanitized = raw.replace(/[^\d.,]/g, '');
  if (!sanitized) return '';

  // Remove commas (treated as thousands separators) and keep only the first decimal dot
  const withoutCommas = sanitized.replace(/,/g, '');
  const firstDotIndex = withoutCommas.indexOf('.');
  const hasDot = firstDotIndex !== -1;

  const rawInt = hasDot ? withoutCommas.slice(0, firstDotIndex) : withoutCommas;
  const rawDec = hasDot
    ? withoutCommas
        .slice(firstDotIndex + 1)
        .replace(/\./g, '')
        .slice(0, 2)
    : '';

  // Normalize leading zeros on integer part
  let normalizedInt = rawInt.replace(/^0+(?=\d)/, '');
  if (!normalizedInt && hasDot) {
    normalizedInt = '0';
  }

  const formattedInt = normalizedInt.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  if (hasDot) {
    return `${formattedInt}.${rawDec}`;
  }
  return formattedInt;
}

export function formatAmountInitial(amount: number): string {
  if (!Number.isFinite(amount)) return '';
  return formatAmountInput(amount.toFixed(2));
}

export function parseAmount(raw: string): number {
  const cleaned = raw.replace(/[^\d.,-]/g, '').replace(/,/g, '');
  if (!cleaned || cleaned === '.') return NaN;
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? roundCurrency(parsed) : NaN;
}

function addDaysUTC(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function addMonthsUTC(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const targetMonth = m - 1 + months;
  const targetYear = y + Math.floor(targetMonth / 12);
  const normalizedMonth = ((targetMonth % 12) + 12) % 12;
  const daysInTargetMonth = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(d, daysInTargetMonth);
  return new Date(Date.UTC(targetYear, normalizedMonth, clampedDay)).toISOString().slice(0, 10);
}

export function generateScheduleDates(
  firstDateISO: string,
  count: number,
  frequency: PaymentFrequency
): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(firstDateISO) || count <= 0) return [];
  const dates: string[] = [];
  for (let i = 0; i < count; i++) {
    if (i === 0) {
      dates.push(firstDateISO);
    } else if (frequency === 'monthly') {
      dates.push(addMonthsUTC(firstDateISO, i));
    } else {
      dates.push(addDaysUTC(firstDateISO, i * 15));
    }
  }
  return dates;
}

export function isValidAppData(data: unknown): data is AppData {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  if (!Array.isArray(obj.incomes) || !Array.isArray(obj.entities) || !Array.isArray(obj.personalDebts)) {
    return false;
  }

  const validIncomes = obj.incomes.every(
    (item) =>
      item &&
      typeof item === 'object' &&
      typeof (item as Record<string, unknown>).id === 'string' &&
      typeof (item as Record<string, unknown>).amount === 'number' &&
      Number.isFinite((item as Record<string, unknown>).amount) &&
      typeof (item as Record<string, unknown>).date === 'string'
  );

  const validEntities = obj.entities.every((entity) => {
    if (!entity || typeof entity !== 'object') return false;
    const e = entity as Record<string, unknown>;
    if (typeof e.id !== 'string' || typeof e.name !== 'string' || !Array.isArray(e.installments)) {
      return false;
    }
    return e.installments.every((inst) => {
      if (!inst || typeof inst !== 'object') return false;
      const i = inst as Record<string, unknown>;
      return (
        typeof i.id === 'string' &&
        typeof i.label === 'string' &&
        typeof i.amount === 'number' &&
        Number.isFinite(i.amount) &&
        typeof i.date === 'string' &&
        (i.status === 'paid' || i.status === 'pending' || i.status === 'canceled_prev')
      );
    });
  });

  const validPersonal = obj.personalDebts.every((debt) => {
    if (!debt || typeof debt !== 'object') return false;
    const d = debt as Record<string, unknown>;
    return (
      typeof d.id === 'string' &&
      typeof d.concept === 'string' &&
      typeof d.amount === 'number' &&
      Number.isFinite(d.amount) &&
      typeof d.date === 'string' &&
      (d.status === 'paid' || d.status === 'pending' || d.status === 'canceled_prev')
    );
  });

  return validIncomes && validEntities && validPersonal;
}
