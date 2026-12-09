import { uid, validDate, businessDate } from './model.js';

export function receiveHistoricalCommission(state, input) {
  if (!input.name?.trim() || !['Consórcio','Carta Contemplada','Financiamento','Home Equity','Outros'].includes(input.product)) throw new Error('Informe o cliente ou referência e o produto.');
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0 || input.amount > 1e12) throw new Error('Informe um valor recebido maior que zero.');
  if (!validDate(input.date) || input.date > businessDate()) throw new Error('Informe a data efetiva até hoje.');
  if (state.opening && input.date < state.opening.date) throw new Error('A entrada deve ser a partir do saldo inicial, para compor o caixa.');
  const receipt = { id: uid(), type: 'receipt', name: input.name.trim(), product: input.product, channel: input.channel?.trim() || 'Não informado', date: input.date, amount: input.amount, note: input.note?.trim() || '', recordedAt: new Date().toISOString() };
  return { ...state, historicalReceipts: [...(state.historicalReceipts || []), receipt] };
}

export function refundHistoricalCommission(state, { receiptId, date, reason }) {
  const receipts = state.historicalReceipts || [];
  const original = receipts.find(r => r.id === receiptId && r.type === 'receipt');
  if (!original || receipts.some(r => r.receiptId === receiptId)) throw new Error('Recebimento inexistente ou já estornado.');
  if (!reason?.trim() || !validDate(date) || date < original.date || date > businessDate()) throw new Error('Informe motivo e data válida para o estorno.');
  return { ...state, historicalReceipts: [...receipts, { ...original, id: uid(), type: 'refund', receiptId, date, note: reason.trim(), recordedAt: new Date().toISOString() }] };
}
