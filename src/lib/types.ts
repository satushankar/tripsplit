export type Mode = 'car' | 'bus' | 'train' | 'flight' | 'bike' | 'walk'
export type Category = 'stay' | 'food' | 'transport' | 'activities' | 'shopping' | 'other'

export type Trip = {
  id: string; name: string; origin: string; destination: string; start_date: string; end_date: string
  currency: string; join_code: string; status: 'active' | 'closed'; version: number
}
export type Member = {
  id: string; trip_id: string; user_id: string | null; display_name: string; role: 'admin' | 'member'
  joined_at: string; joined_on: string; left_on: string | null; upi_id: string | null; version: number
}
export type Stop = {
  id: string; trip_id: string; name: string; position: number; mode_from_prev: Mode | null
  arrive_at: string | null; depart_at: string | null; notes: string | null; lat: number | null; lng: number | null; version: number
}
export type ExpenseRow = {
  id: string; trip_id: string; title: string; amount_minor: number; category: Category; spent_on: string
  paid_by: string; split_type: 'equal' | 'exact'; is_planned: boolean; version: number; created_at: string
  expense_splits: { member_id: string; share_minor: number }[]
}
export type Activity = { id: number; actor: string; text: string; created_at: string }

export const MODES: { id: Mode; label: string; icon: string }[] = [
  { id: 'car', label: 'Car/Cab', icon: '🚕' }, { id: 'bus', label: 'Bus', icon: '🚌' },
  { id: 'train', label: 'Train', icon: '🚆' }, { id: 'flight', label: 'Flight', icon: '✈️' },
  { id: 'bike', label: 'Bike', icon: '🛵' }, { id: 'walk', label: 'Walk', icon: '🚶' },
]
export const CATEGORIES: { id: Category; label: string; icon: string }[] = [
  { id: 'stay', label: 'Stay', icon: '🏨' }, { id: 'food', label: 'Food', icon: '🍛' },
  { id: 'transport', label: 'Transport', icon: '🚆' }, { id: 'activities', label: 'Activities', icon: '🎟️' },
  { id: 'shopping', label: 'Shopping', icon: '🛍️' }, { id: 'other', label: 'Other', icon: '🧾' },
]
