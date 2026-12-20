import { useState } from "react"

import {
  ArrowLeft,
  Moon,
  ClipboardList,
  ScanLine,
  History,
  House,
  Clock,
  MapPin,
  CheckCircle2,
  Package,
  ArrowRight,
  Snowflake,
  Users,
  RadioTower,
} from "lucide-react"

import type {
  ShiftState,
  Operation,
  ApiArgs,
} from "../types"

import {
  formatTime,
  formatDuration,
  getLeaveTime,
} from "../api"

interface Props {
  state: ShiftState
  busy: boolean
  run: (
    op: Operation,
    args?: ApiArgs
  ) => Promise<void>
  onBack: () => void
  initialKey: string
}

type Tab = "home" | "tasks" | "verify" | "history"

const navigation = [
  { id: "home", name: "My shift", icon: House },
  { id: "tasks", name: "Tasks", icon: ClipboardList },
  { id: "verify", name: "Verify", icon: ScanLine },
  { id: "history", name: "Activity", icon: History },
] as const

export default function Volunteer({
  state,
  busy,
  run,
  onBack,
  initialKey,
}: Props) {
  const [volunteerId, setVolunteerId] = useState(
    () => localStorage.getItem("raat-volunteer") || ""
  )

  const [tab, setTab] = useState<Tab>(
    initialKey ? "verify" : "home"
  )

  const [code, setCode] = useState(initialKey)
  const [selected, setSelected] = useState(initialKey)

  const volunteer = state.volunteers.find(
    v => v.id === volunteerId
  )

  const task = state.tasks.find(
    t =>
      t.volunteerId === volunteerId &&
      (t.status === "assigned" ||
        t.status === "accepted")
  )

  const family = state.requests.find(
    f => f.id === task?.familyId
  )

  const ticketFamily = selected
    ? state.requests.find(f => f.key === selected)
    : undefined

  const history = state.tasks
    .filter(
      t =>
        t.volunteerId === volunteerId &&
        (t.status === "completed" ||
          t.status === "cancelled")
    )
    .reverse()

  function chooseVolunteer(id: string) {
    localStorage.setItem("raat-volunteer", id)
    setVolunteerId(id)
    setTab(initialKey ? "verify" : "home")
  }

  function changeVolunteer() {
    localStorage.removeItem("raat-volunteer")
    setVolunteerId("")
    setCode("")
    setSelected("")
  }

  function navigate(next: Tab) {
    setTab(next)
    window.scrollTo(0, 0)
  }

  const panel =
    "rounded-3xl border border-white/10 bg-[#102337] p-5"

  const primary =
    "w-full flex items-center justify-center gap-3 rounded-2xl bg-[#ffca7d] text-[#071522] font-semibold py-4 px-4 disabled:opacity-40"

  const secondary =
    "w-full rounded-2xl border border-white/15 text-slate-200 py-3 px-4 disabled:opacity-40"

  if (!volunteer) {
    return (
      <main className="min-h-screen bg-[#071522] text-white px-5 py-7">
        <div className="max-w-xl mx-auto">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-slate-300"
          >
            <ArrowLeft size={18} />
            All portals
          </button>

          <div className="mt-10 flex items-center gap-3 text-[#ffca7d]">
            <Moon size={23} fill="currentColor" />
            <span className="tracking-[0.3em] font-semibold">
              RAAT
            </span>
          </div>

          <p className="mt-10 text-xs tracking-[0.24em] text-amber-300">
            FIELD OPERATIONS
          </p>

          <h1 className="mt-3 text-4xl font-serif">
            Who's on duty?
          </h1>

          <p className="mt-3 text-slate-400 leading-6 text-sm">
            Choose your simulated volunteer identity
            to access tonight's assignments.
          </p>

          <div className="mt-7 grid grid-cols-2 gap-3">
            {state.volunteers.map(v => (
              <button
                key={v.id}
                onClick={() => chooseVolunteer(v.id)}
                className="rounded-2xl bg-[#102337] border border-white/10 p-4 text-left hover:border-amber-300"
              >
                <div className="flex justify-between items-center">
                  <span className="rounded-full bg-amber-300/10 text-amber-200 h-10 w-10 grid place-items-center text-lg">
                    {v.name[0]}
                  </span>

                  <ArrowRight
                    size={17}
                    className="text-slate-400"
                  />
                </div>

                <h2 className="mt-3 font-semibold">
                  {v.name}
                </h2>

                <p className="text-xs text-slate-400 mt-1">
                  {v.id} · {state.zones[v.zone]?.name}
                </p>

                <p className="text-xs mt-3 capitalize text-emerald-300">
                  {v.status}
                </p>
              </button>
            ))}
          </div>
        </div>
      </main>
    )
  }

  return (
    <div className="min-h-screen bg-[#071522] text-white">
      <header className="border-b border-white/10">
        <div className="max-w-xl mx-auto flex justify-between items-center px-5 py-5">
          <button
            onClick={onBack}
            disabled={busy}
            className="flex items-center gap-3"
          >
            <ArrowLeft size={18} />

            <Moon
              size={22}
              fill="#ffca7d"
              stroke="#ffca7d"
            />

            <span className="font-semibold tracking-[0.23em]">
              RAAT
            </span>
          </button>

          <button
            disabled={busy}
            onClick={changeVolunteer}
            className="text-xs text-slate-300 border border-white/15 rounded-full px-3 py-2"
          >
            Switch volunteer
          </button>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-5 pt-7 pb-36">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-amber-300 text-xs tracking-[0.2em]">
              NIGHT SHIFT
            </p>

            <h1 className="text-4xl font-serif mt-3">
              Hi, {volunteer.name}.
            </h1>

            <p className="text-slate-400 mt-2 text-sm">
              {volunteer.id} · {state.zones[volunteer.zone]?.name}
            </p>
          </div>

          <div className="text-right">
            <div className="flex items-center gap-2 text-sky-200 justify-end">
              <Snowflake size={19} />
              <strong className="text-xl">
                {state.temperature}°C
              </strong>
            </div>

            <p className="text-xs text-slate-400 mt-2">
              {formatTime(state.time)}
            </p>
          </div>
        </div>

        {state.coldWave && (
          <div className="mt-6 flex gap-3 items-center bg-sky-400/10 border border-sky-300/20 rounded-2xl p-4 text-sky-200 text-sm">
            <Snowflake size={20} />
            Cold wave active · Priorities updated
          </div>
        )}

        {tab === "home" && (
          <>
            <div className="grid grid-cols-2 mt-6 gap-3">
              <div className={panel}>
                <CheckCircle2
                  size={21}
                  className="text-emerald-300"
                />

                <p className="mt-4 text-3xl font-semibold">
                  {volunteer.completed}
                </p>

                <p className="text-xs text-slate-400 mt-2">
                  Tasks completed
                </p>
              </div>

              <div className={panel}>
                <Clock
                  size={21}
                  className="text-amber-300"
                />

                <p className="mt-4 text-3xl font-semibold">
                  {volunteer.averageResponseMinutes === null
                    ? "—"
                    : `${volunteer.averageResponseMinutes}m`}
                </p>

                <p className="text-xs text-slate-400 mt-2">
                  Average completion
                </p>
              </div>
            </div>

            <section className={`${panel} mt-5`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <RadioTower
                    size={19}
                    className="text-amber-300"
                  />
                  <span className="font-semibold">
                    Duty status
                  </span>
                </div>

                <span className="text-sm capitalize text-emerald-300">
                  {volunteer.status}
                </span>
              </div>

              {!task && (
                <button
                  disabled={busy}
                  className={`${secondary} mt-5`}
                  onClick={() =>
                    void run("volunteer_availability", {
                      volunteerId,
                      available: !volunteer.available,
                    })
                  }
                >
                  {volunteer.available
                    ? "Go off duty"
                    : "Start duty"}
                </button>
              )}
            </section>

            <section className="mt-7">
              <h2 className="text-lg font-semibold mb-4">
                Current assignment
              </h2>

              {task && family ? (
                <div className="rounded-3xl border border-amber-300/30 bg-[#172b3d] p-5">
                  <div className="flex justify-between">
                    <span className="text-amber-300 text-xs tracking-widest">
                      {task.id}
                    </span>

                    <span className="text-sm capitalize text-emerald-300">
                      {task.status}
                    </span>
                  </div>

                  <h3 className="text-2xl font-semibold mt-4">
                    {task.label}
                  </h3>

                  <p className="mt-2 text-slate-300">
                    {family.id} · {family.size} people
                  </p>

                  <p className="flex gap-2 mt-4 text-sm text-slate-300">
                    <MapPin size={17} />
                    {state.zones[family.zone]?.hospital}
                  </p>

                  <button
                    className={`${primary} mt-6`}
                    onClick={() => navigate("tasks")}
                  >
                    View assignment
                    <ArrowRight size={19} />
                  </button>
                </div>
              ) : (
                <div className={panel}>
                  <p className="text-slate-300">
                    {volunteer.available
                      ? "Waiting for an assignment."
                      : "You are currently off duty."}
                  </p>

                  <p className="text-xs text-slate-400 mt-3">
                    New assignments appear automatically.
                  </p>
                </div>
              )}
            </section>

            <section className={`${panel} mt-5`}>
              <h2 className="flex gap-2 items-center font-semibold">
                <Package
                  size={19}
                  className="text-amber-300"
                />
                City supplies available
              </h2>

              <div className="grid grid-cols-3 gap-3 mt-5">
                {([
                  ["Blankets", state.availableInventory.blankets],
                  ["Drinks", state.availableInventory.drinks],
                  ["Wheelchairs", state.availableInventory.wheelchairs],
                ] as const).map(([label, value]) => (
                  <div key={label}>
                    <strong className="text-2xl">
                      {value}
                    </strong>
                    <p className="text-xs text-slate-400 mt-1">
                      {label}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === "tasks" && (
          <section className={`${panel} mt-7`}>
            {task && family ? (
              <>
                <p className="text-xs tracking-widest text-amber-300">
                  {task.id} · {task.status.toUpperCase()}
                </p>

                <h2 className="text-2xl font-semibold mt-4">
                  {task.label}
                </h2>

                <div className="mt-6 space-y-4 text-sm text-slate-300">
                  <p className="flex gap-3 items-center">
                    <Users size={18} />
                    {family.id} · {family.size} people
                  </p>

                  <p className="flex gap-3 items-center">
                    <MapPin size={18} />
                    {state.zones[family.zone]?.hospital}
                  </p>

                  <p className="flex gap-3 items-center">
                    <Clock size={18} />
                    Assigned {formatTime(task.assignedAt)}
                  </p>

                  <p>
                    Elapsed · {formatDuration(
                      state.time - task.assignedAt
                    )}
                  </p>

                  {task.quantity > 0 && (
                    <p>
                      Reserved quantity · {task.quantity}
                    </p>
                  )}

                  {family.access && (
                    <p className="text-sky-300">
                      Wheelchair access required
                    </p>
                  )}

                  {task.destination !== null && (
                    <p className="text-emerald-300">
                      Destination ·{" "}
                      {state.sites[task.destination]?.name}
                    </p>
                  )}
                </div>

                {family.assistancePriority && (
                  <div className="mt-6 rounded-xl bg-white/5 p-4">
                    <p className="text-sm text-amber-200">
                      Priority score ·{" "}
                      {family.assistancePriority.score}
                    </p>

                    {family.assistancePriority.reasons.map(
                      reason => (
                        <p
                          key={reason}
                          className="mt-2 text-xs text-slate-300"
                        >
                          • {reason}
                        </p>
                      )
                    )}
                  </div>
                )}

                <div className="mt-6 space-y-3">
                  {task.status === "assigned" ? (
                    <button
                      className={primary}
                      disabled={busy}
                      onClick={() =>
                        void run("accept_task", {
                          taskId: task.id,
                          volunteerId,
                        })
                      }
                    >
                      Accept assignment
                    </button>
                  ) : (
                    <button
                      className={primary}
                      onClick={() => navigate("verify")}
                    >
                      <ScanLine size={20} />
                      Verify family ticket
                    </button>
                  )}

                  <button
                    className={secondary}
                    disabled={busy}
                    onClick={() => {
                      if (
                        window.confirm(
                          "Release this assignment and its reserved supplies?"
                        )
                      ) {
                        void run("cancel_task", {
                          taskId: task.id,
                          volunteerId,
                        })
                      }
                    }}
                  >
                    Release assignment
                  </button>
                </div>
              </>
            ) : (
              <p className="text-slate-300">
                No active assignment.
              </p>
            )}
          </section>
        )}

        {tab === "verify" && (
          <section className={`${panel} mt-7`}>
            <ScanLine
              size={32}
              className="text-amber-300"
            />

            <h2 className="text-2xl font-semibold mt-4">
              Verify a ticket
            </h2>

            <p className="text-sm text-slate-400 leading-6 mt-3">
              Scan the family QR with your phone camera
              and open its link, or enter the printed
              ticket code below.
            </p>

            <form
              onSubmit={e => {
                e.preventDefault()
                setSelected(code.trim().toLowerCase())
              }}
            >
              <input
                value={code}
                onChange={e => {
                  setCode(e.target.value)
                  setSelected("")
                }}
                placeholder="16-character ticket code"
                aria-label="Ticket code"
                required
                maxLength={16}
                pattern="[a-fA-F0-9]{16}"
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                className="mt-5 w-full rounded-xl bg-[#071522] border border-white/15 px-4 py-4 text-white outline-none focus:border-amber-300"
              />

              <button
                className={`${primary} mt-4`}
                type="submit"
              >
                Check ticket
              </button>
            </form>

            {selected && !ticketFamily && (
              <p role="alert" className="mt-5 text-red-300">
                Ticket not found.
              </p>
            )}

            {ticketFamily && (
              <div className="mt-6 border-t border-white/10 pt-5">
                <div className="flex items-center gap-2 text-emerald-300">
                  <CheckCircle2 size={19} />
                  Ticket matched
                </div>

                <h3 className="mt-3 font-semibold text-2xl">
                  {ticketFamily.id}
                </h3>

                <p className="text-slate-300 text-sm mt-3">
                  {ticketFamily.size} people · Report by{" "}
                  {formatTime(ticketFamily.minute)}
                </p>

                <p className="text-sm text-slate-400 mt-2">
                  {state.zones[ticketFamily.zone]?.hospital}
                </p>

                {ticketFamily.back ? (
                  <p className="mt-4 text-emerald-300">
                    Hospital return confirmed
                  </p>
                ) : (
                  <>
                    {ticketFamily.bed !== null ? (
                      <div className="mt-4 bg-emerald-400/10 rounded-xl p-4">
                        <p className="text-emerald-300">
                          Reserved ·{" "}
                          {state.sites[ticketFamily.bed]?.name}
                        </p>

                        <p className="text-sm mt-2">
                          Leave by{" "}
                          {formatTime(
                            getLeaveTime(
                              ticketFamily,
                              state.sites
                            ) ?? ticketFamily.minute
                          )}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-4 text-amber-300">
                        Waiting for shelter
                      </p>
                    )}

                    {task?.familyId === ticketFamily.id &&
                    task.status === "accepted" ? (
                      <button
                        className={`${primary} mt-5`}
                        disabled={busy}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Confirm ${task.label} for ${ticketFamily.id}?`
                            )
                          ) {
                            void run("complete_task", {
                              taskId: task.id,
                              volunteerId,
                              key: selected,
                            })
                          }
                        }}
                      >
                        Complete {task.label}
                      </button>
                    ) : (
                      <p className="mt-5 text-sm text-slate-400">
                        No accepted assignment for this
                        ticket under your volunteer identity.
                      </p>
                    )}

                    {ticketFamily.helped && (
                      <p className="mt-3 text-emerald-300 text-sm">
                        ✓ Blankets delivered
                      </p>
                    )}

                    {ticketFamily.drink && (
                      <p className="mt-3 text-emerald-300 text-sm">
                        ✓ Warm drinks delivered
                      </p>
                    )}

                    {ticketFamily.bed !== null && (
                      <button
                        disabled={busy}
                        className={`${secondary} mt-5`}
                        onClick={() => {
                          if (
                            window.confirm(
                              "Confirm this family has returned to the hospital?"
                            )
                          ) {
                            void run("return", {
                              id: ticketFamily.id,
                              key: selected,
                            })
                          }
                        }}
                      >
                        Confirm hospital return
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </section>
        )}

        {tab === "history" && (
          <section className="mt-7">
            <h2 className="text-xl font-semibold">
              Your activity
            </h2>

            {!history.length && (
              <p className="mt-5 text-slate-400">
                No completed or released assignments yet.
              </p>
            )}

            <div className="mt-5 space-y-3">
              {history.slice(0, 12).map(item => (
                <div key={item.id} className={panel}>
                  <div className="flex justify-between gap-3">
                    <strong>{item.label}</strong>

                    <span
                      className={
                        item.status === "completed"
                          ? "text-emerald-300 text-xs"
                          : "text-amber-300 text-xs"
                      }
                    >
                      {item.status}
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-slate-300">
                    {item.familyId} · {item.id}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {formatTime(
                      item.completedAt ??
                        item.cancelledAt ??
                        item.assignedAt
                    )}

                    {item.responseMinutes !== undefined &&
                      ` · ${formatDuration(item.responseMinutes)}`}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        <p className="mt-8 text-center text-xs text-slate-500">
          Simulated field operations · Shift v{state.rev}
        </p>
      </main>

      <nav
        aria-label="Volunteer navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-[#0c1e30] border-t border-white/10 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 max-w-xl mx-auto">
          {navigation.map(item => {
            const Icon = item.icon

            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                aria-current={
                  tab === item.id ? "page" : undefined
                }
                className={`flex flex-col items-center justify-center gap-2 py-4 text-xs ${
                  tab === item.id
                    ? "text-[#ffca7d]"
                    : "text-slate-400"
                }`}
              >
                <Icon size={22} />
                {item.name}
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}