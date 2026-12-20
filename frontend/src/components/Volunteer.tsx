import { useState } from "react"
import { motion } from "framer-motion"
import {
  ArrowLeft,
  ScanLine,
  Users,
  Clock,
  Accessibility,
  House,
  CheckCircle2,
  HeartHandshake,
  Moon,
  Hospital,
  Search,
} from "lucide-react"

import type {
  ShiftState,
  Operation,
  ApiArgs,
} from "../types"

import { formatTime, getLeaveTime } from "../api"

interface Props {
  state: ShiftState
  busy: boolean
  run: (op: Operation, args?: ApiArgs) => Promise<void>
  onBack: () => void
  initialKey: string
}

export default function Volunteer({
  state,
  busy,
  run,
  onBack,
  initialKey,
}: Props) {
  const [code, setCode] = useState(initialKey)
  const [selected, setSelected] = useState(initialKey)

  const family = state.requests.find(
    f => f.key === selected
  )

  const shelter =
    family && family.bed !== null
      ? state.sites[family.bed]
      : null

  const leave = family
    ? getLeaveTime(family, state.sites)
    : null

  const waiting = state.requests.filter(
    f => !f.back && f.bed === null && !f.helped
  )

  const returns = state.requests
    .filter(f => !f.back && f.bed !== null)
    .sort(
      (a, b) =>
        (getLeaveTime(a, state.sites) ?? 0) -
        (getLeaveTime(b, state.sites) ?? 0)
    )

  return (
    <div className="min-h-screen bg-[#071522] text-white">
      <header className="flex items-center justify-between border-b border-white/10 px-6 py-6">
        <div className="flex items-center gap-3">
          <Moon
            size={25}
            fill="#FFBC63"
            stroke="#FFBC63"
          />

          <span className="font-semibold text-xl tracking-[0.3em]">
            RAAT
          </span>
        </div>

        <span className="text-sm text-slate-400">
          Shift v{state.rev}
        </span>
      </header>

      <main className="max-w-2xl mx-auto px-5 py-8">

        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-400 mb-8"
        >
          <ArrowLeft size={18} />
          Back
        </button>

        <p className="text-xs tracking-[0.25em] text-amber-300">
          FIELD OPERATIONS
        </p>

        <h1 className="text-4xl font-semibold mt-3">
          Volunteer desk
        </h1>

        <p className="text-slate-400 mt-3">
          Find families, provide assistance and
          coordinate morning returns.
        </p>

        <section className="mt-8 rounded-3xl border border-white/10 bg-[#102337] p-6">

          <div className="flex items-center gap-3">
            <ScanLine
              size={28}
              className="text-amber-300"
            />

            <h2 className="text-xl font-semibold">
              Check a ticket
            </h2>
          </div>

          <p className="text-sm text-slate-400 mt-3 leading-6">
            Scan the QR using your phone camera or
            enter the printed ticket code below.
          </p>

          <form
            onSubmit={e => {
              e.preventDefault()
              setSelected(code.trim().toLowerCase())
            }}
          >
            <input
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="16-character ticket code"
              aria-label="Ticket code"
              maxLength={16}
              required
              pattern="[a-fA-F0-9]{16}"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              className="w-full mt-5 rounded-xl border border-white/10 bg-[#071522] px-4 py-4 outline-none focus:border-amber-300"
            />

            <button
              type="submit"
              className="mt-4 w-full flex justify-center items-center gap-3 bg-amber-300 text-[#071522] rounded-xl font-semibold py-4"
            >
              <Search size={19} />
              Find family
            </button>
          </form>
        </section>

        {selected && !family && (
          <p
            role="alert"
            className="mt-5 rounded-xl bg-red-400/10 text-red-300 p-4"
          >
            Ticket not found in this shift.
          </p>
        )}

        {family && (
          <motion.section
            key={family.id}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 rounded-3xl border border-emerald-400/20 bg-[#102337] p-6"
          >
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-semibold">
                {family.id}
              </h2>

              <span className="flex items-center gap-2 text-emerald-300 text-sm">
                <CheckCircle2 size={17} />
                Ticket matched
              </span>
            </div>

            <div className="mt-6 space-y-5 text-slate-300">

              <div className="flex items-center gap-3">
                <Users size={19} />
                {family.size} guests
              </div>

              <div className="flex items-center gap-3">
                <Clock size={19} />
                Report by {formatTime(family.minute)}
              </div>

              {family.access && (
                <div className="flex items-center gap-3 text-sky-300">
                  <Accessibility size={19} />
                  Wheelchair access required
                </div>
              )}

              {shelter && !family.back && (
                <div className="bg-emerald-400/10 rounded-2xl p-5">
                  <div className="flex items-center gap-3 text-emerald-300">
                    <House size={21} />
                    Assigned to {shelter.name}
                  </div>

                  <p className="mt-3 text-sm">
                    {shelter.walk} minute walk
                  </p>

                  {leave !== null && (
                    <p className="mt-2 font-semibold">
                      Leave by {formatTime(leave)}
                    </p>
                  )}
                </div>
              )}
            </div>

            {family.back ? (
              <div className="mt-6 rounded-xl bg-emerald-400/10 p-4 text-emerald-300">
                Returned to hospital successfully
              </div>
            ) : shelter ? (
              <button
                disabled={busy}
                onClick={() => {
                  if (confirm("Confirm hospital return?")) {
                    run("return", {
                      id: family.id,
                      key: family.key,
                    })
                  }
                }}
                className="mt-6 flex justify-center items-center gap-3 w-full bg-emerald-300 text-[#071522] rounded-xl py-4 font-semibold disabled:opacity-50"
              >
                <Hospital size={20} />
                Confirm hospital return
              </button>
            ) : (
              <div className="mt-6">
                <p className="text-amber-300">
                  Waiting for shelter
                </p>

                {family.helped ? (
                  <div className="mt-4 flex items-center gap-2 text-emerald-300">
                    <CheckCircle2 size={18} />
                    Blanket delivered
                  </div>
                ) : (
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (confirm("Confirm blanket delivery?")) {
                        run("blanket", {
                          id: family.id,
                          key: family.key,
                        })
                      }
                    }}
                    className="mt-4 w-full flex justify-center gap-3 items-center rounded-xl bg-orange-300 text-[#071522] font-semibold py-4 disabled:opacity-50"
                  >
                    <HeartHandshake size={20} />
                    Confirm blanket delivery
                  </button>
                )}
              </div>
            )}
          </motion.section>
        )}

        <section className="mt-8">
          <h2 className="font-semibold text-xl">
            Assistance pending
          </h2>

          <div className="mt-4 space-y-3">
            {waiting.length === 0 && (
              <p className="text-slate-400">
                No pending blanket requests.
              </p>
            )}

            {waiting.map(f => (
              <button
                key={f.id}
                onClick={() => {
                  setCode(f.key)
                  setSelected(f.key)
                }}
                className="w-full flex justify-between items-center rounded-2xl bg-[#102337] border border-white/10 p-5 text-left"
              >
                <div>
                  <p className="font-semibold">{f.id}</p>
                  <p className="text-sm text-slate-400 mt-1">
                    {f.size} guests
                  </p>
                </div>

                <span className="text-orange-300 text-sm">
                  Needs assistance
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-semibold">
            Upcoming returns
          </h2>

          <div className="mt-4 space-y-3">
            {returns.length === 0 && (
              <p className="text-slate-400">
                No upcoming returns.
              </p>
            )}

            {returns.map(f => {
              const departure = getLeaveTime(f, state.sites)

              return (
                <button
                  key={f.id}
                  onClick={() => {
                    setCode(f.key)
                    setSelected(f.key)
                  }}
                  className="flex w-full items-center justify-between rounded-2xl bg-[#102337] border border-white/10 p-5 text-left"
                >
                  <div>
                    <p className="font-semibold">
                      {f.id}
                    </p>

                    <p className="mt-1 text-sm text-slate-400">
                      {f.bed !== null &&
                        state.sites[f.bed]?.name}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs text-slate-400">
                      Leave by
                    </p>

                    <p className="mt-1 text-emerald-300">
                      {departure !== null &&
                        formatTime(departure)}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </section>

        <footer className="mt-10 text-center text-xs text-slate-500">
          RAAT · Volunteer simulation
        </footer>
      </main>
    </div>
  )
}