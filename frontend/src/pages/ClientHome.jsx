import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { getDashboardCliente } from '../services/api.js'
import { STATUS } from '../utils/format.js'

export default function ClientHome() {
  const [dados, setDados] = useState(null)
  const navigate = useNavigate()
  const [erro, setErro] = useState('')
  useEffect(() => { getDashboardCliente().then(setDados).catch((e) => setErro(e.response?.data?.message || 'Não foi possível carregar seus dados.')) }, [])
  if (erro) return <div className="page"><p className="auth-error" role="alert">{erro}</p></div>
  if (!dados) return <div className="page"><p className="sub">Carregando...</p></div>

  const { proximoAgendamento: p, horariosHoje, servicosDestaque } = dados
  const agendar = () => navigate('/cliente/agendar')

  const atalhos = [
    { icone: 'calendar', cor: 'gold', titulo: 'Agendar horário', texto: 'Escolha o serviço, barbeiro e o melhor horário.', to: '/cliente/agendar' },
    { icone: 'scissors', cor: 'green', titulo: 'Ver serviços', texto: 'Conheça todos os serviços da barbearia.', to: '/cliente/servicos' },
    { icone: 'user', cor: 'purple', titulo: 'Nossos barbeiros', texto: 'Veja o perfil e especialidades de cada profissional.', to: '/cliente/barbeiros' },
  ]

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-text">
          <small>BEM-VINDO(A),</small>
          <h1>{dados.nome}!</h1>
          <p>Cuide do seu estilo. Agende seu horário e mantenha seu visual sempre em dia.</p>
          <button className="btn-gold" onClick={agendar}><Icon name="calendar" /> Agendar agora <Icon name="chevron" size={16} /></button>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="chair" />
          <span className="slogan">Seu estilo,<br />nosso cuidado</span>
        </div>
      </section>

      <section className="shortcuts">
        {atalhos.map((a) => (
          <button key={a.titulo} className="card shortcut" onClick={() => navigate(a.to)}>
            <span className={`chip lg ${a.cor}`}><Icon name={a.icone} size={26} /></span>
            <span className="shortcut-text"><b>{a.titulo}</b><small>{a.texto}</small></span>
            <Icon name="chevron" size={16} />
          </button>
        ))}
      </section>

      <div className="grid-client">
        <div className="left-col">
          <section className="card panel pad">
            <header className="panel-head flat">
              <h2 className="with-icon"><span className="gold-text"><Icon name="calendar" /></span> Próximo agendamento</h2>
              <button className="link sm" onClick={() => navigate('/cliente/agendamentos')}>Ver todos <Icon name="chevron" size={14} /></button>
            </header>
            {p ? (
              <div className="appt" role="button" tabIndex={0} onClick={() => navigate('/cliente/agendamentos')} onKeyDown={(e) => e.key === 'Enter' && navigate('/cliente/agendamentos')}>
                <div className="appt-date"><small>{p.diaSemana}</small><strong>{p.dia}</strong><small>{p.mes}</small></div>
                <b className="appt-time">{p.hora}</b>
                <div className="appt-info">
                  <b>{p.servico}</b>
                  <small><Icon name="user" size={15} /> {p.barbeiro}</small>
                </div>
                <span className={`status ${STATUS[p.status].classe}`}>{STATUS[p.status].texto}</span>
                <Icon name="chevron" size={16} />
              </div>
            ) : (
              <div className="empty-card" style={{ padding: '18px 0 6px' }}>
                <span>Você não tem nenhum horário marcado.</span>
                <button className="btn-gold btn-sm" onClick={agendar}>Agendar horário</button>
              </div>
            )}
          </section>

          <section className="card panel pad">
            <header className="panel-head flat">
              <div><h2>Serviços em destaque</h2><p className="sub-sm">Os serviços mais procurados por nossos clientes</p></div>
              <button className="link sm" onClick={() => navigate('/cliente/servicos')}>Ver todos <Icon name="chevron" size={14} /></button>
            </header>
            <div className="featured">
              {servicosDestaque.map((s) => (
                <button key={s.id} className="feat" onClick={() => navigate(`/cliente/agendar?servico=${s.id}`)}>
                  <span className={`chip ${s.cor} round`}><Icon name={s.icone} size={22} /></span>
                  <b>{s.nome}</b>
                  <small>{s.descricao}</small>
                  <Icon name="chevron" size={14} />
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="side-col">
          <section className="card panel pad">
            <header className="panel-head flat">
              <h2 className="with-icon"><span className="chip gold sm"><Icon name="calendar" size={16} /></span> Horários disponíveis hoje</h2>
              <Icon name="chevron" size={16} />
            </header>
            {horariosHoje.length ? (
              <div className="slots">{horariosHoje.map((h) => <button key={h} onClick={agendar}>{h}</button>)}</div>
            ) : (
              <p className="sub-sm">Não há mais horários livres hoje. Veja os próximos dias.</p>
            )}
            <button className="more" onClick={agendar}>Ver mais horários <Icon name="chevron" size={14} /></button>
          </section>

          <section className="cta-dark">
            <span className="chip dark"><Icon name="scissors" /></span>
            <h3>Seu próximo corte te espera!</h3>
            <p>Agende e mantenha seu visual sempre em dia.</p>
            <button className="btn-gold" onClick={agendar}><Icon name="calendar" /> Agendar horário <Icon name="chevron" size={16} /></button>
          </section>
        </div>
      </div>
    </div>
  )
}
