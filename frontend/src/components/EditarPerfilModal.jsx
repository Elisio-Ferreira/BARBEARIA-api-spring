import { useRef, useState } from 'react'
import Modal from './Modal.jsx'
import Avatar from './Avatar.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { salvarPerfil, salvarFoto, removerFoto } from '../services/api.js'
import { prepararFoto } from '../utils/imagem.js'
import { RECURSOS } from '../config/recursos.js'
import './auth.css'

// onAtualizado(perfil): a página atualiza o que mostra. avisar(texto): mostra a mensagem de sucesso.
export default function EditarPerfilModal({ perfil, onClose, onAtualizado, avisar }) {
  const { atualizarPerfil } = useAuth()
  const [f, setF] = useState({ nome: perfil.nome, telefone: perfil.telefone || '', endereco: perfil.endereco || '' })
  const [foto, setFoto] = useState({ acao: 'manter', url: perfil.fotoUrl }) // manter | nova | remover (só com RECURSOS.fotoPerfil)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [lendo, setLendo] = useState(false)
  const arquivo = useRef(null)
  const setCampo = (c) => (e) => setF({ ...f, [c]: e.target.value })

  const dadosMudaram = f.nome.trim() !== perfil.nome || f.telefone.trim() !== (perfil.telefone || '') || f.endereco.trim() !== (perfil.endereco || '')
  const fotoMudou = foto.acao === 'nova' || (foto.acao === 'remover' && !!perfil.fotoUrl)

  async function escolherFoto(e) {
    const arq = e.target.files?.[0]
    e.target.value = ''
    if (!arq) return
    setErro(''); setLendo(true)
    try { const r = await prepararFoto(arq); setFoto({ acao: 'nova', url: r.dataUrl, blob: r.blob }) }
    catch (err) { setErro(err.message) }
    finally { setLendo(false) }
  }

  async function enviar(e) {
    e.preventDefault()
    if (f.nome.trim().length < 2) return setErro('Informe o seu nome.')
    if (perfil.perfil !== 'ADMIN' && !f.telefone.trim()) return setErro('Informe o telefone.')
    setErro(''); setSalvando(true)
    let atual = perfil
    try {
      if (dadosMudaram) {
        atual = { ...perfil, ...(await salvarPerfil({ nome: f.nome.trim(), telefone: f.telefone.trim(), endereco: f.endereco.trim() })) }
        atualizarPerfil({ nome: atual.nome }) // sidebar em dia
        onAtualizado(atual)
      }
    } catch (err) {
      setErro(err.response?.data?.message || 'Não foi possível salvar. Tente de novo.'); setSalvando(false); return
    }
    try {
      if (foto.acao === 'nova') { const r = await salvarFoto(foto.blob); atual = { ...atual, fotoUrl: r.fotoUrl } }
      else if (foto.acao === 'remover' && perfil.fotoUrl) { await removerFoto(); atual = { ...atual, fotoUrl: null } }
      if (fotoMudou) { atualizarPerfil({ fotoUrl: atual.fotoUrl }); onAtualizado(atual) }
    } catch (err) {
      setErro(dadosMudaram ? 'Os dados foram salvos, mas não foi possível atualizar a foto. Tente de novo.' : (err.response?.data?.message || 'Não foi possível atualizar a foto. Tente de novo.'))
      setSalvando(false); return
    }
    setSalvando(false); onClose(); avisar('Perfil atualizado.')
  }

  return (
    <Modal titulo="Editar perfil" onClose={onClose} largura={520}>
      <form onSubmit={enviar} noValidate>
        {RECURSOS.fotoPerfil && (
          <div className="foto-edit">
            <Avatar nome={f.nome || perfil.nome} fotoUrl={foto.url} className="gold lg" alt="Prévia da foto de perfil" />
            <div className="foto-acoes">
              <input ref={arquivo} type="file" accept="image/*" hidden onChange={escolherFoto} aria-label="Escolher foto" />
              <button type="button" className="btn-outline btn-sm" onClick={() => arquivo.current.click()}>{foto.url ? 'Trocar foto' : 'Adicionar foto'}</button>
              {foto.url && <button type="button" className="link-danger" onClick={() => setFoto({ acao: 'remover', url: null })}>Remover foto</button>}
              <small>{lendo ? 'Preparando foto...' : 'JPG ou PNG. A foto é recortada no centro, em formato quadrado.'}</small>
            </div>
          </div>
        )}
        <label className="field">Nome completo<input name="nome" autoComplete="name" value={f.nome} onChange={setCampo('nome')} /></label>
        <label className="field">E-mail
          <input name="email" type="email" value={perfil.email} disabled />
          <span className="field-hint">O e-mail é o seu login e não pode ser alterado aqui.</span>
        </label>
        <label className="field">Telefone<input name="telefone" type="tel" autoComplete="tel" value={f.telefone} onChange={setCampo('telefone')} placeholder="(83) 90000-0000" /></label>
        <label className="field">Endereço (opcional)<input name="endereco" autoComplete="street-address" value={f.endereco} onChange={setCampo('endereco')} /></label>
        {erro && <p className="auth-error" role="alert">{erro}</p>}
        <footer className="modal-actions">
          <button type="button" className="btn-outline" onClick={onClose}>Cancelar</button>
          <button className="btn-gold" disabled={(!dadosMudaram && !fotoMudou) || salvando || lendo}>{salvando ? 'Salvando...' : 'Salvar alterações'}</button>
        </footer>
      </form>
    </Modal>
  )
}
