import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import RowMenu from '../components/RowMenu.jsx'
import RescheduleModal from '../components/RescheduleModal.jsx'
import CancelarModal from '../components/CancelarModal.jsx'
import ReceberModal from '../components/ReceberModal.jsx'
import Avatar from '../components/Avatar.jsx'
import { useToast } from '../components/Toast.jsx'
import { getDashboardAdmin, atualizarStatus, remarcarAgendamento } from '../services/api.js'
import { brl, STATUS, dataCurta } from '../utils/format.js'

export default function AdminHome() {
  const [dados, setDados] = useState(null)
  const [aba, setAba] = useState('Hoje')
  const [alvo, setAlvo] = useState(null) // { tipo: 'remarcar' | 'cancelar', item }
  const [toast, mostrar] = useToast()
  const navigate = useNavigate()

  const [erroCarga, setErroCarga] = useState('')
  const carregar = useCallback(() => getDashboardAdmin().then((d) => { setDados(d); setErroCarga('') }).catch((e) => setErroCarga(e.response?.data?.message || 'Não foi possível carregar o painel.')), [])
  useEffect(() => { carregar() }, [carregar])
  if (erroCarga) return <div className="page"><p className="auth-error" role="alert">{erroCarga}</p></div>
  if (!dados) return <div className="page"><p className="sub">Carregando...</p></div>

  const { resumo: r, agenda, equipe, balanco: b } = dados
  const proximo = agenda.find((a) => a.status === 'CONFIRMADO' || a.status === 'A_CONFIRMAR')?.id
  const pct = b.previsto ? Math.round((b.recebido / b.previsto) * 100) : 0
  const totalAtivos = agenda.filter((a) => a.status !== 'CANCELADO').length

  async function mudarStatus(item, status, mensagem) {
    try { await atualizarStatus(item.id, status); await carregar(); mostrar(mensagem) }
    catch (e) { mostrar(e.response?.data?.message || 'Não foi possível atualizar. Tente de novo.', 'erro') }
  }
  function acao(item, a) {
    if (a === 'confirmar') mudarStatus(item, 'CONFIRMADO', `Agendamento de ${item.cliente} confirmado.`)
    else if (a === 'concluir') setAlvo({ tipo: 'receber', item })
    else if (a === 'falta') mudarStatus(item, 'FALTA', `Falta de ${item.cliente} registrada.`)
    else setAlvo({ tipo: a, item })
  }
  async function remarcar(data, hora) {
    await remarcarAgendamento(alvo.item.id, { data, hora })
    const nome = alvo.item.cliente
    setAlvo(null); await carregar()
    mostrar(`${nome} remarcado(a) para ${dataCurta(data)} às ${hora}.`)
  }
  async function cancelar(motivo) {
    const item = alvo.item
    try { await atualizarStatus(item.id, 'CANCELADO', { motivo }); setAlvo(null); await carregar(); mostrar(`Agendamento de ${item.cliente} cancelado.`) }
    catch (e) { setAlvo(null); mostrar(e.response?.data?.message || 'Não foi possível cancelar. Tente de novo.', 'erro') }
  }

  async function receber({ forma, observacoes }) {
    const item = alvo.item
    try { await atualizarStatus(item.id, 'CONCLUIDO', { formaPagamento: forma, valor: item.preco, observacoes }); setAlvo(null); await carregar(); mostrar(`Pagamento de ${item.cliente} registrado (${brl(item.preco, 2)}).`) }
    catch (e) { setAlvo(null); await carregar(); mostrar(e.response?.data?.message || e.message || 'Não foi possível registrar. Tente de novo.', 'erro') }
  }

  const cards = [
    { icone: 'calendar', cor: 'gold', titulo: 'Agendamentos hoje', valor: r.agendamentosHoje, nota: <><b className={r.variacaoOntem >= 0 ? 'pos' : ''}>{r.variacaoOntem >= 0 ? '+' : ''}{r.variacaoOntem}</b> em relação a ontem</> },
    { icone: 'card', cor: 'green', titulo: 'Faturamento hoje', valor: brl(r.faturamentoHoje), nota: `${r.concluidos} atendimentos concluídos` },
    { icone: 'users', cor: 'purple', titulo: 'Clientes hoje', valor: r.clientesHoje, nota: 'clientes diferentes na agenda' },
    { icone: 'scissors', cor: 'gold', titulo: 'A realizar hoje', valor: r.aRealizar, nota: `${r.confirmados} confirmados · ${r.aConfirmar} a confirmar` },
  ]

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="title">Bom dia, {dados.nome}!</h1>
          <p className="sub">Acompanhe o movimento da sua Barbearia hoje.</p>
        </div>
        <button className="btn-gold" onClick={() => navigate('/admin/agendar')}><Icon name="plus" /> Novo Agendamento</button>
      </div>

      <section className="stats">
        {cards.map((c) => (
          <article key={c.titulo} className="card stat">
            <span className={`chip ${c.cor}`}><Icon name={c.icone} /></span>
            <p className="stat-title">{c.titulo}</p>
            <strong className="stat-value">{c.valor}</strong>
            <p className="stat-note">{c.nota}</p>
          </article>
        ))}
      </section>

      <div className="grid-main">
        <section className="card panel">
          <header className="panel-head">
            <div>
              <h2>Agenda hoje</h2>
              <p className="sub-sm">{totalAtivos} agendamentos | {equipe.length} barbeiros trabalhando</p>
            </div>
            <div className="tabs">
              {['Hoje', 'Semana', 'Mês'].map((t) => (
                <button key={t} className={aba === t ? 'on' : ''} onClick={() => (t === 'Hoje' ? setAba(t) : navigate(`/admin/agenda?visao=${t === 'Semana' ? 'semana' : 'mes'}`))}>{t}</button>
              ))}
            </div>
          </header>

          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Horário</th><th>Cliente / serviço</th><th>Barbeiro</th><th>Status</th><th /></tr></thead>
              <tbody>
                {agenda.length === 0 && <tr><td colSpan="5" className="muted">Nenhum agendamento para hoje.</td></tr>}
                {agenda.map((a) => {
                  const s = STATUS[a.status]
                  return (
                    <tr key={a.id} className={(a.id === proximo ? 'next ' : '') + (a.status === 'CANCELADO' ? 'cancelled' : '')}>
                      <td><b>{a.horario}</b>{a.id === proximo && <small className="next-tag">Próximo</small>}</td>
                      <td><b>{a.cliente}</b><small>{a.servico} · {a.duracao} min</small></td>
                      <td className="muted">{a.barbeiro}</td>
                      <td><span className={`status ${s.classe}`}>{s.texto}</span></td>
                      <td><RowMenu status={a.status} onAction={(x) => acao(a, x)} /></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <footer className="panel-foot"><button className="link" onClick={() => navigate('/admin/agenda')}>Ver agenda completa <Icon name="chevron" size={16} /></button></footer>
        </section>

        <div className="side-col">
          <section className="card panel">
            <header className="panel-head">
              <div><h2>Equipe hoje</h2><p className="sub-sm">Disponibilidade dos profissionais</p></div>
              <Icon name="dots" />
            </header>
            <ul className="team">
              {equipe.map((m) => (
                <li key={m.id}>
                  <Avatar nome={m.nome} fotoUrl={m.fotoUrl} className={m.cor} />
                  <div><b>{m.nome}</b><small>{m.agendamentos} agendamento{m.agendamentos === 1 ? '' : 's'}</small></div>
                  <small className="muted">{m.expediente}</small>
                </li>
              ))}
            </ul>
            <footer className="panel-foot"><button className="link" onClick={() => navigate('/admin/barbeiros')}>Gerenciar equipe <Icon name="chevron" size={16} /></button></footer>
          </section>

          <section className="card balance">
            <header className="panel-head flat"><h2>Balanço do dia</h2><span className="gold-text"><Icon name="card" /></span></header>
            <p className="sub-sm">Faturamento previsto</p>
            <strong className="big">{brl(b.previsto, 2)}</strong>
            <div className="progress"><i style={{ width: `${pct}%` }} /></div>
            <div className="balance-row"><small>Recebido {brl(b.recebido)}</small><small>A receber {brl(b.aReceber)}</small></div>
            <button className="link" onClick={() => navigate('/admin/financeiro')}>Ver financeiro <Icon name="chevron" size={16} /></button>
          </section>
        </div>
      </div>

      {alvo?.tipo === 'remarcar' && <RescheduleModal agendamento={alvo.item} onClose={() => setAlvo(null)} onSalvar={remarcar} />}
      {alvo?.tipo === 'receber' && <ReceberModal item={alvo.item} onClose={() => setAlvo(null)} onConfirmar={receber} />}
      {alvo?.tipo === 'cancelar' && <CancelarModal item={alvo.item} onClose={() => setAlvo(null)} onConfirmar={cancelar} />}
      {toast}
    </div>
  )
}
