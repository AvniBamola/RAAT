import type {
  ShiftState,
  Ticket,
  Operation,
  ApiArgs,
  Family,
  Shelter,
} from "./types"

async function request<T>(
  op: string,
  pin: string,
  rev?: number,
  args: Record<string, unknown> = {}
): Promise<T> {
  const response = await fetch("/api", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      op,
      pin,
      rev,
      ...args,
    }),
    signal: AbortSignal.timeout(10000),
  })

  const text = await response.text()

  let data

  try {
    data = JSON.parse(text)
  } catch {
    throw new Error("Unable to connect to the RAAT server.")
  }

  if (!response.ok) {
    throw new Error(data.error || "Request failed")
  }

  return data as T
}

export function getShift(
  pin: string,
  rev?: number
): Promise<ShiftState> {
  return request<ShiftState>("read", pin, rev)
}

export function updateShift(
  op: Operation,
  pin: string,
  rev: number,
  args: ApiArgs = {}
): Promise<ShiftState> {
  return request<ShiftState>(
    op,
    pin,
    rev,
    { ...args }
  )
}

export function getTicket(
  pin: string,
  rev: number,
  id: string
): Promise<Ticket> {
  return request<Ticket>("ticket", pin, rev, {
    id,
    origin: window.location.origin,
  })
}

export function formatTime(minutes: number) {
  const total = ((minutes % 1440) + 1440) % 1440

  const hours = Math.floor(total / 60)
  const mins = total % 60

  const period = hours >= 12 ? "PM" : "AM"
  const hour = hours % 12 || 12

  return (
    (minutes < 0 ? "Previous day · " : "") +
    `${hour}:${String(mins).padStart(2, "0")} ${period}`
  )
}

export function getLeaveTime(
  family: Family,
  sites: Shelter[]
) {
  if (family.bed === null) return null

  const site = sites[family.bed]

  if (!site) return null

  return (
    family.minute -
    site.walk -
    10 -
    15 -
    (family.access ? 10 : 0)
  )
}

export function getStats(state: ShiftState) {
  const waiting = state.requests.filter(
    f => !f.back && f.bed === null
  )

  const sheltered = state.requests.filter(
    f => !f.back && f.bed !== null
  )

  const returned = state.requests.filter(
    f => f.back
  )

  const count = (families: Family[]) =>
    families.reduce((sum, f) => sum + f.size, 0)

  return {
    waiting: count(waiting),
    sheltered: count(sheltered),
    returned: count(returned),

    availableBeds: state.sites.reduce(
      (sum, site, i) =>
        sum + (site.open ? state.free[i] : 0),
      0
    ),

    totalBeds: state.sites.reduce(
      (sum, site) =>
        sum + (site.open ? site.capacity : 0),
      0
    ),

    openShelters: state.sites.filter(
      site => site.open
    ).length,

    families: state.requests.length,

    additionalPeople:
      state.proposal.total -
      state.proposal.baseline,

    blanketNeeded: waiting.filter(
      f => !f.helped
    ).length,
  }
}