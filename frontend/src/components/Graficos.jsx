// Gráfico de barras simples em SVG, para contagens (agendamentos por dia da semana, por horário...).
// itens: [{ rotulo, valor, dica }]
export function BarrasSvg({ itens, titulo }) {
  const W = 560, H = 230, L = 38, R = 8, T = 12, B = 30
  const max = Math.max(0, ...itens.map((i) => i.valor))
  const topo = Math.max(4, Math.ceil(max / 4) * 4)
  const n = itens.length; const bw = (W - L - R) / n
  const y = (v) => T + (H - T - B) * (1 - v / topo)
  const passo = n > 12 ? 2 : 1
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${titulo}. ${itens.map((i) => `${i.rotulo}: ${i.valor}`).join(', ')}.`}>
      {[0, 1, 2, 3, 4].map((i) => { const v = (topo * i) / 4; return <g key={i}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} /><text x={L - 8} y={y(v) + 4} textAnchor="end">{v}</text></g> })}
      {itens.map((it, i) => {
        const x = L + i * bw
        return (
          <g key={it.rotulo}>
            <rect className="hit" x={x} y={T} width={bw} height={H - T - B} />
            {it.valor > 0 && <rect className="bar" x={x + bw * 0.2} y={y(it.valor)} width={Math.max(2, bw * 0.6)} height={y(0) - y(it.valor)} rx="3" />}
            <title>{it.dica || `${it.rotulo}: ${it.valor}`}</title>
            {i % passo === 0 && <text x={x + bw / 2} y={H - 10} textAnchor="middle">{it.rotulo}</text>}
          </g>
        )
      })}
    </svg>
  )
}
