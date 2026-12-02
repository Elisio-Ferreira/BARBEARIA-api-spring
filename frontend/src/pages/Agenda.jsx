import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Modal from '../components/Modal.jsx'
import Avatar from '../components/Avatar.jsx'
import RescheduleModal from '../components/RescheduleModal.jsx'
import CancelarModal from '../components/CancelarModal.jsx'
import ReceberModal from '../components/ReceberModal.jsx'
import { useToast } from '../components/Toast.jsx'
import { getAgenda, getBarbeirosAdmin, getBarbeiroDetalhe, atualizarStatus, remarcarAgendamento } from '../services/api.js'
import { expedienteDoDia, iniciaisDe } from '../services/adaptadores.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { brl, STATUS, SEMANA, MESES, toIso, dataExtenso, dataCurta } from '../utils/format.js'
import './agenda-page.css'

const ROW = 40 // altura (px) de 30 minutos na visão de dia
const mins = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
const hh = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:00`
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const addDias = (iso, n) => { const d = new Date(iso + 'T00:00'); d.setDate(d.getDate() + n); return toIso(d) }
const addMeses = (iso, n) => { const d = new Date(iso + 'T00:00'); d.setDate(1); d.setMonth(d.getMonth() + n); return toIso(d) }
const segunda = (iso) => { const d = new Date(iso + 'T00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return toIso(d) }
const SEG_A_DOM = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']

function intervalo(visao, data) {
  if (visao === 'dia') return [data, data]
  if (visao === 'semana') { const i = segunda(data); return [i, addDias(i, 6)] }
  const primeiro = data.slice(0, 8) + '01'
  const ult = new Date(primeiro + 'T00:00'); ult.setMonth(ult.getMonth() + 1); ult.setDate(0)
  return [segunda(primeiro), addDias(segunda(toIso(ult)), 6)]
}

const ACOES = {
  A_CONFIRMAR: [['confirmar', 'Confirmar', 'btn-gold btn-sm'], ['remarcar', 'Remarcar', 'btn-outline btn-sm'], ['falta', 'Marcar falta', 'btn-outline btn-sm'], ['cancelar', 'Cancelar agendamento', 'link-danger']],
  CONFIRMADO: [['concluir', 'Marcar como concluído', 'btn-gold btn-sm'], ['remarcar', 'Remarcar', 'btn-outline btn-sm'], ['falta', 'Marcar falta', 'btn-outline btn-sm'], ['cancelar', 'Cancelar agendamento', 'link-danger']],
}

export default function Agenda() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const hoje = toIso(new Date())
  const visaoUrl = params.get('visao')
  const [visao, setVisao] = useState(['dia', 'semana', 'mes'].includes(visaoUrl) ? visaoUrl : 'dia')
  const [data, setData] = useState(hoje)
  const [lista, setLista] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [barbeiros, setBarbeiros] = useState([])
  const { usuario } = useAuth()
  const souBarbeiro = usuario.perfil === 'BARBEIRO' // o barbeiro vê só a própria agenda
  const [erroCarga, setErroCarga] = useState('')
  const [fb, setFb] = useState(souBarbeiro ? String(usuario.barbeiroId) : 'todos')
  const [fs, setFs] = useState('todos')
  const [canc, setCanc] = useState(false)
  const [detalhe, setDetalhe] = useState(null)
  const [alvo, setAlvo] = useState(null)
  const [toast, mostrar] = useToast()
  const [ini, fim] = intervalo(visao, data)

  const filtroApi = souBarbeiro ? usuario.barbeiroId : undefined
  const carregar = useCallback(() => getAgenda({ inicio: ini, fim, barbeiroId: filtroApi }).then(setLista).catch((e) => setErroCarga(e.response?.data?.message || 'Não foi possível carregar a agenda.')), [ini, fim, filtroApi])
  useEffect(() => {
    let vivo = true
    setCarregando(true)
    getAgenda({ inicio: ini, fim, barbeiroId: filtroApi }).then((l) => { if (vivo) { setLista(l); setErroCarga('') } }).catch((e) => { if (vivo) setErroCarga(e.response?.data?.message || 'Não foi possível carregar a agenda.') }).finally(() => { if (vivo) setCarregando(false) })
    return () => { vivo = false }
  }, [ini, fim, filtroApi])
  useEffect(() => {
    if (!souBarbeiro) { getBarbeirosAdmin().then(setBarbeiros).catch(() => {}); return }
    // o barbeiro monta só a própria coluna, com o horário de trabalho dele
    getBarbeiroDetalhe(usuario.barbeiroId).then((d) => d.horarios).catch(() => [])
      .then((horarios) => setBarbeiros([{ id: usuario.barbeiroId, nome: usuario.nome, iniciais: iniciaisDe(usuario.nome), cor: 'gold', ativo: true, horarios }]))
  }, [souBarbeiro, usuario.barbeiroId, usuario.nome])

  const itens = useMemo(() => lista.filter((a) =>
    (canc || a.status !== 'CANCELADO') && (fb === 'todos' || String(a.barbeiroId) === fb) && (fs === 'todos' || a.status === fs)), [lista, canc, fb, fs])
  const colunas = useMemo(() => barbeiros.filter((b) => (b.ativo || lista.some((a) => a.barbeiroId === b.id)) && (fb === 'todos' || String(b.id) === fb)), [barbeiros, lista, fb])

  const passo = (n) => setData(visao === 'dia' ? addDias(data, n) : visao === 'semana' ? addDias(data, 7 * n) : addMeses(data, n))
  const abrirDia = (iso) => { setData(iso); setVisao('dia') }

  let titulo
  if (visao === 'dia') titulo = `${cap(dataExtenso(data))} de ${data.slice(0, 4)}`
  else if (visao === 'semana') { const a = new Date(ini + 'T00:00'); const z = new Date(fim + 'T00:00'); titulo = `${a.getDate()} ${MESES[a.getMonth()]} – ${z.getDate()} ${MESES[z.getMonth()]} ${z.getFullYear()}` }
  else titulo = cap(new Date(data + 'T00:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }))

  async function mudarStatus(item, status, msg) {
    try { await atualizarStatus(item.id, status); await carregar(); mostrar(msg) }
    catch (e) { mostrar(e.response?.data?.message || 'Não foi possível atualizar. Tente de novo.', 'erro') }
  }
  function acao(item, a) {
    setDetalhe(null)
    if (a === 'confirmar') mudarStatus(item, 'CONFIRMADO', `Agendamento de ${item.cliente} confirmado.`)
    else if (a === 'concluir') setAlvo({ tipo: 'receber', item })
    else if (a === 'falta') mudarStatus(item, 'FALTA', `Falta de ${item.cliente} registrada.`)
    else setAlvo({ tipo: a, item })
  }
  async function remarcar(d, hora) {
    const nome = alvo.item.cliente
    await remarcarAgendamento(alvo.item.id, { data: d, hora })
    setAlvo(null); await carregar(); mostrar(`${nome} remarcado(a) para ${dataCurta(d)} às ${hora}.`)
  }
  async function receber({ forma, observacoes }) {
    const item = alvo.item
    try { await atualizarStatus(item.id, 'CONCLUIDO', { formaPagamento: forma, valor: item.preco, observacoes }); setAlvo(null); await carregar(); mostrar(`Pagamento de ${item.cliente} registrado (${brl(item.preco, 2)}).`) }
    catch (e) { setAlvo(null); await carregar(); mostrar(e.response?.data?.message || e.message || 'Não foi possível registrar. Tente de novo.', 'erro') }
  }
  async function cancelar(motivo) {
    const item = alvo.item
    try { await atualizarStatus(item.id, 'CANCELADO', { motivo }); setAlvo(null); await carregar(); mostrar(`Agendamento de ${item.cliente} cancelado.`) }
    catch (e) { setAlvo(null); mostrar(e.response?.data?.message || 'Não foi possível cancelar. Tente de novo.', 'erro') }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="title">Agenda</h1>
          <p className="sub">Veja e organize os atendimentos da barbearia.</p>
        </div>
        {!souBarbeiro && <button className="btn-gold" onClick={() => navigate(`/admin/agendar?data=${data}`)}><Icon name="plus" /> Novo agendamento</button>}
      </div>

      <section className="card ag-bar">
        <div className="ag-nav">
          <button onClick={() => passo(-1)} aria-label="Anterior"><Icon name="chevron" style={{ transform: 'rotate(180deg)' }} /></button>
          <button className="hoje" onClick={() => setData(hoje)}>Hoje</button>
          <button onClick={() => passo(1)} aria-label="Próximo"><Icon name="chevron" /></button>
        </div>
        <h2 className="ag-title">{titulo}</h2>
        <span className="ag-spacer" />
        <div className="tabs">
          {[['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês']].map(([v, n]) => <button key={v} className={visao === v ? 'on' : ''} onClick={() => setVisao(v)}>{n}</button>)}
        </div>
        <select value={fb} onChange={(e) => setFb(e.target.value)} aria-label="Filtrar por barbeiro" disabled={souBarbeiro}>
          <option value="todos">Todos os barbeiros</option>
          {barbeiros.map((b) => <option key={b.id} value={b.id}>{b.nome}</option>)}
        </select>
        <select value={fs} onChange={(e) => setFs(e.target.value)} aria-label="Filtrar por status">
          <option value="todos">Todos os status</option>
          <option value="A_CONFIRMAR">A confirmar</option>
          <option value="CONFIRMADO">Confirmado</option>
          <option value="CONCLUIDO">Concluído</option>
        </select>
        <label className="chk"><input type="checkbox" checked={canc} onChange={(e) => setCanc(e.target.checked)} /> Mostrar cancelados</label>
      </section>

      {erroCarga && <p className="auth-error" role="alert">{erroCarga}</p>}
      <section className={'card ag-view' + (carregando ? ' loading' : '')}>
        {visao === 'dia' && <DiaView data={data} hoje={hoje} itens={itens} colunas={colunas} onAbrir={setDetalhe} />}
        {visao === 'semana' && <SemanaView ini={ini} hoje={hoje} itens={itens} onAbrir={setDetalhe} onDia={abrirDia} />}
        {visao === 'mes' && <MesView ini={ini} fim={fim} data={data} hoje={hoje} itens={itens} onAbrir={setDetalhe} onDia={abrirDia} />}
      </section>

      {detalhe && (
        <Modal titulo="Agendamento" onClose={() => setDetalhe(null)} largura={460}>
          <span className={`status ${STATUS[detalhe.status].classe}`}>{STATUS[detalhe.status].texto}</span>
          <dl className="summary-list" style={{ marginTop: 12 }}>
            <div><dt>Cliente</dt><dd>{detalhe.cliente}</dd></div>
            <div><dt>Serviço</dt><dd>{detalhe.servico} · {detalhe.duracao} min</dd></div>
            <div><dt>Barbeiro</dt><dd>{detalhe.barbeiro}</dd></div>
            <div><dt>Data</dt><dd>{dataExtenso(detalhe.data)}</dd></div>
            <div><dt>Horário</dt><dd>{detalhe.hora}</dd></div>
            <div><dt>Valor</dt><dd>{brl(detalhe.preco, 2)}</dd></div>
          </dl>
          <footer className="modal-actions">
            {(ACOES[detalhe.status] || []).map(([a, t, c]) => <button key={a} className={c} onClick={() => acao(detalhe, a)}>{t}</button>)}
            {!ACOES[detalhe.status] && <button className="btn-outline btn-sm" onClick={() => setDetalhe(null)}>Fechar</button>}
          </footer>
        </Modal>
      )}
      {alvo?.tipo === 'remarcar' && <RescheduleModal agendamento={alvo.item} onClose={() => setAlvo(null)} onSalvar={remarcar} />}
      {alvo?.tipo === 'receber' && <ReceberModal item={alvo.item} onClose={() => setAlvo(null)} onConfirmar={receber} />}
      {alvo?.tipo === 'cancelar' && <CancelarModal item={alvo.item} onClose={() => setAlvo(null)} onConfirmar={cancelar} />}
      {toast}
    </div>
  )
}

/* ---------------- visão de DIA: uma coluna por barbeiro ---------------- */
function DiaView({ data, hoje, itens, colunas, onAbrir }) {
  if (colunas.length === 0) return <p className="ag-empty">Nenhum barbeiro para exibir.</p>
  const exp = (b) => expedienteDoDia(b, data) // horário de trabalho do barbeiro neste dia da semana (null = folga)
  const horas0 = colunas.map(exp).filter(Boolean)
  let ini = horas0.length ? Math.min(...horas0.map((e) => mins(e.inicio))) : 8 * 60
  let fim = horas0.length ? Math.max(...horas0.map((e) => mins(e.fim))) : 19 * 60
  itens.forEach((a) => { ini = Math.min(ini, mins(a.hora)); fim = Math.max(fim, mins(a.hora) + a.duracao) })
  ini = Math.floor(ini / 60) * 60; fim = Math.ceil(fim / 60) * 60
  const y = (m) => ((m - ini) / 30) * ROW
  const horas = []; for (let m = ini; m < fim; m += 60) horas.push(m)
  const agora = new Date(); const agoraMin = agora.getHours() * 60 + agora.getMinutes()
  const doDia = itens.filter((a) => a.data === data)

  return (
    <div className="tl">
      <div className="tl-inner" style={{ '--cols': colunas.length }}>
        <div className="tl-head">
          <div className="tl-corner" />
          {colunas.map((b) => (
            <div key={b.id}><Avatar nome={b.nome} fotoUrl={b.fotoUrl} className={b.cor} /><span>{b.nome}<small>{exp(b) ? `${exp(b).inicio} – ${exp(b).fim}` : 'Folga'}</small></span></div>
          ))}
        </div>
        <div className="tl-body" style={{ height: y(fim) }}>
          <div className="tl-hours">{horas.map((m) => <span key={m} style={{ top: y(m) }}>{hh(m)}</span>)}</div>
          {colunas.map((b) => (
            <div key={b.id} className="tl-col">
              {!exp(b) && <div className="shade" style={{ top: 0, bottom: 0 }} />}
              {exp(b) && mins(exp(b).inicio) > ini && <div className="shade" style={{ top: 0, height: y(mins(exp(b).inicio)) }} />}
              {exp(b) && mins(exp(b).fim) < fim && <div className="shade" style={{ top: y(mins(exp(b).fim)), bottom: 0 }} />}
              {doDia.filter((a) => a.barbeiroId === b.id).map((a) => (
                <button key={a.id} className={`blk ${STATUS[a.status].classe}`} style={{ top: y(mins(a.hora)) + 1, height: (a.duracao / 30) * ROW - 2 }} onClick={() => onAbrir(a)}>
                  <b>{a.hora} · {a.cliente}</b>
                  {a.duracao > 30 && <small>{a.servico}</small>}
                </button>
              ))}
            </div>
          ))}
          {data === hoje && agoraMin >= ini && agoraMin <= fim && <div className="now" style={{ top: y(agoraMin) }} aria-hidden="true" />}
        </div>
        {doDia.length === 0 && <p className="ag-empty">Nenhum agendamento neste dia com os filtros atuais.</p>}
      </div>
    </div>
  )
}

/* ---------------- visão de SEMANA ---------------- */
function SemanaView({ ini, hoje, itens, onAbrir, onDia }) {
  const dias = Array.from({ length: 7 }, (_, i) => addDias(ini, i))
  return (
    <div className="wk">
      {dias.map((d, i) => {
        const dia = itens.filter((a) => a.data === d)
        const dt = new Date(d + 'T00:00')
        return (
          <div key={d} className={'wk-day' + (d === hoje ? ' hoje' : '') + (dt.getDay() === 0 ? ' fechado' : '')}>
            <button className="wk-head" onClick={() => onDia(d)} title="Abrir este dia">
              <small>{SEG_A_DOM[i]}</small><b>{dt.getDate()}</b><small>{dia.length ? `${dia.length} agend.` : dt.getDay() === 0 ? 'fechado' : '—'}</small>
            </button>
            {dia.map((a) => (
              <button key={a.id} className={`mini ${STATUS[a.status].classe}`} onClick={() => onAbrir(a)}>
                <b>{a.hora}</b> {a.cliente}<small>{a.barbeiro}</small>
              </button>
            ))}
          </div>
        )
      })}
    </div>
  )
}

/* ---------------- visão de MÊS ---------------- */
function MesView({ ini, fim, data, hoje, itens, onAbrir, onDia }) {
  const dias = []; for (let d = ini; d <= fim; d = addDias(d, 1)) dias.push(d)
  const mes = data.slice(0, 7)
  return (
    <div className="mo-wrap">
      <div className="mo">
        {SEG_A_DOM.map((n) => <div key={n} className="mo-h">{n}</div>)}
        {dias.map((d) => {
          const dia = itens.filter((a) => a.data === d)
          return (
            <div key={d} className={'mo-cell' + (d.slice(0, 7) !== mes ? ' fora' : '') + (d === hoje ? ' hoje' : '')}>
              <button className="mo-n" onClick={() => onDia(d)} aria-label={`Abrir ${dataCurta(d)}`}>{Number(d.slice(8))}{dia.length > 0 && <em>{dia.length}</em>}</button>
              {dia.slice(0, 3).map((a) => <button key={a.id} className={`mini ${STATUS[a.status].classe}`} onClick={() => onAbrir(a)}><b>{a.hora}</b> {a.cliente.split(' ')[0]}</button>)}
              {dia.length > 3 && <button className="mo-mais" onClick={() => onDia(d)}>+{dia.length - 3} mais</button>}
            </div>
          )
        })}
      </div>
    </div>
  )
}
