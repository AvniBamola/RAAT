export interface Zone {
  id: number
  name: string
  hospital: string
  x: number
  y: number
  demand: number
}

export interface Shelter {
  id: number
  name: string
  zone: number
  capacity: number
  accessible: boolean
  heated: boolean
  walk: number
  open: boolean
  emergency: boolean
  cost: number
  setup: number
  opens: number
  closes: number
  x: number
  y: number
  readyAt?: number
  failed?: boolean
}

export interface Family {
  id: string
  key: string
  zone: number
  size: number
  access: boolean
  minute: number
  arrival: number
  bed: number | null
  helped: boolean
  back: boolean
  drink: boolean
  departed: boolean
  waitRounds: number

  leaveBy?: number | null
  waitingMinutes?: number
  minutesUntilDeparture?: number

  departureOverdue?: boolean
  heatingReview?: boolean
  preparing?: boolean

  reservedAt?: number
  returnedAt?: number
  departedAt?: number
  blanketAt?: number
  drinkAt?: number
}

export interface Explanation {
  decision: string
  reasons: string[]
  leave?: number
}

export interface Proposal {
  mode: string
  total: number
  baseline: number
  nearest: number
  waiting: number
  remaining: number
  travel: number

  accessibleFamilies: number
  protectedFamilies: number
  waitingMinutesServed: number

  assign: Record<string, number | null>

  explanations: Record<string, Explanation>

  comparison: Record<string, number>

  free: number[]
}

export interface Inventory {
  blankets: number
  drinks: number
  wheelchairs: number
}

export interface Incident {
  time: number
  event: string
  message: string
}

export interface EmergencyPlan {
  facilities: string[]
  indices: number[]

  cost: number
  setup: number
  additionalPeople: number

  total: number
  remaining: number
  travel: number

  protectedFamilies: number
  accessibleFamilies: number
}

export interface EmergencyResponse {
  rev: number
  budget: number
  withoutActivation: number
  recommended: EmergencyPlan | null
  options: EmergencyPlan[]
}

export interface ShiftState {
  rev: number
  mode: "city"

  zones: Zone[]
  sites: Shelter[]
  requests: Family[]

  proposal: Proposal
  free: number[]

  time: number
  temperature: number
  coldWave: boolean

  budget: number
  initialBudget: number
  spent: number

  transport: boolean
  blockedRoutes: number[][]

  inventory: Inventory
  history: Incident[]

  schemaVersion: number

  created?: string | null
}

export interface Ticket {
  rows: string[]
}

export type Operation =
  | "read"
  | "register"
  | "apply"
  | "toggle"
  | "earlier"
  | "blanket"
  | "drink"
  | "return"
  | "depart"
  | "reserve"
  | "reset"
  | "empty"
  | "cold_wave"
  | "normal_weather"
  | "heating_failure"
  | "repair"
  | "activate"
  | "advance"
  | "transport"
  | "surge"

export interface ApiArgs {
  id?: string
  index?: number
  indices?: number[]
  key?: string
  size?: number
  access?: boolean
  minute?: number
  zone?: number
  minutes?: number
}