import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { getFinanceiro } from '../services/api.js'
import { brl, toIso, addDias, MESES, dataCurta, nomeForma } from '../utils/format.js'
import './financeiro.css'

const PRESETS = [['hoje', 'Hoje'], ['7d', 'Últimos 7 dias'], ['mes', 'Este mês'], ['mesAnt', 'Mês anterior'], ['custom', 'Personalizado']]
const LIMITE_LINHAS = 12

function intervalo(p) {
  const h = new Date(); h.setHours(0, 0, 0, 0)
  if (p === 'hoje') return [toIso(h), toIso(h)]
  if (p === '7d') return [addDias(toIso(h), -6), toIso(h)]
  const base = new Date(h.getFullYear(), h.getMonth() + (p === 'mesAnt' ? -1 : 0), 1)
  return [toIso(base), toIso(new Date(base.getFullYear(), base.getMonth() + 1, 0))]
}
const curto = (iso) => { const d = new Date(iso + 'T00:00'); return `${d.getDate()} ${MESES[d.getMonth()]}` }
const rotulo = (a, b) => (a === b ? `${curto(a)} ${a.slice(0, 4)}` : `${curto(a)} – ${curto(b)} ${b.slice(0, 4)}`)

function maximoRedondo(max) {
  if (max <= 0) return 100
  const mag = 10 ** Math.floor(Math.log10(max)); const m = max / mag
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * mag
}

function baixarCsv(dados, inicio, fim) {
  const aspas = (v) => `"${String(v).replace(/"/g, '""')}"`
  const linhas = [['Data', 'Hora', 'Cliente', 'Serviço', 'Barbeiro', 'Valor (R$)'].map(aspas).join(';')]
  dados.lancamentos.forEach((l) => linhas.push([l.data.split('-').reverse().join('/'), l.hora, l.cliente, l.servico, l.barbeiro, l.valor.toFixed(2).replace('.', ',')].map(aspas).join(';')))
  const blob = new Blob(['\uFEFF' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' }) // BOM: o Excel abre com acentos certos
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = `financeiro_${inicio}_${fim}.csv`
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url)
}

export default function Financeiro() {
  const hoje = toIso(new Date())
  const [preset, setPreset] = useState('mes')
  const [cIni, setCIni] = useState(addDias(hoje, -29))
  const [cFim, setCFim] = useState(hoje)
  const [dados, setDados] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erroApi, setErroApi] = useState('')
  const [todas, setTodas] = useState(false)

  const [inicio, fim] = preset === 'custom' ? [cIni, cFim] : intervalo(preset)
  const dias = inicio && fim ? Math.round((new Date(fim + 'T00:00') - new Date(inicio + 'T00:00')) / 86400000) + 1 : 0
  const erroPeriodo = !inicio || !fim ? 'Informe as duas datas.' : dias < 1 ? 'A data final precisa ser igual ou depois da inicial.' : dias > 92 ? 'Escolha um período de até 92 dias.' : ''

  useEffect(() => {
    if (erroPeriodo) return
    let vivo = true
    setCarregando(true); setTodas(false)
    setErroApi('')
    getFinanceiro({ inicio, fim }).then((d) => { if (vivo) setDados(d) }).catch((e) => { if (vivo) setErroApi(e.response?.data?.message || 'Não foi possível carregar o financeiro.') }).finally(() => { if (vivo) setCarregando(false) })
    return () => { vivo = false }
  }, [inicio, fim, erroPeriodo])

  const r = dados?.resumo
  const variacao = r && r.faturamentoAnterior > 0 ? Math.round(((r.faturamento - r.faturamentoAnterior) / r.faturamentoAnterior) * 100) : null

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="title">Financeiro</h1>
          <p className="sub">Faturamento, recebimentos e desempenho da barbearia.</p>
        </div>
        <button className="btn-outline" disabled={!dados || !dados.lancamentos.length} onClick={() => baixarCsv(dados, inicio, fim)}>Exportar CSV</button>
      </div>

      <section className="card fin-bar">
        <div className="chips-periodo" role="group" aria-label="Período">
          {PRESETS.map(([id, nome]) => <button key={id} aria-pressed={preset === id} className={preset === id ? 'on' : ''} onClick={() => setPreset(id)}>{nome}</button>)}
        </div>
        {preset === 'custom' && (
          <div className="datas">
            <label>De <input type="date" value={cIni} max={cFim} onChange={(e) => setCIni(e.target.value)} /></label>
            <label>Até <input type="date" value={cFim} min={cIni} onChange={(e) => setCFim(e.target.value)} /></label>
          </div>
        )}
        <span className="fin-periodo">{erroPeriodo ? '' : rotulo(inicio, fim)}</span>
      </section>
      {erroPeriodo && <p className="auth-error" role="alert">{erroPeriodo}</p>}
      {erroApi && <p className="auth-error" role="alert">{erroApi}</p>}

      {!r ? (!erroPeriodo && <p className="sub">Carregando...</p>) : (
        <div className={carregando ? 'fin-loading' : ''}>
          <section className="stats fin-stats">
            <article className="card stat"><span className="chip green"><Icon name="card" /></span><p className="stat-title">Recebido</p>
              <strong className="stat-value">{brl(r.faturamento, 2)}</strong>
              <p className="stat-note">{variacao === null ? 'sem período anterior para comparar' : <><b className={variacao >= 0 ? 'pos' : 'neg'}>{variacao >= 0 ? '+' : ''}{variacao}%</b> vs período anterior</>}{r.estornado > 0 && ` · ${brl(r.estornado, 2)} estornados`}</p></article>
            <article className="card stat"><span className="chip gold"><Icon name="calendar" /></span><p className="stat-title">A receber</p>
              <strong className="stat-value">{brl(r.aReceber, 2)}</strong><p className="stat-note">{r.pendentes} atendimento{r.pendentes === 1 ? '' : 's'} ainda não concluído{r.pendentes === 1 ? '' : 's'}</p></article>
            <article className="card stat"><span className="chip purple"><Icon name="scissors" /></span><p className="stat-title">Atendimentos concluídos</p>
              <strong className="stat-value">{r.atendimentos}</strong><p className="stat-note">Ticket médio {brl(r.ticketMedio, 2)}</p></article>
            <article className="card stat"><span className="chip gold"><Icon name="close" /></span><p className="stat-title">Cancelamentos</p>
              <strong className="stat-value">{r.cancelamentos}</strong><p className="stat-note">{brl(r.valorCancelado, 2)} que deixaram de entrar</p></article>
          </section>

          <div className="fin-grid">
            <section className="card panel pad">
              <header className="panel-head flat"><h2>Valor dos atendimentos por dia</h2></header>
              <Grafico dados={dados.porDia} />
            </section>
            <section className="card panel pad">
              <header className="panel-head flat"><h2>Forma de pagamento</h2></header>
              <Ranking itens={dados.porPagamento.map((p) => ({ chave: p.forma, nome: p.nome || nomeForma(p.forma), valor: p.valor, n: p.atendimentos }))} total={r.faturamento} pct />
            </section>
          </div>

          <div className="fin-grid dois">
            <section className="card panel pad">
              <header className="panel-head flat"><h2>Por barbeiro</h2></header>
              <Ranking itens={dados.porBarbeiro.map((b) => ({ chave: b.barbeiroId, nome: b.nome, avatar: { cor: b.cor, txt: b.iniciais }, valor: b.valor, n: b.atendimentos }))} />
            </section>
            <section className="card panel pad">
              <header className="panel-head flat"><h2>Por serviço</h2></header>
              <Ranking itens={dados.porServico.map((s) => ({ chave: s.servicoId, nome: s.nome, valor: s.valor, n: s.atendimentos }))} />
            </section>
          </div>

          <section className="card panel">
            <header className="panel-head"><div><h2>Lançamentos</h2><p className="sub-sm">{dados.lancamentos.length} recebimento{dados.lancamentos.length === 1 ? '' : 's'} no período</p></div></header>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Data</th><th>Cliente / serviço</th><th>Barbeiro</th><th className="num">Valor</th></tr></thead>
                <tbody>
                  {dados.lancamentos.length === 0 && <tr><td colSpan="4" className="muted">Nenhum atendimento concluído neste período.</td></tr>}
                  {(todas ? dados.lancamentos : dados.lancamentos.slice(0, LIMITE_LINHAS)).map((l) => (
                    <tr key={l.id}>
                      <td><b>{dataCurta(l.data)}</b><small>{l.hora}</small></td>
                      <td><b>{l.cliente}</b><small>{l.servico}</small></td>
                      <td className="muted">{l.barbeiro}</td>
                      <td className="num"><b>{brl(l.valor, 2)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {dados.lancamentos.length > LIMITE_LINHAS && (
              <footer className="panel-foot"><button className="link" onClick={() => setTodas(!todas)}>{todas ? 'Mostrar menos' : `Mostrar todos (${dados.lancamentos.length})`}</button></footer>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

function Ranking({ itens, total, pct = false }) {
  if (itens.length === 0) return <p className="sub-sm">Sem dados no período.</p>
  const maior = Math.max(...itens.map((i) => i.valor))
  const soma = total || itens.reduce((t, i) => t + i.valor, 0)
  return (
    <ul className="rank">
      {itens.map((i) => (
        <li key={i.chave}>
          <div className="rank-top">
            {i.avatar && <span className={`avatar ${i.avatar.cor}`}>{i.avatar.txt}</span>}
            <b>{i.nome}</b>
            <span className="rank-val">{brl(i.valor, 2)}</span>
          </div>
          <div className="rank-bar"><i style={{ width: `${maior ? (i.valor / maior) * 100 : 0}%` }} /></div>
          <small>{i.n} atendimento{i.n === 1 ? '' : 's'}{pct && soma ? ` · ${Math.round((i.valor / soma) * 100)}%` : ''}</small>
        </li>
      ))}
    </ul>
  )
}

function Grafico({ dados }) {
  const W = 720, H = 250, L = 62, R = 10, T = 12, B = 30
  const topo = maximoRedondo(Math.max(0, ...dados.map((d) => d.valor)))
  const n = dados.length; const bw = (W - L - R) / n
  const y = (v) => T + (H - T - B) * (1 - v / topo)
  const passoX = Math.max(1, Math.ceil(n / 12))
  const total = dados.reduce((t, d) => t + d.valor, 0)
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Faturamento por dia. Total no período: ${brl(total, 2)}.`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const v = (topo * i) / 4
        return <g key={i}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text x={L - 8} y={y(v) + 4} textAnchor="end">{brl(v)}</text></g>
      })}
      {dados.map((d, i) => {
        const h = Math.max(0, y(0) - y(d.valor)); const x = L + i * bw
        return (
          <g key={d.data}>
            <rect className="hit" x={x} y={T} width={bw} height={H - T - B} />
            {d.valor > 0 && <rect className="bar" x={x + bw * 0.18} y={y(d.valor)} width={Math.max(2, bw * 0.64)} height={h} rx="3" />}
            <title>{`${dataCurta(d.data)}: ${brl(d.valor, 2)} (${d.atendimentos} atendimento${d.atendimentos === 1 ? '' : 's'})`}</title>
            {i % passoX === 0 && <text x={x + bw / 2} y={H - 10} textAnchor="middle">{Number(d.data.slice(8))}</text>}
          </g>
        )
      })}
    </svg>
  )
}
