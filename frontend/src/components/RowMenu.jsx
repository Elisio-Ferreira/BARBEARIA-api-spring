import { useEffect, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import './agenda.css'

const ITENS = {
  A_CONFIRMAR: [['confirmar', 'Confirmar agendamento'], ['remarcar', 'Remarcar'], ['falta', 'Marcar falta'], ['cancelar', 'Cancelar agendamento']],
  CONFIRMADO: [['concluir', 'Marcar como concluído'], ['remarcar', 'Remarcar'], ['falta', 'Marcar falta'], ['cancelar', 'Cancelar agendamento']],
}

// Menu "⋯" de uma linha. Usa posição fixa para não ser cortado pela tabela.
export default function RowMenu({ status, itens: itensProp, onAction }) {
  const itens = itensProp || ITENS[status] || []
  const [pos, setPos] = useState(null)
  const botao = useRef(null)
  const menu = useRef(null)

  useEffect(() => {
    if (!pos) return
    const fora = (e) => { if (!menu.current?.contains(e.target) && !botao.current?.contains(e.target)) setPos(null) }
    const tecla = (e) => { if (e.key === 'Escape') { setPos(null); botao.current?.focus({ preventScroll: true }) } }
    const y0 = window.scrollY
    const fechar = () => setPos(null)
    // só fecha se a página realmente rolou depois de abrir o menu
    const rolou = (e) => { if (e.target === document && window.scrollY === y0) return; setPos(null) }
    document.addEventListener('mousedown', fora); document.addEventListener('keydown', tecla)
    window.addEventListener('scroll', rolou, true); window.addEventListener('resize', fechar)
    menu.current?.querySelector('button')?.focus({ preventScroll: true })
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', tecla); window.removeEventListener('scroll', rolou, true); window.removeEventListener('resize', fechar) }
  }, [pos])

  function alternar() {
    if (pos) return setPos(null)
    const r = botao.current.getBoundingClientRect()
    const cima = r.bottom + itens.length * 44 + 20 > window.innerHeight
    setPos({ right: window.innerWidth - r.right, ...(cima ? { bottom: window.innerHeight - r.top + 4 } : { top: r.bottom + 4 }) })
  }

  if (!itens.length) return <button className="dots-btn" disabled aria-label="Sem ações disponíveis"><Icon name="dots" /></button>

  return (
    <>
      <button ref={botao} className="dots-btn" onClick={alternar} aria-haspopup="menu" aria-expanded={!!pos} aria-label="Ações do agendamento"><Icon name="dots" /></button>
      {pos && (
        <div ref={menu} className="row-pop" role="menu" style={pos}>
          {itens.map(([acao, texto]) => (
            <button key={acao} role="menuitem" className={['cancelar', 'desativar'].includes(acao) ? 'danger' : ''} onClick={() => { setPos(null); onAction(acao) }}>{texto}</button>
          ))}
        </div>
      )}
    </>
  )
}
