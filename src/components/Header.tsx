import { useState } from 'react';
import { Bell, FileSpreadsheet, LogOut, Plus } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderUser {
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

interface HeaderProps {
  user: HeaderUser;
  alertCount: number;
  onOpenAddIncome: () => void;
  onOpenAlertSettings: () => void;
  onExportExcel: () => void;
  onSignOut: () => void;
}

export function Header({
  user,
  alertCount,
  onOpenAddIncome,
  onOpenAlertSettings,
  onExportExcel,
  onSignOut,
}: HeaderProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const labelName = user.displayName || user.email?.split('@')[0] || 'Usuario';
  const initials = labelName
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() || '')
    .join('');

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-[#0F172A] shadow-sm">
      <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 lg:flex-nowrap lg:gap-6 lg:px-8">
        {/* Brand Title & Subtitle */}
        <div className="min-w-0">
          <p className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            Cuentas Claras
          </p>
          <p className="hidden text-xs text-[#94A3B8] sm:block whitespace-nowrap">
            Gestión financiera personal en Soles (S/)
          </p>
        </div>

        {/* Actions + User Profile */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <PWAInstallButton variant="header" />

          <button
            type="button"
            onClick={onExportExcel}
            aria-label="Descargar Informe Excel"
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-[#10B981] px-3 py-2 text-xs font-semibold text-[#0F172A] shadow-xs transition-colors hover:bg-[#34D399] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">Descargar Informe Excel</span>
            <span className="xl:hidden">Excel</span>
          </button>

          <button
            type="button"
            onClick={onOpenAlertSettings}
            aria-label="Configurar Alertas"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#1E293B] px-2.5 py-2 text-xs font-medium text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Bell className="h-3.5 w-3.5 shrink-0 text-slate-300" aria-hidden="true" />
            <span className="hidden xl:inline">Alertas</span>
            {alertCount > 0 && (
              <span className="font-mono text-xs font-semibold text-amber-400 tabular-nums">
                ({alertCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAddIncome}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] shadow-xs transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Agregar Ingreso</span>
            <span className="sm:hidden">Ingreso</span>
          </button>

          <span className="mx-0.5 hidden h-6 w-px bg-slate-700/80 md:block" aria-hidden="true" />

          {/* User Avatar, Name & Sign Out */}
          <div className="flex items-center gap-2">
            {user.photoURL && !imgFailed ? (
              <img
                src={user.photoURL}
                alt={labelName}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-8 w-8 shrink-0 rounded-full border border-slate-600 object-cover"
              />
            ) : (
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-400/40 bg-slate-800 text-xs font-bold text-[#34D399]"
                aria-hidden="true"
              >
                {initials || 'U'}
              </div>
            )}
            <span
              className="hidden max-w-[140px] truncate text-xs font-medium text-slate-200 md:inline"
              title={user.email || labelName}
            >
              {labelName}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-rose-500/50 hover:bg-rose-950/60 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">Cerrar sesión</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
