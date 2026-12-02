import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AuthShell from '../components/AuthShell.jsx'
import { redefinirSenha } from '../services/api.js'

export default function RedefinirSenha() {
  const [params] = useSearchParams()
  const token = params.get('token') || ''
  const [senha, setSenha] = useState('')
  const [confirmar, setConfirmar] = useState('')
  const [ver, setVer] = useState(false)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [pronto, setPronto] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    if (senha.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.')
    if (senha !== confirmar) return setErro('As senhas não são iguais.')
    setErro(''); setEnviando(true)
    try { await redefinirSenha(token, senha); setPronto(true) }
    catch (err) { setErro(err.response?.data?.message || 'Não foi possível redefinir. Tente de novo.') }
    finally { setEnviando(false) }
  }

  if (!token) {
    return (
      <AuthShell titulo="Link inválido" subtitulo="Este link de redefinição não está completo.">
        <p className="auth-alt" style={{ marginTop: 0 }}><Link to="/esqueci-senha">Pedir um novo link</Link></p>
      </AuthShell>
    )
  }

  return (
    <AuthShell titulo="Nova senha" subtitulo="Escolha uma nova senha para a sua conta.">
      {pronto ? (
        <>
          <p className="auth-ok" role="status">Senha redefinida com sucesso. Agora você já pode entrar.</p>
          <Link className="btn-gold full" to="/login" style={{ textAlign: 'center' }}>Ir para o login</Link>
        </>
      ) : (
        <form onSubmit={enviar} noValidate>
          <label className="field">Nova senha
            <span className="pass">
              <input name="senha" type={ver ? 'text' : 'password'} autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} autoFocus />
              <button type="button" onClick={() => setVer(!ver)} aria-pressed={ver}>{ver ? 'Ocultar' : 'Mostrar'}</button>
            </span>
          </label>
          <label className="field">Confirmar nova senha
            <input name="confirmar" type={ver ? 'text' : 'password'} autoComplete="new-password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} />
          </label>
          {erro && <p className="auth-error" role="alert">{erro}{erro.includes('Link') && <> <Link to="/esqueci-senha">Pedir novo link</Link></>}</p>}
          <button className="btn-gold full" disabled={enviando}>{enviando ? 'Salvando...' : 'Redefinir senha'}</button>
        </form>
      )}
    </AuthShell>
  )
}
