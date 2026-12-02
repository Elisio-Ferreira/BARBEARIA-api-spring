import { useCallback, useEffect, useMemo, useState } from 'react'
import Icon from '../components/Icon.jsx'
import RowMenu from '../components/RowMenu.jsx'
import ServicoModal from '../components/ServicoModal.jsx'
import ConfirmarModal from '../components/ConfirmarModal.jsx'
import { useToast } from '../components/Toast.jsx'
import { getServicosAdmin, criarServico, editarServico, alterarAtivoServico } from '../services/api.js'
import { RECURSOS } from '../config/recursos.js'
import { brl } from '../utils/format.js'
import './usuarios.css'

const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function Servicos() {
  const [lista, setLista] = useState(null)
  const [erroCarga, setErroCarga] = useState('')
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState('todos')
  const [modal, setModal] = useState(null)
  const [toast, mostrar] = useToast()

  const carregar = useCallback(() => getServicosAdmin().then(setLista).catch((e) => setErroCarga(e.response?.data?.message || 'Não foi possível carregar os serviços.')), [])
  useEffect(() => { carregar() }, [carregar])

  const filtrada = useMemo(() => {
    if (!lista) return []
    const q = semAcento(busca.trim())
    return lista.filter((s) => (status === 'todos' || (status === 'ativos') === s.ativo) && (!q || semAcento(`${s.nome} ${s.descricao}`).includes(q)))
  }, [lista, busca, status])

  if (erroCarga) return <div className="page"><p className="auth-error" role="alert">{erroCarga}</p></div>
  if (!lista) return <div className="page"><p className="sub">Carregando...</p></div>

  async function salvar(dados) {
    if (modal.item) { await editarServico(modal.item.id, dados); mostrar('Serviço atualizado.') }
    else { await criarServico(dados); mostrar('Serviço cadastrado.') }
    setModal(null); await carregar()
  }
  async function mudarAtivo(item, ativo) {
    try { await alterarAtivoServico(item.id, ativo); setModal(null); await carregar(); mostrar(ativo ? `${item.nome} reativado.` : `${item.nome} desativado.`) }
    catch (e) { setModal(null); mostrar(e.response?.data?.message || e.message || 'Não foi possível alterar. Tente de novo.', 'erro') }
  }
  const acao = (item, a) => { if (a === 'editar') setModal({ tipo: 'form', item }); else if (a === 'desativar') setModal({ tipo: 'desativar', item }); else mudarAtivo(item, true) }
  const itensDe = (s) => [['editar', 'Editar serviço'], ...(s.ativo ? [['desativar', 'Desativar']] : RECURSOS.reativarServico ? [['reativar', 'Reativar']] : [])]

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="title">Serviços</h1>
          <p className="sub">O que a barbearia oferece, com duração e preço. {lista.filter((s) => s.ativo).length} ativos.</p>
        </div>
        <button className="btn-gold" onClick={() => setModal({ tipo: 'form', item: null })}><Icon name="plus" /> Novo serviço</button>
      </div>

      <section className="card panel">
        <div className="toolbar">
          <label className="search-box"><Icon name="search" size={18} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar serviço" aria-label="Buscar" /></label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filtrar por status">
            <option value="todos">Todos</option><option value="ativos">Ativos</option><option value="inativos">Inativos</option>
          </select>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Serviço</th><th>Duração</th><th>Preço</th><th>Status</th><th /></tr></thead>
            <tbody>
              {filtrada.length === 0 && <tr><td colSpan="5" className="muted">Nenhum serviço encontrado.</td></tr>}
              {filtrada.map((s) => (
                <tr key={s.id} className={s.ativo ? '' : 'inactive'}>
                  <td><div className="who"><span className={`chip ${s.cor}`}><Icon name={s.icone} /></span><div><b>{s.nome}</b><small>{s.descricao || '—'}</small></div></div></td>
                  <td className="muted">{s.duracao} min</td>
                  <td><b>{brl(s.preco, 2)}</b></td>
                  <td><span className={`status ${s.ativo ? 'ok' : 'off'}`}>{s.ativo ? 'Ativo' : 'Inativo'}</span></td>
                  <td><RowMenu itens={itensDe(s)} onAction={(a) => acao(s, a)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modal?.tipo === 'form' && <ServicoModal item={modal.item} onClose={() => setModal(null)} onSalvar={salvar} />}
      {modal?.tipo === 'desativar' && (
        <ConfirmarModal titulo={`Desativar ${modal.item.nome}?`} confirmar="Desativar" perigo onClose={() => setModal(null)} onConfirmar={() => mudarAtivo(modal.item, false)}
          texto={`O serviço deixa de aparecer para novos agendamentos. Os agendamentos já marcados e o histórico continuam.${RECURSOS.reativarServico ? ' Você pode reativar depois.' : ''}`} />
      )}
      {toast}
    </div>
  )
}
