import { useEffect, useRef } from 'react'
import Icon from './Icon.jsx'
import './agenda.css'

export default function Modal({ titulo, onClose, children, largura = 520 }) {
  const dialogo = useRef(null)
  const fechar = useRef(onClose)
  fechar.current = onClose

  useEffect(() => {
    const anterior = document.activeElement
    dialogo.current?.focus()
    const tecla = (e) => { if (e.key === 'Escape') fechar.current() }
    document.addEventListener('keydown', tecla)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', tecla); document.body.style.overflow = ''; anterior?.focus?.() }
  }, [])

  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo} tabIndex={-1} ref={dialogo} style={{ maxWidth: largura }}>
        <header><h2>{titulo}</h2><button className="modal-x" onClick={onClose} aria-label="Fechar"><Icon name="close" /></button></header>
        {children}
      </div>
    </div>
  )
}
