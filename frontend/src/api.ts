import type {
  ShiftState,
  Ticket,
  Operation,
  ApiArgs,
  Family,
  Shelter,
  EmergencyResponse,
} from "./types"

async function request<T>(
  op: string,
  pin: string,
  rev?: number,
  args: Record<string, unknown> = {}
): Promise<T> {
  let response: Response

  try {
    response = await fetch("/api", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        ...args,
        op,
        pin,
        rev,
        mode: "city",
      }),

      signal: AbortSignal.timeout(15000),
    })
  } catch {
    throw new Error(
      "Unable to reach RAAT. Check your connection and refresh before retrying."
    )
  }

  const text = await response.text()

  let data

  try {
    data = JSON.parse(text)
  } catch {
    throw new Error(
      "The RAAT server returned an unexpected response."
    )
  }

  if (response.status === 409) {
    throw new Error(
      "Another device updated this shift. Refresh before trying again."
    )
  }

  if (response.status === 403) {
    throw new Error(
      "Incorrect demo access code."
    )
  }

  if (!response.ok) {
    throw new Error(
      data?.error || "Unable to complete this action."
    )
  }

  return data as T
}

function validateCity(state: ShiftState) {
  if (
    !state ||
    state.mode !== "city" ||
    !Array.isArray(state.zones) ||
    !Array.isArray(state.sites) ||
    !Array.isArray(state.requests) ||
    !Array.isArray(state.free) ||
    state.free.length !== state.sites.length ||
    !state.proposal ||
    !state.inventory
  ) {
    throw new Error(
      "City simulation unavailable. Restart the updated Python backend."
    )
  }

  if (
    !Array.isArray(state.volunteers) ||
    !Array.isArray(state.tasks) ||
    !Array.isArray(state.assistanceQueue) ||
    !state.dispatchStats ||
    !state.availableInventory ||
    !state.reservedInventory
  ) {
    throw new Error(
      "Volunteer dispatch unavailable. Restart the updated Python backend."
    )
  }

  return state
}

export async function getShift(
  pin: string,
  rev?: number
): Promise<ShiftState> {
  const state = await request<ShiftState>(
    "read",
    pin,
    rev
  )

  return validateCity(state)
}

export async function updateShift(
  op: Operation,
  pin: string,
  rev: number,
  args: ApiArgs = {}
): Promise<ShiftState> {
  const state = await request<ShiftState>(
    op,
    pin,
    rev,
    { ...args }
  )

  return validateCity(state)
}

export function getTicket(
  pin: string,
  rev: number,
  id: string
): Promise<Ticket> {
  return request<Ticket>(
    "ticket",
    pin,
    rev,
    {
      id,
      origin: window.location.origin,
    }
  )
}

export function getEmergencyOptions(
  pin: string,
  rev: number
): Promise<EmergencyResponse> {
  return request<EmergencyResponse>(
    "emergency_options",
    pin,
    rev
  )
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

export function formatDuration(minutes: number) {
  const value = Math.max(0, Math.floor(minutes))

  const hours = Math.floor(value / 60)
  const mins = value % 60

  if (hours === 0) {
    return `${mins} min`
  }

  if (mins === 0) {
    return `${hours} hr`
  }

  return `${hours} hr ${mins} min`
}

export function formatMoney(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount)
}

export function getLeaveTime(
  family: Family,
  sites: Shelter[]
) {
  if (family.bed === null) return null

  if (typeof family.leaveBy === "number") {
    return family.leaveBy - 1440
  }

  const site = sites[family.bed]

  if (!site) return null

  return (
    family.minute -
    site.walk -
    25 -
    (family.access ? 10 : 0)
  )
}

export function getWaitingMinutes(
  family: Family,
  currentTime: number
) {
  if (family.back || family.bed !== null) {
    return 0
  }

  return Math.max(
    0,
    currentTime - family.arrival
  )
}

export function countPeople(families: Family[]) {
  return families.reduce(
    (sum, family) => sum + family.size,
    0
  )
}

export function isPreparing(
  shelter: Shelter,
  time: number
) {
  return (
    shelter.open &&
    (shelter.readyAt ?? 0) > time
  )
}

export function getShelterStatus(
  shelter: Shelter,
  available: number,
  time: number
) {
  if (shelter.failed) return "Heating failure"

  if (!shelter.open) {
    return shelter.emergency
      ? "Standby"
      : "Closed"
  }

  if (isPreparing(shelter, time)) {
    return "Preparing"
  }

  if (
    time < shelter.opens ||
    time >= shelter.closes
  ) {
    return "Outside operating hours"
  }

  if (available <= 0) return "Full"

  return "Available"
}

export function getStats(state: ShiftState) {
  const waiting = state.requests.filter(
    family =>
      !family.back &&
      family.bed === null &&
      family.arrival <= state.time
  )

  const sheltered = state.requests.filter(
    family =>
      !family.back &&
      family.bed !== null
  )

  const returned = state.requests.filter(
    family => family.back
  )

  const preparing = sheltered.filter(
    family => family.preparing
  )

  const accessibleWaiting = waiting.filter(
    family => family.access
  )

  const openSites = state.sites.filter(
    site =>
      site.open &&
      !isPreparing(site, state.time) &&
      state.time >= site.opens &&
      state.time < site.closes
  )

  const totalBeds = openSites.reduce(
    (sum, site) => sum + site.capacity,
    0
  )

  const availableBeds = state.sites.reduce(
    (sum, site, index) => {
      if (
        !site.open ||
        isPreparing(site, state.time) ||
        state.time < site.opens ||
        state.time >= site.closes
      ) {
        return sum
      }

      if (state.coldWave && !site.heated) {
        return sum
      }

      return sum + state.free[index]
    },
    0
  )

  const occupiedBeds = state.sites.reduce(
    (sum, site, index) => {
      if (
        !site.open ||
        isPreparing(site, state.time) ||
        state.time < site.opens ||
        state.time >= site.closes
      ) {
        return sum
      }

      return (
        sum +
        site.capacity -
        state.free[index]
      )
    },
    0
  )

  return {
    waiting: countPeople(waiting),

    sheltered: countPeople(sheltered),

    returned: countPeople(returned),

    preparing: countPeople(preparing),

    availableBeds,

    totalBeds,

    openShelters: openSites.length,

    families: state.requests.length,

    totalPeople: countPeople(state.requests),

    waitingFamilies: waiting.length,

    accessibleWaiting:
      accessibleWaiting.length,

    accessiblePeopleWaiting:
      countPeople(accessibleWaiting),

    additionalPeople:
      state.proposal.total -
      state.proposal.baseline,

    blanketNeeded: waiting.filter(
      family => !family.helped
    ).length,

    blanketsNeededPeople: countPeople(
      waiting.filter(family => !family.helped)
    ),

    drinksNeededPeople: countPeople(
      waiting.filter(family => !family.drink)
    ),

    assistanceDelivered: countPeople(
      state.requests.filter(
        family => family.helped
      )
    ),

    activeEmergency: state.sites.filter(
      site => site.emergency && site.open
    ).length,

    standbyEmergency: state.sites.filter(
      site => site.emergency && !site.open
    ).length,

    heatingFailures: state.sites.filter(
      site => site.failed
    ).length,

    heatingReview: countPeople(
      state.requests.filter(
        family => family.heatingReview
      )
    ),

    overdueFamilies: state.requests.filter(
      family =>
        family.departureOverdue &&
        !family.back
    ).length,

    utilization:
      totalBeds > 0
        ? Math.round(
            (occupiedBeds / totalBeds) * 100
          )
        : 0,

    longestWait:
      waiting.length > 0
        ? Math.max(
            ...waiting.map(family =>
              getWaitingMinutes(
                family,
                state.time
              )
            )
          )
        : 0,

    averageWait:
      waiting.length > 0
        ? Math.round(
            waiting.reduce(
              (sum, family) =>
                sum +
                getWaitingMinutes(
                  family,
                  state.time
                ),
              0
            ) / waiting.length
          )
        : 0,
  }
}

export function getZoneStats(
  state: ShiftState,
  zoneId: number
) {
  const families = state.requests.filter(
    family =>
      family.zone === zoneId &&
      family.arrival <= state.time
  )

  const waiting = families.filter(
    family =>
      !family.back &&
      family.bed === null
  )

  const reserved = families.filter(
    family =>
      !family.back &&
      family.bed !== null
  )

  const facilities = state.sites.filter(
    site => site.zone === zoneId
  )

  const availableBeds = facilities.reduce(
    (sum, site) => {
      if (
        !site.open ||
        isPreparing(site, state.time) ||
        state.time < site.opens ||
        state.time >= site.closes ||
        (state.coldWave && !site.heated)
      ) {
        return sum
      }

      return sum + state.free[site.id]
    },
    0
  )

  return {
    families: families.length,

    people: countPeople(families),

    waiting: countPeople(waiting),

    waitingFamilies: waiting.length,

    reserved: countPeople(reserved),

    availableBeds,

    accessibleWaiting: waiting.filter(
      family => family.access
    ).length,

    regularShelters: facilities.filter(
      site => !site.emergency
    ).length,

    emergencyFacilities: facilities.filter(
      site => site.emergency
    ).length,

    longestWait:
      waiting.length > 0
        ? Math.max(
            ...waiting.map(family =>
              getWaitingMinutes(
                family,
                state.time
              )
            )
          )
        : 0,
  }
}