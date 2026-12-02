import { useEffect, useState } from 'react'
import Avatar from '../components/Avatar.jsx'
import Icon from '../components/Icon.jsx'
import { BarrasSvg } from '../components/Graficos.jsx'
import { getRelatorios } from '../services/api.js'
import { brl, toIso, addDias, MESES, SEMANA } from '../utils/format.js'
import './financeiro.css'
import './relatorios.css'

const PRESETS = [['30d', 'Últimos 30 dias'], ['mes', 'Este mês'], ['mesAnt', 'Mês anterior'], ['90d', 'Últimos 90 dias'], ['custom', 'Personalizado']]
const DIAS_SEMANA = [1, 2, 3, 4, 5, 6, 0] // segunda a domingo
const br = (iso) => iso.split('-').reverse().join('/')

function intervalo(p) {
  const h = new Date(); h.setHours(0, 0, 0, 0)
  if (p === '30d') return [addDias(toIso(h), -29), toIso(h)]
  if (p === '90d') return [addDias(toIso(h), -89), toIso(h)]
  const base = new Date(h.getFullYear(), h.getMonth() + (p === 'mesAnt' ? -1 : 0), 1)
  return [toIso(base), toIso(new Date(base.getFullYear(), base.getMonth() + 1, 0))]
}
const curto = (iso) => { const d = new Date(iso + 'T00:00'); return `${d.getDate()} ${MESES[d.getMonth()]}` }

function baixarCsv(d, inicio, fim) {
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`
  const linhas = [['Grupo', 'Cliente', 'Visitas', 'Gasto (R$)', 'Última visita', 'Dias sem vir'].map(q).join(';')]
  d.clientesFrequentes.forEach((c) => linhas.push(['Frequente', c.cliente, c.visitas, c.gasto.toFixed(2).replace('.', ','), br(c.ultimaVisita), ''].map(q).join(';')))
  d.clientesSemRetorno.forEach((c) => linhas.push(['Sem retorno', c.cliente, '', '', br(c.ultimaVisita), c.diasSemVir].map(q).join(';')))
  const blob = new Blob(['\uFEFF' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = `clientes_${inicio}_${fim}.csv`
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url)
}

export default function Relatorios() {
  const hoje = toIso(new Date())
  const [preset, setPreset] = useState('30d')
  const [cIni, setCIni] = useState(addDias(hoje, -59))
  const [cFim, setCFim] = useState(hoje)
  const [dados, setDados] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erroApi, setErroApi] = useState('')

  const [inicio, fim] = preset === 'custom' ? [cIni, cFim] : intervalo(preset)
  const nDias = inicio && fim ? Math.round((new Date(fim + 'T00:00') - new Date(inicio + 'T00:00')) / 86400000) + 1 : 0
  const erroPeriodo = !inicio || !fim ? 'Informe as duas datas.' : nDias < 1 ? 'A data final precisa ser igual ou depois da inicial.' : nDias > 366 ? 'Escolha um período de até 1 ano.' : ''

  useEffect(() => {
    if (erroPeriodo) return
    let vivo = true
    setCarregando(true)
    setErroApi('')
    getRelatorios({ inicio, fim }).then((d) => { if (vivo) setDados(d) }).catch((e) => { if (vivo) setErroApi(e.response?.data?.message || 'Não foi possível carregar os relatórios.') }).finally(() => { if (vivo) setCarregando(false) })
    return () => { vivo = false }
  }, [inicio, fim, erroPeriodo])

  const r = dados?.resumo
  const maxServ = dados ? Math.max(1, ...dados.servicosMaisPedidos.map((s) => s.quantidade)) : 1

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="title">Relatórios</h1>
          <p className="sub">Movimento, horários de pico, desempenho da equipe e clientes.</p>
        </div>
        <div className="rel-acoes no-print">
          <button className="btn-outline" disabled={!dados} onClick={() => baixarCsv(dados, inicio, fim)}>Exportar clientes (CSV)</button>
          <button className="btn-outline" onClick={() => window.print()}>Imprimir</button>
        </div>
      </div>

      <section className="card fin-bar no-print">
        <div className="chips-periodo" role="group" aria-label="Período">
          {PRESETS.map(([id, nome]) => <button key={id} aria-pressed={preset === id} className={preset === id ? 'on' : ''} onClick={() => setPreset(id)}>{nome}</button>)}
        </div>
        {preset === 'custom' && (
          <div className="datas">
            <label>De <input type="date" value={cIni} max={cFim} onChange={(e) => setCIni(e.target.value)} /></label>
            <label>Até <input type="date" value={cFim} min={cIni} onChange={(e) => setCFim(e.target.value)} /></label>
          </div>
        )}
        <span className="fin-periodo">{erroPeriodo ? '' : `${curto(inicio)} ${inicio.slice(0, 4)} – ${curto(fim)} ${fim.slice(0, 4)}`}</span>
      </section>
      {erroPeriodo && <p className="auth-error" role="alert">{erroPeriodo}</p>}
      {erroApi && <p className="auth-error" role="alert">{erroApi}</p>}

      {!r ? (!erroPeriodo && <p className="sub">Carregando...</p>) : (
        <div className={carregando ? 'fin-loading' : ''}>
          <section className="stats fin-stats">
            <article className="card stat"><span className="chip gold"><Icon name="calendar" /></span><p className="stat-title">Agendamentos</p>
              <strong className="stat-value">{r.agendamentos}</strong><p className="stat-note">{r.concluidos} concluídos · {r.cancelados} cancelados{r.faltas > 0 && ` · ${r.faltas} faltas`}</p></article>
            <article className="card stat"><span className="chip green"><Icon name="scissors" /></span><p className="stat-title">Taxa de conclusão</p>
              <strong className="stat-value">{r.taxaConclusao}%</strong><p className="stat-note">{r.taxaCancelamento}% de cancelamento</p></article>
            <article className="card stat"><span className="chip purple"><Icon name="users" /></span><p className="stat-title">Clientes atendidos</p>
              <strong className="stat-value">{r.clientesUnicos}</strong><p className="stat-note">{r.clientesRecorrentes} recorrentes (2+ visitas)</p></article>
            <article className="card stat"><span className="chip gold"><Icon name="chart" /></span><p className="stat-title">Ocupação da equipe</p>
              <strong className="stat-value">{r.ocupacao}%</strong><p className="stat-note">horários agendados / disponíveis</p></article>
          </section>

          <div className="fin-grid dois">
            <section className="card panel pad">
              <header className="panel-head flat"><h2>Agendamentos por dia da semana</h2></header>
              <BarrasSvg titulo="Agendamentos por dia da semana" itens={DIAS_SEMANA.map((dia) => { const v = dados.porDiaSemana.find((x) => x.dia === dia).agendamentos; return { rotulo: SEMANA[dia], valor: v, dica: `${SEMANA[dia]}: ${v} agendamento${v === 1 ? '' : 's'}` } })} />
            </section>
            <section className="card panel pad">
              <header className="panel-head flat"><h2>Horários de pico</h2></header>
              {dados.porHorario.length === 0 ? <p className="sub-sm">Sem dados no período.</p> : <BarrasSvg titulo="Agendamentos por horário" itens={dados.porHorario.map((h) => ({ rotulo: h.hora.slice(0, 2) + 'h', valor: h.agendamentos, dica: `${h.hora}: ${h.agendamentos} agendamento${h.agendamentos === 1 ? '' : 's'}` }))} />}
            </section>
          </div>

          <div className="fin-grid dois">
            <section className="card panel pad">
              <header className="panel-head flat"><h2>Serviços mais pedidos</h2></header>
              {dados.servicosMaisPedidos.length === 0 ? <p className="sub-sm">Sem dados no período.</p> : (
                <ul className="rank">
                  {dados.servicosMaisPedidos.map((s) => (
                    <li key={s.servicoId}>
                      <div className="rank-top"><b>{s.nome}</b><span className="rank-val">{s.quantidade}</span></div>
                      <div className="rank-bar"><i style={{ width: `${(s.quantidade / maxServ) * 100}%` }} /></div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="card panel pad">
              <header className="panel-head flat"><h2>Desempenho da equipe</h2></header>
              {dados.barbeiros.length === 0 ? <p className="sub-sm">Sem dados no período.</p> : (
                <div className="table-wrap">
                  <table className="table compacta">
                    <thead><tr><th>Barbeiro</th><th className="num">Atend.</th><th className="num">Cancel.</th><th>Ocupação</th></tr></thead>
                    <tbody>
                      {dados.barbeiros.map((b) => (
                        <tr key={b.barbeiroId}>
                          <td><div className="who"><Avatar nome={b.nome} fotoUrl={b.fotoUrl} className={b.cor} /><b>{b.nome}</b></div></td>
                          <td className="num">{b.atendimentos}</td><td className="num">{b.cancelamentos}</td>
                          <td><div className="ocup"><div className="rank-bar"><i style={{ width: `${Math.min(100, b.ocupacao)}%` }} /></div><span>{b.ocupacao}%</span></div></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          <div className="fin-grid dois">
            <section className="card panel">
              <header className="panel-head"><div><h2>Clientes mais frequentes</h2><p className="sub-sm">Top 10 do período, por visitas concluídas</p></div></header>
              <div className="table-wrap">
                <table className="table compacta">
                  <thead><tr><th>Cliente</th><th className="num">Visitas</th><th className="num">Gasto</th><th>Última visita</th></tr></thead>
                  <tbody>
                    {dados.clientesFrequentes.length === 0 && <tr><td colSpan="4" className="muted">Sem dados no período.</td></tr>}
                    {dados.clientesFrequentes.map((c) => <tr key={c.cliente}><td><b>{c.cliente}</b></td><td className="num">{c.visitas}</td><td className="num">{brl(c.gasto, 2)}</td><td className="muted">{br(c.ultimaVisita)}</td></tr>)}
                  </tbody>
                </table>
              </div>
            </section>
            <section className="card panel">
              <header className="panel-head"><div><h2>Sem retorno há 30 dias ou mais</h2><p className="sub-sm">Clientes para chamar de volta (sem agendamento futuro)</p></div></header>
              <div className="table-wrap">
                <table className="table compacta">
                  <thead><tr><th>Cliente</th><th>Última visita</th><th className="num">Dias sem vir</th></tr></thead>
                  <tbody>
                    {dados.clientesSemRetorno.length === 0 && <tr><td colSpan="3" className="muted">Nenhum cliente nessa situação.</td></tr>}
                    {dados.clientesSemRetorno.map((c) => <tr key={c.cliente}><td><b>{c.cliente}</b></td><td className="muted">{br(c.ultimaVisita)}</td><td className="num"><span className="status wait">{c.diasSemVir} dias</span></td></tr>)}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
