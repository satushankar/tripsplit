import { BedDouble, Bike, Bus, CarTaxiFront, Footprints, Plane, Receipt, ShoppingBag, Ticket, TrainFront, UtensilsCrossed, type LucideIcon } from 'lucide-react'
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

type Meta<T> = { id: T; label: string; icon: LucideIcon; color: string } // color = bg class from DESIGN.md pastels

export const MODES: Meta<Mode>[] = [
  { id: 'car', label: 'Car/Cab', icon: CarTaxiFront, color: 'bg-orange' }, { id: 'bus', label: 'Bus', icon: Bus, color: 'bg-yellow' },
  { id: 'train', label: 'Train', icon: TrainFront, color: 'bg-teal' }, { id: 'flight', label: 'Flight', icon: Plane, color: 'bg-purple' },
  { id: 'bike', label: 'Bike', icon: Bike, color: 'bg-pink' }, { id: 'walk', label: 'Walk', icon: Footprints, color: 'bg-grey' },
]
export const CATEGORIES: Meta<Category>[] = [
  { id: 'stay', label: 'Stay', icon: BedDouble, color: 'bg-purple' }, { id: 'food', label: 'Food', icon: UtensilsCrossed, color: 'bg-orange' },
  { id: 'transport', label: 'Transport', icon: TrainFront, color: 'bg-teal' }, { id: 'activities', label: 'Activities', icon: Ticket, color: 'bg-yellow' },
  { id: 'shopping', label: 'Shopping', icon: ShoppingBag, color: 'bg-pink' }, { id: 'other', label: 'Other', icon: Receipt, color: 'bg-grey' },
]
export const catOf = (id: Category) => CATEGORIES.find(c => c.id === id)!
export const modeOf = (id: Mode | null) => MODES.find(m => m.id === (id ?? 'car'))!
