export type PaymentStatus = 'paid' | 'pending' | 'canceled_prev';

export type PaymentFrequency = 'monthly' | 'biweekly';

export type StatusFilter = 'all' | 'pending' | 'paid' | 'canceled_prev';

export type EntityColorKey =
  | 'blue'
  | 'rose'
  | 'amber'
  | 'cyan'
  | 'emerald'
  | 'indigo'
  | 'coral'
  | 'slate';

export interface IncomeEntry {
  id: string;
  amount: number;
  date: string; // YYYY-MM-DD
  description: string;
}

export interface Installment {
  id: string;
  label: string; // e.g. "1/8", "2/3"
  amount: number;
  date: string; // YYYY-MM-DD
  status: PaymentStatus;
}

export interface EntityDebt {
  id: string;
  name: string;
  color: EntityColorKey;
  installments: Installment[];
  note?: string;
}

export interface PersonalDebt {
  id: string;
  concept: string;
  amount: number;
  date: string; // YYYY-MM-DD
  status: PaymentStatus;
}

export interface AlertSettings {
  whatsappPhone: string; // e.g. "+51987654321"
  email: string;
}

export interface AppData {
  version: number;
  updatedAt: string;
  incomes: IncomeEntry[];
  entities: EntityDebt[];
  personalDebts: PersonalDebt[];
  alertSettings?: AlertSettings;
}

export interface UpcomingAlert {
  id: string;
  sourceType: 'entity' | 'personal';
  sourceId: string; // entityId or personalDebtId
  itemId: string; // installmentId or personalDebtId
  entityName: string; // entity name or "DEUDA PERSONAL"
  label: string; // cuota label (e.g. "2/8") or concept name
  amount: number;
  date: string; // YYYY-MM-DD
  daysUntil: number; // <0 overdue, 0 today, 1..3 upcoming
}

export type ActiveTab =
  | { type: 'dashboard' }
  | { type: 'personal' }
  | { type: 'entity'; entityId: string };
