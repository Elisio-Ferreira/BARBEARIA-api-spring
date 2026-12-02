import Icon from './Icon.jsx'
import './auth.css'

export default function AuthShell({ titulo, subtitulo, children }) {
  return (
    <div className="auth">
      <aside className="auth-side">
        <div className="brand">
          <span className="brand-logo"><Icon name="scissors" size={26} stroke={1.6} /></span>
          <div><strong>Barber.</strong><small>Gestão</small></div>
        </div>
        <div className="auth-copy">
          <p className="auth-quote">Seu estilo,<br />nosso cuidado</p>
          <p>Gerencie sua barbearia ou agende seu próximo corte em poucos cliques.</p>
        </div>
        <small className="auth-foot">© Barber. Gestão</small>
      </aside>
      <main className="auth-main">
        <section className="card auth-card">
          <h1>{titulo}</h1>
          <p className="sub">{subtitulo}</p>
          {children}
        </section>
      </main>
    </div>
  )
}
