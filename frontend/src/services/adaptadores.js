// Converte os objetos da API para o formato que as telas usam.
import { deApi, minutosEntre, hhmm } from './datas.js'
import { normalizarStatus } from './status.js'

const CORES = ['gold', 'green', 'purple']
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7)
const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const iniciaisDe = (nome = '') => nome.trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '?'

// A API não guarda ícone nem cor do serviço: escolhemos pelo nome.
export function servicoDeApi(s) {
  const n = semAcento(s.nome)
  const icone = n.includes('barba') && n.includes('corte') ? 'face' : n.includes('barba') ? 'beard' : /tratament|hidrat|colora|pigment|relax/.test(n) ? 'bottle' : 'scissors'
  return { id: s.id, nome: s.nome, descricao: s.descricao || '', duracao: s.duracaoMinutos, preco: Number(s.preco), ativo: s.ativo !== false, icone, cor: { scissors: 'gold', beard: 'green', face: 'purple', bottle: 'gold' }[icone] }
}

export const horarioDeApi = (h) => ({ id: h.id, dia: h.diaSemana, inicio: hhmm(h.horaInicio), fim: hhmm(h.horaFim), ativo: h.ativo !== false })

export function barbeiroDeApi(b) {
  return { id: b.id, nome: b.nome, telefone: b.telefone || '', endereco: b.endereco || '', email: b.email || '', ativo: b.ativo !== false, iniciais: iniciaisDe(b.nome), cor: CORES[hash(b.id) % 3], fotoUrl: null, horarios: [] }
}

export const clienteDeApi = (c) => ({ id: c.id, perfilId: c.perfilId, nome: c.nome, email: c.email || '', telefone: c.telefone || '', endereco: c.endereco || '', ativo: c.ativo !== false })

// Linha da agenda do admin (GET /agenda)
export function linhaAgenda(i) {
  const ini = deApi(i.inicio)
  return {
    id: i.agendamentoId, data: ini.data, hora: ini.hora, duracao: minutosEntre(i.inicio, i.fim),
    servico: i.servicoNome, servicoId: null, preco: Number(i.precoCombinado || 0),
    barbeiroId: i.barbeiroId, barbeiro: i.barbeiroNome, cliente: i.clienteNome, clienteId: i.clienteId, clienteTelefone: i.clienteTelefone || '',
    status: normalizarStatus(i.status),
  }
}

// Agendamento completo (GET /agendamentos, /agendamentos/{id})
export function agendamentoDeApi(a) {
  const ini = deApi(a.inicio)
  return { id: a.id, clienteId: a.clienteId, barbeiroId: a.barbeiroId, servicoId: a.servicoId, data: ini.data, hora: ini.hora, duracao: a.duracaoMinutos ?? minutosEntre(a.inicio, a.fim), preco: Number(a.precoCombinado || 0), status: normalizarStatus(a.status), motivoCancelamento: a.motivoCancelamento || '' }
}

// Expediente do barbeiro em uma data (usa o dia da semana: 0 = domingo ... 6 = sábado). null = não trabalha nesse dia.
export function expedienteDoDia(b, dataIso) {
  const dia = new Date(dataIso + 'T00:00').getDay()
  const h = (b.horarios || []).find((x) => x.dia === dia && x.ativo)
  return h ? { inicio: h.inicio, fim: h.fim } : null
}

const ABREV = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const ORDEM = [1, 2, 3, 4, 5, 6, 0]
export function resumoHorarios(horarios = []) {
  const ativos = ORDEM.map((d) => horarios.find((h) => h.dia === d && h.ativo)).filter(Boolean)
  if (!ativos.length) return 'Sem horário cadastrado'
  const dias = ativos.map((h) => h.dia); const idx = dias.map((d) => ORDEM.indexOf(d))
  const seguidos = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1)
  const nomes = seguidos && dias.length > 2 ? `${ABREV[dias[0]]} a ${ABREV[dias[dias.length - 1]]}` : dias.map((d) => ABREV[d]).join(', ')
  const igual = ativos.every((h) => h.inicio === ativos[0].inicio && h.fim === ativos[0].fim)
  return igual ? `${nomes} · ${ativos[0].inicio}–${ativos[0].fim}` : `${nomes} · horários variam`
}
