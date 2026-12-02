import { useMemo, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { useToast } from '../components/Toast.jsx'
import { useConfig } from '../config/ConfigContext.jsx'
import { salvarConfig } from '../services/api.js'
import { toIso, dataCurta } from '../utils/format.js'
import '../components/auth.css'
import './configuracoes.css'

const DIAS = [[1, 'Segunda-feira'], [2, 'Terça-feira'], [3, 'Quarta-feira'], [4, 'Quinta-feira'], [5, 'Sexta-feira'], [6, 'Sábado'], [0, 'Domingo']]
const HORAS = Array.from({ length: 36 }, (_, i) => { const m = 6 * 60 + i * 30; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` })
const clone = (o) => JSON.parse(JSON.stringify(o))
const comAtual = (lista, atual) => (lista.includes(Number(atual)) ? lista : [...lista, Number(atual)].sort((a, b) => a - b))

function Interruptor({ ligado, onChange, rotulo }) {
  return (
    <button type="button" role="switch" aria-checked={ligado} aria-label={rotulo} className={'switch-ui' + (ligado ? ' on' : '')} onClick={() => onChange(!ligado)}><i /></button>
  )
}

export default function Configuracoes() {
  const { config, setConfig } = useConfig()
  if (!config) return <div className="page"><p className="sub">Carregando...</p></div> // ao recarregar a página, espera as configurações chegarem
  return <Formulario config={config} setConfig={setConfig} />
}

function Formulario({ config, setConfig }) {
  const [d, setD] = useState(() => clone(config))
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [novoDia, setNovoDia] = useState({ data: '', motivo: '' })
  const [erroDia, setErroDia] = useState('')
  const [toast, mostrar] = useToast()
  const hoje = toIso(new Date())
  const alterado = JSON.stringify(d) !== JSON.stringify(config)
  const fechadosFuturos = useMemo(() => d.diasFechados.filter((x) => x.data >= hoje).sort((a, b) => a.data.localeCompare(b.data)), [d.diasFechados, hoje])

  const setB = (c) => (e) => setD({ ...d, barbearia: { ...d.barbearia, [c]: e.target.value } })
  const setAg = (c, v) => setD({ ...d, agendamento: { ...d.agendamento, [c]: v } })
  const setDia = (dia, campo, v) => setD({ ...d, funcionamento: d.funcionamento.map((f) => (f.dia === dia ? { ...f, [campo]: v } : f)) })

  function adicionarFolga() {
    if (!novoDia.data) return setErroDia('Escolha a data.')
    if (novoDia.data < hoje) return setErroDia('Escolha uma data a partir de hoje.')
    if (d.diasFechados.some((x) => x.data === novoDia.data)) return setErroDia('Esta data já está na lista.')
    setErroDia('')
    setD({ ...d, diasFechados: [...d.diasFechados, { data: novoDia.data, motivo: novoDia.motivo.trim() }] })
    setNovoDia({ data: '', motivo: '' })
  }

  async function salvar() {
    if (d.barbearia.nome.trim().length < 2) return setErro('Informe o nome da barbearia.')
    const ruim = d.funcionamento.find((f) => f.aberto && f.abre >= f.fecha)
    if (ruim) return setErro(`${DIAS.find(([n]) => n === ruim.dia)[1]}: o fechamento precisa ser depois da abertura.`)
    setErro(''); setSalvando(true)
    try {
      const nova = await salvarConfig({ ...d, barbearia: { ...d.barbearia, nome: d.barbearia.nome.trim(), telefone: d.barbearia.telefone.trim(), endereco: d.barbearia.endereco.trim() } })
      setConfig(nova); setD(clone(nova)); mostrar('Configurações salvas.')
    } catch (e) { setErro(e.response?.data?.message || 'Não foi possível salvar. Tente de novo.') }
    finally { setSalvando(false) }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="title">Configurações</h1>
          <p className="sub">Horário de funcionamento e regras de agendamento da barbearia.</p>
        </div>
        <div className="cfg-acoes">
          <button className="btn-outline" disabled={!alterado || salvando} onClick={() => { setD(clone(config)); setErro('') }}>Descartar</button>
          <button className="btn-gold" disabled={!alterado || salvando} onClick={salvar}>{salvando ? 'Salvando...' : 'Salvar alterações'}</button>
        </div>
      </div>
      {erro && <p className="auth-error" role="alert">{erro}</p>}

      <div className="cfg-grid">
        <section className="card panel pad">
          <header className="panel-head flat"><h2>Dados da barbearia</h2></header>
          <label className="field">Nome<input name="nome" value={d.barbearia.nome} onChange={setB('nome')} /></label>
          <label className="field">Telefone<input name="telefone" type="tel" value={d.barbearia.telefone} onChange={setB('telefone')} placeholder="(83) 90000-0000" /></label>
          <label className="field">Endereço<input name="endereco" value={d.barbearia.endereco} onChange={setB('endereco')} /></label>
        </section>

        <section className="card panel pad">
          <header className="panel-head flat"><h2>Regras de agendamento</h2></header>
          <label className="field">Agendar com até quantos dias de antecedência
            <select name="antecedenciaDias" value={d.agendamento.antecedenciaDias} onChange={(e) => setAg('antecedenciaDias', Number(e.target.value))}>
              {comAtual([7, 14, 21, 30, 45, 60, 90], d.agendamento.antecedenciaDias).map((n) => <option key={n} value={n}>{n} dias</option>)}
            </select>
          </label>
          <label className="field">Antecedência mínima para o cliente agendar
            <select name="antecedenciaMinimaHoras" value={d.agendamento.antecedenciaMinimaHoras} onChange={(e) => setAg('antecedenciaMinimaHoras', Number(e.target.value))}>
              {comAtual([0, 1, 2, 4, 12, 24], d.agendamento.antecedenciaMinimaHoras).map((n) => <option key={n} value={n}>{n === 0 ? 'Sem antecedência mínima' : `${n}h antes`}</option>)}
            </select>
          </label>
          <label className="field">Cliente pode cancelar ou remarcar
            <select name="cancelamentoAteHoras" value={d.agendamento.cancelamentoAteHoras} onChange={(e) => setAg('cancelamentoAteHoras', Number(e.target.value))}>
              {comAtual([0, 1, 2, 4, 12, 24], d.agendamento.cancelamentoAteHoras).map((n) => <option key={n} value={n}>{n === 0 ? 'A qualquer momento' : `Até ${n}h antes`}</option>)}
            </select>
          </label>
          <div className="opcao">
            <div><b>Confirmação automática</b><small>Quando ligada, o horário marcado pelo cliente já fica confirmado. Desligada, você confirma na agenda.</small></div>
            <Interruptor ligado={d.agendamento.confirmacaoAutomatica} onChange={(v) => setAg('confirmacaoAutomatica', v)} rotulo="Confirmação automática" />
          </div>
        </section>
      </div>

      <section className="card panel pad cfg-bloco">
        <header className="panel-head flat"><div><h2>Horário de funcionamento</h2><p className="sub-sm">O cliente só vê horários dentro do expediente de cada barbeiro e do horário abaixo.</p></div></header>
        <div className="func-lista">
          {DIAS.map(([dia, nome]) => {
            const f = d.funcionamento.find((x) => x.dia === dia)
            return (
              <div key={dia} className={'func-linha' + (f.aberto ? '' : ' fechado')}>
                <span className="func-nome">{nome}</span>
                <Interruptor ligado={f.aberto} onChange={(v) => setDia(dia, 'aberto', v)} rotulo={`${nome} aberto`} />
                <span className="func-status">{f.aberto ? 'Aberto' : 'Fechado'}</span>
                {f.aberto && (
                  <span className="func-horas">
                    <select aria-label={`${nome}: abre`} value={f.abre} onChange={(e) => setDia(dia, 'abre', e.target.value)}>{HORAS.map((h) => <option key={h}>{h}</option>)}</select>
                    <span>às</span>
                    <select aria-label={`${nome}: fecha`} value={f.fecha} onChange={(e) => setDia(dia, 'fecha', e.target.value)}>{HORAS.map((h) => <option key={h}>{h}</option>)}</select>
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </section>

      <section className="card panel pad cfg-bloco">
        <header className="panel-head flat"><div><h2>Feriados e folgas</h2><p className="sub-sm">Datas em que a barbearia não atende. Elas aparecem como "fechado" para o cliente.</p></div></header>
        <div className="folga-form">
          <label>Data<input type="date" name="folgaData" min={hoje} value={novoDia.data} onChange={(e) => setNovoDia({ ...novoDia, data: e.target.value })} /></label>
          <label className="grow">Motivo (opcional)<input name="folgaMotivo" value={novoDia.motivo} onChange={(e) => setNovoDia({ ...novoDia, motivo: e.target.value })} placeholder="Ex.: Feriado, reforma, folga da equipe" /></label>
          <button type="button" className="btn-outline" onClick={adicionarFolga}><Icon name="plus" size={18} /> Adicionar</button>
        </div>
        {erroDia && <p className="auth-error" role="alert">{erroDia}</p>}
        {fechadosFuturos.length === 0 ? <p className="sub-sm">Nenhuma data cadastrada.</p> : (
          <ul className="folga-lista">
            {fechadosFuturos.map((x) => (
              <li key={x.data}>
                <b>{dataCurta(x.data)} {x.data.slice(0, 4)}</b><span>{x.motivo || 'Sem motivo informado'}</span>
                <button type="button" className="link-danger" aria-label={`Remover ${x.data}`} onClick={() => setD({ ...d, diasFechados: d.diasFechados.filter((y) => y.data !== x.data) })}>Remover</button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {toast}
    </div>
  )
}
