create function crm_finance_private.validate_historical_receipts(doc jsonb) returns void
language plpgsql set search_path = '' as $$
declare entry jsonb; origin jsonb; movements jsonb := coalesce(doc->'historicalReceipts','[]'::jsonb);
begin
  if jsonb_typeof(movements) is distinct from 'array' then raise exception 'Comissões históricas inválidas'; end if;
  if exists(select 1 from jsonb_array_elements(movements) v group by v->>'id' having count(*)>1) then raise exception 'Comissão histórica duplicada'; end if;
  for entry in select * from jsonb_array_elements(movements) loop
    if coalesce(entry->>'id','')='' or coalesce(trim(entry->>'name'),'')='' or coalesce(trim(entry->>'channel'),'')='' or coalesce(entry->>'product','') not in ('Consórcio','Carta Contemplada','Financiamento','Home Equity','Outros') then raise exception 'Identifique a comissão histórica'; end if;
    if coalesce(entry->>'type','') not in ('receipt','refund') or coalesce(entry->>'amount','') !~ '^[0-9]+$' then raise exception 'Movimento histórico inválido'; end if;
    if (entry->>'amount')::numeric<=0 or (entry->>'amount')::numeric>1000000000000 then raise exception 'Valor histórico inválido'; end if;
    if coalesce(entry->>'date','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'Data histórica inválida'; end if;
    if (entry->>'date')::date>(now() at time zone 'America/Sao_Paulo')::date or (doc->'opening'->>'date' is not null and entry->>'date'<doc->'opening'->>'date') then raise exception 'Data histórica fora do caixa realizado'; end if;
    if exists(select 1 from jsonb_array_elements(doc->'receipts') r where r->>'id'=entry->>'id') then raise exception 'ID financeiro duplicado'; end if;
    if entry->>'type'='receipt' then
      if entry ? 'receiptId' then raise exception 'Entrada histórica com origem de estorno'; end if;
    else
      select v into origin from jsonb_array_elements(movements) v where v->>'id'=entry->>'receiptId' and v->>'type'='receipt';
      if origin is null or entry->>'date'<origin->>'date' or coalesce(trim(entry->>'note'),'')='' then raise exception 'Estorno histórico sem origem ou motivo'; end if;
      if entry->'amount' is distinct from origin->'amount' or entry->'name' is distinct from origin->'name' or entry->'channel' is distinct from origin->'channel' or entry->'product' is distinct from origin->'product' then raise exception 'Estorno deve corresponder à entrada histórica'; end if;
      if (select count(*) from jsonb_array_elements(movements) v where v->>'receiptId'=origin->>'id')<>1 then raise exception 'Comissão histórica já estornada'; end if;
    end if;
  end loop;
end $$;
revoke all on function crm_finance_private.validate_historical_receipts(jsonb) from public, anon, authenticated;

do $migration$
declare definition text;
begin
  definition := pg_get_functiondef('crm_finance_private.validate_document(jsonb)'::regprocedure);
  if strpos(definition,E'begin\n')=0 then raise exception 'Validador não localizado'; end if;
  definition := replace(definition,E'begin\n',E'begin\n  perform crm_finance_private.validate_historical_receipts(doc);\n');
  execute definition;

  definition := pg_get_functiondef('crm_finance_private.save_workspace(bigint,jsonb,text)'::regprocedure);
  if strpos(definition, 'array[''receipts'',''transfers'']')=0 then raise exception 'Proteção de movimentos não localizada'; end if;
  definition := replace(definition, 'array[''receipts'',''transfers'']', 'array[''receipts'',''transfers'',''historicalReceipts'']');
  definition := replace(definition, 'jsonb_array_length(current_row.data->''receipts'')>0', '(jsonb_array_length(current_row.data->''receipts'')>0 or coalesce(jsonb_array_length(current_row.data->''historicalReceipts''),0)>0)');
  execute definition;
end $migration$;
