/* eslint-disable @next/next/no-img-element */
export function Logo() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <img src="/logo.png" alt="" width={72} height={72} />
      <div>
        <div style={{ fontSize: 22, fontWeight: 700 }}>Southern Communities Council</div>
        <div style={{ opacity: 0.7 }}>Website admin</div>
      </div>
    </div>
  )
}

export function Icon() {
  return <img src="/logo.png" alt="SCC" width={28} height={28} />
}
