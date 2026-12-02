import { useEffect, useRef, useState } from 'react'
import Modal from './Modal.jsx'
import Avatar from './Avatar.jsx'
import { prepararFoto } from '../utils/imagem.js'
import { getBarbeiroDetalhe, getServicosAdmin, getBloqueios, criarBloqueio, removerBloqueio } from '../services/api.js'
import { RECURSOS } from '../config/recursos.js'
import './auth.css'
import '../pages/perfil.css'
import '../pages/configuracoes.css'

const DIAS = [[1, 'Segunda-feira'], [2, 'Terça-feira'], [3, 'Quarta-feira'], [4, 'Quinta-feira'], [5, 'Sexta-feira'], [6, 'Sábado'], [0, 'Domingo']]
const HORAS = Array.from({ length: 38 }, (_, i) => { const m = 5 * 60 + i * 30; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` })
const PADRAO = DIAS.map(([dia]) => ({ dia, ativo: dia !== 0, inicio: '08:00', fim: '18:00' }))
const emailOk = (e) => /^\S+@\S+\.\S+$/.test(e)
const br = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)} ${s.slice(11, 16)}`

// onSalvar(dados, foto) lança erro se falhar. dados = { nome, telefone, endereco, email, senha, horarios: [{dia,inicio,fim}], servicoIds }
export default function BarbeiroModal({ item, onClose, onSalvar }) {
  const [f, setF] = useState({ nome: item?.nome || '', telefone: item?.telefone || '', endereco: item?.endereco || '', email: item?.email || '', senha: '' })
  const [horarios, setHorarios] = useState(PADRAO)
  const [servicos, setServicos] = useState([])
  const [servicoIds, setServicoIds] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [bloqueios, setBloqueios] = useState([])
  const [novo, setNovo] = useState({ inicio: '', fim: '', motivo: '' })
  const [erroBloq, setErroBloq] = useState('')
  const [foto, setFoto] = useState({ acao: 'manter', url: item?.fotoUrl || null })
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [lendo, setLendo] = useState(false)
  const arquivo = useRef(null)
  const set = (c) => (e) => setF({ ...f, [c]: e.target.value })

  useEffect(() => {
    let vivo = true
    ;(async () => {
      try {
        const lista = (await getServicosAdmin()).filter((s) => s.ativo)
        if (!vivo) return
        setServicos(lista)
        if (item) {
          const [d, b] = await Promise.all([getBarbeiroDetalhe(item.id), getBloqueios(item.id)])
          if (!vivo) return
          setHorarios(DIAS.map(([dia]) => { const h = d.horarios.find((x) => x.dia === dia); return h ? { dia, ativo: h.ativo, inicio: h.inicio, fim: h.fim } : { dia, ativo: false, inicio: '08:00', fim: '18:00' } }))
          setServicoIds(d.servicoIds); setBloqueios(b)
        } else setServicoIds(lista.map((s) => s.id)) // novo barbeiro: começa realizando todos os serviços
      } catch (e) { if (vivo) setErro(e.response?.data?.message || 'Não foi possível carregar os dados do barbeiro.') }
      finally { if (vivo) setCarregando(false) }
    })()
    return () => { vivo = false }
  }, [item])

  const setDia = (dia, campo, v) => setHorarios(horarios.map((h) => (h.dia === dia ? { ...h, [campo]: v } : h)))
  const alternarServico = (id) => setServicoIds(servicoIds.includes(id) ? servicoIds.filter((x) => x !== id) : [...servicoIds, id])

  async function escolherFoto(e) {
    const arq = e.target.files?.[0]; e.target.value = ''
    if (!arq) return
    setErro(''); setLendo(true)
    try { const r = await prepararFoto(arq); setFoto({ acao: 'nova', url: r.dataUrl, blob: r.blob }) } catch (err) { setErro(err.message) } finally { setLendo(false) }
  }

  async function adicionarBloqueio() {
    if (!novo.inicio || !novo.fim) return setErroBloq('Informe o início e o fim.')
    if (novo.fim <= novo.inicio) return setErroBloq('O fim precisa ser depois do início.')
    setErroBloq('')
    try { await criarBloqueio(item.id, novo); setNovo({ inicio: '', fim: '', motivo: '' }); setBloqueios(await getBloqueios(item.id)) }
    catch (e) { setErroBloq(e.response?.data?.message || 'Não foi possível salvar a folga.') }
  }
  async function tirarBloqueio(id) {
    try { await removerBloqueio(item.id, id); setBloqueios(await getBloqueios(item.id)) }
    catch (e) { setErroBloq(e.response?.data?.message || 'Não foi possível remover a folga.') }
  }

  async function enviar(e) {
    e.preventDefault()
    if (f.nome.trim().length < 2) return setErro('Informe o nome do barbeiro.')
    if (!f.telefone.trim()) return setErro('Informe o telefone.')
    if (!item && !emailOk(f.email.trim())) return setErro('Informe um e-mail válido (é o login do barbeiro).')
    if (!item && f.senha.length < 6) return setErro('A senha precisa ter pelo menos 6 caracteres.')
    const ativos = horarios.filter((h) => h.ativo)
    if (!ativos.length) return setErro('Marque pelo menos um dia de trabalho.')
    const ruim = ativos.find((h) => h.inicio >= h.fim)
    if (ruim) return setErro(`${DIAS.find(([d]) => d === ruim.dia)[1]}: o fim precisa ser depois do início.`)
    if (!servicoIds.length) return setErro('Escolha ao menos um serviço que o barbeiro realiza. Sem isso ele não aparece para agendamento.')
    setErro(''); setSalvando(true)
    try { await onSalvar({ nome: f.nome.trim(), telefone: f.telefone.trim(), endereco: f.endereco.trim(), email: f.email.trim(), senha: f.senha, horarios: ativos.map(({ dia, inicio, fim }) => ({ dia, inicio, fim })), servicoIds }, foto) }
    catch (err) { setErro(err.response?.data?.message || err.message || 'Não foi possível salvar. Tente de novo.') }
    finally { setSalvando(false) }
  }

  return (
    <Modal titulo={item ? 'Editar barbeiro' : 'Novo barbeiro'} onClose={onClose} largura={680}>
      {carregando ? <p className="sub">Carregando...</p> : (
        <form onSubmit={enviar} noValidate>
          {RECURSOS.fotoBarbeiro && (
            <div className="foto-edit">
              <Avatar nome={f.nome || '?'} fotoUrl={foto.url} className="gold lg" alt="Prévia da foto do barbeiro" />
              <div className="foto-acoes">
                <input ref={arquivo} type="file" accept="image/*" hidden onChange={escolherFoto} aria-label="Escolher foto" />
                <button type="button" className="btn-outline btn-sm" onClick={() => arquivo.current.click()}>{foto.url ? 'Trocar foto' : 'Adicionar foto'}</button>
                {foto.url && <button type="button" className="link-danger" onClick={() => setFoto({ acao: 'remover', url: null })}>Remover foto</button>}
                <small>{lendo ? 'Preparando foto...' : 'JPG ou PNG, recortada no centro em formato quadrado.'}</small>
              </div>
            </div>
          )}
          <div className="field-row">
            <label className="field">Nome<input name="nome" value={f.nome} onChange={set('nome')} autoFocus maxLength={100} /></label>
            <label className="field">Telefone<input name="telefone" type="tel" value={f.telefone} onChange={set('telefone')} placeholder="(83) 90000-0000" /></label>
          </div>
          <label className="field">Endereço (opcional)<input name="endereco" value={f.endereco} onChange={set('endereco')} /></label>
          {!item && (
            <div className="field-row">
              <label className="field">E-mail (login)<input name="email" type="email" value={f.email} onChange={set('email')} /></label>
              <label className="field">Senha provisória<input name="senha" type="password" autoComplete="new-password" value={f.senha} onChange={set('senha')} /></label>
            </div>
          )}

          <fieldset className="grupo">
            <legend>Horário de trabalho</legend>
            {horarios.map((h) => (
              <div key={h.dia} className={'func-linha enxuta' + (h.ativo ? '' : ' fechado')}>
                <span className="func-nome">{DIAS.find(([d]) => d === h.dia)[1]}</span>
                <button type="button" role="switch" aria-checked={h.ativo} aria-label={`${DIAS.find(([d]) => d === h.dia)[1]} trabalha`} className={'switch-ui' + (h.ativo ? ' on' : '')} onClick={() => setDia(h.dia, 'ativo', !h.ativo)}><i /></button>
                <span className="func-horas">
                  {h.ativo ? (<>
                    <select aria-label={`${DIAS.find(([d]) => d === h.dia)[1]}: início`} value={h.inicio} onChange={(e) => setDia(h.dia, 'inicio', e.target.value)}>{HORAS.map((x) => <option key={x}>{x}</option>)}</select>
                    <span>às</span>
                    <select aria-label={`${DIAS.find(([d]) => d === h.dia)[1]}: fim`} value={h.fim} onChange={(e) => setDia(h.dia, 'fim', e.target.value)}>{HORAS.map((x) => <option key={x}>{x}</option>)}</select>
                  </>) : <span>Folga</span>}
                </span>
              </div>
            ))}
          </fieldset>

          <fieldset className="grupo">
            <legend>Serviços que realiza</legend>
            {servicos.length === 0 ? <p className="sub-sm">Cadastre serviços primeiro.</p> : (
              <div className="checks">
                {servicos.map((s) => <label key={s.id} className="check"><input type="checkbox" checked={servicoIds.includes(s.id)} onChange={() => alternarServico(s.id)} /> {s.nome}</label>)}
              </div>
            )}
          </fieldset>

          {item && (
            <fieldset className="grupo">
              <legend>Folgas e bloqueios</legend>
              <div className="folga-form">
                <label>Início<input type="datetime-local" name="bloqInicio" value={novo.inicio} onChange={(e) => setNovo({ ...novo, inicio: e.target.value })} /></label>
                <label>Fim<input type="datetime-local" name="bloqFim" value={novo.fim} onChange={(e) => setNovo({ ...novo, fim: e.target.value })} /></label>
                <label className="grow">Motivo (opcional)<input name="bloqMotivo" value={novo.motivo} maxLength={100} onChange={(e) => setNovo({ ...novo, motivo: e.target.value })} placeholder="Ex.: Férias, consulta" /></label>
                <button type="button" className="btn-outline" onClick={adicionarBloqueio}>Adicionar</button>
              </div>
              {erroBloq && <p className="auth-error" role="alert">{erroBloq}</p>}
              {bloqueios.length === 0 ? <p className="sub-sm">Nenhuma folga cadastrada.</p> : (
                <ul className="folga-lista">
                  {bloqueios.map((b) => (
                    <li key={b.id}><b>{br(b.inicio)} → {br(b.fim)}</b><span>{b.motivo || 'Sem motivo'}</span><button type="button" className="link-danger" onClick={() => tirarBloqueio(b.id)}>Remover</button></li>
                  ))}
                </ul>
              )}
            </fieldset>
          )}

          {erro && <p className="auth-error" role="alert">{erro}</p>}
          <footer className="modal-actions">
            <button type="button" className="btn-outline" onClick={onClose}>Cancelar</button>
            <button className="btn-gold" disabled={salvando || lendo}>{salvando ? 'Salvando...' : 'Salvar'}</button>
          </footer>
        </form>
      )}
    </Modal>
  )
}
