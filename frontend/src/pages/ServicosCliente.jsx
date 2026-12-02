import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { getServicos } from '../services/api.js'
import { brl } from '../utils/format.js'
import './catalogo.css'

export default function ServicosCliente() {
  const [lista, setLista] = useState(null)
  const navigate = useNavigate()
  const [erro, setErro] = useState('')
  useEffect(() => { getServicos().then(setLista).catch((e) => setErro(e.response?.data?.message || 'Não foi possível carregar os serviços.')) }, [])
  if (erro) return <div className="page"><p className="auth-error" role="alert">{erro}</p></div>
  if (!lista) return <div className="page"><p className="sub">Carregando...</p></div>

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="title">Nossos serviços</h1>
          <p className="sub">Escolha o serviço e agende o melhor horário.</p>
        </div>
      </div>

      {lista.length === 0 ? (
        <div className="card empty-card">Nenhum serviço disponível no momento.</div>
      ) : (
        <div className="cat-grid">
          {lista.map((s) => (
            <article key={s.id} className="card cat-card">
              <span className={`chip lg ${s.cor}`}><Icon name={s.icone} size={26} /></span>
              <h2>{s.nome}</h2>
              <p className="cat-desc">{s.descricao || 'Consulte a barbearia.'}</p>
              <div className="cat-meta">
                <span>{s.duracao} min</span>
                <b>{brl(s.preco, 2)}</b>
              </div>
              <button className="btn-gold" onClick={() => navigate(`/cliente/agendar?servico=${s.id}`)}>Agendar</button>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
