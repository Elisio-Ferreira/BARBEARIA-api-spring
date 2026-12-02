import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { login, cadastrar } from '../services/api.js'
import { lerSessao, gravarSessao, limparSessao } from '../services/sessao.js'

const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)
// ADMIN -> painel; BARBEIRO -> só a agenda e o perfil; CLIENTE -> área do cliente
export const homeDoPerfil = (u) => (u.perfil === 'ADMIN' ? '/admin' : u.perfil === 'BARBEIRO' ? '/admin/agenda' : '/cliente')

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(lerSessao)

  const abrirSessao = (s) => { gravarSessao(s); setSessao(s); return s.usuario }
  const entrar = async (email, senha) => abrirSessao(await login(email, senha))
  const criarConta = async (dados) => abrirSessao(await cadastrar(dados))
  // atualiza só os dados do usuário; os tokens são relidos do armazenamento porque o http pode ter renovado o accessToken
  const atualizarPerfil = (parcial) => setSessao((s) => { const atual = lerSessao() || s; const n = { ...atual, usuario: { ...atual.usuario, ...parcial } }; gravarSessao(n); return n })
  const sair = useCallback(() => { limparSessao(); setSessao(null) }, [])

  // o cliente HTTP avisa quando não consegue mais renovar o token
  useEffect(() => {
    window.addEventListener('auth:expirou', sair)
    return () => window.removeEventListener('auth:expirou', sair)
  }, [sair])

  return <AuthCtx.Provider value={{ usuario: sessao?.usuario || null, entrar, criarConta, sair, atualizarPerfil }}>{children}</AuthCtx.Provider>
}

// Protege um grupo de rotas por perfil. (Só UX: quem garante a segurança é o Spring Security.)
export function RequireRole({ perfis, children }) {
  const { usuario } = useAuth()
  if (!usuario) return <Navigate to="/login" replace />
  if (!perfis.includes(usuario.perfil)) return <Navigate to={homeDoPerfil(usuario)} replace />
  return children
}

// Telas só do administrador (o barbeiro volta para a agenda)
export function SoAdmin({ children }) {
  const { usuario } = useAuth()
  return usuario?.perfil === 'ADMIN' ? children : <Navigate to="/admin/agenda" replace />
}

export function Raiz() {
  const { usuario } = useAuth()
  return <Navigate to={usuario ? homeDoPerfil(usuario) : '/login'} replace />
}
