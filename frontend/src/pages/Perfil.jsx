import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import Avatar from '../components/Avatar.jsx'
import Icon from '../components/Icon.jsx'
import EditarPerfilModal from '../components/EditarPerfilModal.jsx'
import SenhaModal from '../components/SenhaModal.jsx'
import { useToast } from '../components/Toast.jsx'
import { getPerfil } from '../services/api.js'
import { RECURSOS } from '../config/recursos.js'
import './perfil.css'

const PAPEL = { ADMIN: 'Administrador', BARBEIRO: 'Barbeiro', CLIENTE: 'Cliente' }

export default function Perfil() {
  const { sair } = useAuth()
  const [perfil, setPerfil] = useState(null)
  const [erro, setErro] = useState('')
  const [modal, setModal] = useState(null) // 'editar' | 'senha'
  const [toast, mostrar] = useToast()

  useEffect(() => { getPerfil().then(setPerfil).catch((e) => setErro(e.response?.data?.message || 'Não foi possível carregar o perfil.')) }, [])
  if (erro) return <div className="page"><p className="auth-error" role="alert">{erro}</p></div>
  if (!perfil) return <div className="page"><p className="sub">Carregando...</p></div>

  const podeEditar = perfil.perfil !== 'ADMIN' // a API não tem edição do perfil de administrador

  return (
    <div className="page">
      <section className="card perfil-hero">
        <div className="foto-wrap">
          <Avatar nome={perfil.nome} fotoUrl={perfil.fotoUrl} className="gold xl" alt={`Foto de ${perfil.nome}`} />
          {RECURSOS.fotoPerfil && podeEditar && <button className="foto-btn" onClick={() => setModal('editar')} aria-label="Alterar foto de perfil" title="Alterar foto"><Icon name="camera" /></button>}
        </div>
        <div className="perfil-info">
          <h1 className="title">{perfil.nome}</h1>
          <p className="sub">{perfil.email}</p>
          <span className="status ok">{PAPEL[perfil.perfil]}</span>
        </div>
        {podeEditar && <button className="btn-gold" onClick={() => setModal('editar')}>Editar perfil</button>}
      </section>

      <div className="perfil-grid">
        <section className="card panel pad">
          <header className="panel-head flat"><h2>Informações</h2></header>
          <dl className="info-list">
            <div><dt>Nome completo</dt><dd>{perfil.nome}</dd></div>
            <div><dt>E-mail</dt><dd>{perfil.email}</dd></div>
            {perfil.perfil !== 'ADMIN' && <div><dt>Telefone</dt><dd>{perfil.telefone || <span className="vazio">Não informado</span>}</dd></div>}
            {perfil.perfil !== 'ADMIN' && <div><dt>Endereço</dt><dd>{perfil.endereco || <span className="vazio">Não informado</span>}</dd></div>}
          </dl>
        </section>

        <div className="perfil-col">
          {RECURSOS.trocarSenha && (
            <section className="card panel pad">
              <header className="panel-head flat"><h2>Segurança</h2></header>
              <div className="seg-linha">
                <div><b>Senha</b><span className="pontos" aria-hidden="true">••••••••</span></div>
                <button className="btn-outline btn-sm" onClick={() => setModal('senha')}>Alterar senha</button>
              </div>
            </section>
          )}
          <section className="card panel pad seg-linha">
            <div><h2>Sair da conta</h2><p className="sub-sm">Encerra a sessão neste aparelho.</p></div>
            <button className="btn-outline btn-sm" onClick={sair}>Sair</button>
          </section>
        </div>
      </div>

      {modal === 'editar' && <EditarPerfilModal perfil={perfil} onClose={() => setModal(null)} onAtualizado={setPerfil} avisar={mostrar} />}
      {modal === 'senha' && <SenhaModal onClose={() => setModal(null)} onSucesso={() => { setModal(null); mostrar('Senha alterada com sucesso.') }} />}
      {toast}
    </div>
  )
}
