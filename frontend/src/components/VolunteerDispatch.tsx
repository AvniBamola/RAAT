import { useState } from "react"

import {
  ArrowLeft,
  RadioTower,
  Search,
  Users,
  Clock,
  CheckCircle2,
  Package,
  AlertTriangle,
} from "lucide-react"

import type {
  ShiftState,
  Operation,
  ApiArgs,
  TaskKind,
  AssistanceRequest,
} from "../types"

import {
  formatTime,
  formatDuration,
} from "../api"

import "./dispatch.css"

interface Props {
  state: ShiftState
  busy: boolean
  run: (
    op: Operation,
    args?: ApiArgs
  ) => Promise<void>
  onBack: () => void
}

const labels: Record<TaskKind, string> = {
  blanket: "Blanket delivery",
  drink: "Warm drinks",
  wheelchair: "Wheelchair assistance",
  escort: "Shelter escort",
}

type Tab = "queue" | "active" | "team" | "inventory"

export default function VolunteerDispatch({
  state,
  busy,
  run,
  onBack,
}: Props) {
  const [tab, setTab] = useState<Tab>("queue")
  const [query, setQuery] = useState("")
  const [zone, setZone] = useState("all")
  const [page, setPage] = useState(1)

  const [selectedId, setSelectedId] =
    useState<string | null>(null)

  const [kind, setKind] =
    useState<TaskKind>("blanket")

  const [volunteerId, setVolunteerId] =
    useState("")

  const stats = state.dispatchStats

  const queue = state.assistanceQueue.filter(
    item =>
      item.familyId
        .toLowerCase()
        .includes(query.trim().toLowerCase()) &&
      (zone === "all" ||
        item.zone === Number(zone)) &&
      state.requests.some(
        f =>
          f.id === item.familyId &&
          f.arrival <= state.time
      )
  )

  const active = state.tasks.filter(
    task =>
      task.status === "assigned" ||
      task.status === "accepted"
  )

  const pages = Math.max(
    1,
    Math.ceil(queue.length / 10)
  )

  const currentPage = Math.min(page, pages)

  const visible = queue.slice(
    (currentPage - 1) * 10,
    currentPage * 10
  )

  const selected = state.assistanceQueue.find(
    item => item.familyId === selectedId
  )

  const volunteers = state.volunteers
    .filter(v => v.status === "available")
    .sort((a, b) =>
      Number(b.zone === selected?.zone) -
      Number(a.zone === selected?.zone)
    )

  const selectedVolunteer = volunteers.find(
    v => v.id === volunteerId
  )

  function openRequest(item: AssistanceRequest) {
    setSelectedId(item.familyId)
    setKind(item.needs[0])
    setVolunteerId("")
  }

  function resourceAvailable() {
    if (!selected) return false

    const stock = state.availableInventory

    if (kind === "blanket") {
      return stock.blankets >= selected.size
    }

    if (kind === "drink") {
      return stock.drinks >= selected.size
    }

    if (kind === "wheelchair") {
      return stock.wheelchairs >= 1
    }

    return true
  }

  async function assign() {
    if (
      !selected ||
      !selectedVolunteer ||
      !selected.needs.includes(kind) ||
      !resourceAvailable() ||
      busy
    ) return

    if (
      !window.confirm(
        `Assign ${labels[kind]} for ${selected.familyId} to ${selectedVolunteer.name}?`
      )
    ) return

    await run("assign_task", {
      id: selected.familyId,
      volunteerId: selectedVolunteer.id,
      kind,
    })

    setSelectedId(null)
  }

  return (
    <div className="vd-page">
      <div className="vd-container">
        <header className="vd-header">
          <button
            className="vd-secondary"
            onClick={onBack}
            disabled={busy}
          >
            <ArrowLeft size={17} />
            City Command
          </button>

          <span>
            {formatTime(state.time)} IST ·
            {" "}{state.temperature}°C · v{state.rev}
          </span>
        </header>

        <div className="vd-heading">
          <div className="vd-kicker">
            <RadioTower size={16} />
            FIELD COORDINATION
          </div>

          <h1>Volunteer dispatch</h1>

          <p>
            Coordinate assistance across the hospital
            network.
          </p>
        </div>

        {state.coldWave && (
          <div className="vd-warning">
            <AlertTriangle size={18} />
            Cold wave active. Assistance priorities
            have been recalculated.
          </div>
        )}

        <div className="vd-metrics">
          <div>
            <Users size={20} />
            <strong>
              {stats.availableVolunteers}
              <small> / {stats.totalVolunteers}</small>
            </strong>
            <span>Available volunteers</span>
          </div>

          <div>
            <RadioTower size={20} />
            <strong>{stats.activeTasks}</strong>
            <span>Active assignments</span>
          </div>

          <div>
            <CheckCircle2 size={20} />
            <strong>{stats.completedTasks}</strong>
            <span>Completed tasks</span>
          </div>

          <div>
            <Clock size={20} />
            <strong>
              {stats.averageResponseMinutes === null
                ? "—"
                : `${stats.averageResponseMinutes}m`}
            </strong>
            <span>Average completion time</span>
          </div>
        </div>

        <nav className="vd-tabs">
          {([
            ["queue", "Priority queue"],
            ["active", `Active tasks (${active.length})`],
            ["team", "Volunteer team"],
            ["inventory", "Supplies"],
          ] as const).map(([id, title]) => (
            <button
              key={id}
              onClick={() => {
                setTab(id)
                setSelectedId(null)
              }}
              className={tab === id ? "vd-current" : ""}
            >
              {title}
            </button>
          ))}
        </nav>

        {tab === "queue" && (
          <>
            <div className="vd-filters">
              <label className="vd-search">
                <Search size={17} />

                <input
                  value={query}
                  placeholder="Search family ID"
                  aria-label="Search family ID"
                  onChange={e => {
                    setQuery(e.target.value)
                    setPage(1)
                  }}
                />
              </label>

              <select
                value={zone}
                aria-label="Filter by hospital"
                onChange={e => {
                  setZone(e.target.value)
                  setPage(1)
                }}
              >
                <option value="all">
                  All hospitals
                </option>

                {state.zones.map((z, index) => (
                  <option key={z.id} value={index}>
                    {z.hospital}
                  </option>
                ))}
              </select>

              <span>{queue.length} families</span>
            </div>

            <div className="vd-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Family</th>
                    <th>Hospital</th>
                    <th>Waiting</th>
                    <th>Priority</th>
                    <th>Assistance needed</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {visible.map(item => (
                    <tr key={item.familyId}>
                      <td>
                        <strong>{item.familyId}</strong>
                        <small>
                          {item.size} people
                          {item.access ? " · Accessible" : ""}
                        </small>
                      </td>

                      <td>
                        {state.zones[item.zone]?.hospital}
                      </td>

                      <td>
                        {formatDuration(item.waitingMinutes)}
                      </td>

                      <td>
                        <span
                          className={`vd-badge vd-${item.level}`}
                        >
                          {item.level} · {item.score}
                        </span>
                      </td>

                      <td>
                        {item.needs
                          .map(n => labels[n])
                          .join(", ")}
                      </td>

                      <td>
                        <button
                          className="vd-primary"
                          disabled={busy}
                          onClick={() => openRequest(item)}
                        >
                          Assign
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {visible.length === 0 && (
                <div className="vd-empty">
                  No matching assistance requests.
                </div>
              )}
            </div>

            <div className="vd-pagination">
              <button
                className="vd-secondary"
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
              >
                Previous
              </button>

              <span>
                {currentPage} / {pages}
              </span>

              <button
                className="vd-secondary"
                disabled={currentPage === pages}
                onClick={() => setPage(currentPage + 1)}
              >
                Next
              </button>
            </div>

            {selectedId && (
              <section className="vd-assignment">
                {selected ? (
                  <>
                    <div className="vd-heading">
                      <h2>
                        Assign assistance · {selected.familyId}
                      </h2>

                      <p>
                        {state.zones[selected.zone]?.hospital}
                        {" · "}
                        {selected.size} people
                      </p>
                    </div>

                    <div className="vd-reasons">
                      {selected.reasons.map(reason => (
                        <span key={reason}>{reason}</span>
                      ))}
                    </div>

                    <div className="vd-fields">
                      <label>
                        Assistance type

                        <select
                          value={kind}
                          onChange={e =>
                            setKind(e.target.value as TaskKind)
                          }
                        >
                          {selected.needs.map(n => (
                            <option key={n} value={n}>
                              {labels[n]}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label>
                        Available volunteer

                        <select
                          value={volunteerId}
                          onChange={e =>
                            setVolunteerId(e.target.value)
                          }
                        >
                          <option value="">
                            Choose a volunteer
                          </option>

                          {volunteers.map(v => (
                            <option key={v.id} value={v.id}>
                              {v.name} · {v.id}
                              {v.zone === selected.zone
                                ? " · Same zone"
                                : ` · ${state.zones[v.zone]?.name}`}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {!resourceAvailable() && (
                      <p className="vd-warning">
                        Insufficient unreserved supplies.
                      </p>
                    )}

                    {volunteers.length === 0 && (
                      <p className="vd-warning">
                        No available volunteers.
                      </p>
                    )}

                    <div className="vd-actions">
                      <button
                        className="vd-secondary"
                        onClick={() => setSelectedId(null)}
                      >
                        Cancel
                      </button>

                      <button
                        className="vd-primary"
                        disabled={
                          busy ||
                          !selectedVolunteer ||
                          !selected.needs.includes(kind) ||
                          !resourceAvailable()
                        }
                        onClick={() => void assign()}
                      >
                        {busy ? "Assigning…" : "Confirm assignment"}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="vd-empty">
                    This request has changed. Select another family.

                    <button
                      className="vd-secondary"
                      onClick={() => setSelectedId(null)}
                    >
                      Close
                    </button>
                  </div>
                )}
              </section>
            )}
          </>
        )}

        {tab === "active" && (
          <div className="vd-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Volunteer</th>
                  <th>Family</th>
                  <th>Assignment</th>
                  <th>Elapsed</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {active.map(task => (
                  <tr key={task.id}>
                    <td>{task.id}</td>

                    <td>
                      {state.volunteers.find(
                        v => v.id === task.volunteerId
                      )?.name}
                    </td>

                    <td>{task.familyId}</td>

                    <td>{task.label}</td>

                    <td>
                      {formatDuration(
                        state.time - task.assignedAt
                      )}
                    </td>

                    <td>
                      <span className="vd-badge">
                        {task.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!active.length && (
              <div className="vd-empty">
                No active assignments.
              </div>
            )}
          </div>
        )}

        {tab === "team" && (
          <div className="vd-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Volunteer</th>
                  <th>Zone</th>
                  <th>Status</th>
                  <th>Current task</th>
                  <th>Completed</th>
                  <th>Average time</th>
                </tr>
              </thead>

              <tbody>
                {state.volunteers.map(v => (
                  <tr key={v.id}>
                    <td>
                      <strong>{v.name}</strong>
                      <small>{v.id}</small>
                    </td>

                    <td>{state.zones[v.zone]?.name}</td>

                    <td>
                      <span className="vd-badge">
                        {v.status}
                      </span>
                    </td>

                    <td>{v.currentTask ?? "—"}</td>

                    <td>{v.completed}</td>

                    <td>
                      {v.averageResponseMinutes === null
                        ? "—"
                        : `${v.averageResponseMinutes} min`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "inventory" && (
          <div className="vd-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Resource</th>
                  <th>Physical stock</th>
                  <th>Reserved</th>
                  <th>Available</th>
                </tr>
              </thead>

              <tbody>
                {([
                  "blankets",
                  "drinks",
                  "wheelchairs",
                ] as const).map(key => (
                  <tr key={key}>
                    <td>
                      <div className="vd-resource">
                        <Package size={18} />
                        {key}
                      </div>
                    </td>

                    <td>{state.inventory[key]}</td>

                    <td>{state.reservedInventory[key]}</td>

                    <td>
                      <strong>
                        {state.availableInventory[key]}
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <footer className="vd-footer">
          RAAT · Simulated volunteer network ·
          Operational priority rules
        </footer>
      </div>
    </div>
  )
}