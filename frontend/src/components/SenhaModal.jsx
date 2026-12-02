import { useState } from 'react'
import Modal from './Modal.jsx'
import { trocarSenha } from '../services/api.js'
import './auth.css'

function CampoSenha({ label, nome, valor, onChange, auto, foco }) {
  const [ver, setVer] = useState(false)
  return (
    <label className="field">{label}
      <span className="pass">
        <input name={nome} type={ver ? 'text' : 'password'} autoComplete={auto} value={valor} onChange={onChange} autoFocus={foco} />
        <button type="button" onClick={() => setVer(!ver)} aria-pressed={ver}>{ver ? 'Ocultar' : 'Mostrar'}</button>
      </span>
    </label>
  )
}

export default function SenhaModal({ onClose, onSucesso }) {
  const [s, setS] = useState({ atual: '', nova: '', confirmar: '' })
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const set = (c) => (e) => setS({ ...s, [c]: e.target.value })

  async function enviar(e) {
    e.preventDefault()
    if (!s.atual) return setErro('Informe a senha atual.')
    if (s.nova.length < 6) return setErro('A nova senha precisa ter pelo menos 6 caracteres.')
    if (s.nova === s.atual) return setErro('A nova senha precisa ser diferente da atual.')
    if (s.nova !== s.confirmar) return setErro('A confirmação não é igual à nova senha.')
    setErro(''); setEnviando(true)
    try { await trocarSenha(s.atual, s.nova); onSucesso() }
    catch (err) { setErro(err.response?.data?.message || 'Não foi possível alterar a senha. Tente de novo.'); setEnviando(false) }
  }

  return (
    <Modal titulo="Alterar senha" onClose={onClose} largura={460}>
      <form onSubmit={enviar} noValidate>
        <CampoSenha label="Senha atual" nome="atual" valor={s.atual} onChange={set('atual')} auto="current-password" foco />
        <CampoSenha label="Nova senha" nome="nova" valor={s.nova} onChange={set('nova')} auto="new-password" />
        <CampoSenha label="Confirmar nova senha" nome="confirmar" valor={s.confirmar} onChange={set('confirmar')} auto="new-password" />
        <small className="dica">Mínimo de 6 caracteres.</small>
        {erro && <p className="auth-error" role="alert">{erro}</p>}
        <footer className="modal-actions">
          <button type="button" className="btn-outline" onClick={onClose}>Cancelar</button>
          <button className="btn-gold" disabled={enviando}>{enviando ? 'Alterando...' : 'Alterar senha'}</button>
        </footer>
      </form>
    </Modal>
  )
}
