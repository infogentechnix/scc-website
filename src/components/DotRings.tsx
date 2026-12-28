/** Rings of dots in the corner of a page banner, a still echo of the water in the home page's 3D scene. */
export function DotRings() {
  const dots: React.ReactNode[] = []
  for (let k = 0; k < 13; k++) {
    const r = 46 + k * 26
    const big = k % 4 === 0
    const n = Math.round((r * Math.PI * 2) / (big ? 21 : 15))
    const fill = k % 4 === 0 ? '#e27e36' : k % 4 === 2 ? '#e6b873' : '#85e8bd'
    const opacity = (big ? 0.85 : 0.5) * (1 - k / 15)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + k * 0.4
      dots.push(<circle key={`${k}-${i}`} cx={(400 + Math.cos(a) * r).toFixed(1)} cy={(400 + Math.sin(a) * r).toFixed(1)} r={big ? 4 : 2.2} fill={fill} opacity={opacity.toFixed(2)} />)
    }
  }
  return (
    <svg className="dot-rings" viewBox="0 0 800 800" aria-hidden="true">
      {dots}
    </svg>
  )
}
