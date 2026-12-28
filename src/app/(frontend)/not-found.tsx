import Link from 'next/link'
import { PageBanner } from '@/components/PageBanner'

export default function NotFound() {
  return (
    <PageBanner heading="We couldn’t find that page" intro="It may have moved. Try the home page or the menu above.">
      <div className="row">
        <Link className="btn solid" href="/">
          Go to the home page
        </Link>
      </div>
    </PageBanner>
  )
}
