import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowRight, Bell } from 'lucide-react';
import type {
  ActiveTab,
  AlertSettings,
  EntityDebt,
  PersonalDebt,
  UpcomingAlert,
} from '../types';
import { formatRelativeDue } from '../utils/alerts';
import {
  ENTITY_COLOR_PRESETS,
  formatDateES,
  formatMonthShortES,
  formatPEN,
  roundCurrency,
} from '../utils/finance';
import { KpiSummary } from './KpiSummary';
import { ReminderActions } from './ReminderActions';

interface DashboardViewProps {
  entities: EntityDebt[];
  personalDebts: PersonalDebt[];
  incomeCount: number;
  summary: {
    totalIncomes: number;
    totalPaid: number;
    availableBalance: number;
    totalPending: number;
    totalCanceledPrev: number;
    paidCount: number;
    pendingCount: number;
    canceledPrevCount: number;
    projectedBalance: number;
  };
  upcomingAlerts: UpcomingAlert[];
  alertSettings: AlertSettings;
  onOpenIncomeManager: () => void;
  onOpenAlertSettings: () => void;
  onSelectTab: (tab: ActiveTab) => void;
}

interface PieSlice {
  name: string;
  value: number;
  color: string;
  tab: ActiveTab;
}

interface MonthDatum {
  monthKey: string;
  label: string;
  pendingTotal: number;
  count: number;
}

interface BalanceRow {
  id: string;
  name: string;
  swatch: string;
  totalOriginal: number;
  canceledPrev: number;
  paidCurrent: number;
  pending: number;
  nextDueDate: string | null;
  tab: ActiveTab;
}

export function DashboardView({
  entities,
  personalDebts,
  incomeCount,
  summary,
  upcomingAlerts,
  alertSettings,
  onOpenIncomeManager,
  onOpenAlertSettings,
  onSelectTab,
}: DashboardViewProps) {
  const pieData = useMemo<PieSlice[]>(() => {
    const slices: PieSlice[] = [];
    for (const ent of entities) {
      const pending = roundCurrency(
        ent.installments
          .filter((i) => i.status === 'pending')
          .reduce((sum, i) => sum + i.amount, 0)
      );
      if (pending > 0) {
        const preset = ENTITY_COLOR_PRESETS[ent.color] || ENTITY_COLOR_PRESETS.blue;
        slices.push({
          name: ent.name,
          value: pending,
          color: preset.swatch,
          tab: { type: 'entity', entityId: ent.id },
        });
      }
    }
    const personalPending = roundCurrency(
      personalDebts
        .filter((d) => d.status === 'pending')
        .reduce((sum, d) => sum + d.amount, 0)
    );
    if (personalPending > 0) {
      slices.push({
        name: 'Deuda Personal',
        value: personalPending,
        color: '#16A34A',
        tab: { type: 'personal' },
      });
    }
    return slices.sort((a, b) => b.value - a.value);
  }, [entities, personalDebts]);

  const monthlyData = useMemo<MonthDatum[]>(() => {
    const map = new Map<string, { total: number; count: number }>();

    const add = (isoDate: string, amount: number) => {
      const key = /^\d{4}-\d{2}/.test(isoDate) ? isoDate.slice(0, 7) : 'Sin fecha';
      const prev = map.get(key) ?? { total: 0, count: 0 };
      map.set(key, { total: prev.total + amount, count: prev.count + 1 });
    };

    for (const ent of entities) {
      for (const inst of ent.installments) {
        if (inst.status === 'pending') {
          add(inst.date, inst.amount);
        }
      }
    }
    for (const debt of personalDebts) {
      if (debt.status === 'pending') {
        add(debt.date, debt.amount);
      }
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([monthKey, val]) => ({
        monthKey,
        label: monthKey === 'Sin fecha' ? monthKey : formatMonthShortES(monthKey),
        pendingTotal: roundCurrency(val.total),
        count: val.count,
      }));
  }, [entities, personalDebts]);

  const maxMonthValue = useMemo(() => {
    const highestBar = monthlyData.reduce((m, d) => Math.max(m, d.pendingTotal), 0);
    return Math.max(highestBar, summary.availableBalance > 0 ? summary.availableBalance : 0, 100);
  }, [monthlyData, summary.availableBalance]);

  const balanceRows = useMemo<BalanceRow[]>(() => {
    const rows: BalanceRow[] = entities.map((ent) => {
      const totalOriginal = roundCurrency(
        ent.installments.reduce((s, i) => s + i.amount, 0)
      );
      const canceledPrev = roundCurrency(
        ent.installments
          .filter((i) => i.status === 'canceled_prev')
          .reduce((s, i) => s + i.amount, 0)
      );
      const paidCurrent = roundCurrency(
        ent.installments
          .filter((i) => i.status === 'paid')
          .reduce((s, i) => s + i.amount, 0)
      );
      const pending = roundCurrency(
        ent.installments
          .filter((i) => i.status === 'pending')
          .reduce((s, i) => s + i.amount, 0)
      );
      const nextDueDate =
        ent.installments
          .filter((i) => i.status === 'pending')
          .map((i) => i.date)
          .sort((a, b) => a.localeCompare(b))[0] ?? null;

      const preset = ENTITY_COLOR_PRESETS[ent.color] || ENTITY_COLOR_PRESETS.blue;
      return {
        id: ent.id,
        name: ent.name,
        swatch: preset.swatch,
        totalOriginal,
        canceledPrev,
        paidCurrent,
        pending,
        nextDueDate,
        tab: { type: 'entity', entityId: ent.id },
      };
    });

    if (personalDebts.length > 0) {
      const totalOriginal = roundCurrency(
        personalDebts.reduce((s, d) => s + d.amount, 0)
      );
      const canceledPrev = roundCurrency(
        personalDebts
          .filter((d) => d.status === 'canceled_prev')
          .reduce((s, d) => s + d.amount, 0)
      );
      const paidCurrent = roundCurrency(
        personalDebts
          .filter((d) => d.status === 'paid')
          .reduce((s, d) => s + d.amount, 0)
      );
      const pending = roundCurrency(
        personalDebts
          .filter((d) => d.status === 'pending')
          .reduce((s, d) => s + d.amount, 0)
      );
      const nextDueDate =
        personalDebts
          .filter((d) => d.status === 'pending')
          .map((d) => d.date)
          .sort((a, b) => a.localeCompare(b))[0] ?? null;

      rows.push({
        id: 'personal',
        name: 'DEUDA PERSONAL',
        swatch: '#16A34A',
        totalOriginal,
        canceledPrev,
        paidCurrent,
        pending,
        nextDueDate,
        tab: { type: 'personal' },
      });
    }

    return rows;
  }, [entities, personalDebts]);

  const balanceTotals = useMemo(
    () =>
      balanceRows.reduce(
        (acc, r) => ({
          totalOriginal: roundCurrency(acc.totalOriginal + r.totalOriginal),
          canceledPrev: roundCurrency(acc.canceledPrev + r.canceledPrev),
          paidCurrent: roundCurrency(acc.paidCurrent + r.paidCurrent),
          pending: roundCurrency(acc.pending + r.pending),
        }),
        { totalOriginal: 0, canceledPrev: 0, paidCurrent: 0, pending: 0 }
      ),
    [balanceRows]
  );

  const alertsTotal = roundCurrency(
    upcomingAlerts.reduce((acc, a) => acc + a.amount, 0)
  );
  const missingAlertConfig =
    !alertSettings.whatsappPhone.trim() && !alertSettings.email.trim();

  return (
    <div className="space-y-6">
      {/* Alerts Panel (<= 3 days or overdue) */}
      {upcomingAlerts.length > 0 && (
        <section
          aria-labelledby="upcoming-alerts-title"
          className="overflow-hidden rounded-xl border border-amber-300 bg-amber-50/80 backdrop-blur-sm shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
        >
          <div className="flex flex-col gap-2 border-b border-amber-200/80 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 sm:items-center">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 sm:mt-0"
                aria-hidden="true"
              />
              <div>
                <h2
                  id="upcoming-alerts-title"
                  className="font-display text-sm font-bold text-amber-950"
                >
                  Próximos Vencimientos (3 días)
                </h2>
                <p className="text-xs text-amber-900/80">
                  {upcomingAlerts.length}{' '}
                  {upcomingAlerts.length === 1 ? 'cuota requiere atención' : 'cuotas requieren atención'}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  Total{' '}
                  <span className="font-mono font-semibold text-amber-950 tabular-nums">
                    {formatPEN(alertsTotal)}
                  </span>
                </p>
              </div>
            </div>

            {missingAlertConfig && (
              <button
                type="button"
                onClick={onOpenAlertSettings}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100/70 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Configurar tu WhatsApp / Correo</span>
              </button>
            )}
          </div>

          <ul className="divide-y divide-amber-200/60">
            {upcomingAlerts.map((alert) => {
              const isOverdue = alert.daysUntil < 0;
              return (
                <li
                  key={alert.id}
                  className="flex flex-col gap-3 px-5 py-3 transition-colors hover:bg-amber-100/40 md:flex-row md:items-center md:justify-between"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSelectTab(
                          alert.sourceType === 'personal'
                            ? { type: 'personal' }
                            : { type: 'entity', entityId: alert.sourceId }
                        )
                      }
                      className="text-sm font-semibold text-slate-900 hover:text-teal-800 hover:underline cursor-pointer"
                    >
                      {alert.entityName}
                    </button>
                    <span className="text-xs text-slate-700">
                      {alert.sourceType === 'personal' ? alert.label : `Cuota ${alert.label}`}
                    </span>
                    <span className="font-mono text-xs text-slate-700 tabular-nums">
                      {formatDateES(alert.date)}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        isOverdue ? 'text-[#E11D48]' : 'text-[#D97706]'
                      }`}
                    >
                      {formatRelativeDue(alert.daysUntil)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {formatPEN(alert.amount)}
                    </span>
                    <ReminderActions
                      alertSettings={alertSettings}
                      params={{
                        entityName: alert.entityName,
                        label: alert.label,
                        amount: alert.amount,
                        date: alert.date,
                        isPersonal: alert.sourceType === 'personal',
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* KPIs */}
      <KpiSummary
        totalIncomes={summary.totalIncomes}
        incomeCount={incomeCount}
        totalPaid={summary.totalPaid}
        paidCount={summary.paidCount}
        availableBalance={summary.availableBalance}
        totalPending={summary.totalPending}
        pendingCount={summary.pendingCount}
        totalCanceledPrev={summary.totalCanceledPrev}
        canceledPrevCount={summary.canceledPrevCount}
        projectedBalance={summary.projectedBalance}
        onOpenIncomeManager={onOpenIncomeManager}
      />

      {/* Visual Charts Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
        {/* Donut Chart: Pending Debt by Entity */}
        <article className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white/85 backdrop-blur-sm p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-5">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Deuda pendiente por entidad
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Distribución de lo que aún falta pagar
            </p>
          </div>

          {pieData.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-12 text-center">
              <p className="text-sm text-slate-500">Sin deuda pendiente registrada</p>
            </div>
          ) : (
            <div className="mt-4 flex flex-1 flex-col justify-between gap-4">
              <div className="relative h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={90}
                      paddingAngle={2}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: unknown) => [
                        formatPEN(Number(value) || 0),
                        'Pendiente',
                      ]}
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E2E8F0',
                        borderRadius: '10px',
                        fontSize: '12px',
                        boxShadow: '0 8px 20px -4px rgba(15, 23, 42, 0.12)',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[11px] text-slate-500">Total</span>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatPEN(summary.totalPending)}
                  </span>
                </div>
              </div>

              <ul className="divide-y divide-slate-100 text-xs">
                {pieData.map((item) => {
                  const pct =
                    summary.totalPending > 0
                      ? (item.value / summary.totalPending) * 100
                      : 0;
                  return (
                    <li key={item.name} className="flex items-center justify-between py-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectTab(item.tab)}
                        className="inline-flex items-center gap-2 text-slate-700 hover:text-slate-900 hover:underline cursor-pointer"
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-sm"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        <span className="font-medium">{item.name}</span>
                      </button>
                      <div className="flex items-center gap-3 font-mono tabular-nums">
                        <span className="text-slate-400">{pct.toFixed(0)}%</span>
                        <span className="font-medium text-slate-900">
                          {formatPEN(item.value)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </article>

        {/* Bar Chart: Projected Monthly Cash Flow vs Saldo Disponible */}
        <article className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white/85 backdrop-blur-sm p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)] lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A]">
                Flujo mensual proyectado
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Cuotas pendientes por mes frente a tu saldo disponible actual
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#D97706]" aria-hidden="true" />
                Cuotas del mes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-3.5 bg-[#10B981]" aria-hidden="true" />
                Saldo disponible
              </span>
            </div>
          </div>

          {monthlyData.length === 0 ? (
            <div className="flex flex-1 items-center justify-center py-12 text-center">
              <p className="text-sm text-slate-500">
                No hay pagos pendientes para proyectar
              </p>
            </div>
          ) : (
            <div className="mt-4 h-[280px] w-full">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={monthlyData}
                  margin={{ top: 18, right: 12, left: 6, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#475569', fontSize: 12 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, Math.ceil(maxMonthValue * 1.1)]}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(val: number) =>
                      val >= 1000 ? `S/${(val / 1000).toFixed(1)}k` : `S/${val}`
                    }
                    width={62}
                  />
                  <Tooltip
                    formatter={(value: unknown) => [
                      formatPEN(Number(value) || 0),
                      'Necesario este mes',
                    ]}
                    labelFormatter={(label) => `Mes: ${label}`}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E2E8F0',
                      borderRadius: '10px',
                      fontSize: '12px',
                      boxShadow: '0 8px 20px -4px rgba(15, 23, 42, 0.12)',
                    }}
                  />
                  {summary.availableBalance > 0 && (
                    <ReferenceLine
                      y={summary.availableBalance}
                      stroke="#10B981"
                      strokeDasharray="6 4"
                      strokeWidth={2}
                      label={{
                        value: `Saldo ${formatPEN(summary.availableBalance)}`,
                        position: 'insideTopRight',
                        fill: '#059669',
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    />
                  )}
                  <Bar
                    dataKey="pendingTotal"
                    name="Pendiente"
                    fill="#D97706"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={56}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>
      </div>

      {/* Balance General Summary Table */}
      <article className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white/85 backdrop-blur-sm shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="border-b border-[#E2E8F0] px-5 py-4">
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Balance General por Entidad
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Haz clic en cualquier fila para abrir su tabla detallada de cuotas.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-slate-50/80 text-xs font-semibold text-[#475569]">
                <th className="py-2.5 pl-5 pr-3">Entidad</th>
                <th className="py-2.5 px-3 text-right">Total Original</th>
                <th className="py-2.5 px-3 text-right">Ya Cancelado</th>
                <th className="py-2.5 px-3 text-right">Pagado Mes Actual</th>
                <th className="py-2.5 px-3 text-right">Pendiente</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Próximo Vencimiento</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {balanceRows.map((row) => (
                <tr
                  key={row.id}
                  onClick={() => onSelectTab(row.tab)}
                  className="cursor-pointer transition-colors hover:bg-slate-50"
                >
                  <td className="py-3 pl-5 pr-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2 font-medium text-[#0F172A]">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: row.swatch }}
                        aria-hidden="true"
                      />
                      <span>{row.name}</span>
                      <ArrowRight
                        className="h-3 w-3 text-slate-300"
                        aria-hidden="true"
                      />
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs text-[#1E3A8A] tabular-nums whitespace-nowrap">
                    {formatPEN(row.totalOriginal)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                    {formatPEN(row.canceledPrev)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-[#2563EB] tabular-nums whitespace-nowrap">
                    {formatPEN(row.paidCurrent)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-[#D97706] tabular-nums whitespace-nowrap">
                    {formatPEN(row.pending)}
                  </td>
                  <td className="py-3 pl-3 pr-5 text-right font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                    {row.nextDueDate ? formatDateES(row.nextDueDate) : 'Al día'}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-[#E2E8F0] bg-slate-50/90 text-xs font-semibold text-[#0F172A]">
                <td className="py-3 pl-5 pr-3">TOTAL GENERAL</td>
                <td className="py-3 px-3 text-right font-mono text-[#1E3A8A] tabular-nums">
                  {formatPEN(balanceTotals.totalOriginal)}
                </td>
                <td className="py-3 px-3 text-right font-mono text-[#475569] tabular-nums">
                  {formatPEN(balanceTotals.canceledPrev)}
                </td>
                <td className="py-3 px-3 text-right font-mono text-[#2563EB] tabular-nums">
                  {formatPEN(balanceTotals.paidCurrent)}
                </td>
                <td className="py-3 px-3 text-right font-mono text-[#D97706] tabular-nums">
                  {formatPEN(balanceTotals.pending)}
                </td>
                <td className="py-3 pl-3 pr-5 text-right text-slate-400">—</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </article>
    </div>
  );
}
