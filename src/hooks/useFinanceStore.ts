import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import {
  createInitialSeed,
  HISTORICAL_CUTOFF_DATE,
  STORAGE_KEY,
} from '../data/seed';
import { db } from '../lib/firebase';
import type {
  AlertSettings,
  AppData,
  EntityColorKey,
  EntityDebt,
  IncomeEntry,
  Installment,
  PaymentFrequency,
  PaymentStatus,
  PersonalDebt,
} from '../types';
import {
  createId,
  generateScheduleDates,
  isValidAppData,
  roundCurrency,
} from '../utils/finance';

const MIGRATION_FLAG_KEY = 'cuentas_claras_migrated_prev_2026_12_19';
const CLOUD_DOC_ID = 'estado_principal';

export type SyncStatus = 'idle' | 'loading' | 'synced' | 'saving' | 'error';

function sanitizeForFirestore<T>(value: T): T {
  // Firestore rejects undefined field values inside objects/arrays
  return JSON.parse(JSON.stringify(value)) as T;
}

function convertPaidBeforeCutoff(
  source: AppData,
  cutoffISO: string
): { next: AppData; changedCount: number } {
  let changedCount = 0;

  const entities = source.entities.map((ent) => ({
    ...ent,
    installments: ent.installments.map((inst) => {
      if (inst.status === 'paid' && inst.date && inst.date < cutoffISO) {
        changedCount += 1;
        return { ...inst, status: 'canceled_prev' as PaymentStatus };
      }
      return inst;
    }),
  }));

  const personalDebts = source.personalDebts.map((debt) => {
    if (debt.status === 'paid' && debt.date && debt.date < cutoffISO) {
      changedCount += 1;
      return { ...debt, status: 'canceled_prev' as PaymentStatus };
    }
    return debt;
  });

  if (changedCount === 0) {
    return { next: source, changedCount: 0 };
  }

  return {
    next: {
      ...source,
      updatedAt: new Date().toISOString(),
      entities,
      personalDebts,
    },
    changedCount,
  };
}

function loadLocalFallback(): AppData {
  let loaded: AppData = createInitialSeed();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidAppData(parsed)) {
        loaded = parsed;
      }
    }
  } catch {
    // Fallback to initial seed if storage is unavailable or corrupted
  }

  try {
    if (!window.localStorage.getItem(MIGRATION_FLAG_KEY)) {
      const { next } = convertPaidBeforeCutoff(loaded, HISTORICAL_CUTOFF_DATE);
      window.localStorage.setItem(MIGRATION_FLAG_KEY, '1');
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    }
  } catch {
    // Ignore storage errors
  }

  return loaded;
}

export function useFinanceStore(uid: string | null) {
  const [data, setData] = useState<AppData>(loadLocalFallback);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(uid ? 'loading' : 'idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const seededUidRef = useRef<string | null>(null);

  // Persist local cache whenever data changes
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
  }, [data]);

  const persistToCloud = useCallback(
    async (targetUid: string, nextData: AppData) => {
      const docRef = doc(db, 'usuarios', targetUid, 'movimientos', CLOUD_DOC_ID);
      setSyncStatus('saving');
      setSyncError(null);
      try {
        await setDoc(docRef, sanitizeForFirestore(nextData));
        setSyncStatus('synced');
      } catch (err) {
        const code = (err as { code?: string })?.code;
        setSyncStatus('error');
        if (code === 'permission-denied') {
          setSyncError(
            'Sin permisos en Firestore para guardar en usuarios/{uid}/movimientos. Revisa tus reglas de seguridad en Firebase Console.'
          );
        } else {
          setSyncError('No se pudo sincronizar con la nube. Los cambios siguen guardados localmente.');
        }
      }
    },
    []
  );

  // Real-time Firestore listener on usuarios/{uid}/movimientos/estado_principal
  useEffect(() => {
    if (!uid) {
      setSyncStatus('idle');
      setSyncError(null);
      seededUidRef.current = null;
      return;
    }

    setSyncStatus('loading');
    setSyncError(null);
    const docRef = doc(db, 'usuarios', uid, 'movimientos', CLOUD_DOC_ID);

    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const remote = snapshot.data() as unknown;
          if (isValidAppData(remote)) {
            setData(remote);
          }
          setSyncStatus('synced');
          setSyncError(null);
        } else if (seededUidRef.current !== uid) {
          // First time this user connects: initialize Firestore with existing local data or seed
          seededUidRef.current = uid;
          const initial = {
            ...loadLocalFallback(),
            updatedAt: new Date().toISOString(),
          };
          setData(initial);
          void persistToCloud(uid, initial);
        }
      },
      (err) => {
        const code = (err as { code?: string })?.code;
        setSyncStatus('error');
        if (code === 'permission-denied') {
          setSyncError(
            'Permiso denegado al leer usuarios/{uid}/movimientos en Cloud Firestore. Asegúrate de permitir lectura/escritura al usuario autenticado en tus reglas de Firestore.'
          );
        } else {
          setSyncError(
            'Error de conexión con Cloud Firestore. Trabajando temporalmente con la copia local.'
          );
        }
      }
    );

    return () => unsubscribe();
  }, [uid, persistToCloud]);

  const update = useCallback(
    (updater: (prev: AppData) => AppData) => {
      setData((prev) => {
        const next: AppData = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };
        if (uid) {
          void persistToCloud(uid, next);
        }
        return next;
      });
    },
    [uid, persistToCloud]
  );

  // Income actions
  const addIncome = useCallback(
    (entry: Omit<IncomeEntry, 'id'>) => {
      update((prev) => ({
        ...prev,
        incomes: [
          ...prev.incomes,
          { ...entry, id: createId('inc'), amount: roundCurrency(entry.amount) },
        ],
      }));
    },
    [update]
  );

  const editIncome = useCallback(
    (id: string, patch: Partial<Omit<IncomeEntry, 'id'>>) => {
      update((prev) => ({
        ...prev,
        incomes: prev.incomes.map((item) =>
          item.id === id
            ? {
                ...item,
                ...patch,
                amount: patch.amount !== undefined ? roundCurrency(patch.amount) : item.amount,
              }
            : item
        ),
      }));
    },
    [update]
  );

  const deleteIncome = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        incomes: prev.incomes.filter((item) => item.id !== id),
      }));
    },
    [update]
  );

  // Entity actions
  const addEntity = useCallback(
    (payload: {
      name: string;
      color: EntityColorKey;
      amountPerInstallment: number;
      totalInstallments: number;
      initialCanceledCount: number;
      firstDate: string;
      frequency: PaymentFrequency;
      note?: string;
    }) => {
      const dates = generateScheduleDates(
        payload.firstDate,
        payload.totalInstallments,
        payload.frequency
      );
      const canceledLimit = Math.max(
        0,
        Math.min(payload.initialCanceledCount, payload.totalInstallments)
      );

      const installments: Installment[] = dates.map((date, idx) => ({
        id: createId('inst'),
        label: `${idx + 1}/${payload.totalInstallments}`,
        amount: roundCurrency(payload.amountPerInstallment),
        date,
        status: idx < canceledLimit ? 'canceled_prev' : 'pending',
      }));

      const newEntity: EntityDebt = {
        id: createId('ent'),
        name: payload.name.trim().toUpperCase(),
        color: payload.color,
        note: payload.note?.trim() || undefined,
        installments,
      };

      update((prev) => ({
        ...prev,
        entities: [...prev.entities, newEntity],
      }));
    },
    [update]
  );

  const editEntityMeta = useCallback(
    (
      id: string,
      patch: {
        name: string;
        color: EntityColorKey;
        note?: string;
        canceledPrevCount?: number;
      }
    ) => {
      update((prev) => ({
        ...prev,
        entities: prev.entities.map((ent) => {
          if (ent.id !== id) return ent;
          let nextInstallments = ent.installments;
          if (patch.canceledPrevCount !== undefined) {
            const limit = Math.max(
              0,
              Math.min(patch.canceledPrevCount, ent.installments.length)
            );
            nextInstallments = ent.installments.map((inst, idx) => {
              if (idx < limit) {
                return { ...inst, status: 'canceled_prev' as PaymentStatus };
              }
              if (inst.status === 'canceled_prev') {
                return { ...inst, status: 'pending' as PaymentStatus };
              }
              return inst;
            });
          }
          return {
            ...ent,
            name: patch.name.trim().toUpperCase(),
            color: patch.color,
            note: patch.note?.trim() || undefined,
            installments: nextInstallments,
          };
        }),
      }));
    },
    [update]
  );

  const deleteEntity = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        entities: prev.entities.filter((ent) => ent.id !== id),
      }));
    },
    [update]
  );

  const setInstallmentStatus = useCallback(
    (entityId: string, installmentId: string, status: PaymentStatus) => {
      update((prev) => ({
        ...prev,
        entities: prev.entities.map((ent) =>
          ent.id === entityId
            ? {
                ...ent,
                installments: ent.installments.map((inst) =>
                  inst.id === installmentId ? { ...inst, status } : inst
                ),
              }
            : ent
        ),
      }));
    },
    [update]
  );

  const editInstallment = useCallback(
    (
      entityId: string,
      installmentId: string,
      patch: Partial<Omit<Installment, 'id'>>
    ) => {
      update((prev) => ({
        ...prev,
        entities: prev.entities.map((ent) =>
          ent.id === entityId
            ? {
                ...ent,
                installments: ent.installments.map((inst) =>
                  inst.id === installmentId
                    ? {
                        ...inst,
                        ...patch,
                        amount:
                          patch.amount !== undefined ? roundCurrency(patch.amount) : inst.amount,
                      }
                    : inst
                ),
              }
            : ent
        ),
      }));
    },
    [update]
  );

  const addInstallment = useCallback(
    (entityId: string, entry: Omit<Installment, 'id'>) => {
      update((prev) => ({
        ...prev,
        entities: prev.entities.map((ent) =>
          ent.id === entityId
            ? {
                ...ent,
                installments: [
                  ...ent.installments,
                  { ...entry, id: createId('inst'), amount: roundCurrency(entry.amount) },
                ],
              }
            : ent
        ),
      }));
    },
    [update]
  );

  const deleteInstallment = useCallback(
    (entityId: string, installmentId: string) => {
      update((prev) => ({
        ...prev,
        entities: prev.entities.map((ent) =>
          ent.id === entityId
            ? {
                ...ent,
                installments: ent.installments.filter((inst) => inst.id !== installmentId),
              }
            : ent
        ),
      }));
    },
    [update]
  );

  // Personal debts actions
  const addPersonalDebt = useCallback(
    (entry: Omit<PersonalDebt, 'id'>) => {
      update((prev) => ({
        ...prev,
        personalDebts: [
          ...prev.personalDebts,
          { ...entry, id: createId('per'), amount: roundCurrency(entry.amount) },
        ],
      }));
    },
    [update]
  );

  const setPersonalDebtStatus = useCallback(
    (id: string, status: PaymentStatus) => {
      update((prev) => ({
        ...prev,
        personalDebts: prev.personalDebts.map((debt) =>
          debt.id === id ? { ...debt, status } : debt
        ),
      }));
    },
    [update]
  );

  const editPersonalDebt = useCallback(
    (id: string, patch: Partial<Omit<PersonalDebt, 'id'>>) => {
      update((prev) => ({
        ...prev,
        personalDebts: prev.personalDebts.map((debt) =>
          debt.id === id
            ? {
                ...debt,
                ...patch,
                amount: patch.amount !== undefined ? roundCurrency(patch.amount) : debt.amount,
              }
            : debt
        ),
      }));
    },
    [update]
  );

  const deletePersonalDebt = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        personalDebts: prev.personalDebts.filter((debt) => debt.id !== id),
      }));
    },
    [update]
  );

  const markPreviousPaidAsCanceled = useCallback(
    (cutoffISO: string = HISTORICAL_CUTOFF_DATE): number => {
      let changed = 0;
      setData((prev) => {
        const result = convertPaidBeforeCutoff(prev, cutoffISO);
        changed = result.changedCount;
        if (changed > 0 && uid) {
          void persistToCloud(uid, result.next);
        }
        return result.next;
      });
      return changed;
    },
    [uid, persistToCloud]
  );

  const updateAlertSettings = useCallback(
    (next: AlertSettings) => {
      update((prev) => ({
        ...prev,
        alertSettings: {
          whatsappPhone: next.whatsappPhone.trim(),
          email: next.email.trim(),
        },
      }));
    },
    [update]
  );

  // Backup / Restore
  const importBackup = useCallback(
    (nextData: AppData) => {
      const normalized: AppData = {
        ...nextData,
        version: nextData.version || 1,
        updatedAt: new Date().toISOString(),
      };
      setData(normalized);
      if (uid) {
        void persistToCloud(uid, normalized);
      }
    },
    [uid, persistToCloud]
  );

  const resetToInitial = useCallback(() => {
    const fresh = createInitialSeed();
    setData(fresh);
    if (uid) {
      void persistToCloud(uid, fresh);
    }
  }, [uid, persistToCloud]);

  // Computed KPI totals
  const summary = useMemo(() => {
    const totalIncomes = roundCurrency(
      data.incomes.reduce((acc, item) => acc + item.amount, 0)
    );

    let entitiesPaid = 0;
    let entitiesPending = 0;
    let entitiesCanceledPrev = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let canceledPrevCount = 0;

    for (const ent of data.entities) {
      for (const inst of ent.installments) {
        if (inst.status === 'paid') {
          entitiesPaid += inst.amount;
          paidCount += 1;
        } else if (inst.status === 'canceled_prev') {
          entitiesCanceledPrev += inst.amount;
          canceledPrevCount += 1;
        } else {
          entitiesPending += inst.amount;
          pendingCount += 1;
        }
      }
    }

    let personalPaid = 0;
    let personalPending = 0;
    let personalCanceledPrev = 0;
    for (const debt of data.personalDebts) {
      if (debt.status === 'paid') {
        personalPaid += debt.amount;
        paidCount += 1;
      } else if (debt.status === 'canceled_prev') {
        personalCanceledPrev += debt.amount;
        canceledPrevCount += 1;
      } else {
        personalPending += debt.amount;
        pendingCount += 1;
      }
    }

    const totalPaid = roundCurrency(entitiesPaid + personalPaid);
    const totalPending = roundCurrency(entitiesPending + personalPending);
    const totalCanceledPrev = roundCurrency(entitiesCanceledPrev + personalCanceledPrev);
    const availableBalance = roundCurrency(totalIncomes - totalPaid);
    const projectedBalance = roundCurrency(totalIncomes - totalPaid - totalPending);

    let eligiblePreviousPaidCount = 0;
    for (const ent of data.entities) {
      for (const inst of ent.installments) {
        if (inst.status === 'paid' && inst.date && inst.date < HISTORICAL_CUTOFF_DATE) {
          eligiblePreviousPaidCount += 1;
        }
      }
    }
    for (const debt of data.personalDebts) {
      if (debt.status === 'paid' && debt.date && debt.date < HISTORICAL_CUTOFF_DATE) {
        eligiblePreviousPaidCount += 1;
      }
    }

    return {
      totalIncomes,
      totalPaid,
      availableBalance,
      totalPending,
      totalCanceledPrev,
      entitiesPaid: roundCurrency(entitiesPaid),
      entitiesPending: roundCurrency(entitiesPending),
      entitiesCanceledPrev: roundCurrency(entitiesCanceledPrev),
      personalPaid: roundCurrency(personalPaid),
      personalPending: roundCurrency(personalPending),
      personalCanceledPrev: roundCurrency(personalCanceledPrev),
      paidCount,
      pendingCount,
      canceledPrevCount,
      eligiblePreviousPaidCount,
      projectedBalance,
    };
  }, [data]);

  return {
    data,
    summary,
    syncStatus,
    syncError,
    addIncome,
    editIncome,
    deleteIncome,
    addEntity,
    editEntityMeta,
    deleteEntity,
    setInstallmentStatus,
    editInstallment,
    addInstallment,
    deleteInstallment,
    addPersonalDebt,
    setPersonalDebtStatus,
    editPersonalDebt,
    deletePersonalDebt,
    markPreviousPaidAsCanceled,
    updateAlertSettings,
    importBackup,
    resetToInitial,
  };
}
