import { HeartHandshake, CheckCircle2, Snowflake } from "lucide-react"
import { motion } from "framer-motion"
import type { ShiftState, Operation, ApiArgs } from "../types"
import { formatTime } from "../api"

interface Props {
  state: ShiftState
  busy: boolean
  run: (op: Operation, args?: ApiArgs) => Promise<void>
}

export default function Assistance({
  state,
  busy,
  run,
}: Props) {
  const waiting = state.requests.filter(f => {
    const index = state.proposal.assign[f.id]

    return (
      !f.back &&
      f.bed === null &&
      (index == null || index < 0)
    )
  })

  if (waiting.length === 0) return null

  const pending = waiting.filter(f => !f.helped)

  const people = pending.reduce(
    (sum, f) => sum + f.size,
    0
  )

  return (
    <motion.section
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-8 rounded-3xl border border-orange-400/20 bg-gradient-to-br from-[#302720] to-[#172333] p-6 md:p-8"
    >
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-orange-400/10 p-3">
          <Snowflake
            size={24}
            className="text-orange-300"
          />
        </div>

        <div>
          <p className="text-xs tracking-[0.2em] text-orange-300">
            COLD WEATHER ASSISTANCE
          </p>

          <h2 className="mt-1 text-xl font-semibold">
            {people > 0
              ? `${people} ${people === 1 ? "person needs" : "people need"} assistance`
              : "Blanket assistance completed"}
          </h2>
        </div>
      </div>

      <p className="mt-5 text-sm leading-6 text-slate-300">
        These families have no placement in the current
        proposal. Provide temporary warmth while continuing
        to look for available shelter.
      </p>

      <div className="mt-6 space-y-4">
        {waiting.map(f => (
          <div
            key={f.id}
            className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-white/10 bg-black/15 p-5"
          >
            <div>
              <div className="flex items-center gap-3">
                <h3 className="font-semibold">
                  {f.id}
                </h3>

                <span className="rounded-full bg-amber-400/10 px-3 py-1 text-xs text-amber-300">
                  Waitlisted
                </span>
              </div>

              <p className="mt-2 text-sm text-slate-400">
                {f.size} {f.size === 1 ? "person" : "people"}
                {" · "}Report by {formatTime(f.minute)}
              </p>

              {f.access && (
                <p className="mt-2 text-sm text-sky-300">
                  Wheelchair access required
                </p>
              )}
            </div>

            {f.helped ? (
              <div className="flex items-center gap-2 text-emerald-300">
                <CheckCircle2 size={20} />

                <span className="text-sm">
                  Blanket delivered
                </span>
              </div>
            ) : (
              <button
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      `Confirm blanket delivery for ${f.id}?`
                    )
                  ) {
                    run("blanket", {
                      id: f.id,
                      key: f.key,
                    })
                  }
                }}
                className="flex items-center gap-3 rounded-xl bg-orange-300 px-5 py-3 text-sm font-semibold text-[#071522] hover:bg-orange-200 transition disabled:opacity-50"
              >
                <HeartHandshake size={19} />
                Confirm blanket delivery
              </button>
            )}
          </div>
        ))}
      </div>

      <p className="mt-5 text-xs text-slate-400">
        Receiving a blanket does not remove anyone
        from the shelter waitlist.
      </p>
    </motion.section>
  )
}