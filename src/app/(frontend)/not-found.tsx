import Link from 'next/link'

export default function NotFound() {
  return (
    <section className="page-banner">
      <div className="wrap">
        <div className="tag">Page not found</div>
        <h1>We couldn’t find that page</h1>
        <p className="lead">It may have moved. Try the home page or the menu above.</p>
        <Link className="btn solid" href="/">
          Go to the home page
        </Link>
      </div>
    </section>
  )
}
