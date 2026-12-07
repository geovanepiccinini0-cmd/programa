import { useRef, useState } from 'react';
import { contemplatedSaleSummary } from './saleSummary.js';

export default function SaleSummaryButton({ sale }) {
  const dialog = useRef(null);
  const textArea = useRef(null);
  const [message, setMessage] = useState('');
  const summary = contemplatedSaleSummary(sale);
  async function copy() {
    try {
      await navigator.clipboard.writeText(summary);
      setMessage('Resumo copiado. Cole na conversa com o escritório.');
    } catch {
      textArea.current.focus();
      textArea.current.select();
      setMessage('Selecionei o texto. Use Ctrl+C ou ⌘C para copiar.');
    }
  }
  return <>
    <button className="fin-summary-icon" title="Gerar resumo desta venda" aria-label={`Gerar resumo da venda de ${sale.name}`} onClick={() => { setMessage(''); dialog.current.showModal(); }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg>
    </button>
    <dialog ref={dialog} className="fin-summary-dialog" aria-label={`Resumo da venda de ${sale.name}`}>
      <h2>Resumo da venda</h2>
      <textarea ref={textArea} aria-label="Texto para enviar ao escritório" value={summary} readOnly rows={11}/>
      <p role="status">{message}</p>
      <div className="fin-actions"><button className="btn-primary" onClick={copy}>Copiar resumo</button><button onClick={() => dialog.current.close()}>Fechar</button></div>
    </dialog>
  </>;
}
