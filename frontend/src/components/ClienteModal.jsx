import { useState } from 'react'
import Modal from './Modal.jsx'
import './auth.css'

const emailOk = (e) => /^\S+@\S+\.\S+$/.test(e)

// item = cliente editado (ou null para um novo). onSalvar(dados) lança erro se falhar.
// Novo cliente usa o cadastro da API, que exige e-mail e senha (o cliente poderá entrar com eles).
export default function ClienteModal({ item, onClose, onSalvar }) {
  const [f, setF] = useState({ nome: item?.nome || '', email: item?.email || '', telefone: item?.telefone || '', endereco: item?.endereco || '', senha: '' })
  const [ver, setVer] = useState(false)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const set = (c) => (e) => setF({ ...f, [c]: e.target.value })

  async function enviar(e) {
    e.preventDefault()
    if (f.nome.trim().length < 2) return setErro('Informe o nome.')
    if (!item && !emailOk(f.email.trim())) return setErro('Informe um e-mail válido.')
    if (!f.telefone.trim()) return setErro('Informe o telefone.')
    if (!item && f.senha.length < 6) return setErro('A senha provisória precisa ter pelo menos 6 caracteres.')
    setErro(''); setSalvando(true)
    try { await onSalvar({ nome: f.nome.trim(), email: f.email.trim(), telefone: f.telefone.trim(), endereco: f.endereco.trim(), senha: f.senha }) }
    catch (err) { setErro(err.response?.data?.message || (err.response?.status === 409 ? 'Já existe um cadastro com este e-mail.' : 'Não foi possível salvar. Tente de novo.')) }
    finally { setSalvando(false) }
  }

  return (
    <Modal titulo={item ? 'Editar cliente' : 'Novo cliente'} onClose={onClose} largura={500}>
      <form onSubmit={enviar} noValidate>
        <label className="field">Nome completo<input name="nome" value={f.nome} onChange={set('nome')} autoFocus /></label>
        <label className="field">E-mail
          <input name="email" type="email" value={f.email} onChange={set('email')} disabled={!!item} />
          {item && <span className="field-hint">O e-mail é o login do cliente e não pode ser alterado.</span>}
        </label>
        <label className="field">Telefone<input name="telefone" type="tel" value={f.telefone} onChange={set('telefone')} placeholder="(83) 90000-0000" /></label>
        <label className="field">Endereço (opcional)<input name="endereco" value={f.endereco} onChange={set('endereco')} /></label>
        {!item && (
          <label className="field">Senha provisória
            <span className="pass">
              <input name="senha" type={ver ? 'text' : 'password'} autoComplete="new-password" value={f.senha} onChange={set('senha')} />
              <button type="button" onClick={() => setVer(!ver)} aria-pressed={ver}>{ver ? 'Ocultar' : 'Mostrar'}</button>
            </span>
            <span className="field-hint">Mínimo de 6 caracteres. Informe-a ao cliente para ele entrar.</span>
          </label>
        )}
        {erro && <p className="auth-error" role="alert">{erro}</p>}
        <footer className="modal-actions">
          <button type="button" className="btn-outline" onClick={onClose}>Cancelar</button>
          <button className="btn-gold" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar'}</button>
        </footer>
      </form>
    </Modal>
  )
}
