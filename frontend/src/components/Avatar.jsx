const iniciais = (nome = '') => nome.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()

// Só o conteúdo (foto ou iniciais), para usar dentro de um elemento .avatar próprio.
export function ConteudoAvatar({ nome, fotoUrl, alt = '' }) {
  return fotoUrl ? <img src={fotoUrl} alt={alt} /> : iniciais(nome)
}

// Círculo com a foto da pessoa ou, sem foto, as iniciais. className: "gold" | "soft" | "gold xl" ...
export default function Avatar({ nome, fotoUrl, className = 'gold', alt = '', ...resto }) {
  return <span className={`avatar ${className}`} {...resto}><ConteudoAvatar nome={nome} fotoUrl={fotoUrl} alt={alt} /></span>
}
