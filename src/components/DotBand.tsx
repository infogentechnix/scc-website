/** A wavy band of dots used between sections, after the dot-work in the SCC logo. */
export function DotBand({ seed = 0 }: { seed?: number }) {
  const W = 1440
  const cols = ['#e6b873', '#d0703a', '#86ecbf', '#3ad9b8']
  const dots: React.ReactNode[] = []
  for (let row = 0; row < 3; row++) {
    for (let x = 8; x < W; x += 16) {
      const y = 35 + Math.sin(x / 90 + seed + row * 0.9) * 14 + (row - 1) * 14
      const fill = cols[(row + ((x / 16) | 0) % 7 === 0 ? 1 : 0) % 4]
      dots.push(
        <circle key={`${row}-${x}`} cx={x} cy={y.toFixed(1)} r={row === 1 ? 3.2 : 2} fill={fill} opacity={row === 1 ? 0.9 : 0.5} />,
      )
    }
  }
  return (
    <svg className="dotband" viewBox={`0 0 ${W} 70`} preserveAspectRatio="none" aria-hidden="true">
      {dots}
    </svg>
  )
}
