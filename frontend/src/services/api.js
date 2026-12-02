// Camada de acesso à API do back-end (Spring Boot). As telas só falam com este arquivo.
// Rotas conforme o api-docs.json. O que a API devolve é convertido para o formato das telas (ver adaptadores.js).
import { http } from './http.js'
import { lerSessao } from './sessao.js'
import { deApi, paraApi, hhmm } from './datas.js'
import { normalizarPapel } from './status.js'
import { servicoDeApi, barbeiroDeApi, clienteDeApi, horarioDeApi, linhaAgenda, agendamentoDeApi, expedienteDoDia, iniciaisDe } from './adaptadores.js'
import { montarRelatorios } from './relatorios.js'
import { RECURSOS } from '../config/recursos.js'
import { toIso, addDias } from '../utils/format.js'

const get = (url, params) => http.get(url, { params }).then((r) => r.data)
const lista = (d) => (Array.isArray(d) ? d : d?.content || []) // aceita lista simples ou página do Spring
const avisar = (r) => { window.dispatchEvent(new Event('agenda:mudou')); return r }
const erroLocal = (message, status = 400) => Object.assign(new Error(message), { response: { status, data: { message } } })
const sessao = () => lerSessao()?.usuario
// A API devolve em /agenda só agendado e confirmado quando não há filtro; aqui juntamos também concluído, falta e cancelado.
const agendaTodos = async (params) => (await Promise.all([undefined, 'concluido', 'falta', 'cancelado'].map((status) => get('/agenda', { ...params, status })))).flat().sort((a, b) => String(a.inicio).localeCompare(String(b.inicio)))

/* ============================ Autenticação ============================ */
// POST /auth/login -> tokens; GET /auth/me -> nome e papel
async function abrirSessao(tokens) {
  const me = (await http.get('/auth/me', { headers: { Authorization: `Bearer ${tokens.accessToken}` } })).data
  return {
    token: tokens.accessToken, refreshToken: tokens.refreshToken,
    usuario: { id: me.perfilId, nome: me.nome, email: me.email, perfil: normalizarPapel(me.papel), clienteId: me.clienteId || null, barbeiroId: me.barbeiroId || null },
  }
}
export async function login(email, senha) { return abrirSessao((await http.post('/auth/login', { email, senha })).data) }
// POST /auth/cadastro/cliente (telefone é obrigatório) e em seguida entra
export async function cadastrar(d) {
  await http.post('/auth/cadastro/cliente', { nome: d.nome, email: d.email, telefone: d.telefone, endereco: d.endereco || undefined, senha: d.senha })
  return login(d.email, d.senha)
}

/* ============================ Perfil ============================ */
// Cliente: /clientes/{id}; barbeiro: /barbeiros/{id}; admin: só /auth/me (a API não tem edição de admin)
export async function getPerfil() {
  const me = await get('/auth/me')
  const base = { id: me.perfilId, nome: me.nome, email: me.email, perfil: normalizarPapel(me.papel), telefone: '', endereco: '', criadoEm: null, fotoUrl: null }
  if (base.perfil === 'CLIENTE' && me.clienteId) { const c = await get(`/clientes/${me.clienteId}`); return { ...base, nome: c.nome || base.nome, telefone: c.telefone || '', endereco: c.endereco || '' } }
  if (base.perfil === 'BARBEIRO' && me.barbeiroId) { const b = await get(`/barbeiros/${me.barbeiroId}`); return { ...base, nome: b.nome || base.nome, telefone: b.telefone || '', endereco: b.endereco || '' } }
  return base
}
export async function salvarPerfil({ nome, telefone, endereco }) {
  const u = sessao(); const corpo = { nome, telefone, endereco: endereco || '' }
  if (u.perfil === 'CLIENTE') await http.put(`/clientes/${u.clienteId}`, corpo)
  else if (u.perfil === 'BARBEIRO') await http.put(`/barbeiros/${u.barbeiroId}`, corpo)
  else throw erroLocal('A API não permite editar o perfil de administrador.')
  return { nome, telefone, endereco: corpo.endereco, email: u.email }
}
// Ainda sem rota na API (ver config/recursos.js). Contrato proposto:
export const trocarSenha = (senhaAtual, novaSenha) => http.put('/perfil/senha', { senhaAtual, novaSenha }).then((r) => r.data)
export const esqueciSenha = (email) => http.post('/auth/esqueci-senha', { email }).then((r) => r.data)
export const redefinirSenha = (token, senha) => http.post('/auth/redefinir-senha', { token, senha }).then((r) => r.data)
export const salvarFoto = (blob) => { const fd = new FormData(); fd.append('foto', blob, 'foto.jpg'); return http.put('/perfil/foto', fd).then((r) => r.data) }
export const removerFoto = () => http.delete('/perfil/foto').then((r) => r.data)

/* ============================ Serviços ============================ */
export const getServicosAdmin = async () => lista(await get('/servicos')).map(servicoDeApi)
export const getServicos = async () => (await getServicosAdmin()).filter((s) => s.ativo) // o cliente só vê os ativos
const corpoServico = (d) => ({ nome: d.nome, descricao: d.descricao || '', preco: d.preco, duracaoMinutos: d.duracao })
export const criarServico = async (d) => servicoDeApi((await http.post('/servicos', corpoServico(d))).data)
export const editarServico = async (id, d) => servicoDeApi((await http.put(`/servicos/${id}`, corpoServico(d))).data)
export async function alterarAtivoServico(id, ativo) {
  if (!ativo) return http.patch(`/servicos/${id}/desativar`).then((r) => r.data)
  if (!RECURSOS.reativarServico) throw erroLocal('A API ainda não permite reativar um serviço.')
  return http.patch(`/servicos/${id}/reativar`).then((r) => r.data)
}

/* ============================ Barbeiros ============================ */
async function barbeirosComHorarios() {
  const barbs = lista(await get('/barbeiros')).map(barbeiroDeApi)
  await Promise.all(barbs.map(async (b) => { b.horarios = lista(await get(`/barbeiros/${b.id}/horarios`).catch(() => [])).map(horarioDeApi) }))
  return barbs
}
export async function getBarbeirosAdmin() {
  const hoje = toIso(new Date())
  const [barbs, agenda] = await Promise.all([barbeirosComHorarios(), agendaTodos({ de: hoje, ate: hoje }).catch(() => [])])
  const rows = lista(agenda).map(linhaAgenda)
  return barbs.map((b) => ({ ...b, agendamentosHoje: rows.filter((a) => a.barbeiroId === b.id && a.status !== 'CANCELADO').length }))
}
// Para o agendamento: só ativos; com servicoId, só quem realiza aquele serviço (GET /servicos/{id}/barbeiros)
export async function getBarbeiros({ servicoId } = {}) {
  const todos = lista(await get('/barbeiros')).map(barbeiroDeApi).filter((b) => b.ativo)
  if (!servicoId) return todos
  const ids = new Set(lista(await get(`/servicos/${servicoId}/barbeiros`)).map((b) => b.id))
  return todos.filter((b) => ids.has(b.id))
}
// Página "Barbeiros" do cliente: com os serviços que cada um faz e o horário de trabalho
export async function getBarbeirosDetalhados() {
  const barbs = await getBarbeiros()
  await Promise.all(barbs.map(async (b) => {
    const [serv, hor] = await Promise.all([get(`/barbeiros/${b.id}/servicos`).catch(() => []), get(`/barbeiros/${b.id}/horarios`).catch(() => [])])
    b.servicos = lista(serv).map((s) => s.nome); b.horarios = lista(hor).map(horarioDeApi)
  }))
  return barbs
}
export async function getBarbeiroDetalhe(id) {
  const [hor, serv] = await Promise.all([get(`/barbeiros/${id}/horarios`), get(`/barbeiros/${id}/servicos`)])
  return { horarios: lista(hor).map(horarioDeApi), servicoIds: lista(serv).map((s) => s.id) }
}
const definirHorarios = (id, horarios) => http.put(`/barbeiros/${id}/horarios`, { horarios: horarios.map((h) => ({ diaSemana: h.dia, horaInicio: h.inicio, horaFim: h.fim })) })
const definirServicos = (id, servicoIds) => http.put(`/barbeiros/${id}/servicos`, { servicoIds })
const parcial = (e, o) => Object.assign(new Error(`${o} Abra a edição para completar: ${e.response?.data?.message || 'erro inesperado'}`), { parcial: true, response: e.response })

// d: { nome, telefone, endereco, email, senha, horarios: [{dia,inicio,fim}], servicoIds }
export async function criarBarbeiro(d) {
  const b = (await http.post('/barbeiros', { nome: d.nome, telefone: d.telefone, endereco: d.endereco || '', email: d.email, senha: d.senha })).data
  try { await definirHorarios(b.id, d.horarios); await definirServicos(b.id, d.servicoIds) }
  catch (e) { throw parcial(e, 'O barbeiro foi cadastrado, mas os horários ou serviços não foram salvos.') }
  return barbeiroDeApi(b)
}
export async function editarBarbeiro(id, d) {
  await http.put(`/barbeiros/${id}`, { nome: d.nome, telefone: d.telefone, endereco: d.endereco || '' })
  try { await definirHorarios(id, d.horarios); await definirServicos(id, d.servicoIds) }
  catch (e) { throw parcial(e, 'Os dados foram salvos, mas os horários ou serviços não.') }
}
export const alterarAtivoBarbeiro = (id, ativo) => http.patch(`/barbeiros/${id}/${ativo ? 'reativar' : 'desativar'}`).then((r) => r.data)
export const salvarFotoBarbeiro = (id, blob) => { const fd = new FormData(); fd.append('foto', blob, 'foto.jpg'); return http.put(`/barbeiros/${id}/foto`, fd).then((r) => r.data) }
export const removerFotoBarbeiro = (id) => http.delete(`/barbeiros/${id}/foto`).then((r) => r.data)

// Folgas/bloqueios de um barbeiro. inicio/fim no formato "2026-12-24T08:00" (campo datetime-local)
export const getBloqueios = async (id) => lista(await get(`/barbeiros/${id}/bloqueios`)).map((b) => ({ id: b.id, inicio: String(b.inicio).slice(0, 16), fim: String(b.fim).slice(0, 16), motivo: b.motivo || '' }))
export const criarBloqueio = (id, d) => http.post(`/barbeiros/${id}/bloqueios`, { inicio: `${d.inicio}:00`, fim: `${d.fim}:00`, motivo: d.motivo || undefined }).then((r) => r.data)
export const removerBloqueio = (id, bloqueioId) => http.delete(`/barbeiros/${id}/bloqueios/${bloqueioId}`).then((r) => r.data)

/* ============================ Clientes (admin) ============================ */
export async function getClientes({ termo, ativo } = {}) {
  const dados = termo || ativo !== undefined ? await get('/clientes/busca', { termo: termo || undefined, ativo }) : await get('/clientes')
  return lista(dados).map(clienteDeApi)
}
// A API só cria cliente pelo cadastro público (com e-mail e senha). Devolve o cliente já com o id usado nos agendamentos.
export async function criarCliente(d) {
  await http.post('/auth/cadastro/cliente', { nome: d.nome, email: d.email, telefone: d.telefone, endereco: d.endereco || undefined, senha: d.senha })
  const achados = await getClientes({ termo: d.email })
  return achados.find((c) => c.email.toLowerCase() === d.email.toLowerCase()) || achados[0]
}
export const editarCliente = (id, d) => http.put(`/clientes/${id}`, { nome: d.nome, telefone: d.telefone, endereco: d.endereco || '' }).then((r) => r.data)
export const alterarAtivoCliente = (id, ativo) => http.patch(`/clientes/${id}/${ativo ? 'reativar' : 'desativar'}`).then((r) => r.data)

/* ============================ Agendamento ============================ */
// Horários livres ("08:00", ...). Sem barbeiroId ("sem preferência") junta os horários de todos os barbeiros do serviço.
const uniao = new Map() // `${servicoId}|${data}` -> { horas: Map(hora -> [barbeiroId]), nomes: Map(barbeiroId -> nome) }
export async function getHorarios({ servicoId, barbeiroId, data }) {
  const disp = (id) => get('/agendamentos/disponibilidade', { barbeiroId: id, servicoId, data }).then(lista).catch(() => [])
  if (barbeiroId) return (await disp(barbeiroId)).map((h) => deApi(h.inicio).hora)
  const barbs = lista(await get(`/servicos/${servicoId}/barbeiros`))
  const horas = new Map(); const nomes = new Map(barbs.map((b) => [b.id, b.nome]))
  await Promise.all(barbs.map(async (b) => { (await disp(b.id)).forEach((h) => { const hr = deApi(h.inicio).hora; horas.set(hr, [...(horas.get(hr) || []), b.id]) }) }))
  uniao.set(`${servicoId}|${data}`, { horas, nomes })
  return [...horas.keys()].sort()
}
// Sem barbeiroId escolhe o primeiro barbeiro livre naquele horário
export async function criarAgendamento({ servicoId, barbeiroId, data, hora, clienteId }) {
  let barbeiro = barbeiroId
  const k = `${servicoId}|${data}`
  if (!barbeiro) {
    if (!uniao.get(k)?.horas.has(hora)) await getHorarios({ servicoId, data })
    barbeiro = uniao.get(k)?.horas.get(hora)?.[0]
    if (!barbeiro) throw erroLocal('Este horário acabou de ser ocupado. Escolha outro.', 409)
  }
  const ag = (await http.post('/agendamentos', { clienteId: clienteId || sessao().clienteId, barbeiroId: barbeiro, servicoId, inicio: paraApi(data, hora) })).data
  avisar()
  return { id: ag.id, status: agendamentoDeApi(ag).status, barbeiroId: barbeiro, barbeiro: uniao.get(k)?.nomes.get(barbeiro) }
}
export const getAgendamento = async (id) => agendamentoDeApi(await get(`/agendamentos/${id}`))

export async function getAgendamentosCliente() {
  const u = sessao()
  const [ags, servs, barbs] = await Promise.all([get('/agendamentos', { clienteId: u.clienteId }), get('/servicos').catch(() => []), get('/barbeiros').catch(() => [])])
  const S = new Map(lista(servs).map((s) => [s.id, s.nome])); const B = new Map(lista(barbs).map((b) => [b.id, b.nome]))
  return lista(ags).map(agendamentoDeApi).map((a) => ({ ...a, servico: S.get(a.servicoId) || 'Serviço', barbeiro: B.get(a.barbeiroId) || 'Barbeiro' }))
}

/* ============================ Agenda e ações (admin/barbeiro) ============================ */
export async function getAgenda({ inicio, fim, barbeiroId, status }) {
  const rows = lista(await agendaTodos({ de: inicio, ate: fim, barbeiroId: barbeiroId || undefined })).map(linhaAgenda)
  return status ? rows.filter((a) => a.status === status) : rows
}
// extra: { motivo } ao cancelar; { formaPagamento, valor, observacoes } ao concluir
export async function atualizarStatus(id, status, extra = {}) {
  if (status === 'CONFIRMADO') await http.patch(`/agendamentos/${id}/confirmar`)
  else if (status === 'CANCELADO') await http.patch(`/agendamentos/${id}/cancelar`, { motivo: extra.motivo || undefined })
  else if (status === 'FALTA') await http.patch(`/agendamentos/${id}/falta`)
  else if (status === 'CONCLUIDO') {
    await http.patch(`/agendamentos/${id}/concluir`)
    try { await http.post(`/agendamentos/${id}/pagamentos`, { valor: extra.valor, formaPagamento: extra.formaPagamento }) }
    catch (e) { avisar(); throw erroLocal(`O atendimento foi concluído, mas o pagamento não foi registrado: ${e.response?.data?.message || 'erro inesperado'}`, e.response?.status) }
    await http.post(`/agendamentos/${id}/atendimento`, { observacoes: extra.observacoes || undefined }).catch(() => {}) // se a API já registrou ao concluir, não faz mal
  }
  return avisar({ id, status })
}
export const remarcarAgendamento = (id, { data, hora }) => http.patch(`/agendamentos/${id}/remarcar`, { inicio: paraApi(data, hora) }).then((r) => avisar(r.data))

/* ============================ Painéis ============================ */
// Não há rota de dashboard utilizável (/estatisticas não tem formato definido): montamos a partir de /agenda e do faturamento.
export async function getDashboardAdmin() {
  const hoje = toIso(new Date()); const ontem = addDias(hoje, -1)
  const [h, o, barbs, fat] = await Promise.all([agendaTodos({ de: hoje, ate: hoje }), agendaTodos({ de: ontem, ate: ontem }), barbeirosComHorarios(), get('/relatorios/faturamento', { de: hoje, ate: hoje }).catch(() => ({}))])
  const agenda = lista(h).map(linhaAgenda).map((l) => ({ ...l, horario: l.hora })).sort((a, b) => a.hora.localeCompare(b.hora)) // o painel usa o campo "horario"
  const ativos = agenda.filter((a) => a.status !== 'CANCELADO')
  const concluidos = ativos.filter((a) => a.status === 'CONCLUIDO')
  const ontemAtivos = lista(o).map(linhaAgenda).filter((a) => a.status !== 'CANCELADO').length
  const previsto = ativos.reduce((t, a) => t + a.preco, 0); const recebido = Number(fat.totalRecebido || 0)
  return {
    nome: (sessao()?.nome || '').split(' ')[0],
    resumo: {
      agendamentosHoje: ativos.length, variacaoOntem: ativos.length - ontemAtivos, faturamentoHoje: recebido, concluidos: concluidos.length,
      clientesHoje: new Set(ativos.map((a) => a.clienteId || a.cliente)).size, aRealizar: ativos.length - concluidos.length,
      confirmados: ativos.filter((a) => a.status === 'CONFIRMADO').length, aConfirmar: ativos.filter((a) => a.status === 'A_CONFIRMAR').length,
    },
    agenda,
    equipe: barbs.filter((b) => b.ativo).map((b) => { const e = expedienteDoDia(b, hoje); return { id: b.id, nome: b.nome, iniciais: b.iniciais, cor: b.cor, fotoUrl: b.fotoUrl, agendamentos: ativos.filter((a) => a.barbeiroId === b.id).length, expediente: e ? `${e.inicio}-${e.fim}` : 'Folga' } }),
    balanco: { previsto, recebido, aReceber: Math.max(0, previsto - recebido) },
  }
}

export async function getDashboardCliente() {
  const [ags, servicos] = await Promise.all([getAgendamentosCliente(), getServicos()])
  const agora = new Date()
  const prox = ags.filter((a) => ['A_CONFIRMAR', 'CONFIRMADO'].includes(a.status) && new Date(`${a.data}T${a.hora}:00`) >= agora).sort((a, b) => `${a.data}${a.hora}`.localeCompare(`${b.data}${b.hora}`))[0]
  const d = prox && new Date(prox.data + 'T00:00')
  let horariosHoje = []
  try { if (servicos[0]) { const agoraHm = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`; horariosHoje = (await getHorarios({ servicoId: servicos[0].id, data: toIso(agora) })).filter((h) => h > agoraHm).slice(0, 6) } } catch { /* sem horários */ }
  return {
    nome: (sessao()?.nome || '').split(' ')[0],
    proximoAgendamento: prox ? { id: prox.id, diaSemana: ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'][d.getDay()], dia: d.getDate(), mes: ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'][d.getMonth()], hora: prox.hora, servico: prox.servico, barbeiro: prox.barbeiro, status: prox.status } : null,
    horariosHoje, servicosDestaque: servicos.slice(0, 4),
  }
}

/* ============================ Financeiro e relatórios ============================ */
// Faturamento = pagamentos recebidos (GET /relatorios/faturamento). O gráfico por dia e os lançamentos usam os atendimentos (GET /atendimentos).
export async function getFinanceiro({ inicio, fim }) {
  const n = Math.round((new Date(fim + 'T00:00') - new Date(inicio + 'T00:00')) / 86400000) + 1
  const [fat, ant, atend, relAt, agenda] = await Promise.all([
    get('/relatorios/faturamento', { de: inicio, ate: fim }), get('/relatorios/faturamento', { de: addDias(inicio, -n), ate: addDias(inicio, -1) }).catch(() => ({})),
    get('/atendimentos', { de: inicio, ate: fim }).then(lista), get('/relatorios/atendimentos', { de: inicio, ate: fim }).catch(() => ({})), agendaTodos({ de: inicio, ate: fim }).then(lista).catch(() => []),
  ])
  const rows = agenda.map(linhaAgenda)
  const pend = rows.filter((a) => a.status === 'CONFIRMADO' || a.status === 'A_CONFIRMAR'); const canc = rows.filter((a) => a.status === 'CANCELADO')
  const recebido = Number(fat.totalRecebido || 0); const pagamentos = Number(fat.quantidadePagamentos || 0)
  const dia = (x) => deApi(x.dataRealizacao)
  const datas = Array.from({ length: n }, (_, i) => addDias(inicio, i))
  return {
    resumo: {
      faturamento: recebido, estornado: Number(fat.totalEstornado || 0), faturamentoAnterior: Number(ant.totalRecebido || 0),
      aReceber: pend.reduce((t, a) => t + a.preco, 0), pendentes: pend.length, atendimentos: atend.length,
      ticketMedio: pagamentos ? Math.round((recebido / pagamentos) * 100) / 100 : 0,
      cancelamentos: canc.length, valorCancelado: canc.reduce((t, a) => t + a.preco, 0),
    },
    porDia: datas.map((d) => { const l = atend.filter((x) => dia(x).data === d); return { data: d, valor: l.reduce((t, x) => t + Number(x.valorServico || 0), 0), atendimentos: l.length } }),
    porBarbeiro: lista(fat.porBarbeiro).map((l) => ({ barbeiroId: l.chave, nome: l.nome, iniciais: iniciaisDe(l.nome), cor: 'gold', valor: Number(l.valor), atendimentos: l.quantidade })).sort((a, b) => b.valor - a.valor),
    porServico: lista(relAt.porServico).map((l) => ({ servicoId: l.chave, nome: l.nome, valor: Number(l.valor), atendimentos: l.quantidade })).sort((a, b) => b.valor - a.valor),
    porPagamento: lista(fat.porFormaPagamento).map((l) => ({ forma: l.chave, nome: l.nome, valor: Number(l.valor), atendimentos: l.quantidade })).sort((a, b) => b.valor - a.valor),
    lancamentos: atend.map((x) => ({ id: x.id, data: dia(x).data, hora: dia(x).hora, cliente: x.clienteNome, servico: x.servicoNome, barbeiro: x.barbeiroNome, valor: Number(x.valorServico || 0) })).sort((a, b) => `${b.data}${b.hora}`.localeCompare(`${a.data}${a.hora}`)),
  }
}

export async function getRelatorios({ inicio, fim }) {
  const hoje = toIso(new Date())
  const [linhas, hist, barbeiros] = await Promise.all([agendaTodos({ de: inicio, ate: fim }), agendaTodos({ de: addDias(hoje, -180), ate: addDias(hoje, 90) }), barbeirosComHorarios()])
  return montarRelatorios({ inicio, fim, hoje, linhas: lista(linhas).map(linhaAgenda), historico: lista(hist).map(linhaAgenda), barbeiros })
}

/* ============================ Configurações (sem rota na API ainda) ============================ */
export const getConfig = () => get('/configuracoes')
export const salvarConfig = (c) => http.put('/admin/configuracoes', c).then((r) => r.data)

export default http
