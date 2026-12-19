import { CalendarClock, CheckCircle2, Eye, TrendingUp, Wallet } from 'lucide-react';
import { formatPEN } from '../utils/finance';

interface KpiSummaryProps {
  totalIncomes: number;
  incomeCount: number;
  totalPaid: number;
  paidCount: number;
  availableBalance: number;
  totalPending: number;
  pendingCount: number;
  totalCanceledPrev: number;
  canceledPrevCount: number;
  projectedBalance: number;
  onOpenIncomeManager: () => void;
}

export function KpiSummary({
  totalIncomes,
  incomeCount,
  totalPaid,
  paidCount,
  availableBalance,
  totalPending,
  pendingCount,
  totalCanceledPrev,
  canceledPrevCount,
  projectedBalance,
  onOpenIncomeManager,
}: KpiSummaryProps) {
  const paidPct = totalIncomes > 0 ? Math.min(100, (totalPaid / totalIncomes) * 100) : 0;
  const pendingPct =
    totalIncomes > 0 ? Math.min(100 - paidPct, (totalPending / totalIncomes) * 100) : 0;
  const freePct = Math.max(0, 100 - paidPct - pendingPct);

  const isNegativeAvailable = availableBalance < 0;
  const isNegativeProjected = projectedBalance < 0;

  return (
    <section aria-label="Resumen financiero" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 items-stretch">
        {/* 1. Total Ingresos — Borde superior Azul Rey */}
        <article className="flex flex-col justify-between rounded-xl border border-slate-200/90 border-t-4 border-t-blue-700 bg-gradient-to-br from-white to-slate-50 p-5 shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wide text-slate-600">
                Total Ingresos
              </p>
              <p className="mt-2 font-mono text-3xl font-extrabold tracking-tight text-[#1E3A8A] tabular-nums">
                {formatPEN(totalIncomes)}
              </p>
            </div>
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700"
              aria-hidden="true"
            >
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-500">
              {incomeCount} {incomeCount === 1 ? 'registro activo' : 'registros activos'}
            </p>
            <button
              type="button"
              onClick={onOpenIncomeManager}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline hover:underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ver lista</span>
            </button>
          </div>
        </article>

        {/* 2. Total Pagado (Mes Actual) — Borde superior Verde Esmeralda + mini barra */}
        <article className="flex flex-col justify-between rounded-xl border border-slate-200/90 border-t-4 border-t-emerald-600 bg-gradient-to-br from-white to-slate-50 p-5 shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wide text-slate-600">
                Total Pagado (Mes Actual)
              </p>
              <p className="mt-2 font-mono text-3xl font-extrabold tracking-tight text-[#059669] tabular-nums">
                {formatPEN(totalPaid)}
              </p>
            </div>
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700"
              aria-hidden="true"
            >
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                {paidCount} {paidCount === 1 ? 'pago del mes' : 'pagos del mes'}
              </span>
              <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                {paidPct.toFixed(1)}%
              </span>
            </div>
            <div
              className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-100"
              role="progressbar"
              aria-valuenow={Math.round(paidPct)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Porcentaje del ingreso pagado en el mes actual"
            >
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${paidPct}%` }}
              />
            </div>
          </div>
        </article>

        {/* 3. Saldo Disponible — Tarjeta Hero Destacada (Degradado Oscuro Ejecutivo) */}
        <article
          className={`flex flex-col justify-between rounded-xl border p-5 text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl ${
            isNegativeAvailable
              ? 'border-rose-400/40 bg-gradient-to-br from-slate-900 via-rose-950 to-slate-900 shadow-rose-950/25'
              : 'border-emerald-500/40 bg-gradient-to-br from-slate-900 via-emerald-950 to-emerald-900 shadow-emerald-950/20'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p
                className={`text-xs font-semibold tracking-wide ${
                  isNegativeAvailable ? 'text-rose-200' : 'text-emerald-200'
                }`}
              >
                Saldo Disponible
              </p>
              <p className="mt-2 font-mono text-3xl font-extrabold tracking-tight text-white tabular-nums">
                {formatPEN(availableBalance)}
              </p>
            </div>
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                isNegativeAvailable
                  ? 'border-rose-400/35 bg-rose-500/20 text-rose-200'
                  : 'border-emerald-400/35 bg-emerald-500/20 text-emerald-300'
              }`}
              aria-hidden="true"
            >
              <Wallet className="h-5 w-5" />
            </div>
          </div>

          <div
            className={`mt-4 flex items-center justify-between gap-2 border-t pt-3 text-xs ${
              isNegativeAvailable
                ? 'border-rose-400/20 text-rose-100/85'
                : 'border-emerald-400/20 text-emerald-100/85'
            }`}
          >
            <span>Ingresos menos pagado del mes</span>
            <span className="font-mono font-semibold text-white tabular-nums">
              {totalIncomes > 0 ? `${Math.max(0, 100 - paidPct).toFixed(0)}%` : '0%'}
            </span>
          </div>
        </article>

        {/* 4. Deuda Pendiente Total — Borde superior Ámbar/Dorado + etiqueta de proyección */}
        <article className="flex flex-col justify-between rounded-xl border border-slate-200/90 border-t-4 border-t-amber-500 bg-gradient-to-br from-white to-slate-50 p-5 shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wide text-slate-600">
                Deuda Pendiente Total
              </p>
              <p className="mt-2 font-mono text-3xl font-extrabold tracking-tight text-[#D97706] tabular-nums">
                {formatPEN(totalPending)}
              </p>
            </div>
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700"
              aria-hidden="true"
            >
              <CalendarClock className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <p className="text-xs text-slate-500">
              {pendingCount} {pendingCount === 1 ? 'cuota por pagar' : 'cuotas por pagar'}
            </p>
            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap ${
                isNegativeProjected
                  ? 'bg-red-100 text-red-700'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              Proy. {formatPEN(projectedBalance)}
            </span>
          </div>
        </article>
      </div>

      {/* Slim real cash-flow allocation bar */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-slate-600">
          <span className="font-semibold text-[#0F172A]">
            Distribución de tus ingresos actuales
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-[#059669]" aria-hidden="true" />
              Pagado {paidPct.toFixed(0)}%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-[#D97706]" aria-hidden="true" />
              Por pagar {pendingPct.toFixed(0)}%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-slate-200" aria-hidden="true" />
              Libre {freePct.toFixed(0)}%
            </span>
          </div>
        </div>
        <div
          className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-slate-100"
          role="img"
          aria-label={`Pagado ${paidPct.toFixed(0)}%, Pendiente ${pendingPct.toFixed(0)}%, Libre ${freePct.toFixed(0)}%`}
        >
          <div
            className="h-full bg-[#059669] transition-all duration-300"
            style={{ width: `${paidPct}%` }}
          />
          <div
            className="h-full bg-[#D97706] transition-all duration-300"
            style={{ width: `${pendingPct}%` }}
          />
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          {canceledPrevCount > 0 ? (
            <p className="text-[#475569]">
              Histórico ya cancelado:{' '}
              <span className="font-mono font-semibold text-[#475569] tabular-nums">
                {formatPEN(totalCanceledPrev)}
              </span>{' '}
              ({canceledPrevCount} {canceledPrevCount === 1 ? 'cuota anterior' : 'cuotas anteriores'})
              <span className="mx-1.5" aria-hidden="true">·</span>
              No descuenta del saldo disponible
            </p>
          ) : (
            <span />
          )}
          {isNegativeProjected && (
            <p className="text-rose-700">
              La deuda pendiente supera tu saldo disponible por{' '}
              <span className="font-mono font-semibold tabular-nums">
                {formatPEN(Math.abs(projectedBalance))}
              </span>
              .
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
