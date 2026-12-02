// O back-end não tem um relatório de movimento/clientes pronto: calculamos aqui a partir da agenda (GET /agenda).
import { addDias } from '../utils/format.js'

const minutos = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
const pct = (x, y) => (y ? Math.round((x / y) * 100) : 0)
const dow = (data) => new Date(data + 'T00:00').getDay()
const dias = (de, ate) => Math.round((new Date(ate + 'T00:00') - new Date(de + 'T00:00')) / 86400000)

// linhas: agenda do período; historico: agenda dos últimos meses (para "sem retorno"); barbeiros: com .horarios
export function montarRelatorios({ inicio, fim, hoje, linhas, historico, barbeiros }) {
  const conc = linhas.filter((a) => a.status === 'CONCLUIDO')
  const canc = linhas.filter((a) => a.status === 'CANCELADO')
  const faltas = linhas.filter((a) => a.status === 'FALTA')
  const validos = linhas.filter((a) => a.status !== 'CANCELADO')
  const finalizados = conc.length + canc.length + faltas.length
  const chave = (a) => a.clienteId || a.cliente

  const porCliente = new Map()
  conc.forEach((a) => porCliente.set(chave(a), [...(porCliente.get(chave(a)) || []), a]))

  // ocupação = minutos agendados / minutos de trabalho (horário semanal de cada barbeiro, sem descontar folgas)
  const datas = []; for (let d = inicio; d <= fim; d = addDias(d, 1)) datas.push(d)
  const capacidade = (b) => datas.reduce((t, d) => { const h = (b.horarios || []).find((x) => x.dia === dow(d) && x.ativo); return t + (h ? Math.max(0, minutos(h.fim) - minutos(h.inicio)) : 0) }, 0)
  const linhasBarbeiro = barbeiros.map((b) => {
    const cap = capacidade(b); const oc = validos.filter((a) => a.barbeiroId === b.id).reduce((t, a) => t + a.duracao, 0)
    return { barbeiroId: b.id, nome: b.nome, iniciais: b.iniciais, cor: b.cor, fotoUrl: b.fotoUrl || null, atendimentos: conc.filter((a) => a.barbeiroId === b.id).length, cancelamentos: canc.filter((a) => a.barbeiroId === b.id).length, ocupacao: pct(oc, cap), cap, oc }
  }).filter((l) => l.cap > 0 || l.atendimentos > 0 || l.cancelamentos > 0)

  const horas = validos.map((a) => Number(a.hora.slice(0, 2)))
  const porServico = new Map(); validos.forEach((a) => porServico.set(a.servico, (porServico.get(a.servico) || 0) + 1))

  // clientes sem retorno: última visita concluída há 30+ dias e nenhum agendamento futuro
  const ultima = new Map(); const nomeDe = new Map()
  historico.filter((a) => a.status === 'CONCLUIDO').forEach((a) => { if (!ultima.has(chave(a)) || a.data > ultima.get(chave(a))) ultima.set(chave(a), a.data); nomeDe.set(chave(a), a.cliente) })
  const comFuturo = new Set(historico.filter((a) => ['A_CONFIRMAR', 'CONFIRMADO'].includes(a.status) && a.data >= hoje).map(chave))

  return {
    resumo: {
      agendamentos: linhas.length, concluidos: conc.length, cancelados: canc.length, faltas: faltas.length,
      taxaConclusao: pct(conc.length, finalizados), taxaCancelamento: pct(canc.length, finalizados),
      clientesUnicos: porCliente.size, clientesRecorrentes: [...porCliente.values()].filter((l) => l.length >= 2).length,
      ocupacao: pct(linhasBarbeiro.reduce((t, l) => t + l.oc, 0), linhasBarbeiro.reduce((t, l) => t + l.cap, 0)),
    },
    porDiaSemana: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ dia: d, agendamentos: validos.filter((a) => dow(a.data) === d).length })),
    porHorario: horas.length ? Array.from({ length: Math.max(...horas) - Math.min(...horas) + 1 }, (_, i) => { const h = Math.min(...horas) + i; return { hora: `${String(h).padStart(2, '0')}:00`, agendamentos: horas.filter((x) => x === h).length } }) : [],
    servicosMaisPedidos: [...porServico.entries()].map(([nome, quantidade]) => ({ servicoId: nome, nome, quantidade })).sort((a, b) => b.quantidade - a.quantidade),
    barbeiros: linhasBarbeiro.map(({ cap, oc, ...resto }) => resto),
    clientesFrequentes: [...porCliente.entries()].map(([k, l]) => ({ cliente: l[0].cliente, visitas: l.length, gasto: l.reduce((t, a) => t + a.preco, 0), ultimaVisita: l.map((a) => a.data).sort().pop() }))
      .sort((a, b) => b.visitas - a.visitas || b.gasto - a.gasto).slice(0, 10),
    clientesSemRetorno: [...ultima.entries()].filter(([k, d]) => dias(d, hoje) >= 30 && !comFuturo.has(k))
      .map(([k, d]) => ({ cliente: nomeDe.get(k), ultimaVisita: d, diasSemVir: dias(d, hoje) })).sort((a, b) => b.diasSemVir - a.diasSemVir).slice(0, 10),
  }
}
