import { useState } from 'react'
import Modal from './Modal.jsx'
import { brl, FORMAS_PAGAMENTO } from '../utils/format.js'
import './agenda.css'
import './auth.css'

// Aparece ao concluir um atendimento: registra como o cliente pagou. onConfirmar({ forma, observacoes })
export default function ReceberModal({ item, onClose, onConfirmar }) {
  const [forma, setForma] = useState(FORMAS_PAGAMENTO[0][0])
  const [observacoes, setObservacoes] = useState('')
  const [enviando, setEnviando] = useState(false)
  async function ok() { setEnviando(true); try { await onConfirmar({ forma, observacoes: observacoes.trim() }) } finally { setEnviando(false) } }
  return (
    <Modal titulo="Receber pagamento" onClose={onClose} largura={480}>
      <p className="modal-text" style={{ marginBottom: 4 }}><b>{item.cliente}</b> · {item.servico}</p>
      <p className="receber-valor">{brl(item.preco, 2)}</p>
      <div className="forma-row forma-grade" role="radiogroup" aria-label="Forma de pagamento">
        {FORMAS_PAGAMENTO.map(([id, nome]) => (
          <button type="button" key={id} role="radio" aria-checked={forma === id} className={'forma' + (forma === id ? ' sel' : '')} onClick={() => setForma(id)}>{nome}</button>
        ))}
      </div>
      <label className="field" style={{ marginTop: 16 }}>Observações do atendimento (opcional)
        <input name="observacoes" value={observacoes} maxLength={300} onChange={(e) => setObservacoes(e.target.value)} placeholder="Ex.: degradê na régua, barba aparada" />
      </label>
      <footer className="modal-actions">
        <button className="btn-outline" onClick={onClose}>Voltar</button>
        <button className="btn-gold" onClick={ok} disabled={enviando}>{enviando ? 'Registrando...' : 'Confirmar recebimento'}</button>
      </footer>
    </Modal>
  )
}
