export interface Shelter {
  name: string
  capacity: number
  accessible: boolean
  walk: number
  open: boolean
}

export interface Family {
  id: string
  key: string
  size: number
  access: boolean
  minute: number
  bed: number | null
  helped: boolean
  back: boolean
}

export interface Proposal {
  total: number
  baseline: number
  assign: Record<string, number | null>
}

export interface ShiftState {
  rev: number
  sites: Shelter[]
  requests: Family[]
  proposal: Proposal
  free: number[]
  created?: string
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
  | "return"
  | "reset"
  | "empty"

export interface ApiArgs {
  id?: string
  index?: number
  key?: string
  size?: number
  access?: boolean
  minute?: number
}