import { useState } from 'react'
import Modal from './Modal.jsx'
import { dataExtenso } from '../utils/format.js'

// onConfirmar(motivo) – o motivo é opcional e vai junto com o cancelamento
export default function CancelarModal({ item, onClose, onConfirmar }) {
  const [enviando, setEnviando] = useState(false)
  const [motivo, setMotivo] = useState('')
  async function confirmar() { setEnviando(true); try { await onConfirmar(motivo.trim()) } finally { setEnviando(false) } }
  return (
    <Modal titulo="Cancelar agendamento?" onClose={onClose} largura={460}>
      <p className="modal-text">
        {item.cliente ? <><b>{item.cliente}</b> · </> : null}{item.servico} em <b>{dataExtenso(item.data)}</b> às <b>{item.hora}</b> será cancelado e o horário ficará livre.
      </p>
      <label className="field">Motivo (opcional)
        <input name="motivo" value={motivo} maxLength={200} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: Cliente pediu para cancelar" />
      </label>
      <footer className="modal-actions">
        <button className="btn-outline" onClick={onClose}>Manter agendamento</button>
        <button className="btn-danger" onClick={confirmar} disabled={enviando}>{enviando ? 'Cancelando...' : 'Cancelar agendamento'}</button>
      </footer>
    </Modal>
  )
}
