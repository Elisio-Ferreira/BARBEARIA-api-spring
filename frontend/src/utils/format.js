export const pad = (n) => String(n).padStart(2, '0')
export const toIso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const brl = (v, casas = 0) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: casas })
export const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
export const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export function proximosDias(qtd = 14) {
  const base = new Date(); base.setHours(0, 0, 0, 0)
  return Array.from({ length: qtd }, (_, i) => {
    const d = new Date(base); d.setDate(base.getDate() + i)
    return { iso: toIso(d), semana: SEMANA[d.getDay()], dia: d.getDate(), mes: MESES[d.getMonth()], fechado: d.getDay() === 0 }
  })
}
export const dataExtenso = (iso) => new Date(iso + 'T00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
export const dataCurta = (iso) => { const d = new Date(iso + 'T00:00'); return `${SEMANA[d.getDay()]}, ${d.getDate()} ${MESES[d.getMonth()]}` }
export const periodo = (hora) => (Number(hora.slice(0, 2)) < 12 ? 'Manhã' : Number(hora.slice(0, 2)) < 18 ? 'Tarde' : 'Noite')
export const quando = (a) => new Date(`${a.data}T${a.hora}`)

export const STATUS = {
  CONCLUIDO: { texto: 'Concluído', classe: 'done' },
  CONFIRMADO: { texto: 'Confirmado', classe: 'ok' },
  A_CONFIRMAR: { texto: 'A confirmar', classe: 'wait' },
  CANCELADO: { texto: 'Cancelado', classe: 'off' },
  FALTA: { texto: 'Faltou', classe: 'off' },
}

// Formas de pagamento enviadas à API (confira se o seu enum usa estes mesmos nomes)
export const FORMAS_PAGAMENTO = [['PIX', 'Pix'], ['DINHEIRO', 'Dinheiro'], ['CARTAO_CREDITO', 'Cartão de crédito'], ['CARTAO_DEBITO', 'Cartão de débito']]
export const nomeForma = (f) => (FORMAS_PAGAMENTO.find(([id]) => id === f) || [])[1] || f
export const addDias = (iso, n) => { const d = new Date(iso + 'T00:00'); d.setDate(d.getDate() + n); return toIso(d) }

// Dias que o cliente pode escolher, já marcando os fechados (dia da semana fechado ou feriado/folga cadastrado).
export function diasAgendaveis(config) {
  return proximosDias(config.agendamento.antecedenciaDias).map((d) => {
    const dow = new Date(d.iso + 'T00:00').getDay()
    const f = config.funcionamento.find((x) => x.dia === dow)
    const folga = config.diasFechados.find((x) => x.data === d.iso)
    return { ...d, fechado: !f || !f.aberto || !!folga, motivo: folga?.motivo }
  })
}
