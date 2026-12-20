import { useState } from "react"
import {
  ArrowLeft,
  Hospital,
  House,
  Users,
  BedDouble,
  Accessibility,
  Clock,
  Moon,
  Flame,
} from "lucide-react"

import { formatTime } from "../api"

import type {
  ShiftState,
  Operation,
  ApiArgs,
} from "../types"

interface Props {
  state: ShiftState
  mode: "hospital" | "shelter"
  busy: boolean
  run: (op: Operation, args?: ApiArgs) => Promise<void>
  onBack: () => void
}

export default function FacilityDesk({
  state,
  mode,
  busy,
  run,
  onBack,
}: Props) {
  const [selected, setSelected] = useState(0)

  const hospitalMode = mode === "hospital"

  const zone = state.zones[selected]
  const site = state.sites[selected]

  const families = state.requests.filter(f =>
    hospitalMode
      ? f.zone === zone?.id
      : f.bed === selected && !f.back
  )

  const waiting = families.filter(
    f => f.bed === null && !f.back
  )

  const reserved = families.filter(
    f => f.bed !== null && !f.back
  )

  const people = families.reduce(
    (sum, f) => sum + f.size,
    0
  )

  const waitingPeople = waiting.reduce(
    (sum, f) => sum + f.size,
    0
  )

  const reservedPeople = reserved.reduce(
    (sum, f) => sum + f.size,
    0
  )

  const accessible = families.filter(
    f => f.access && !f.back
  ).length

  const metrics = hospitalMode
    ? [
        {
          label: "Registered people",
          value: people,
          icon: Users,
        },
        {
          label: "Waiting outside",
          value: waitingPeople,
          icon: Clock,
        },
        {
          label: "Beds reserved",
          value: reservedPeople,
          icon: BedDouble,
        },
        {
          label: "Accessibility requests",
          value: accessible,
          icon: Accessibility,
        },
      ]
    : [
        {
          label: "Total capacity",
          value: site?.capacity ?? 0,
          icon: BedDouble,
        },
        {
          label: "Reserved beds",
          value: reservedPeople,
          icon: Users,
        },
        {
          label: "Available beds",
          value: state.free[selected] ?? 0,
          icon: House,
        },
        {
          label: "Assigned families",
          value: families.length,
          icon: Accessibility,
        },
      ]

  return (
    <div className="min-h-screen bg-[#071522] text-white">
      <header className="border-b border-white/10 px-[6%] py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Moon
            size={26}
            fill="#FFBC63"
            stroke="#FFBC63"
          />

          <span className="font-semibold tracking-[0.3em] text-xl">
            RAAT
          </span>
        </div>

        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-slate-300 hover:text-white"
        >
          <ArrowLeft size={17} />
          All portals
        </button>
      </header>

      <main className="max-w-[1500px] mx-auto px-[6%] py-10">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 text-amber-300 text-xs tracking-[0.2em] uppercase">
              {hospitalMode ? (
                <Hospital size={19} />
              ) : (
                <House size={19} />
              )}

              {hospitalMode
                ? "Hospital operations"
                : "Shelter operations"}
            </div>

            <h1 className="mt-4 text-3xl md:text-5xl font-semibold tracking-tight">
              {hospitalMode
                ? zone?.hospital
                : site?.name}
            </h1>

            <p className="mt-3 text-slate-400">
              {hospitalMode
                ? "Coordinate families waiting outside your hospital."
                : "Monitor reservations and available accommodation."}
            </p>
          </div>

          <div>
            <label
              htmlFor="facility"
              className="block text-sm text-slate-400 mb-2"
            >
              {hospitalMode
                ? "Select hospital"
                : "Select shelter"}
            </label>

            <select
              id="facility"
              value={selected}
              onChange={e =>
                setSelected(Number(e.target.value))
              }
              className="w-full max-w-full rounded-xl border border-white/15 bg-[#12263B] px-5 py-4 text-white"
            >
              {hospitalMode
                ? state.zones.map((z, i) => (
                    <option key={z.id} value={i}>
                      {z.hospital}
                    </option>
                  ))
                : state.sites.map((s, i) => (
                    <option key={i} value={i}>
                      {s.name}
                      {s.emergency ? " · Emergency" : ""}
                    </option>
                  ))}
            </select>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map(metric => {
            const Icon = metric.icon

            return (
              <div
                key={metric.label}
                className="rounded-3xl border border-white/10 bg-[#102337] p-5 md:p-7"
              >
                <Icon
                  size={23}
                  className="text-amber-300"
                />

                <div className="mt-5 text-4xl font-semibold">
                  {String(metric.value).padStart(2, "0")}
                </div>

                <p className="mt-2 text-sm text-slate-400">
                  {metric.label}
                </p>
              </div>
            )
          })}
        </div>

        {!hospitalMode && site && (
          <section className="mt-7 rounded-3xl bg-[#102337] border border-white/10 p-6">
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div>
                <h2 className="text-xl font-semibold">
                  Facility status
                </h2>

                <div className="mt-4 flex flex-wrap gap-5 text-sm text-slate-300">
                  <span>
                    {site.failed
                      ? "Heating failure"
                      : !site.open
                      ? site.emergency
                        ? "Standby"
                        : "Closed"
                      : (site.readyAt ?? 0) > state.time
                      ? "Preparing"
                      : "Open"}
                  </span>

                  <span className="flex items-center gap-2">
                    <Flame
                      size={17}
                      className="text-orange-300"
                    />
                    {site.heated
                      ? "Heating equipped"
                      : "No heating"}
                  </span>

                  <span>
                    {site.accessible
                      ? "Wheelchair accessible"
                      : "General access"}
                  </span>
                </div>
              </div>

              {!site.emergency && !site.failed && (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (
                      site.open &&
                      !window.confirm(
                        "Close this shelter and release its reservations?"
                      )
                    ) {
                      return
                    }

                    void run("toggle", {
                      index: selected,
                    })
                  }}
                  className="rounded-xl border border-white/20 px-5 py-3 text-sm hover:bg-white/10 disabled:opacity-50"
                >
                  {site.open
                    ? "Close shelter"
                    : "Reopen shelter"}
                </button>
              )}
            </div>

            <div className="mt-6 h-3 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-300 transition-all"
                style={{
                  width: `${
                    site.capacity
                      ? Math.min(
                          100,
                          (reservedPeople / site.capacity) * 100
                        )
                      : 0
                  }%`,
                }}
              />
            </div>

            <p className="mt-3 text-sm text-slate-400">
              {reservedPeople} of {site.capacity} beds reserved
            </p>
          </section>
        )}

        <section className="mt-8 rounded-3xl border border-white/10 bg-[#102337] overflow-hidden">
          <div className="p-6 border-b border-white/10">
            <h2 className="text-xl font-semibold">
              {hospitalMode
                ? "Family requests"
                : "Assigned families"}
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              {hospitalMode
                ? "Track each family's shelter and morning return."
                : "Reservations are shown here. Physical arrival is not yet verified."}
            </p>
          </div>

          {families.length === 0 && (
            <div className="p-10 text-center text-slate-400">
              No families to display.
            </div>
          )}

          {families.map(f => (
            <div
              key={f.id}
              className="p-6 border-b border-white/5 flex flex-wrap items-center justify-between gap-5"
            >
              <div>
                <div className="flex items-center gap-3">
                  <strong className="text-lg">
                    {f.id}
                  </strong>

                  {f.access && (
                    <Accessibility
                      size={19}
                      className="text-sky-300"
                      aria-label="Wheelchair access required"
                    />
                  )}
                </div>

                <p className="text-sm text-slate-400 mt-2">
                  {f.size} {f.size === 1 ? "person" : "people"}
                  {" · "}
                  Report {formatTime(f.minute)}
                </p>
              </div>

              <div>
                <p
                  className={
                    f.back
                      ? "text-emerald-300"
                      : f.bed === null
                      ? "text-amber-300"
                      : "text-sky-300"
                  }
                >
                  {f.back
                    ? "Returned to hospital"
                    : f.departed
                    ? "Returning to hospital"
                    : f.bed === null
                    ? "Waiting for shelter"
                    : `Reserved · ${state.sites[f.bed]?.name}`}
                </p>

                {f.bed === null && !f.back && (
                  <p className="mt-2 text-xs text-slate-400">
                    Waiting {f.waitingMinutes ?? 0} min
                  </p>
                )}
              </div>

              {hospitalMode && !f.back && !f.departed && (
                <button
                  disabled={busy || f.minute < 30}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Move ${f.id}'s reporting time 30 minutes earlier?`
                      )
                    ) {
                      void run("earlier", {
                        id: f.id,
                      })
                    }
                  }}
                  className="rounded-xl border border-white/15 px-4 py-3 text-sm hover:bg-white/10 disabled:opacity-50"
                >
                  30 min earlier
                </button>
              )}
            </div>
          ))}
        </section>

        <footer className="mt-10 text-xs text-slate-400">
          RAAT · Winter simulation · Fictional facilities ·
          Shift v{state.rev}
        </footer>
      </main>
    </div>
  )
}