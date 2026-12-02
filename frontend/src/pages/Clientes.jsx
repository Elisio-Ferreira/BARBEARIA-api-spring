import { useCallback, useEffect, useMemo, useState } from 'react'
import Icon from '../components/Icon.jsx'
import Avatar from '../components/Avatar.jsx'
import RowMenu from '../components/RowMenu.jsx'
import ClienteModal from '../components/ClienteModal.jsx'
import ConfirmarModal from '../components/ConfirmarModal.jsx'
import { useToast } from '../components/Toast.jsx'
import { getClientes, criarCliente, editarCliente, alterarAtivoCliente } from '../services/api.js'
import './usuarios.css'

const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function Clientes() {
  const [lista, setLista] = useState(null)
  const [erroCarga, setErroCarga] = useState('')
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState('todos')
  const [modal, setModal] = useState(null)
  const [toast, mostrar] = useToast()

  const carregar = useCallback(() => getClientes().then(setLista).catch((e) => setErroCarga(e.response?.data?.message || 'Não foi possível carregar os clientes.')), [])
  useEffect(() => { carregar() }, [carregar])

  const filtrada = useMemo(() => {
    if (!lista) return []
    const q = semAcento(busca.trim())
    return lista.filter((u) => (status === 'todos' || (status === 'ativos') === u.ativo) && (!q || semAcento(`${u.nome} ${u.email} ${u.telefone}`).includes(q)))
  }, [lista, busca, status])

  if (erroCarga) return <div className="page"><p className="auth-error" role="alert">{erroCarga}</p></div>
  if (!lista) return <div className="page"><p className="sub">Carregando...</p></div>

  async function salvar(dados) {
    if (modal.item) { await editarCliente(modal.item.id, dados); mostrar('Cadastro atualizado.') }
    else { await criarCliente(dados); mostrar('Cliente cadastrado.') }
    setModal(null); await carregar()
  }
  async function mudarAtivo(item, ativo) {
    try { await alterarAtivoCliente(item.id, ativo); setModal(null); await carregar(); mostrar(ativo ? `${item.nome} reativado(a).` : `${item.nome} desativado(a).`) }
    catch (e) { setModal(null); mostrar(e.response?.data?.message || 'Não foi possível alterar. Tente de novo.', 'erro') }
  }
  const acao = (item, a) => { if (a === 'editar') setModal({ tipo: 'form', item }); else if (a === 'desativar') setModal({ tipo: 'desativar', item }); else mudarAtivo(item, true) }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="title">Clientes</h1>
          <p className="sub">Clientes cadastrados na barbearia. {lista.length} no total.</p>
        </div>
        <button className="btn-gold" onClick={() => setModal({ tipo: 'form', item: null })}><Icon name="plus" /> Novo cliente</button>
      </div>

      <section className="card panel">
        <div className="toolbar">
          <label className="search-box"><Icon name="search" size={18} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, e-mail ou telefone" aria-label="Buscar" /></label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filtrar por status">
            <option value="todos">Todos</option><option value="ativos">Ativos</option><option value="inativos">Inativos</option>
          </select>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Nome</th><th>Telefone</th><th>Endereço</th><th>Status</th><th /></tr></thead>
            <tbody>
              {filtrada.length === 0 && <tr><td colSpan="5" className="muted">Nenhum cliente encontrado.</td></tr>}
              {filtrada.map((u) => (
                <tr key={u.id} className={u.ativo ? '' : 'inactive'}>
                  <td><div className="who"><Avatar nome={u.nome} className="soft" /><div><b>{u.nome}</b><small>{u.email}</small></div></div></td>
                  <td className="muted">{u.telefone || '—'}</td>
                  <td className="muted">{u.endereco || '—'}</td>
                  <td><span className={`status ${u.ativo ? 'ok' : 'off'}`}>{u.ativo ? 'Ativo' : 'Inativo'}</span></td>
                  <td><RowMenu itens={[['editar', 'Editar cadastro'], u.ativo ? ['desativar', 'Desativar'] : ['reativar', 'Reativar']]} onAction={(a) => acao(u, a)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modal?.tipo === 'form' && <ClienteModal item={modal.item} onClose={() => setModal(null)} onSalvar={salvar} />}
      {modal?.tipo === 'desativar' && (
        <ConfirmarModal titulo={`Desativar ${modal.item.nome}?`} confirmar="Desativar" perigo onClose={() => setModal(null)} onConfirmar={() => mudarAtivo(modal.item, false)}
          texto="O cliente não conseguirá mais agendar. O histórico é mantido e você pode reativar depois." />
      )}
      {toast}
    </div>
  )
}
