import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import { useAuth, homeDoPerfil } from '../auth/AuthContext.jsx'
import { RECURSOS } from '../config/recursos.js'

export default function Login() {
  const { usuario, entrar } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [ver, setVer] = useState(false)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  if (usuario) return <Navigate to={homeDoPerfil(usuario)} replace />

  async function enviar(e) {
    e.preventDefault()
    setErro(''); setEnviando(true)
    try {
      const u = await entrar(email.trim(), senha)
      navigate(homeDoPerfil(u), { replace: true })
    } catch (err) {
      setErro(err.response?.status === 401 || err.response?.status === 403 ? (err.response?.data?.message || 'E-mail ou senha incorretos.') : (err.response?.data?.message || 'Não foi possível entrar. Verifique a conexão e tente de novo.'))
    } finally { setEnviando(false) }
  }

  return (
    <AuthShell titulo="Entrar" subtitulo="Acesse sua conta para continuar.">
      <form onSubmit={enviar} noValidate>
        <label className="field">E-mail
          <input name="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" required autoFocus />
        </label>
        <label className="field">Senha
          <span className="pass">
            <input name="senha" type={ver ? 'text' : 'password'} autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="Sua senha" required />
            <button type="button" onClick={() => setVer(!ver)} aria-pressed={ver}>{ver ? 'Ocultar' : 'Mostrar'}</button>
          </span>
        </label>
        {RECURSOS.esqueciSenha && <Link className="forgot" to="/esqueci-senha">Esqueci minha senha</Link>}
        {erro && <p className="auth-error" role="alert">{erro}</p>}
        <button className="btn-gold full" disabled={enviando || !email || !senha}>{enviando ? 'Entrando...' : 'Entrar'}</button>
      </form>
      <p className="auth-alt">Ainda não tem conta? <Link to="/cadastro">Criar conta</Link></p>
    </AuthShell>
  )
}
