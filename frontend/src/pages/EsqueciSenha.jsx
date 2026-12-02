import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import { esqueciSenha } from '../services/api.js'

export default function EsqueciSenha() {
  const [email, setEmail] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const [demo, setDemo] = useState(null)

  async function enviar(e) {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErro('Informe um e-mail válido.')
    setErro(''); setEnviando(true)
    try { const r = await esqueciSenha(email.trim()); setDemo(r?.demoToken || null); setEnviado(true) }
    catch { setErro('Não foi possível enviar agora. Tente de novo em instantes.') }
    finally { setEnviando(false) }
  }

  return (
    <AuthShell titulo="Esqueci minha senha" subtitulo="Informe o e-mail da sua conta para receber o link de redefinição.">
      {enviado ? (
        <>
          {/* mesma mensagem exista o e-mail ou não: não revelamos quem tem conta */}
          <p className="auth-ok" role="status">Se existir uma conta com esse e-mail, enviamos um link para redefinir a senha. Ele vale por 30 minutos.</p>
          {import.meta.env.DEV && demo && (
            <p className="auth-alt" style={{ marginTop: 0 }}>Modo demonstração (sem e-mail real): <Link to={`/redefinir-senha?token=${demo}`}>abrir o link de redefinição</Link></p>
          )}
          <p className="auth-alt"><Link to="/login">Voltar para o login</Link></p>
        </>
      ) : (
        <form onSubmit={enviar} noValidate>
          <label className="field">E-mail
            <input name="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" autoFocus />
          </label>
          {erro && <p className="auth-error" role="alert">{erro}</p>}
          <button className="btn-gold full" disabled={enviando}>{enviando ? 'Enviando...' : 'Enviar link'}</button>
          <p className="auth-alt"><Link to="/login">Voltar para o login</Link></p>
        </form>
      )}
    </AuthShell>
  )
}
