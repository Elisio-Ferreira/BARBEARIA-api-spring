import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import { useAuth, homeDoPerfil } from '../auth/AuthContext.jsx'

export default function Cadastro() {
  const { usuario, criarConta } = useAuth()
  const navigate = useNavigate()
  const [f, setF] = useState({ nome: '', email: '', telefone: '', endereco: '', senha: '', confirmar: '' })
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const set = (campo) => (e) => setF({ ...f, [campo]: e.target.value })

  if (usuario) return <Navigate to={homeDoPerfil(usuario)} replace />

  function validar() {
    if (f.nome.trim().length < 2) return 'Informe seu nome.'
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return 'Informe um e-mail válido.'
    if (f.telefone.replace(/\D/g, '').length < 8) return 'Informe seu telefone com DDD.'
    if (f.senha.length < 6) return 'A senha precisa ter pelo menos 6 caracteres.'
    if (f.senha !== f.confirmar) return 'As senhas não são iguais.'
    return ''
  }

  async function enviar(e) {
    e.preventDefault()
    const msg = validar()
    if (msg) return setErro(msg)
    setErro(''); setEnviando(true)
    try {
      const u = await criarConta({ nome: f.nome.trim(), email: f.email.trim(), telefone: f.telefone.trim(), endereco: f.endereco.trim(), senha: f.senha })
      navigate(homeDoPerfil(u), { replace: true })
    } catch (err) {
      setErro(err.response?.data?.message || (err.response?.status === 409 ? 'Este e-mail já está cadastrado.' : 'Não foi possível criar a conta. Tente de novo.'))
    } finally { setEnviando(false) }
  }

  return (
    <AuthShell titulo="Criar conta" subtitulo="Cadastre-se para agendar seus horários.">
      <form onSubmit={enviar} noValidate>
        <label className="field">Nome completo
          <input name="nome" autoComplete="name" value={f.nome} onChange={set('nome')} autoFocus />
        </label>
        <label className="field">E-mail
          <input name="email" type="email" autoComplete="username" value={f.email} onChange={set('email')} />
        </label>
        <label className="field">Telefone
          <input name="telefone" type="tel" autoComplete="tel" value={f.telefone} onChange={set('telefone')} placeholder="(83) 90000-0000" />
        </label>
        <label className="field">Endereço (opcional)
          <input name="endereco" autoComplete="street-address" value={f.endereco} onChange={set('endereco')} />
        </label>
        <div className="field-row">
          <label className="field">Senha
            <input name="senha" type="password" autoComplete="new-password" value={f.senha} onChange={set('senha')} />
          </label>
          <label className="field">Confirmar senha
            <input name="confirmar" type="password" autoComplete="new-password" value={f.confirmar} onChange={set('confirmar')} />
          </label>
        </div>
        {erro && <p className="auth-error" role="alert">{erro}</p>}
        <button className="btn-gold full" disabled={enviando}>{enviando ? 'Criando conta...' : 'Criar conta'}</button>
      </form>
      <p className="auth-alt">Já tem conta? <Link to="/login">Entrar</Link></p>
    </AuthShell>
  )
}
