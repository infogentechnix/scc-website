import paintings from './paintings.json'
import { BannerScene } from './TurtleScene'

/** Each page keeps one of the four turtle paintings, picked by its heading. They are drawn by scripts/art.mjs. */
const pick = (heading: string) => [...heading].reduce((n, c) => n + c.charCodeAt(0), 0) % paintings.length

/** The top of every page except the home page. */
export function PageBanner({ heading, intro, above, children }: { heading: string; intro?: string | null; above?: React.ReactNode; children?: React.ReactNode }) {
  const n = pick(heading)
  return (
    <section className="page-banner">
      <BannerScene painting={`banner-${n + 1}`} swim={paintings[n]} />
      <div className="col">
        {above && <p className="crumb">{above}</p>}
        <h1>{heading}</h1>
        {intro && <p className="lead">{intro}</p>}
        {children}
      </div>
    </section>
  )
}
