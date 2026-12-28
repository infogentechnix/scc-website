import { DotRings } from './DotRings'

/** The top of every page except the home page. */
export function PageBanner({ heading, intro, above, children }: { heading: string; intro?: string | null; above?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="page-banner">
      <DotRings />
      <div className="col">
        {above && <p className="crumb">{above}</p>}
        <h1>{heading}</h1>
        {intro && <p className="lead">{intro}</p>}
        {children}
      </div>
    </section>
  )
}
