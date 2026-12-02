import { useCallback, useEffect, useMemo, useState } from 'react'
import Icon from '../components/Icon.jsx'
import RowMenu from '../components/RowMenu.jsx'
import BarbeiroModal from '../components/BarbeiroModal.jsx'
import Avatar from '../components/Avatar.jsx'
import ConfirmarModal from '../components/ConfirmarModal.jsx'
import { useToast } from '../components/Toast.jsx'
import { getBarbeirosAdmin, criarBarbeiro, editarBarbeiro, alterarAtivoBarbeiro, salvarFotoBarbeiro, removerFotoBarbeiro } from '../services/api.js'
import { resumoHorarios } from '../services/adaptadores.js'
import { RECURSOS } from '../config/recursos.js'
import './usuarios.css'

const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function Barbeiros() {
  const [lista, setLista] = useState(null)
  const [erroCarga, setErroCarga] = useState('')
  const [busca, setBusca] = useState('')
  const [status, setStatus] = useState('todos')
  const [modal, setModal] = useState(null)
  const [toast, mostrar] = useToast()

  const carregar = useCallback(() => getBarbeirosAdmin().then(setLista).catch((e) => setErroCarga(e.response?.data?.message || 'Não foi possível carregar os barbeiros.')), [])
  useEffect(() => { carregar() }, [carregar])

  const filtrada = useMemo(() => {
    if (!lista) return []
    const q = semAcento(busca.trim())
    return lista.filter((b) => (status === 'todos' || (status === 'ativos') === b.ativo) && (!q || semAcento(`${b.nome} ${b.email} ${b.telefone}`).includes(q)))
  }, [lista, busca, status])

  if (erroCarga) return <div className="page"><p className="auth-error" role="alert">{erroCarga}</p></div>
  if (!lista) return <div className="page"><p className="sub">Carregando...</p></div>

  async function salvar(dados, foto) {
    const editando = modal.item
    let aviso = editando ? 'Barbeiro atualizado.' : 'Barbeiro cadastrado.'; let tipo = 'ok'
    try {
      let id = editando?.id
      if (editando) await editarBarbeiro(id, dados); else id = (await criarBarbeiro(dados)).id
      if (RECURSOS.fotoBarbeiro) {
        try {
          if (foto.acao === 'nova') await salvarFotoBarbeiro(id, foto.blob)
          else if (foto.acao === 'remover' && editando?.fotoUrl) await removerFotoBarbeiro(id)
        } catch { aviso = 'Barbeiro salvo, mas não foi possível enviar a foto. Abra a edição para tentar de novo.'; tipo = 'erro' }
      }
    } catch (e) {
      if (!e.parcial) throw e // erro comum: o formulário mostra a mensagem e continua aberto
      aviso = e.message; tipo = 'erro' // salvou só em parte: fecha e avisa o que faltou
    }
    setModal(null); await carregar(); mostrar(aviso, tipo)
  }
  async function mudarAtivo(item, ativo) {
    try { await alterarAtivoBarbeiro(item.id, ativo); setModal(null); await carregar(); mostrar(ativo ? `${item.nome} reativado.` : `${item.nome} desativado.`) }
    catch (e) { setModal(null); mostrar(e.response?.data?.message || 'Não foi possível alterar. Tente de novo.', 'erro') }
  }
  const acao = (item, a) => { if (a === 'editar') setModal({ tipo: 'form', item }); else if (a === 'desativar') setModal({ tipo: 'desativar', item }); else mudarAtivo(item, true) }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="title">Barbeiros</h1>
          <p className="sub">Equipe, horários de trabalho e serviços de cada profissional. {lista.filter((b) => b.ativo).length} ativos.</p>
        </div>
        <button className="btn-gold" onClick={() => setModal({ tipo: 'form', item: null })}><Icon name="plus" /> Novo barbeiro</button>
      </div>

      <section className="card panel">
        <div className="toolbar">
          <label className="search-box"><Icon name="search" size={18} /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar barbeiro" aria-label="Buscar" /></label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filtrar por status">
            <option value="todos">Todos</option><option value="ativos">Ativos</option><option value="inativos">Inativos</option>
          </select>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Barbeiro</th><th>Horário de trabalho</th><th>Hoje</th><th>Status</th><th /></tr></thead>
            <tbody>
              {filtrada.length === 0 && <tr><td colSpan="5" className="muted">Nenhum barbeiro encontrado.</td></tr>}
              {filtrada.map((b) => (
                <tr key={b.id} className={b.ativo ? '' : 'inactive'}>
                  <td><div className="who"><Avatar nome={b.nome} fotoUrl={b.fotoUrl} className={b.cor} /><div><b>{b.nome}</b><small>{b.email || b.telefone || '—'}</small></div></div></td>
                  <td className="muted">{resumoHorarios(b.horarios)}</td>
                  <td className="muted">{b.agendamentosHoje} agendamento{b.agendamentosHoje === 1 ? '' : 's'}</td>
                  <td><span className={`status ${b.ativo ? 'ok' : 'off'}`}>{b.ativo ? 'Ativo' : 'Inativo'}</span></td>
                  <td><RowMenu itens={[['editar', 'Editar barbeiro'], b.ativo ? ['desativar', 'Desativar'] : ['reativar', 'Reativar']]} onAction={(a) => acao(b, a)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modal?.tipo === 'form' && <BarbeiroModal item={modal.item} onClose={() => setModal(null)} onSalvar={salvar} />}
      {modal?.tipo === 'desativar' && (
        <ConfirmarModal titulo={`Desativar ${modal.item.nome}?`} confirmar="Desativar" perigo onClose={() => setModal(null)} onConfirmar={() => mudarAtivo(modal.item, false)}
          texto="O barbeiro deixa de aparecer para novos agendamentos. Você pode reativar depois." />
      )}
      {toast}
    </div>
  )
}
