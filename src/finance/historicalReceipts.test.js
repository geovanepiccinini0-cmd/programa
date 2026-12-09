import { describe, it, expect } from 'vitest';
import { emptyWorkspace, cash, channelResults, businessDate, monthOf } from './model.js';
import { receiveHistoricalCommission, refundHistoricalCommission } from './historicalReceipts.js';

describe('Comissões históricas recebidas', () => {
  const date = businessDate();
  const input = { name:'Cliente anterior', product:'Consórcio', channel:'Indicação', amount:50000, date };
  it('compõe caixa e recebido por canal sem criar venda ou volume comercial', () => {
    const state = receiveHistoricalCommission({ ...emptyWorkspace(), opening:{ date, amount:0 } }, input);
    expect(state.sales).toHaveLength(0);
    expect(cash(state).balance).toBe(50000);
    expect(cash(state).allocationBase).toBe(50000);
    expect(channelResults(state, monthOf(date))[0]).toMatchObject({ received:50000, credit:0, count:0, own:0 });
    const refunded = refundHistoricalCommission(state, { receiptId:state.historicalReceipts[0].id, date, reason:'Lançamento incorreto' });
    expect(cash(refunded).balance).toBe(0);
    expect(channelResults(refunded, monthOf(date))[0].received).toBe(0);
    expect(() => refundHistoricalCommission(refunded, { receiptId:state.historicalReceipts[0].id, date, reason:'Outra tentativa' })).toThrow('já estornado');
  });
  it('rejeita data futura, entrada anterior ao saldo e centavos fracionários', () => {
    expect(() => receiveHistoricalCommission(emptyWorkspace(), {...input,date:'2999-01-01'})).toThrow();
    expect(() => receiveHistoricalCommission({...emptyWorkspace(),opening:{date,amount:0}}, {...input,date:'2000-01-01'})).toThrow();
    expect(() => receiveHistoricalCommission(emptyWorkspace(), {...input,amount:0.5})).toThrow();
    expect(cash(emptyWorkspace()).balance).toBe(0);
  });
});
