import { money, dateLabel } from './model.js';

export function contemplatedSaleSummary(sale) {
  return [
    'Venda Contemplada',
    `Cliente: ${sale.name}`,
    `Data venda: ${dateLabel(sale.soldAt)}`,
    `Crédito: ${money(sale.credit)}`,
    `Entrada: ${money(sale.saleValue)}`,
    `Custo: ${money(sale.costValue)}`,
    `Comissão: ${money(sale.gross)}`,
    `Repasse ${sale.officePercent}% / ${100 - sale.officePercent}% (escritório / Geovane)`,
    `Escritório: ${money(sale.office)}`,
    `Geovane: ${money(sale.own)}`
  ].join('\n');
}
