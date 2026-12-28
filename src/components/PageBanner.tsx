/** Each page keeps one of the four turtle paintings, picked by its heading. They are drawn by scripts/art.mjs. */
const painting = (heading: string) => `/art/banner-${([...heading].reduce((n, c) => n + c.charCodeAt(0), 0) % 4) + 1}.svg`

/** The top of every page except the home page. */
export function PageBanner({ heading, intro, above, children }: { heading: string; intro?: string | null; above?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="page-banner">
      <div className="banner-art">
        <img src={painting(heading)} alt="" />
      </div>
      <div className="col">
        {above && <p className="crumb">{above}</p>}
        <h1>{heading}</h1>
        {intro && <p className="lead">{intro}</p>}
        {children}
      </div>
    </section>
  )
}
