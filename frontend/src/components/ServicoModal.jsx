import { useState } from 'react'
import Modal from './Modal.jsx'
import './auth.css'

const DURACOES = [15, 30, 45, 60, 75, 90, 120, 150, 180]

// item = serviço editado (ou null). onSalvar(dados) lança erro se falhar.
export default function ServicoModal({ item, onClose, onSalvar }) {
  const [f, setF] = useState({ nome: item?.nome || '', descricao: item?.descricao || '', duracao: item?.duracao || 30, preco: item ? String(item.preco).replace('.', ',') : '' })
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const set = (c) => (e) => setF({ ...f, [c]: e.target.value })
  const durOpcoes = DURACOES.includes(Number(f.duracao)) ? DURACOES : [...DURACOES, Number(f.duracao)].sort((a, b) => a - b)

  async function enviar(e) {
    e.preventDefault()
    const preco = Number(String(f.preco).replace(',', '.'))
    if (f.nome.trim().length < 2) return setErro('Informe o nome do serviço.')
    if (!(preco > 0) || preco > 10000) return setErro('Informe um preço válido (maior que zero).')
    setErro(''); setSalvando(true)
    try { await onSalvar({ nome: f.nome.trim(), descricao: f.descricao.trim(), duracao: Number(f.duracao), preco }) }
    catch (err) { setErro(err.response?.data?.message || 'Não foi possível salvar. Tente de novo.') }
    finally { setSalvando(false) }
  }

  return (
    <Modal titulo={item ? 'Editar serviço' : 'Novo serviço'} onClose={onClose} largura={520}>
      <form onSubmit={enviar} noValidate>
        <label className="field">Nome do serviço
          <input name="nome" value={f.nome} onChange={set('nome')} autoFocus maxLength={80} placeholder="Ex.: Corte masculino" />
        </label>
        <label className="field">Descrição (opcional)
          <input name="descricao" value={f.descricao} onChange={set('descricao')} placeholder="Frase curta que o cliente vê" />
        </label>
        <div className="field-row">
          <label className="field">Duração
            <select name="duracao" value={f.duracao} onChange={set('duracao')}>
              {durOpcoes.map((d) => <option key={d} value={d}>{d} min</option>)}
            </select>
          </label>
          <label className="field">Preço (R$)
            <input name="preco" inputMode="decimal" value={f.preco} onChange={set('preco')} placeholder="40,00" />
          </label>
        </div>
        {erro && <p className="auth-error" role="alert">{erro}</p>}
        <footer className="modal-actions">
          <button type="button" className="btn-outline" onClick={onClose}>Cancelar</button>
          <button className="btn-gold" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar'}</button>
        </footer>
      </form>
    </Modal>
  )
}
