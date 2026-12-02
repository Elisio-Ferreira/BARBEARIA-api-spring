import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import RescheduleModal from '../components/RescheduleModal.jsx'
import CancelarModal from '../components/CancelarModal.jsx'
import { useToast } from '../components/Toast.jsx'
import { useConfig } from '../config/ConfigContext.jsx'
import { getAgendamentosCliente, atualizarStatus, remarcarAgendamento } from '../services/api.js'
import { brl, STATUS, SEMANA, MESES, quando, dataCurta } from '../utils/format.js'
import '../components/agenda.css'

export default function MeusAgendamentos() {
  const [lista, setLista] = useState(null)
  const [aba, setAba] = useState('proximos')
  const [alvo, setAlvo] = useState(null)
  const [toast, mostrar] = useToast()
  const { config } = useConfig()
  const navigate = useNavigate()

  const carregar = useCallback(() => getAgendamentosCliente().then(setLista), [])
  const [erroCarga, setErroCarga] = useState('')
  useEffect(() => { carregar().catch((e) => setErroCarga(e.response?.data?.message || 'Não foi possível carregar seus agendamentos.')) }, [carregar])
  if (erroCarga) return <div className="page"><p className="auth-error" role="alert">{erroCarga}</p></div>
  if (!lista) return <div className="page"><p className="sub">Carregando...</p></div>

  const agora = new Date()
  const horasMin = config?.agendamento.cancelamentoAteHoras ?? 0
  const podeAlterar = (a) => horasMin === 0 || quando(a) - agora >= horasMin * 3600000
  const futuro = (a) => ['A_CONFIRMAR', 'CONFIRMADO'].includes(a.status) && quando(a) >= agora
  const proximos = lista.filter(futuro).sort((a, b) => quando(a) - quando(b))
  const historico = lista.filter((a) => !futuro(a)).sort((a, b) => quando(b) - quando(a))
  const itens = aba === 'proximos' ? proximos : historico

  async function remarcar(data, hora) {
    await remarcarAgendamento(alvo.item.id, { data, hora })
    setAlvo(null); await carregar()
    mostrar(`Agendamento remarcado para ${dataCurta(data)} às ${hora}.`)
  }
  async function cancelar(motivo) {
    try { await atualizarStatus(alvo.item.id, 'CANCELADO', { motivo }); setAlvo(null); await carregar(); mostrar('Agendamento cancelado.') }
    catch (e) { setAlvo(null); mostrar(e.response?.data?.message || 'Não foi possível cancelar. Tente de novo.', 'erro') }
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="title">Meus agendamentos</h1>
          <p className="sub">Veja, remarque ou cancele seus horários.</p>
        </div>
        <button className="btn-gold" onClick={() => navigate('/cliente/agendar')}>Agendar horário</button>
      </div>

      <div className="tabs page-tabs">
        <button className={aba === 'proximos' ? 'on' : ''} onClick={() => setAba('proximos')}>Próximos ({proximos.length})</button>
        <button className={aba === 'historico' ? 'on' : ''} onClick={() => setAba('historico')}>Histórico ({historico.length})</button>
      </div>

      {aba === 'proximos' && horasMin > 0 && <p className="aviso-prazo">Você pode remarcar ou cancelar até {horasMin}h antes do horário.{config?.barbearia.telefone ? ` Depois disso, fale com a barbearia: ${config.barbearia.telefone}.` : ''}</p>}
      {itens.length === 0 ? (
        <div className="card empty-card">
          {aba === 'proximos' ? 'Você não tem nenhum horário marcado.' : 'Seu histórico ainda está vazio.'}
          {aba === 'proximos' && <button className="btn-gold" onClick={() => navigate('/cliente/agendar')}>Agendar horário</button>}
        </div>
      ) : (
        <div className="appt-list">
          {itens.map((a) => {
            const d = new Date(a.data + 'T00:00'); const s = STATUS[a.status]
            return (
              <article key={a.id} className={'card appt-card' + (aba === 'historico' ? ' past' : '')}>
                <div className="appt-date"><small>{SEMANA[d.getDay()].toUpperCase()}</small><strong>{d.getDate()}</strong><small>{MESES[d.getMonth()].toUpperCase()}</small></div>
                <b className="appt-time">{a.hora}</b>
                <div className="appt-info"><b>{a.servico}</b><small>{a.barbeiro}</small></div>
                <span className="appt-price">{brl(a.preco)}</span>
                <span className={`status ${s.classe}`}>{s.texto}</span>
                {aba === 'proximos' && (
                  <div className="appt-actions">
                    <button className="btn-outline btn-sm" disabled={!podeAlterar(a)} title={podeAlterar(a) ? undefined : `Só é possível até ${horasMin}h antes`} onClick={() => setAlvo({ tipo: 'remarcar', item: a })}>Remarcar</button>
                    <button className="link-danger" disabled={!podeAlterar(a)} title={podeAlterar(a) ? undefined : `Só é possível até ${horasMin}h antes`} onClick={() => setAlvo({ tipo: 'cancelar', item: a })}>Cancelar</button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      {alvo?.tipo === 'remarcar' && <RescheduleModal agendamento={{ ...alvo.item, cliente: null }} onClose={() => setAlvo(null)} onSalvar={remarcar} />}
      {alvo?.tipo === 'cancelar' && <CancelarModal item={{ ...alvo.item, cliente: null }} onClose={() => setAlvo(null)} onConfirmar={cancelar} />}
      {toast}
    </div>
  )
}
