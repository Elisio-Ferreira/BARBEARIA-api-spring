
const CHAVE = 'barber.sessao'

export const lerSessao = () => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE))
  } catch {
    return null
  }
}

export const gravarSessao = (s) => {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(s))
  } catch {
    // ignora
  }
}

export const limparSessao = () => {
  try {
    localStorage.removeItem(CHAVE)
  } catch {
    // ignora
  }
}
