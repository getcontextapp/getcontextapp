import { TripPage } from './TripPage'

export default async function PlanTripPage({ searchParams }: { searchParams: Promise<{ stops?: string }> }) {
  return <TripPage stops={(await searchParams).stops} />
}
