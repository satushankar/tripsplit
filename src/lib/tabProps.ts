import type { TripData } from './useTrip'
import type { Transfer } from './money'
export type TabProps = TripData & { net: Record<string, number>; transfers: Transfer[]; reload: () => void }
