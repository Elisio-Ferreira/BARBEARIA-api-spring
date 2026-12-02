import { useCallback, useRef, useState } from 'react'
import './agenda.css'

// const [toast, mostrar] = useToast();  ... {toast}  ... mostrar('Salvo!') ou mostrar('Erro', 'erro')
export function useToast() {
  const [t, setT] = useState(null)
  const timer = useRef()
  const mostrar = useCallback((texto, tipo = 'ok') => {
    setT({ texto, tipo }); clearTimeout(timer.current)
    timer.current = setTimeout(() => setT(null), 3800)
  }, [])
  return [t ? <div className={`toast ${t.tipo}`} role="status">{t.texto}</div> : null, mostrar]
}
