import { useState } from 'react';
import { receiveHistoricalCommission, refundHistoricalCommission } from './historicalReceipts.js';
import { cents, money, dateLabel, businessDate, monthOf } from './model.js';
import { Panel, Field, Amount, Table, Empty } from './ui.jsx';

export default function HistoricalReceipts({ state, month, commit, run, saving }) {
  const [draft, setDraft] = useState(null);
  const today = businessDate();
  const movements = state.historicalReceipts || [];
  const rows = movements.filter(r => monthOf(r.date) === month);
  async function save(event) {
    event.preventDefault();
    await run(async () => {
      await commit(s => receiveHistoricalCommission(s, { ...draft, amount: cents(draft.amount) }), 'Recebimento de comissão histórica');
      setDraft(null);
    }, 'Comissão histórica recebida registrada.');
  }
  return <Panel title="Comissões históricas recebidas" note="Entradas de vendas anteriores ao CRM. Registre somente sua parte efetivamente recebida e confira se a mesma comissão já foi lançada em uma venda cadastrada." actions={<button className="btn-primary" onClick={() => setDraft({ name:'', product:'Consórcio', date:today, amount:'', channel:'', note:'' })}>+ Comissão histórica recebida</button>}>
    {draft && <form onSubmit={save}><div className="fin-form">
      <Field label="Cliente ou referência" value={draft.name} onChange={e=>setDraft(d=>({...d,name:e.target.value}))} required/>
      <Field label="Produto"><select value={draft.product} onChange={e=>setDraft(d=>({...d,product:e.target.value}))}>{['Consórcio','Carta Contemplada','Financiamento','Home Equity','Outros'].map(p=><option key={p}>{p}</option>)}</select></Field>
      <Amount label="Sua comissão recebida (R$)" value={draft.amount} onChange={amount=>setDraft(d=>({...d,amount}))} required/>
      <Field label="Data do recebimento" type="date" min={state.opening?.date} max={today} value={draft.date} onChange={e=>setDraft(d=>({...d,date:e.target.value}))} required/>
      <Field label="Canal de origem (opcional)" value={draft.channel} onChange={e=>setDraft(d=>({...d,channel:e.target.value}))}/>
      <Field label="Administradora / observação (opcional)" value={draft.note} onChange={e=>setDraft(d=>({...d,note:e.target.value}))}/>
    </div><div className="fin-actions"><button className="btn-primary" disabled={saving}>Confirmar entrada</button><button type="button" onClick={()=>setDraft(null)}>Fechar</button></div></form>}
    <Table headers={['Cliente / referência','Produto / origem','Recebimento','Tipo','Valor','Ação']}>
      {rows.map(r=><tr key={r.id}><th scope="row">{r.name}<small>{r.note}</small></th><td>{r.product}<small>{r.channel}</small></td><td>{dateLabel(r.date)}</td><td>{r.type==='refund'?'Estorno':'Entrada histórica'}</td><td>{money(r.amount)}</td><td>{r.type==='receipt'&&!movements.some(m=>m.receiptId===r.id)&&<button disabled={saving} onClick={()=>{const reason=prompt('Motivo do estorno desta comissão histórica:');if(reason)run(()=>commit(s=>refundHistoricalCommission(s,{receiptId:r.id,date:today,reason}),'Estorno de comissão histórica'),'Estorno registrado.');}}>Estornar</button>}</td></tr>)}
    </Table>{!rows.length&&<Empty>Nenhuma comissão histórica recebida neste mês.</Empty>}
    <p className="fin-note">Essas entradas compõem o recebido do mês, o caixa e a base de destinação das caixinhas. O mapa de parcelas previstas usa as vendas cadastradas.</p>
  </Panel>;
}
