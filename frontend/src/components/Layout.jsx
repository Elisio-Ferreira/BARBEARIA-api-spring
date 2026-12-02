import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import Icon from './Icon.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import Avatar, { ConteudoAvatar } from './Avatar.jsx'
import { getAgenda } from '../services/api.js'
import { RECURSOS } from '../config/recursos.js'
import { toIso } from '../utils/format.js'

const linkClass = ({ isActive }) => 'menu-item' + (isActive ? ' active' : '')

export default function Layout({ role, menu, client = false }) {
  const { usuario, sair } = useAuth()

  // selo do menu "Agenda" = agendamentos aguardando confirmação (próximos 90 dias)
  const [pendentes, setPendentes] = useState(0)
  const ehAdmin = usuario?.perfil === 'ADMIN'
  useEffect(() => {
    if (!ehAdmin) return
    let vivo = true
    const buscar = () => {
      const ini = new Date(); const fim = new Date(); fim.setDate(fim.getDate() + 90)
      getAgenda({ inicio: toIso(ini), fim: toIso(fim), status: 'A_CONFIRMAR' }).then((l) => { if (vivo) setPendentes(l.length) }).catch(() => {})
    }
    buscar(); window.addEventListener('agenda:mudou', buscar)
    return () => { vivo = false; window.removeEventListener('agenda:mudou', buscar) }
  }, [ehAdmin])

  if (!usuario) return null
  const papel = { ADMIN: 'Administrador', BARBEIRO: 'Barbeiro', CLIENTE: 'Cliente' }[usuario.perfil]
  const hoje = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-logo"><Icon name="scissors" size={26} stroke={1.6} /></span>
          <div><strong>Barber.</strong><small>{role}</small></div>
        </div>

        {!client && usuario.perfil === 'ADMIN' && <p className="menu-label">Menu</p>}
        <nav className="menu">
          {menu.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {(() => { const n = item.to === '/admin/agenda' ? pendentes : item.badge; return n ? <em className="badge" title={item.to === '/admin/agenda' ? `${n} a confirmar` : undefined}>{n}</em> : null })()}
            </NavLink>
          ))}
        </nav>

        {!client && usuario.perfil === 'ADMIN' && RECURSOS.configuracoes && (
          <>
            <p className="menu-label">Sistema</p>
            <nav className="menu">
              {RECURSOS.configuracoes && <NavLink to="/admin/configuracoes" className={linkClass}><Icon name="gear" /><span>Configurações</span></NavLink>}
            </nav>
          </>
        )}

        <div className="sidebar-user">
          <NavLink to={client ? '/cliente/perfil' : '/admin/perfil'} className="user-link" title="Meu perfil">
            <Avatar nome={usuario.nome} fotoUrl={usuario.fotoUrl} className="gold" />
            <div><strong>{usuario.nome}</strong><small>{papel}</small></div>
          </NavLink>
          <button className="switch" onClick={sair} title="Sair" aria-label="Sair da conta"><Icon name="logout" /></button>
        </div>
      </aside>

      <div className="content">
        <header className="topbar">
          <label className="search">
            <Icon name="search" size={20} />
            <input placeholder={client ? 'Buscar barbeiros, serviços...' : 'Buscar...'} />
          </label>
          <div className="topbar-right">
            <button className="bell" aria-label="Notificações"><Icon name="bell" size={22} /><i /></button>
            {client ? (
              <NavLink to="/cliente/perfil" className="avatar soft" aria-label="Meu perfil" title="Meu perfil"><ConteudoAvatar nome={usuario.nome} fotoUrl={usuario.fotoUrl} /></NavLink>
            ) : (
              <div className="today"><small>HOJE</small><span>{hoje}</span></div>
            )}
          </div>
        </header>
        <main><Outlet /></main>
      </div>
    </div>
  )
}
