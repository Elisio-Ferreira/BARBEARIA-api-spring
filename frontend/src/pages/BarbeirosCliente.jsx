import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Avatar from '../components/Avatar.jsx'
import { getBarbeirosDetalhados } from '../services/api.js'
import { resumoHorarios } from '../services/adaptadores.js'
import './catalogo.css'

export default function BarbeirosCliente() {
  const [lista, setLista] = useState(null)
  const [erro, setErro] = useState('')
  const navigate = useNavigate()
  useEffect(() => { getBarbeirosDetalhados().then(setLista).catch((e) => setErro(e.response?.data?.message || 'Não foi possível carregar os barbeiros.')) }, [])
  if (erro) return <div className="page"><p className="auth-error" role="alert">{erro}</p></div>
  if (!lista) return <div className="page"><p className="sub">Carregando...</p></div>

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="title">Nossos barbeiros</h1>
          <p className="sub">Conheça a equipe e escolha com quem você quer cortar.</p>
        </div>
      </div>

      {lista.length === 0 ? (
        <div className="card empty-card">Nenhum barbeiro disponível no momento.</div>
      ) : (
        <div className="cat-grid">
          {lista.map((b) => (
            <article key={b.id} className="card cat-card barb">
              <Avatar nome={b.nome} fotoUrl={b.fotoUrl} className={`${b.cor} xl2`} alt={`Foto de ${b.nome}`} />
              <h2>{b.nome}</h2>
              {b.servicos?.length > 0 && (
                <div className="cat-tags">
                  {b.servicos.slice(0, 3).map((s) => <span key={s}>{s}</span>)}
                  {b.servicos.length > 3 && <span>+{b.servicos.length - 3}</span>}
                </div>
              )}
              <span className="cat-hora">{resumoHorarios(b.horarios)}</span>
              <button className="btn-gold" onClick={() => navigate(`/cliente/agendar?barbeiro=${b.id}`)}>Agendar com {b.nome.split(' ')[0]}</button>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
