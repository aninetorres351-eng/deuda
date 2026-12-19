import { Bell, FileSpreadsheet, Plus } from 'lucide-react';

interface HeaderProps {
  alertCount: number;
  onOpenAddIncome: () => void;
  onOpenAlertSettings: () => void;
  onExportExcel: () => void;
}

export function Header({
  alertCount,
  onOpenAddIncome,
  onOpenAlertSettings,
  onExportExcel,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0F172A] shadow-sm">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:flex-nowrap sm:gap-6 sm:px-6 lg:px-8">
        {/* Brand Title & Executive Subtitle */}
        <div className="min-w-0">
          <p className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            Cuentas Claras
          </p>
          <p className="hidden text-xs text-[#94A3B8] sm:block whitespace-nowrap">
            Gestión financiera personal en Soles (S/)
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExportExcel}
            aria-label="Descargar Informe Excel"
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-[#059669] px-3 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-[#047857] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">Descargar Informe Excel</span>
            <span className="md:hidden">Excel</span>
          </button>

          <button
            type="button"
            onClick={onOpenAlertSettings}
            aria-label="Configurar Alertas"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#1E293B] px-3 py-2 text-xs font-medium text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bell className="h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden="true" />
            <span className="hidden lg:inline">Configurar Alertas</span>
            {alertCount > 0 && (
              <span className="font-mono text-xs font-semibold text-amber-400 tabular-nums">
                ({alertCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAddIncome}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] shadow-xs transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Agregar Ingreso</span>
          </button>
        </div>
      </div>
    </header>
  );
}
