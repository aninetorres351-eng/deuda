import type { AppData } from '../types';

export const STORAGE_KEY = 'cuentas_claras_pe_v1';
export const HISTORICAL_CUTOFF_DATE = '2026-12-19';

export function createInitialSeed(): AppData {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    incomes: [
      { id: 'inc_1', amount: 2980.0, date: '2026-11-01', description: 'Ingreso principal' },
      { id: 'inc_2', amount: 33.66, date: '2026-11-05', description: 'Saldo / abono' },
      { id: 'inc_3', amount: 20.61, date: '2026-11-08', description: 'Saldo / abono' },
      { id: 'inc_4', amount: 2391.64, date: '2026-11-15', description: 'Segundo ingreso' },
      { id: 'inc_5', amount: 310.53, date: '2026-11-20', description: 'Ingreso adicional' },
    ],
    entities: [
      {
        id: 'ent_apurata',
        name: 'APURATA',
        color: 'blue',
        note: 'Cronograma de 8 cuotas (quincenal)',
        installments: [
          { id: 'apu_1', label: '1/8', amount: 249.75, date: '2026-11-13', status: 'canceled_prev' },
          { id: 'apu_2', label: '2/8', amount: 249.75, date: '2026-11-30', status: 'pending' },
          { id: 'apu_3', label: '3/8', amount: 249.75, date: '2026-12-15', status: 'pending' },
          { id: 'apu_4', label: '4/8', amount: 249.75, date: '2026-12-30', status: 'pending' },
          { id: 'apu_5', label: '5/8', amount: 249.75, date: '2027-01-15', status: 'pending' },
          { id: 'apu_6', label: '6/8', amount: 249.75, date: '2027-01-30', status: 'pending' },
          { id: 'apu_7', label: '7/8', amount: 249.75, date: '2027-02-15', status: 'pending' },
          { id: 'apu_8', label: '8/8', amount: 249.75, date: '2027-02-28', status: 'pending' },
        ],
      },
      {
        id: 'ent_merite',
        name: 'MERITE',
        color: 'rose',
        note: '3 cuotas mensuales (cuota 3/3 ajustada al saldo)',
        installments: [
          { id: 'mer_1', label: '1/3', amount: 385.17, date: '2026-11-11', status: 'canceled_prev' },
          { id: 'mer_2', label: '2/3', amount: 385.17, date: '2026-12-11', status: 'pending' },
          { id: 'mer_3', label: '3/3', amount: 333.85, date: '2027-01-11', status: 'pending' },
        ],
      },
      {
        id: 'ent_yape',
        name: 'YAPE',
        color: 'amber',
        note: 'Cuotas 2/3 y 3/3 activas',
        installments: [
          { id: 'yap_2', label: '2/3', amount: 380.45, date: '2026-11-11', status: 'canceled_prev' },
          { id: 'yap_3', label: '3/3', amount: 380.45, date: '2026-12-11', status: 'pending' },
        ],
      },
      {
        id: 'ent_solventa',
        name: 'SOLVENTA',
        color: 'cyan',
        note: 'Pago único',
        installments: [
          { id: 'sol_1', label: '1/1', amount: 465.0, date: '2026-11-23', status: 'pending' },
        ],
      },
    ],
    personalDebts: [
      { id: 'per_1', concept: 'Ramiro', amount: 20.0, date: '2026-11-07', status: 'pending' },
      { id: 'per_2', concept: 'Yarleque', amount: 50.0, date: '2026-11-07', status: 'pending' },
      { id: 'per_3', concept: 'Pensión', amount: 1000.0, date: '2026-11-08', status: 'pending' },
      { id: 'per_4', concept: 'Cell Lu', amount: 52.9, date: '2026-11-09', status: 'pending' },
      { id: 'per_5', concept: 'Cell Luis', amount: 39.9, date: '2026-11-09', status: 'pending' },
    ],
  };
}
