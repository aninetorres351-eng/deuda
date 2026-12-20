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
        {/* 1. Total Ingresos — Verde Esmeralda Vibrante (#10B981) */}
        <article className="flex flex-col justify-between rounded-xl border border-slate-200/90 border-t-4 border-t-[#10B981] bg-gradient-to-br from-white/85 to-slate-50/85 backdrop-blur-sm p-5 shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wide text-slate-600">
                Total Ingresos
              </p>
              <p className="mt-2 font-mono text-3xl font-extrabold tracking-tight text-[#059669] tabular-nums">
                {formatPEN(totalIncomes)}
              </p>
            </div>
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[#10B981]"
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
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:text-emerald-900 hover:underline hover:underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] rounded"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ver lista</span>
            </button>
          </div>
        </article>

        {/* 2. Total Pagado (Mes Actual) — Azul Zafiro (#2563EB) */}
        <article className="flex flex-col justify-between rounded-xl border border-slate-200/90 border-t-4 border-t-[#2563EB] bg-gradient-to-br from-white/85 to-slate-50/85 backdrop-blur-sm p-5 shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wide text-slate-600">
                Total Pagado (Mes Actual)
              </p>
              <p className="mt-2 font-mono text-3xl font-extrabold tracking-tight text-[#2563EB] tabular-nums">
                {formatPEN(totalPaid)}
              </p>
            </div>
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[#2563EB]"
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
              <span className="font-mono font-semibold text-[#2563EB] tabular-nums">
                {paidPct.toFixed(1)}%
              </span>
            </div>
            <div
              className="h-1.5 w-full overflow-hidden rounded-full bg-blue-100"
              role="progressbar"
              aria-valuenow={Math.round(paidPct)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Porcentaje del ingreso pagado en el mes actual"
            >
              <div
                className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                style={{ width: `${paidPct}%` }}
              />
            </div>
          </div>
        </article>

        {/* 3. Saldo Disponible — Negro Obsidiana (#0F172A) con cifras en Verde Neón suave (#34D399) */}
        <article
          className={`flex flex-col justify-between rounded-xl border bg-[#0F172A]/95 backdrop-blur-sm p-5 text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl ${
            isNegativeAvailable
              ? 'border-[#E11D48]/60 shadow-rose-950/25'
              : 'border-[#34D399]/35 shadow-slate-950/30'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wide text-slate-300">
                Saldo Disponible
              </p>
              <p
                className={`mt-2 font-mono text-3xl font-extrabold tracking-tight tabular-nums ${
                  isNegativeAvailable ? 'text-rose-400' : 'text-[#34D399]'
                }`}
              >
                {formatPEN(availableBalance)}
              </p>
            </div>
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                isNegativeAvailable
                  ? 'border-rose-400/40 bg-rose-500/20 text-rose-300'
                  : 'border-[#34D399]/40 bg-[#10B981]/20 text-[#34D399]'
              }`}
              aria-hidden="true"
            >
              <Wallet className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-700/80 pt-3 text-xs text-slate-300">
            <span>Ingresos menos pagado del mes</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                isNegativeAvailable ? 'text-rose-400' : 'text-[#34D399]'
              }`}
            >
              {totalIncomes > 0 ? `${Math.max(0, 100 - paidPct).toFixed(0)}%` : '0%'}
            </span>
          </div>
        </article>

        {/* 4. Deuda Pendiente Total — Ámbar Intenso (#D97706) y alerta Carmesí (#E11D48) */}
        <article className="flex flex-col justify-between rounded-xl border border-slate-200/90 border-t-4 border-t-[#D97706] bg-gradient-to-br from-white/85 to-slate-50/85 backdrop-blur-sm p-5 shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg">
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
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[#D97706]"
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
                  ? 'bg-rose-100 text-[#E11D48]'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              Proy. {formatPEN(projectedBalance)}
            </span>
          </div>
        </article>
      </div>

      {/* Slim real cash-flow allocation bar */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white/85 backdrop-blur-sm px-5 py-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs text-slate-600">
          <span className="font-semibold text-[#0F172A]">
            Distribución de tus ingresos actuales
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-[#2563EB]" aria-hidden="true" />
              Pagado {paidPct.toFixed(0)}%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-[#D97706]" aria-hidden="true" />
              Por pagar {pendingPct.toFixed(0)}%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-[#10B981]/40" aria-hidden="true" />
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
            className="h-full bg-[#2563EB] transition-all duration-300"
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
            <p className="text-[#E11D48] font-medium">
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
