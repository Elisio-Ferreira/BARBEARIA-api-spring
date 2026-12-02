import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Avatar from '../components/Avatar.jsx'
import { useConfig } from '../config/ConfigContext.jsx'
import { diasAgendaveis } from '../utils/format.js'
import ClienteModal from '../components/ClienteModal.jsx'
import { getServicos, getBarbeiros, getHorarios, criarAgendamento, getClientes, criarCliente } from '../services/api.js'
import './booking.css'

const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const PASSOS = ['Serviço', 'Barbeiro', 'Data e horário', 'Confirmação']
const SEM_PREFERENCIA = { id: 0, nome: 'Sem preferência', iniciais: '?', cor: 'gold', especialidade: 'O primeiro barbeiro livre no horário escolhido' }

const dataExtenso = (iso) => new Date(iso + 'T00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
const periodo = (hora) => (Number(hora.slice(0, 2)) < 12 ? 'Manhã' : Number(hora.slice(0, 2)) < 18 ? 'Tarde' : 'Noite')

export default function Booking(props) {
  const { config } = useConfig()
  if (!config) return <div className="page"><p className="sub">Carregando...</p></div>
  return <BookingInner {...props} config={config} />
}

function BookingInner({ admin = false, config }) {
  const base = admin ? '/admin' : '/cliente'
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const dias = useMemo(() => diasAgendaveis(config), [config])

  const [servicos, setServicos] = useState([])
  const [barbeiros, setBarbeiros] = useState([])
  const [passo, setPasso] = useState(0)
  const [servico, setServico] = useState(null)
  const [barbeiro, setBarbeiro] = useState(null)
  const [data, setData] = useState(() => (dias.find((d) => d.iso === params.get('data') && !d.fechado) || dias.find((d) => !d.fechado) || dias[0]).iso)
  const [hora, setHora] = useState(null)
  const [horarios, setHorarios] = useState([])
  const [carregandoHorarios, setCarregandoHorarios] = useState(false)
  const [cliente, setCliente] = useState(null) // admin: cliente escolhido na busca
  const [erroCarga, setErroCarga] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')
  const [resultado, setResultado] = useState(null)

  // carrega serviços e barbeiros; aceita ?servico=ID para já vir selecionado
  const servicoPre = params.get('servico') // depende só do valor, não do objeto (evita recarregar à toa)
  useEffect(() => {
    getServicos().then((lista) => {
      setServicos(lista)
      const pre = lista.find((s) => String(s.id) === servicoPre)
      if (pre) { setServico(pre); setPasso(1) }
    }).catch((e) => setErroCarga(e.response?.data?.message || 'Não foi possível carregar os serviços.'))
  }, [servicoPre])

  const barbeiroPre = params.get('barbeiro') // vindo da tela "Barbeiros": já vem escolhido
  // A API calcula horários por (barbeiro + serviço): só aparecem os barbeiros que realizam o serviço escolhido.
  useEffect(() => {
    if (!servico) { setBarbeiros([]); return }
    let vivo = true
    getBarbeiros({ servicoId: servico.id }).then((lista) => {
      if (!vivo) return
      setBarbeiros(lista)
      setBarbeiro((atual) => {
        if (atual && atual.id !== 0 && !lista.some((b) => b.id === atual.id)) return null // o escolhido não faz este serviço
        return atual || lista.find((b) => String(b.id) === barbeiroPre) || null
      })
    }).catch((e) => { if (vivo) setErroCarga(e.response?.data?.message || 'Não foi possível carregar os barbeiros.') })
    return () => { vivo = false }
  }, [servico, barbeiroPre])

  // busca horários livres sempre que serviço, barbeiro ou data mudam
  useEffect(() => {
    if (passo !== 2 || !servico || !barbeiro) return
    let cancelado = false
    setCarregandoHorarios(true); setHora(null)
    getHorarios({ servicoId: servico.id, barbeiroId: barbeiro.id || undefined, data, duracao: servico.duracao })
      .then((lista) => { if (!cancelado) setHorarios(lista) })
      .catch(() => { if (!cancelado) setHorarios([]) })
      .finally(() => { if (!cancelado) setCarregandoHorarios(false) })
    return () => { cancelado = true }
  }, [passo, servico, barbeiro, data])

  const podeAvancar = [
    !!servico,
    !!barbeiro,
    !!data && !!hora,
    !admin || !!cliente,
  ][passo]

  const avancar = () => { setErro(''); setPasso((p) => p + 1) }
  const voltar = () => (passo === 0 ? navigate(base) : setPasso((p) => p - 1))

  async function confirmar() {
    setEnviando(true); setErro('')
    try {
      setResultado(await criarAgendamento({ servicoId: servico.id, barbeiroId: barbeiro.id || null, data, hora, clienteId: admin ? cliente.id : undefined }))
    } catch (e) {
      setErro(e.response?.data?.message || 'Não foi possível agendar. Escolha outro horário e tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  const reiniciar = () => {
    setResultado(null); setPasso(0); setServico(null); setBarbeiro(null); setHora(null)
    setCliente(null); setErro('')
  }

  // ---------- tela de sucesso ----------
  if (resultado) {
    return (
      <div className="page">
        <section className="card success">
          <span className="success-icon"><Icon name="calendar" size={30} /></span>
          <h1 className="title">Agendamento realizado!</h1>
          <p className="sub">{admin ? `${cliente.nome} está agendado(a).` : 'Esperamos você na barbearia.'}</p>
          <dl className="summary-list">
            <div><dt>Serviço</dt><dd>{servico.nome}</dd></div>
            <div><dt>Barbeiro</dt><dd>{resultado.barbeiro || barbeiro.nome}</dd></div>
            <div><dt>Data</dt><dd>{dataExtenso(data)}</dd></div>
            <div><dt>Horário</dt><dd>{hora}</dd></div>
          </dl>
          <div className="success-actions">
            <button className="btn-outline" onClick={reiniciar}>Novo agendamento</button>
            <button className="btn-gold" onClick={() => navigate(base)}>Voltar ao início</button>
          </div>
        </section>
      </div>
    )
  }

  const opcoesBarbeiro = [SEM_PREFERENCIA, ...barbeiros]
  const porPeriodo = ['Manhã', 'Tarde', 'Noite'].map((p) => [p, horarios.filter((h) => periodo(h) === p)]).filter(([, l]) => l.length)

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="title">{admin ? 'Novo agendamento' : 'Agendar horário'}</h1>
          <p className="sub">{admin ? 'Registre um atendimento para um cliente.' : 'Escolha o serviço, o barbeiro e o melhor horário.'}</p>
        </div>
      </div>

      {erroCarga && <p className="error" role="alert">{erroCarga}</p>}
      <ol className="stepper">
        {PASSOS.map((nome, i) => (
          <li key={nome} className={i === passo ? 'on' : i < passo ? 'done' : ''}>
            <span>{i + 1}</span>{nome}
          </li>
        ))}
      </ol>

      <div className="booking-grid">
        <section className="card booking-main">
          {passo === 0 && (
            <>
              <h2>Qual serviço você quer?</h2>
              <div className="options">
                {servicos.map((s) => (
                  <button key={s.id} aria-pressed={servico?.id === s.id} className={'option' + (servico?.id === s.id ? ' sel' : '')} onClick={() => setServico(s)}>
                    <span className={`chip round ${s.cor}`}><Icon name={s.icone} size={22} /></span>
                    <span className="option-text"><b>{s.nome}</b><small>{s.descricao}</small></span>
                    <span className="option-meta"><b>{brl(s.preco)}</b><small>{s.duracao} min</small></span>
                  </button>
                ))}
              </div>
            </>
          )}

          {passo === 1 && (
            <>
              <h2>Com quem você quer cortar?</h2>
              {barbeiros.length === 0 && <p className="empty">Nenhum barbeiro realiza este serviço no momento.</p>}
              <div className="options">
                {opcoesBarbeiro.map((b) => (
                  <button key={b.id} aria-pressed={barbeiro?.id === b.id} className={'option' + (barbeiro?.id === b.id ? ' sel' : '')} onClick={() => setBarbeiro(b)}>
                    {b.id === 0 ? <span className="avatar gold">?</span> : <Avatar nome={b.nome} fotoUrl={b.fotoUrl} className={b.cor} />}
                    <span className="option-text"><b>{b.nome}</b><small>{b.especialidade}</small></span>
                  </button>
                ))}
              </div>
            </>
          )}

          {passo === 2 && (
            <>
              <h2>Escolha o dia</h2>
              <div className="days">
                {dias.map((d) => (
                  <button key={d.iso} disabled={d.fechado} aria-pressed={data === d.iso} className={'day' + (data === d.iso ? ' sel' : '')} onClick={() => setData(d.iso)}>
                    <small>{d.semana}</small><b>{d.dia}</b><small>{d.fechado ? 'fechado' : d.mes}</small>
                  </button>
                ))}
              </div>

              <h2>Horários disponíveis</h2>
              {carregandoHorarios && <p className="sub">Buscando horários...</p>}
              {!carregandoHorarios && horarios.length === 0 && <p className="empty">Não há horários livres neste dia. Escolha outra data ou outro barbeiro.</p>}
              {!carregandoHorarios && porPeriodo.map(([nome, lista]) => (
                <div key={nome} className="period">
                  <p>{nome}</p>
                  <div className="slots wide">
                    {lista.map((h) => <button key={h} aria-pressed={hora === h} className={hora === h ? 'sel' : ''} onClick={() => setHora(h)}>{h}</button>)}
                  </div>
                </div>
              ))}
            </>
          )}

          {passo === 3 && (
            <>
              <h2>{admin ? 'Dados do cliente' : 'Confira e confirme'}</h2>
              {admin ? (
                <div className="form"><ClientePicker valor={cliente} onChange={setCliente} /></div>
              ) : (
                <p className="sub">Revise os detalhes ao lado. Se estiver tudo certo, confirme o agendamento.</p>
              )}
              {erro && <p className="error" role="alert">{erro}</p>}
            </>
          )}

          <footer className="booking-actions">
            <button className="btn-outline" onClick={voltar}>Voltar</button>
            {passo < 3 ? (
              <button className="btn-gold" disabled={!podeAvancar} onClick={avancar}>Continuar</button>
            ) : (
              <button className="btn-gold" disabled={!podeAvancar || enviando} onClick={confirmar}>{enviando ? 'Agendando...' : 'Confirmar agendamento'}</button>
            )}
          </footer>
        </section>

        <aside className="card summary">
          <h3>Resumo</h3>
          <dl className="summary-list">
            <div><dt>Serviço</dt><dd>{servico ? servico.nome : '—'}</dd></div>
            {admin && <div><dt>Cliente</dt><dd>{cliente ? cliente.nome : '—'}</dd></div>}
            <div><dt>Barbeiro</dt><dd>{barbeiro ? barbeiro.nome : '—'}</dd></div>
            <div><dt>Data</dt><dd>{passo >= 2 && data ? dataExtenso(data) : '—'}</dd></div>
            <div><dt>Horário</dt><dd>{hora || '—'}</dd></div>
          </dl>
          <div className="total"><span>Total</span><b>{servico ? brl(servico.preco) : '—'}</b></div>
          {servico && <small>Duração: {servico.duracao} min</small>}
        </aside>
      </div>
    </div>
  )
}

// Escolha do cliente pelo admin: a API agenda por clienteId, então é preciso escolher alguém já cadastrado (ou cadastrar na hora).
function ClientePicker({ valor, onChange }) {
  const [termo, setTermo] = useState('')
  const [achados, setAchados] = useState([])
  const [buscando, setBuscando] = useState(false)
  const [novo, setNovo] = useState(false)

  useEffect(() => {
    if (termo.trim().length < 2) { setAchados([]); return }
    let vivo = true
    setBuscando(true)
    const espera = setTimeout(() => {
      getClientes({ termo: termo.trim(), ativo: true }).then((l) => { if (vivo) setAchados(l.slice(0, 6)) }).catch(() => { if (vivo) setAchados([]) }).finally(() => { if (vivo) setBuscando(false) })
    }, 250)
    return () => { vivo = false; clearTimeout(espera) }
  }, [termo])

  if (valor) {
    return (
      <div className="cliente-sel">
        <Avatar nome={valor.nome} className="soft" />
        <div><b>{valor.nome}</b><small>{valor.telefone} · {valor.email}</small></div>
        <button type="button" className="link-danger" onClick={() => onChange(null)}>Trocar</button>
      </div>
    )
  }
  return (
    <>
      <label>Cliente
        <input value={termo} onChange={(e) => setTermo(e.target.value)} placeholder="Busque por nome, e-mail ou telefone" autoFocus />
      </label>
      {buscando && <p className="sub-sm">Buscando...</p>}
      {achados.length > 0 && (
        <ul className="achados">
          {achados.map((c) => <li key={c.id}><button type="button" onClick={() => onChange(c)}><b>{c.nome}</b><small>{c.telefone} · {c.email}</small></button></li>)}
        </ul>
      )}
      {termo.trim().length >= 2 && !buscando && achados.length === 0 && <p className="sub-sm">Nenhum cliente encontrado com esses dados.</p>}
      <button type="button" className="btn-outline btn-sm" onClick={() => setNovo(true)}>Cadastrar novo cliente</button>
      {novo && <ClienteModal item={null} onClose={() => setNovo(false)} onSalvar={async (d) => { const c = await criarCliente(d); setNovo(false); onChange(c) }} />}
    </>
  )
}
