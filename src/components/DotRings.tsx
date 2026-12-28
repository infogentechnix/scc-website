/** Rings of dots in the corner of a page banner, a still echo of the water in the home page's 3D scene. */
export function DotRings() {
  return (
    <svg className="dot-rings" viewBox="0 0 800 800" fill="none" strokeLinecap="round" aria-hidden="true">
      {Array.from({ length: 13 }, (_, k) => {
        const r = 46 + k * 26
        const big = k % 4 === 0
        return (
          // Zero-length dashes with round ends: one dot per unit of pathLength
          <circle
            key={k}
            cx="400"
            cy="400"
            r={r}
            pathLength={Math.round((r * Math.PI * 2) / (big ? 21 : 15))}
            strokeDasharray="0 1"
            strokeDashoffset={((k * 0.4) % 1).toFixed(1)}
            strokeWidth={big ? 8 : 4.4}
            stroke={big ? '#e27e36' : k % 4 === 2 ? '#e6b873' : '#85e8bd'}
            opacity={((big ? 0.85 : 0.5) * (1 - k / 15)).toFixed(2)}
          />
        )
      })}
    </svg>
  )
}
