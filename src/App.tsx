import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  Download,
  History,
  Loader2,
  RotateCcw,
  Search,
  Upload,
} from 'lucide-react';
import { AlertSettingsModal } from './components/AlertSettingsModal';
import { ConfirmModal } from './components/ConfirmModal';
import { DashboardView } from './components/DashboardView';
import { EntityCard } from './components/EntityCard';
import { EntityModal } from './components/EntityModal';
import { Header } from './components/Header';
import { IncomeModal } from './components/IncomeModal';
import { LoginScreen } from './components/LoginScreen';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PersonalDebtSection } from './components/PersonalDebtSection';
import { QuickRecordFab } from './components/QuickRecordFab';
import { QuickRecordModal } from './components/QuickRecordModal';
import { TabBar } from './components/TabBar';
import { Toast, type ToastMessage } from './components/Toast';
import { HISTORICAL_CUTOFF_DATE } from './data/seed';
import { useFinanceStore } from './hooks/useFinanceStore';
import { auth } from './lib/firebase';
import type { ActiveTab, AlertSettings, EntityDebt, StatusFilter } from './types';
import { collectUpcomingAlerts } from './utils/alerts';
import { exportExecutiveExcelReport } from './utils/exportExcel';
import { formatDateES, getTodayISO, isValidAppData } from './utils/finance';

const EMPTY_ALERT_SETTINGS: AlertSettings = {
  whatsappPhone: '',
  email: '',
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const {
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
  } = useFinanceStore(user?.uid ?? null);

  const [activeTab, setActiveTab] = useState<ActiveTab>({ type: 'dashboard' });
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [incomeFocusAdd, setIncomeFocusAdd] = useState(false);

  const [entityModalOpen, setEntityModalOpen] = useState(false);
  const [editingEntity, setEditingEntity] = useState<EntityDebt | null>(null);

  const [alertSettingsOpen, setAlertSettingsOpen] = useState(false);
  const [quickRecordOpen, setQuickRecordOpen] = useState(false);

  const [pendingDeleteEntity, setPendingDeleteEntity] = useState<EntityDebt | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const alertSettings = data.alertSettings ?? EMPTY_ALERT_SETTINGS;

  const upcomingAlerts = useMemo(
    () => collectUpcomingAlerts(data, 3),
    [data]
  );

  // If the active entity tab no longer exists (e.g. after delete/import), return to Dashboard
  useEffect(() => {
    if (
      activeTab.type === 'entity' &&
      !data.entities.some((e) => e.id === activeTab.entityId)
    ) {
      setActiveTab({ type: 'dashboard' });
    }
  }, [activeTab, data.entities]);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), type, text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleExportBackup = () => {
    try {
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `respaldo-cuentas-${getTodayISO()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('success', 'Respaldo JSON exportado correctamente.');
    } catch {
      showToast('error', 'No se pudo exportar el respaldo.');
    }
  };

  const handleExportExcel = () => {
    try {
      exportExecutiveExcelReport(data);
      showToast('success', 'Informe Excel (.xlsx) descargado correctamente.');
    } catch {
      showToast('error', 'No se pudo generar el informe de Excel.');
    }
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed: unknown = JSON.parse(String(reader.result));
        if (!isValidAppData(parsed)) {
          showToast('error', 'El archivo no tiene un formato de respaldo válido.');
          return;
        }
        importBackup(parsed);
        showToast('success', 'Respaldo importado y guardado en este navegador.');
      } catch {
        showToast('error', 'No se pudo leer el archivo JSON seleccionado.');
      }
    };
    reader.onerror = () => {
      showToast('error', 'Error al cargar el archivo.');
    };
    reader.readAsText(file);
  };

  const openAddIncome = () => {
    setIncomeFocusAdd(true);
    setIncomeModalOpen(true);
  };

  const openIncomeList = () => {
    setIncomeFocusAdd(false);
    setIncomeModalOpen(true);
  };

  const openNewEntity = () => {
    setEditingEntity(null);
    setEntityModalOpen(true);
  };

  const openEditEntity = (entity: EntityDebt) => {
    setEditingEntity(entity);
    setEntityModalOpen(true);
  };

  const handleConfirmDeleteEntity = () => {
    if (!pendingDeleteEntity) return;
    const name = pendingDeleteEntity.name;
    deleteEntity(pendingDeleteEntity.id);
    setPendingDeleteEntity(null);
    setActiveTab({ type: 'dashboard' });
    showToast('success', `Entidad ${name} eliminada.`);
  };

  const handleConfirmReset = () => {
    resetToInitial();
    setConfirmResetOpen(false);
    setStatusFilter('all');
    setSearchQuery('');
    setActiveTab({ type: 'dashboard' });
    showToast('success', 'Se restablecieron los datos iniciales.');
  };

  const handleMarkPreviousCanceled = () => {
    const count = summary.eligiblePreviousPaidCount;
    if (count === 0) {
      showToast(
        'success',
        `No hay cuotas pagadas anteriores al ${formatDateES(HISTORICAL_CUTOFF_DATE)}.`
      );
      return;
    }
    markPreviousPaidAsCanceled(HISTORICAL_CUTOFF_DATE);
    showToast(
      'success',
      count === 1
        ? `1 cuota anterior al ${formatDateES(HISTORICAL_CUTOFF_DATE)} se marcó como Ya Cancelado.`
        : `${count} cuotas anteriores al ${formatDateES(HISTORICAL_CUTOFF_DATE)} se marcaron como Ya Cancelado.`
    );
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setStatusFilter('all');
    setSearchQuery('');
  };

  const selectedEntity =
    activeTab.type === 'entity'
      ? data.entities.find((ent) => ent.id === activeTab.entityId) ?? null
      : null;

  const renderFilterToolbar = (placeholder: string) => (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-slate-500">
        Haz clic en cualquier monto o fecha para editarlo directamente.
      </p>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[180px] flex-1 sm:flex-initial">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:w-52"
          />
        </div>

        <div
          className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-200/70 p-0.5"
          role="group"
          aria-label="Filtrar por estado de pago"
        >
          {(
            [
              { key: 'all', label: 'Todas' },
              { key: 'pending', label: 'Pendientes' },
              { key: 'paid', label: 'Pagadas' },
              { key: 'canceled_prev', label: 'Ya Canceladas' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setStatusFilter(opt.key)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === opt.key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setActiveTab({ type: 'dashboard' });
    } catch {
      showToast('error', 'No se pudo cerrar la sesión. Intenta nuevamente.');
    }
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-[#070B0E] via-[#0B1217] to-[#111C24] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-[#22D3EE]" aria-hidden="true" />
        <p className="mt-3 text-sm text-slate-300">Verificando sesión...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginScreen />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#F1F5F9] text-[#0F172A] flex flex-col">
      {/* Fixed centered LMTV badge watermark floating subtly over dashboard */}
      <div
        className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center overflow-hidden"
        aria-hidden="true"
      >
        <img
          src="/assets/aistudio/image_f89d94be_e8e4735f.jpg"
          alt=""
          className="h-[480px] w-[480px] max-h-[88vw] max-w-[88vw] select-none rounded-[24%] object-cover opacity-[0.16] mix-blend-multiply"
        />
      </div>

      <Header
        user={{
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
        }}
        alertCount={upcomingAlerts.length}
        onOpenAddIncome={openAddIncome}
        onOpenAlertSettings={() => setAlertSettingsOpen(true)}
        onExportExcel={handleExportExcel}
        onSignOut={() => {
          void handleSignOut();
        }}
      />

      <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-7 lg:px-8 space-y-5">
        {syncError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E11D48]" aria-hidden="true" />
            <span className="leading-relaxed">{syncError}</span>
          </div>
        )}

        {/* Top Utility Row */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-[26px]">
              Control de deudas e ingresos
            </h1>
            <p className="mt-0.5 text-xs text-[#475569]">
              Resumen ejecutivo en Soles peruanos (S/)
              <span className="mx-1.5" aria-hidden="true">·</span>
              {syncStatus === 'saving'
                ? 'Guardando en Cloud Firestore...'
                : syncStatus === 'loading'
                  ? 'Sincronizando con la nube...'
                  : syncStatus === 'error'
                    ? 'Guardado localmente (revisar reglas de Firestore)'
                    : 'Sincronizado en tiempo real en Cloud Firestore'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleMarkPreviousCanceled}
              title={`Cambiar cuotas "Pagado" anteriores al ${formatDateES(HISTORICAL_CUTOFF_DATE)} a "Ya Cancelado"`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#334155] bg-[#1E293B] px-3 py-1.5 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Marcar anteriores como Ya Canceladas
                {summary.eligiblePreviousPaidCount > 0
                  ? ` (${summary.eligiblePreviousPaidCount})`
                  : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Exportar Respaldo (JSON)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Importar Respaldo</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFileChange}
              className="sr-only"
              aria-label="Seleccionar archivo JSON de respaldo"
            />

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              title="Restablecer los montos y entidades iniciales"
              className="inline-flex items-center gap-1 rounded-lg border border-transparent px-2 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Restablecer</span>
            </button>
          </div>
        </div>

        {/* Horizontal Tab Navigation */}
        <TabBar
          activeTab={activeTab}
          entities={data.entities}
          personalDebts={data.personalDebts}
          onSelectTab={handleSelectTab}
          onNewEntity={openNewEntity}
        />

        {/* Active Tab View */}
        {activeTab.type === 'dashboard' && (
          <DashboardView
            entities={data.entities}
            personalDebts={data.personalDebts}
            incomeCount={data.incomes.length}
            summary={summary}
            upcomingAlerts={upcomingAlerts}
            alertSettings={alertSettings}
            onOpenIncomeManager={openIncomeList}
            onOpenAlertSettings={() => setAlertSettingsOpen(true)}
            onSelectTab={handleSelectTab}
          />
        )}

        {activeTab.type === 'entity' && selectedEntity && (
          <div className="space-y-4">
            {renderFilterToolbar('Buscar cuota, fecha o monto...')}
            <EntityCard
              entity={selectedEntity}
              statusFilter={statusFilter}
              searchQuery={searchQuery}
              alertSettings={alertSettings}
              showEmptyState
              onSetInstallmentStatus={setInstallmentStatus}
              onEditInstallment={editInstallment}
              onAddInstallment={addInstallment}
              onDeleteInstallment={deleteInstallment}
              onEditEntity={openEditEntity}
              onRequestDeleteEntity={setPendingDeleteEntity}
            />
          </div>
        )}

        {activeTab.type === 'personal' && (
          <div className="space-y-4">
            {renderFilterToolbar('Buscar concepto, fecha o monto...')}
            <PersonalDebtSection
              debts={data.personalDebts}
              statusFilter={statusFilter}
              searchQuery={searchQuery}
              alertSettings={alertSettings}
              onAddDebt={addPersonalDebt}
              onSetStatus={setPersonalDebtStatus}
              onEditDebt={editPersonalDebt}
              onDeleteDebt={deletePersonalDebt}
            />
          </div>
        )}
      </main>

      <footer className="relative z-10 border-t border-slate-200 bg-white/85 backdrop-blur-sm pb-20 pt-5 sm:pb-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>Cuentas Claras — Control personal en Soles (S/)</span>
          <span>Sincronizado con Cloud Firestore ({user.email})</span>
        </div>
      </footer>

      <QuickRecordFab onClick={() => setQuickRecordOpen(true)} />

      {/* Modals */}
      <IncomeModal
        isOpen={incomeModalOpen}
        incomes={data.incomes}
        totalIncomes={summary.totalIncomes}
        initialFocusAdd={incomeFocusAdd}
        onClose={() => setIncomeModalOpen(false)}
        onAddIncome={(entry) => {
          addIncome(entry);
          showToast('success', 'Ingreso agregado y saldo actualizado.');
        }}
        onEditIncome={(id, patch) => {
          editIncome(id, patch);
          showToast('success', 'Ingreso actualizado.');
        }}
        onDeleteIncome={(id) => {
          deleteIncome(id);
          showToast('success', 'Ingreso eliminado.');
        }}
      />

      <EntityModal
        isOpen={entityModalOpen}
        editingEntity={editingEntity}
        onClose={() => {
          setEntityModalOpen(false);
          setEditingEntity(null);
        }}
        onCreateEntity={(payload) => {
          addEntity(payload);
          showToast('success', `Entidad ${payload.name.toUpperCase()} creada.`);
        }}
        onUpdateEntityMeta={(id, patch) => {
          editEntityMeta(id, patch);
          showToast('success', 'Datos de la entidad actualizados.');
        }}
      />

      <AlertSettingsModal
        isOpen={alertSettingsOpen}
        settings={alertSettings}
        onClose={() => setAlertSettingsOpen(false)}
        onSave={(next) => {
          updateAlertSettings(next);
          showToast('success', 'Configuración de alertas guardada.');
        }}
      />

      <ConfirmModal
        isOpen={Boolean(pendingDeleteEntity)}
        title={`Eliminar ${pendingDeleteEntity?.name ?? ''}`}
        description="Se eliminarán todas las cuotas registradas dentro de esta entidad. Esta acción no se puede deshacer."
        confirmLabel="Eliminar entidad"
        variant="danger"
        onConfirm={handleConfirmDeleteEntity}
        onCancel={() => setPendingDeleteEntity(null)}
      />

      <ConfirmModal
        isOpen={confirmResetOpen}
        title="Restablecer datos iniciales"
        description="Se reemplazarán todos tus registros actuales por los ingresos, entidades y deudas personales de ejemplo. Si quieres conservar tus datos, exporta primero un respaldo JSON."
        confirmLabel="Restablecer"
        variant="danger"
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <QuickRecordModal
        isOpen={quickRecordOpen}
        onClose={() => setQuickRecordOpen(false)}
        onSaveIncome={(entry) => {
          addIncome(entry);
          showToast('success', 'Ingreso registrado y guardado correctamente.');
        }}
        onSaveExpense={(entry) => {
          addPersonalDebt(entry);
          showToast(
            'success',
            entry.status === 'paid'
              ? 'Pago registrado y descontado del saldo disponible.'
              : 'Gasto registrado como pendiente en Deuda Personal.'
          );
        }}
      />

      <OfflineIndicator />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
