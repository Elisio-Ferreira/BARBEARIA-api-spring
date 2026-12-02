import { useState } from 'react'
import Modal from './Modal.jsx'

export default function ConfirmarModal({ titulo, texto, confirmar = 'Confirmar', perigo = false, onClose, onConfirmar }) {
  const [enviando, setEnviando] = useState(false)
  async function ok() { setEnviando(true); try { await onConfirmar() } finally { setEnviando(false) } }
  return (
    <Modal titulo={titulo} onClose={onClose} largura={440}>
      <p className="modal-text">{texto}</p>
      <footer className="modal-actions">
        <button className="btn-outline" onClick={onClose}>Voltar</button>
        <button className={perigo ? 'btn-danger' : 'btn-gold'} onClick={ok} disabled={enviando}>{enviando ? 'Aguarde...' : confirmar}</button>
      </footer>
    </Modal>
  )
}
