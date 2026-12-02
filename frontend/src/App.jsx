import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import AdminHome from './pages/AdminHome.jsx'
import ClientHome from './pages/ClientHome.jsx'
import Placeholder from './pages/Placeholder.jsx'
import Booking from './pages/Booking.jsx'
import MeusAgendamentos from './pages/MeusAgendamentos.jsx'
import Login from './pages/Login.jsx'
import Cadastro from './pages/Cadastro.jsx'
import Clientes from './pages/Clientes.jsx'
import Servicos from './pages/Servicos.jsx'
import Barbeiros from './pages/Barbeiros.jsx'
import Agenda from './pages/Agenda.jsx'
import Financeiro from './pages/Financeiro.jsx'
import Perfil from './pages/Perfil.jsx'
import Configuracoes from './pages/Configuracoes.jsx'
import Relatorios from './pages/Relatorios.jsx'
import ServicosCliente from './pages/ServicosCliente.jsx'
import BarbeirosCliente from './pages/BarbeirosCliente.jsx'
import EsqueciSenha from './pages/EsqueciSenha.jsx'
import RedefinirSenha from './pages/RedefinirSenha.jsx'
import { RequireRole, SoAdmin, Raiz, useAuth } from './auth/AuthContext.jsx'
import { RECURSOS } from './config/recursos.js'

export const menuAdmin = [
  { to: '/admin', label: 'Visão Geral', icon: 'grid', end: true },
  { to: '/admin/agenda', label: 'Agenda', icon: 'calendar' },
  { to: '/admin/clientes', label: 'Clientes', icon: 'users' },
  { to: '/admin/barbeiros', label: 'Barbeiros', icon: 'scissors' },
  { to: '/admin/servicos', label: 'Serviços', icon: 'briefcase' },
  { to: '/admin/financeiro', label: 'Financeiro', icon: 'card' },
  { to: '/admin/relatorios', label: 'Relatórios', icon: 'chart' },
]
// O barbeiro vê só a própria agenda
export const menuBarbeiro = [{ to: '/admin/agenda', label: 'Minha agenda', icon: 'calendar' }]
export const menuCliente = [
  { to: '/cliente', label: 'Início', icon: 'home', end: true },
  { to: '/cliente/agendamentos', label: 'Meus Agendamentos', icon: 'calendar' },
  { to: '/cliente/servicos', label: 'Serviços', icon: 'scissors' },
  { to: '/cliente/barbeiros', label: 'Barbeiros', icon: 'user' },
  { to: '/cliente/perfil', label: 'Meu Perfil', icon: 'card' },
]

function LayoutAdmin() {
  const { usuario } = useAuth()
  return <Layout role={usuario.perfil === 'BARBEIRO' ? 'Barbeiro' : 'Gestão'} menu={usuario.perfil === 'BARBEIRO' ? menuBarbeiro : menuAdmin} />
}
function IndexAdmin() {
  const { usuario } = useAuth()
  return usuario.perfil === 'BARBEIRO' ? <Navigate to="/admin/agenda" replace /> : <AdminHome />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Raiz />} />
      <Route path="/login" element={<Login />} />
      <Route path="/cadastro" element={<Cadastro />} />
      {RECURSOS.esqueciSenha && <Route path="/esqueci-senha" element={<EsqueciSenha />} />}
      {RECURSOS.esqueciSenha && <Route path="/redefinir-senha" element={<RedefinirSenha />} />}

      <Route path="/admin" element={<RequireRole perfis={['ADMIN', 'BARBEIRO']}><LayoutAdmin /></RequireRole>}>
        <Route index element={<IndexAdmin />} />
        <Route path="agenda" element={<Agenda />} />
        <Route path="perfil" element={<Perfil />} />
        <Route path="agendar" element={<SoAdmin><Booking admin /></SoAdmin>} />
        <Route path="clientes" element={<SoAdmin><Clientes /></SoAdmin>} />
        <Route path="servicos" element={<SoAdmin><Servicos /></SoAdmin>} />
        <Route path="barbeiros" element={<SoAdmin><Barbeiros /></SoAdmin>} />
        <Route path="financeiro" element={<SoAdmin><Financeiro /></SoAdmin>} />
        <Route path="relatorios" element={<SoAdmin><Relatorios /></SoAdmin>} />
        {RECURSOS.configuracoes && <Route path="configuracoes" element={<SoAdmin><Configuracoes /></SoAdmin>} />}
        <Route path="*" element={<Placeholder />} />
      </Route>

      <Route path="/cliente" element={<RequireRole perfis={['CLIENTE']}><Layout role="Cliente" menu={menuCliente} client /></RequireRole>}>
        <Route index element={<ClientHome />} />
        <Route path="agendar" element={<Booking />} />
        <Route path="agendamentos" element={<MeusAgendamentos />} />
        <Route path="servicos" element={<ServicosCliente />} />
        <Route path="barbeiros" element={<BarbeirosCliente />} />
        <Route path="perfil" element={<Perfil />} />
        <Route path="*" element={<Placeholder />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
