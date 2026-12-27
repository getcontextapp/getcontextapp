import { TripPage } from '../TripPage'

export default async function TripNowPage({ searchParams }: { searchParams: Promise<{ stops?: string }> }) {
  return <TripPage stops={(await searchParams).stops} now />
}
