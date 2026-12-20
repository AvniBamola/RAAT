import CrisisSimulator from "./CrisisSimulator"
import type { EmergencyResponse } from "../types"
import WinterCommand from "./WinterCommand"
import Assistance from "./Assistance"
import CityMap from "./CityMap"
import { useState } from "react"
import { motion } from "framer-motion"
import {
  Users,
  BedDouble,
  Building2,
  ShieldCheck,
  Accessibility,
  Footprints,
  ArrowRight,
  Sparkles,
  Moon,
  RefreshCw,
  LogOut,
} from "lucide-react"

import { getStats, formatTime, getLeaveTime } from "../api"
import type { ShiftState, Operation, ApiArgs } from "../types"

interface Props {
  state: ShiftState
  busy: boolean

  run: (
    op: Operation,
    args?: ApiArgs
  ) => Promise<void>

  logout: () => void
  openKiosk: () => void
  openVolunteer: () => void

  loadRecovery: (
    rev: number
  ) => Promise<EmergencyResponse>
}

export default function Dashboard({
  state,
  busy,
  run,
  logout,
  openKiosk,
  openVolunteer,
  loadRecovery,
}: Props) {
  const stats = getStats(state)

  const [active, setActive] = useState("Overview")

  const cards = [
    {
      title: "People waiting",
      value: stats.waiting,
      icon: Users,
      color: "text-amber-300",
      bg: "bg-amber-400/10",
    },
    {
      title: "Available beds",
      value: stats.availableBeds,
      icon: BedDouble,
      color: "text-sky-300",
      bg: "bg-sky-400/10",
    },
    {
      title: "People with reservations",
      value: stats.sheltered,
      icon: ShieldCheck,
      color: "text-emerald-300",
      bg: "bg-emerald-400/10",
    },
    {
      title: "Open shelters",
      value: stats.openShelters,
      icon: Building2,
      color: "text-violet-300",
      bg: "bg-violet-400/10",
    },
  ]

  const waiting = state.requests.filter(
    f => !f.back && f.bed === null
  )

  const tabs = ["Overview", "Families", "Morning returns"]

  return (
    <div className="min-h-screen bg-[#071522] text-white">
      <header className="border-b border-white/10">
        <div className="max-w-[1500px] mx-auto px-[5%] py-6 flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-3">
            <Moon
              size={28}
              fill="#FFBC63"
              stroke="#FFBC63"
            />
            <span className="text-xl font-semibold tracking-[0.3em]">
              RAAT
            </span>
          </div>

          <div className="flex items-center gap-5">
            <button
            onClick={openKiosk}
            className="flex items-center gap-2 bg-amber-300/10 border border-amber-300/20 text-amber-300 px-5 py-3 rounded-xl text-sm font-medium hover:bg-amber-300/20 transition"
            >
            <Users size={18} />
            Family Kiosk
            </button>
            <span className="text-sm text-slate-400">
              Shift v{state.rev}
            </span>
            <button
            onClick={openVolunteer}
            className="flex items-center gap-2 bg-emerald-400/10 border border-emerald-400/20 text-emerald-300 px-5 py-3 rounded-xl text-sm font-medium hover:bg-emerald-400/20 transition"
            >
            <ShieldCheck size={18} />
            Volunteer
            </button>
            <button
              onClick={() => run("read")}
              disabled={busy}
              aria-label="Refresh shift"
            >
              <RefreshCw
                size={19}
                className={`text-slate-300 ${
                  busy ? "animate-spin" : ""
                }`}
              />
            </button>

            <button
              onClick={logout}
              disabled={busy}
              aria-label="Close shift"
            >
              <LogOut size={19} className="text-slate-300" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1500px] mx-auto px-[5%] py-10">
        <WinterCommand
  state={state}
  openVolunteer={openVolunteer}
  openReturns={() => {
    setActive("Morning returns")

    requestAnimationFrame(() => {
      document
        .getElementById("shift-tabs")
        ?.scrollIntoView({ behavior: "smooth" })
    })
  }}
  openFamilies={() => {
    setActive("Families")

    requestAnimationFrame(() => {
      document
        .getElementById("shift-tabs")
        ?.scrollIntoView({ behavior: "smooth" })
    })
  }}
/>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((card, i) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rounded-3xl border border-white/10 bg-[#102337] p-5 md:p-6"
            >
              <div
                className={`w-fit rounded-xl p-3 ${card.bg}`}
              >
                <card.icon
                  size={23}
                  className={card.color}
                />
              </div>

              <p className="mt-5 text-4xl font-semibold">
                {String(card.value).padStart(2, "0")}
              </p>

              <p className="mt-2 text-sm text-slate-400">
                {card.title}
              </p>
            </motion.div>
          ))}
        </div>

          <div
  id="shift-tabs"
  className="flex gap-6 mt-10 border-b border-white/10 overflow-x-auto"
>
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => setActive(tab)}
              className={`pb-4 text-sm whitespace-nowrap border-b-2 ${
                active === tab
                  ? "border-amber-300 text-amber-300"
                  : "border-transparent text-slate-400"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {active === "Overview" && (
          <>
            <Assistance
            state={state}
            busy={busy}
            run={run}
            />

            <CityMap state={state} />

            <CrisisSimulator
            state={state}
            busy={busy}
            run={run}
            loadRecovery={loadRecovery}
            />

            <section className="mt-8">
              <h2 className="text-xl font-semibold">
                Shelter management
              </h2>

              <div className="grid md:grid-cols-3 gap-5 mt-5">
                {state.sites.map((site, i) => {
                if (site.emergency) return null

                const taken = site.capacity - state.free[i]
                  return (
                    <div
                      key={site.name}
                      className="rounded-3xl bg-[#102337] border border-white/10 p-6"
                    >
                      <div className="flex justify-between items-center">
                        <h3 className="text-xl font-semibold">
                          {site.name}
                        </h3>

                        <span
                          className={`text-xs px-3 py-1 rounded-full ${
                            site.open
                              ? "bg-emerald-400/10 text-emerald-300"
                              : "bg-red-400/10 text-red-300"
                          }`}
                        >
                          {site.open ? "Open" : "Closed"}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-4 mt-5 text-sm text-slate-400">
                        <span className="flex items-center gap-2">
                          <Footprints size={16} />
                          {site.walk} min
                        </span>

                        {site.accessible && (
                          <span className="flex items-center gap-2 text-sky-300">
                            <Accessibility size={16} />
                            Accessible
                          </span>
                        )}
                      </div>

                      <div className="h-2 bg-white/10 rounded-full mt-7 overflow-hidden">
                        <motion.div
                          animate={{
                            width: site.open
                              ? `${(taken / site.capacity) * 100}%`
                              : "0%",
                          }}
                          className="h-full rounded-full bg-amber-300"
                        />
                      </div>

                      <p className="mt-3 text-sm text-slate-300">
                        {site.open
                          ? `${taken} / ${site.capacity} beds reserved`
                          : "Unavailable"}
                      </p>

                      <button
                        disabled={busy}
                        onClick={() => {
                          if (
                            site.open &&
                            !confirm(
                              "Close this shelter and release its reservations?"
                            )
                          ) return

                          run("toggle", { index: i })
                        }}
                        className="mt-6 w-full rounded-xl border border-white/10 py-3 text-sm hover:bg-white/5 disabled:opacity-50"
                      >
                        {site.open
                          ? "Close shelter"
                          : "Reopen shelter"}
                      </button>
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="mt-8 rounded-3xl border border-amber-300/20 bg-gradient-to-br from-[#192F42] to-[#102337] p-6 md:p-8">
              <div className="flex items-center gap-3 text-amber-300">
                <Sparkles size={21} />
                <span className="text-xs tracking-[0.2em]">
                  PLACEMENT OPTIMIZER
                </span>
              </div>

              <h2 className="mt-5 text-2xl md:text-3xl font-semibold">
                {stats.waiting > 0
                  ? `${state.proposal.total} of ${stats.waiting} waiting people can be sheltered`
                  : "No families are waiting"}
              </h2>

              <p className="mt-3 text-slate-400">
                Families stay together. Accessibility requirements
                and existing reservations are respected.
              </p>

              {stats.waiting > 0 && (
                <>
                  <div className="grid sm:grid-cols-2 gap-5 mt-7">
                    <div className="rounded-2xl bg-black/15 p-5">
                      <p className="text-sm text-slate-400">
                        First come, first fit
                      </p>

                      <p className="mt-3 text-4xl font-semibold">
                        {state.proposal.baseline}
                        <span className="text-lg text-slate-500">
                          {" "}/ {stats.waiting}
                        </span>
                      </p>

                      <div className="mt-4 h-2 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-400 rounded-full"
                          style={{
                            width: `${
                              state.proposal.baseline /
                              stats.waiting * 100
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl bg-emerald-400/5 border border-emerald-400/20 p-5">
                      <p className="text-sm text-emerald-300">
                        RAAT optimized
                      </p>

                      <p className="mt-3 text-4xl font-semibold text-emerald-300">
                        {state.proposal.total}
                        <span className="text-lg text-slate-500">
                          {" "}/ {stats.waiting}
                        </span>
                      </p>

                      <div className="mt-4 h-2 bg-white/10 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{
                            width: `${
                              state.proposal.total /
                              stats.waiting * 100
                            }%`,
                          }}
                          transition={{ duration: 0.8 }}
                          className="h-full bg-emerald-300 rounded-full"
                        />
                      </div>
                    </div>
                  </div>

                  {stats.additionalPeople > 0 && (
                    <p className="mt-5 text-emerald-300">
                      +{stats.additionalPeople} additional people
                      can be sheltered with the same resources.
                    </p>
                  )}

                  <div className="mt-6 flex flex-wrap gap-3">
                    {waiting.map(f => {
                      const index = state.proposal.assign[f.id]

                      const shelter =
                        index == null
                          ? "Waitlist"
                          : state.sites[index]?.name || "Waitlist"

                      return (
                        <div
                          key={f.id}
                          className="rounded-xl bg-white/5 px-4 py-3 text-sm flex items-center gap-3"
                        >
                          {f.id}
                          <ArrowRight size={15} />
                          {shelter}
                        </div>
                      )
                    })}
                  </div>

                  {state.proposal.total > 0 && (
                    <button
                      onClick={() => run("apply")}
                      disabled={busy}
                      className="mt-7 flex items-center gap-3 bg-[#FFBC63] text-[#071522] rounded-xl px-6 py-4 font-semibold hover:bg-amber-300 disabled:opacity-50"
                    >
                      Confirm placements
                      <ArrowRight size={19} />
                    </button>
                  )}
                </>
              )}
            </section>
          </>
        )}

        {active !== "Overview" && (
          <section className="mt-8 space-y-4">
            {state.requests
              .filter(f =>
                active === "Families"
                  ? true
                  : f.bed !== null && !f.back
              )
              .sort((a, b) => a.minute - b.minute)
              .map(f => {
                const leave = getLeaveTime(f, state.sites)

                return (
                  <div
                    key={f.id}
                    className="flex flex-wrap justify-between items-center gap-5 rounded-2xl bg-[#102337] border border-white/10 p-6"
                  >
                    <div>
                      <h3 className="font-semibold text-lg">
                        {f.id}
                      </h3>

                      <p className="mt-1 text-sm text-slate-400">
                        {f.size} guests
                        {f.access && " · Wheelchair access"}
                      </p>

                      <p className="mt-2 text-sm text-slate-300">
                        Report by {formatTime(f.minute)}
                      </p>
                    </div>

                    <div>
                      <p className="text-amber-300">
                        {f.back
                          ? "Returned"
                          : f.bed !== null
                          ? state.sites[f.bed]?.name
                          : f.helped
                          ? "Blanket delivered"
                          : "Waiting for shelter"}
                      </p>

                      {leave !== null && !f.back && (
                        <p className="mt-2 text-sm text-emerald-300">
                          Leave by {formatTime(leave)}
                        </p>
                      )}
                    </div>

                    {!f.back && (
                      <button
                        disabled={busy}
                        onClick={() =>
                          run("earlier", { id: f.id })
                        }
                        className="rounded-xl border border-white/15 px-4 py-3 text-sm hover:bg-white/5"
                      >
                        Report 30 min earlier
                      </button>
                    )}
                  </div>
                )
              })}

            {active === "Morning returns" &&
              !state.requests.some(
                f => f.bed !== null && !f.back
              ) && (
                <p className="text-slate-400">
                  No scheduled returns yet.
                </p>
              )}
          </section>
        )}

        <footer className="mt-12 text-sm text-slate-500">
          RAAT · Simulation only · Fictional requests · IST
        </footer>
      </main>
    </div>
  )
}