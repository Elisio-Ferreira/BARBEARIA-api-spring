
import { lerSessao, gravarSessao, limparSessao } from './sessao.js'

const BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

const SEM_RENOVAR = ['/auth/login', '/auth/cadastro/cliente', '/auth/refresh']

async function processarResposta(response) {
  const texto = await response.text()

  let data = null

  if (texto) {
    try {
      data = JSON.parse(texto)
    } catch {
      data = texto
    }
  }

  if (!response.ok) {
    const erro = new Error(
      data?.message ||
      data?.mensagem ||
      data?.error ||
      'Ocorreu um erro na requisição.'
    )

    erro.response = {
      status: response.status,
      data,
      headers: response.headers,
    }

    throw erro
  }

  return {
    data,
    status: response.status,
    headers: response.headers,
  }
}

async function renovar() {
  const sessao = lerSessao()

  if (!sessao?.refreshToken) {
    limparSessao()
    return null
  }

  try {
    const response = await fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        refreshToken: sessao.refreshToken,
      }),
    })

    const resposta = await processarResposta(response)
    const data = resposta.data

    gravarSessao({
      ...sessao,
      token: data.accessToken,
      refreshToken: data.refreshToken || sessao.refreshToken,
    })

    return data.accessToken
  } catch (erro) {
    limparSessao()
    return null
  }
}

async function requisicao(url, options = {}, tentouRenovar = false) {
  const headers = {
    ...options.headers,
  }

  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }

  const sessao = lerSessao()

  if (sessao?.token && !headers.Authorization) {
    headers.Authorization = `Bearer ${sessao.token}`
  }

  // Monta os parâmetros da URL, caso existam.
  let caminho = url

  if (options.params) {
    const query = new URLSearchParams()

    Object.entries(options.params).forEach(([chave, valor]) => {
      if (valor !== undefined && valor !== null && valor !== '') {
        query.append(chave, valor)
      }
    })

    const parametros = query.toString()

    if (parametros) {
      caminho += `${caminho.includes('?') ? '&' : '?'}${parametros}`
    }
  }

  const response = await fetch(`${BASE}${caminho}`, {
    ...options,
    headers,
  })

  if (
    response.status === 401 &&
    !tentouRenovar &&
    !SEM_RENOVAR.includes(url)
  ) {
    const novoToken = await renovar()

    if (novoToken) {
      return requisicao(
        url,
        {
          ...options,
          headers: {
            ...options.headers,
            Authorization: `Bearer ${novoToken}`,
          },
        },
        true
      )
    }
  }

  return processarResposta(response)
}

export const http = {
  get(url, options = {}) {
    return requisicao(url, {
      ...options,
      method: 'GET',
    })
  },

  post(url, body, options = {}) {
    return requisicao(url, {
      ...options,
      method: 'POST',
      body: JSON.stringify(body),
    })
  },

  put(url, body, options = {}) {
    return requisicao(url, {
      ...options,
      method: 'PUT',
      body: JSON.stringify(body),
    })
  },

  patch(url, body, options = {}) {
    return requisicao(url, {
      ...options,
      method: 'PATCH',
      body: JSON.stringify(body),
    })
  },

  delete(url, options = {}) {
    return requisicao(url, {
      ...options,
      method: 'DELETE',
    })
  },
}
