import * as XLSX from 'xlsx';
import type { AppData, PaymentStatus } from '../types';
import { formatDateES, roundCurrency } from './finance';

const CURRENCY_NUM_FMT = '"S/ "#,##0.00';

const STATUS_LABEL_MAP: Record<PaymentStatus, string> = {
  pending: 'Pendiente',
  paid: 'Pagado',
  canceled_prev: 'Ya Cancelado',
};

function computeColumnWidths(rows: unknown[][], currencyCols: number[] = []): XLSX.ColInfo[] {
  const maxLengths: number[] = [];
  for (const row of rows) {
    row.forEach((cell, colIdx) => {
      let len = 0;
      if (cell === null || cell === undefined) {
        len = 0;
      } else if (typeof cell === 'number') {
        if (currencyCols.includes(colIdx)) {
          len = `S/ ${cell.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`.length;
        } else {
          len = String(cell).length;
        }
      } else {
        len = String(cell).length;
      }
      if (len > (maxLengths[colIdx] ?? 0)) {
        maxLengths[colIdx] = len;
      }
    });
  }
  return maxLengths.map((len) => ({ wch: Math.max(14, len + 5) }));
}

function applyCurrencyFormat(
  ws: XLSX.WorkSheet,
  startRow: number,
  endRow: number,
  cols: number[]
) {
  for (let r = startRow; r <= endRow; r++) {
    for (const c of cols) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const cell = ws[addr];
      if (cell && cell.t === 'n') {
        cell.z = CURRENCY_NUM_FMT;
      }
    }
  }
}

export function exportExecutiveExcelReport(data: AppData): void {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const issuedAt = `${dd}/${mm}/${yyyy} ${hh}:${min}`;

  // Calculate KPIs strictly aligned with app rules
  const totalIncomes = roundCurrency(
    data.incomes.reduce((acc, inc) => acc + inc.amount, 0)
  );

  let totalPaidCurrent = 0;
  let totalPending = 0;
  let totalCanceledPrev = 0;

  const entitySummaryRows: (string | number)[][] = [];

  for (const ent of data.entities) {
    const totalCount = ent.installments.length;
    const pendingCount = ent.installments.filter((i) => i.status === 'pending').length;
    const entCanceled = roundCurrency(
      ent.installments
        .filter((i) => i.status === 'canceled_prev')
        .reduce((s, i) => s + i.amount, 0)
    );
    const entPaid = roundCurrency(
      ent.installments
        .filter((i) => i.status === 'paid')
        .reduce((s, i) => s + i.amount, 0)
    );
    const entPending = roundCurrency(
      ent.installments
        .filter((i) => i.status === 'pending')
        .reduce((s, i) => s + i.amount, 0)
    );

    totalCanceledPrev += entCanceled;
    totalPaidCurrent += entPaid;
    totalPending += entPending;

    entitySummaryRows.push([
      ent.name,
      totalCount,
      pendingCount,
      entCanceled,
      entPaid,
      entPending,
    ]);
  }

  if (data.personalDebts.length > 0) {
    const totalCount = data.personalDebts.length;
    const pendingCount = data.personalDebts.filter((d) => d.status === 'pending').length;
    const pCanceled = roundCurrency(
      data.personalDebts
        .filter((d) => d.status === 'canceled_prev')
        .reduce((s, d) => s + d.amount, 0)
    );
    const pPaid = roundCurrency(
      data.personalDebts
        .filter((d) => d.status === 'paid')
        .reduce((s, d) => s + d.amount, 0)
    );
    const pPending = roundCurrency(
      data.personalDebts
        .filter((d) => d.status === 'pending')
        .reduce((s, d) => s + d.amount, 0)
    );

    totalCanceledPrev += pCanceled;
    totalPaidCurrent += pPaid;
    totalPending += pPending;

    entitySummaryRows.push([
      'DEUDA PERSONAL',
      totalCount,
      pendingCount,
      pCanceled,
      pPaid,
      pPending,
    ]);
  }

  totalCanceledPrev = roundCurrency(totalCanceledPrev);
  totalPaidCurrent = roundCurrency(totalPaidCurrent);
  totalPending = roundCurrency(totalPending);
  const availableBalance = roundCurrency(totalIncomes - totalPaidCurrent);

  const totalCuotasAll = entitySummaryRows.reduce(
    (s, r) => s + (typeof r[1] === 'number' ? r[1] : 0),
    0
  );
  const totalCuotasPending = entitySummaryRows.reduce(
    (s, r) => s + (typeof r[2] === 'number' ? r[2] : 0),
    0
  );

  // =========================================================================
  // HOJA 1: Resumen Ejecutivo
  // =========================================================================
  const sheet1Rows: (string | number)[][] = [
    ['INFORME FINANCIERO EJECUTIVO — CUENTAS CLARAS'],
    ['Fecha de emisión', issuedAt],
    ['Moneda', 'Soles peruanos (S/)'],
    [],
    ['INDICADOR FINANCIERO (KPI)', 'MONTO (S/)', 'DETALLE'],
    ['Total Ingresos', totalIncomes, `${data.incomes.length} ingresos registrados`],
    ['Total Pagado (Mes Actual)', totalPaidCurrent, 'Descuenta del saldo disponible'],
    ['Saldo Disponible', availableBalance, 'Total Ingresos menos Pagado Mes Actual'],
    ['Deuda Pendiente Total', totalPending, 'Suma únicamente de cuotas en estado Pendiente'],
    [
      'Histórico Ya Cancelado',
      totalCanceledPrev,
      'Cuotas anteriores (no descuentan saldo actual)',
    ],
    [],
    ['RESUMEN POR ENTIDAD'],
    [
      'Entidad',
      'Cuotas Totales',
      'Cuotas Pendientes',
      'Total Ya Cancelado',
      'Pagado Mes Actual',
      'Saldo Pendiente',
    ],
    ...entitySummaryRows,
    [
      'TOTAL GENERAL',
      totalCuotasAll,
      totalCuotasPending,
      totalCanceledPrev,
      totalPaidCurrent,
      totalPending,
    ],
  ];

  const ws1 = XLSX.utils.aoa_to_sheet(sheet1Rows);
  ws1['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 5 } },
    { s: { r: 11, c: 0 }, e: { r: 11, c: 5 } },
  ];
  applyCurrencyFormat(ws1, 5, 9, [1]);
  const entityStartRow = 13;
  const entityEndRow = entityStartRow + entitySummaryRows.length; // includes TOTAL GENERAL
  applyCurrencyFormat(ws1, entityStartRow, entityEndRow, [3, 4, 5]);
  ws1['!cols'] = computeColumnWidths(sheet1Rows, [1, 3, 4, 5]);
  // Give column 0 enough width for KPI labels
  if (ws1['!cols'][0]) {
    ws1['!cols'][0].wch = Math.max(ws1['!cols'][0].wch ?? 28, 30);
  }
  if (ws1['!cols'][2]) {
    ws1['!cols'][2].wch = Math.max(ws1['!cols'][2].wch ?? 20, 22);
  }

  // =========================================================================
  // HOJA 2: Detalle de Cuotas
  // =========================================================================
  const detailRows: (string | number)[][] = [];
  let grandDetailTotal = 0;

  for (const ent of data.entities) {
    const sorted = [...ent.installments].sort((a, b) => a.date.localeCompare(b.date));
    for (const inst of sorted) {
      grandDetailTotal += inst.amount;
      detailRows.push([
        ent.name,
        inst.label,
        formatDateES(inst.date),
        roundCurrency(inst.amount),
        STATUS_LABEL_MAP[inst.status] ?? inst.status,
      ]);
    }
  }

  const sortedPersonal = [...data.personalDebts].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  for (const debt of sortedPersonal) {
    grandDetailTotal += debt.amount;
    detailRows.push([
      `DEUDA PERSONAL — ${debt.concept}`,
      'Personal',
      formatDateES(debt.date),
      roundCurrency(debt.amount),
      STATUS_LABEL_MAP[debt.status] ?? debt.status,
    ]);
  }

  grandDetailTotal = roundCurrency(grandDetailTotal);

  const sheet2Rows: (string | number)[][] = [
    [
      'Entidad / Concepto',
      'N° Cuota',
      'Fecha Vencimiento',
      'Monto (S/)',
      'Estado',
    ],
    ...detailRows,
    ['TOTAL GENERAL', '', '', grandDetailTotal, ''],
  ];

  const ws2 = XLSX.utils.aoa_to_sheet(sheet2Rows);
  applyCurrencyFormat(ws2, 1, sheet2Rows.length - 1, [3]);
  ws2['!cols'] = computeColumnWidths(sheet2Rows, [3]);
  ws2['!autofilter'] = {
    ref: XLSX.utils.encode_range({
      s: { r: 0, c: 0 },
      e: { r: Math.max(1, detailRows.length), c: 4 },
    }),
  };

  // =========================================================================
  // HOJA 3: Registro de Ingresos
  // =========================================================================
  const sortedIncomes = [...data.incomes].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const incomeDataRows: (string | number)[][] = sortedIncomes.map((inc) => [
    formatDateES(inc.date),
    inc.description || 'Ingreso registrado',
    roundCurrency(inc.amount),
  ]);

  const sheet3Rows: (string | number)[][] = [
    ['Fecha', 'Descripción', 'Monto (S/)'],
    ...incomeDataRows,
    ['', 'TOTAL INGRESOS', totalIncomes],
  ];

  const ws3 = XLSX.utils.aoa_to_sheet(sheet3Rows);
  applyCurrencyFormat(ws3, 1, sheet3Rows.length - 1, [2]);
  ws3['!cols'] = computeColumnWidths(sheet3Rows, [2]);
  ws3['!autofilter'] = {
    ref: XLSX.utils.encode_range({
      s: { r: 0, c: 0 },
      e: { r: Math.max(1, incomeDataRows.length), c: 2 },
    }),
  };

  // Build workbook and trigger download
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, ws1, 'Resumen Ejecutivo');
  XLSX.utils.book_append_sheet(workbook, ws2, 'Detalle de Cuotas');
  XLSX.utils.book_append_sheet(workbook, ws3, 'Registro de Ingresos');

  XLSX.writeFile(workbook, 'Informe_Financiero_Cuentas_Claras.xlsx');
}
