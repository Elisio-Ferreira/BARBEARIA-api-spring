import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.jsx'
import { getConfig } from '../services/api.js'
import { RECURSOS, CONFIG_PADRAO } from './recursos.js'

const Ctx = createContext({ config: CONFIG_PADRAO })
export const useConfig = () => useContext(Ctx)

// Sem a rota de configurações no back-end, usa os valores padrão (config/recursos.js).
export function ConfigProvider({ children }) {
  const { usuario } = useAuth()
  const [config, setConfig] = useState(RECURSOS.configuracoes ? null : CONFIG_PADRAO)
  const recarregar = useCallback(() => getConfig().then(setConfig).catch(() => setConfig(CONFIG_PADRAO)), [])
  const id = usuario?.id
  useEffect(() => {
    if (!RECURSOS.configuracoes) return
    if (id) recarregar(); else setConfig(null)
  }, [id, recarregar])
  return <Ctx.Provider value={{ config, setConfig, recarregar }}>{children}</Ctx.Provider>
}
