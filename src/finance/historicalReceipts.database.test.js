import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, it, expect } from 'vitest';
import { emptyWorkspace, businessDate, uid } from './model.js';
import { receiveHistoricalCommission, refundHistoricalCommission } from './historicalReceipts.js';

let db;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated;
    create function public.is_admin() returns boolean language sql stable as $$ select auth.uid()='00000000-0000-0000-0000-000000000001'::uuid $$;
    create table public.leads(id uuid primary key,user_id uuid,nome text,produto text,canal text,etapa text,credito numeric,valor numeric,entrada numeric,parcela numeric,won_at timestamptz,deleted_at timestamptz);
    grant select,insert,update on public.leads to authenticated;`);
  for (const name of ['20261028105435_commercial_finance_workspace.sql','20261208210348_historical_commission_receipts.sql']) {
    await db.exec(readFileSync(new URL('../../supabase/migrations/' + name, import.meta.url),'utf8'));
  }
  await db.exec("select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);set role authenticated;");
}, 30000);
afterAll(async () => { await db?.close(); });
const save = (revision, data) => db.query('select public.crm_save_finance_workspace($1,$2,$3)', [revision,data,'Teste histórico']);
it('persiste entrada e estorno, preserva histórico e bloqueia valores inválidos no servidor', async () => {
  const date=businessDate();
  const state=receiveHistoricalCommission({...emptyWorkspace(),opening:{date,amount:0}}, {name:'Anterior',product:'Consórcio',channel:'Orgânico',amount:50000,date});
  await save(0,state);
  const rewritten=structuredClone(state);
  rewritten.historicalReceipts[0].amount=40000;
  await expect(save(1,rewritten)).rejects.toThrow('imutáveis');
  await expect(save(1,emptyWorkspace())).rejects.toThrow('imutáveis');
  const bad=structuredClone(state);
  bad.historicalReceipts.push({...bad.historicalReceipts[0],id:uid(),amount:-1});
  await expect(save(1,bad)).rejects.toThrow();
  const refund=refundHistoricalCommission(state,{receiptId:state.historicalReceipts[0].id,date,reason:'Correção'});
  await save(1,refund);
  const duplicate=structuredClone(refund);
  duplicate.historicalReceipts.push({...refund.historicalReceipts[1],id:uid()});
  await expect(save(2,duplicate)).rejects.toThrow('já estornada');
  const opening=structuredClone(refund);
  opening.opening.amount=100;
  await expect(save(2,opening)).rejects.toThrow('Saldo inicial preservado');
}, 30000);
