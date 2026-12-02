// A API devolve o status como texto livre. Aqui ele vira um dos 5 estados que as telas conhecem.
// Se os nomes do seu enum forem muito diferentes, ajuste só esta função.
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()

export function normalizarStatus(s) {
  const x = norm(s)
  if (x.includes('CANCEL')) return 'CANCELADO'
  if (x.includes('CONCLU') || x.includes('REALIZ') || x.includes('FINALIZ')) return 'CONCLUIDO'
  if (x.includes('FALT') || x.includes('COMPARE')) return 'FALTA'
  if (x.includes('CONFIRM')) return 'CONFIRMADO'
  return 'A_CONFIRMAR' // AGENDADO, PENDENTE, REMARCADO...
}

// Papéis do back-end -> ADMIN | BARBEIRO | CLIENTE
export function normalizarPapel(p) {
  const x = norm(p).replace(/^ROLE_/, '')
  if (x.startsWith('ADMIN')) return 'ADMIN'
  if (x.startsWith('BARBEIRO')) return 'BARBEIRO'
  return 'CLIENTE'
}
