import { useEffect, useMemo, useState } from 'react'
import Modal from './Modal.jsx'
import { getHorarios, getAgendamento } from '../services/api.js'
import { proximosDias, diasAgendaveis, dataExtenso, periodo } from '../utils/format.js'
import { useConfig } from '../config/ConfigContext.jsx'
import '../pages/booking.css'

// onSalvar(data, hora) deve lançar erro se falhar; a mensagem aparece no modal.
// A agenda do admin não traz o serviço do agendamento, então ele é buscado (GET /agendamentos/{id}) quando falta.
export default function RescheduleModal({ agendamento, onClose, onSalvar }) {
  const { config } = useConfig()
  const dias = useMemo(() => (config ? diasAgendaveis(config) : proximosDias(14)), [config])
  const [a, setA] = useState(agendamento.servicoId ? agendamento : null)
  const [data, setData] = useState((dias.find((d) => d.iso === agendamento.data && !d.fechado) || dias.find((d) => !d.fechado) || dias[0]).iso)
  const [hora, setHora] = useState(null)
  const [horarios, setHorarios] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (a) return
    getAgendamento(agendamento.id).then((d) => setA({ ...agendamento, servicoId: d.servicoId, barbeiroId: d.barbeiroId, duracao: d.duracao }))
      .catch((e) => { setErro(e.response?.data?.message || 'Não foi possível carregar o agendamento.'); setCarregando(false) })
  }, [a, agendamento])

  useEffect(() => {
    if (!a) return
    let cancelado = false
    setCarregando(true); setHora(null)
    getHorarios({ servicoId: a.servicoId, barbeiroId: a.barbeiroId, data })
      .then((l) => { if (!cancelado) setHorarios(l) })
      .catch(() => { if (!cancelado) setHorarios([]) })
      .finally(() => { if (!cancelado) setCarregando(false) })
    return () => { cancelado = true }
  }, [a, data])

  async function salvar() {
    setSalvando(true); setErro('')
    try { await onSalvar(data, hora) }
    catch (e) { setErro(e.response?.data?.message || 'Não foi possível remarcar. Escolha outro horário.') }
    finally { setSalvando(false) }
  }

  const grupos = ['Manhã', 'Tarde', 'Noite'].map((p) => [p, horarios.filter((h) => periodo(h) === p)]).filter(([, l]) => l.length)
  const atual = a || agendamento

  return (
    <Modal titulo="Remarcar agendamento" onClose={onClose} largura={600}>
      <p className="modal-text">
        {atual.cliente ? <><b>{atual.cliente}</b> · </> : null}{atual.servico} com <b>{atual.barbeiro}</b>.<br />
        Horário atual: {dataExtenso(atual.data)} às {atual.hora}.
      </p>
      <div className="days">
        {dias.map((d) => (
          <button key={d.iso} disabled={d.fechado} aria-pressed={data === d.iso} className={'day' + (data === d.iso ? ' sel' : '')} onClick={() => setData(d.iso)}>
            <small>{d.semana}</small><b>{d.dia}</b><small>{d.fechado ? 'fechado' : d.mes}</small>
          </button>
        ))}
      </div>
      <div className="modal-slots">
        {carregando && <p className="sub">Buscando horários...</p>}
        {!carregando && a && horarios.length === 0 && <p className="empty">Não há horários livres neste dia. Escolha outra data.</p>}
        {!carregando && grupos.map(([nome, lista]) => (
          <div key={nome} className="period">
            <p>{nome}</p>
            <div className="slots wide">
              {lista.map((h) => <button key={h} aria-pressed={hora === h} className={hora === h ? 'sel' : ''} onClick={() => setHora(h)}>{h}</button>)}
            </div>
          </div>
        ))}
      </div>
      {erro && <p className="error" role="alert">{erro}</p>}
      <footer className="modal-actions">
        <button className="btn-outline" onClick={onClose}>Fechar</button>
        <button className="btn-gold" disabled={!hora || salvando} onClick={salvar}>{salvando ? 'Salvando...' : 'Salvar novo horário'}</button>
      </footer>
    </Modal>
  )
}
