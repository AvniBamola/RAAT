import { useState } from "react"
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Accessibility,
} from "lucide-react"

import type {
  ShiftState,
  Family,
  Operation,
  ApiArgs,
} from "../../types"

import {
  formatTime,
  formatDuration,
  getLeaveTime,
  getWaitingMinutes,
} from "../../api"

import FamilyDrawer from "./FamilyDrawer"

interface Props {
  state: ShiftState
  busy: boolean
  mode?: "registry" | "assistance" | "returns" | "allocation"
  run: (
    op: Operation,
    args?: ApiArgs
  ) => Promise<void>
}

function status(f: Family) {
  if (f.back) return "Returned"
  if (f.departed) return "Departed"
  if (f.bed !== null) return "Reserved"
  return "Waiting"
}

export default function FamilyRegistry({
  state,
  busy,
  mode = "registry",
  run,
}: Props) {
  const [search, setSearch] = useState("")
  const [hospital, setHospital] = useState("")
  const [shelter, setShelter] = useState("")
  const [filter, setFilter] = useState("")
  const [access, setAccess] = useState(false)

  const [sort, setSort] = useState(
    mode === "returns" ? "departure" : "waiting"
  )

  const [page, setPage] = useState(1)

  const [selected, setSelected] =
    useState<string | null>(null)

  const pageSize = 10

  const filtered = state.requests.filter(f => {
    if (f.arrival > state.time) return false

    if (
      mode === "assistance" &&
      (
        f.back ||
        f.bed !== null ||
        (f.helped && f.drink)
      )
    ) {
      return false
    }

    if (
      mode === "returns" &&
      (f.back || f.bed === null)
    ) {
      return false
    }

    if (
      mode === "allocation" &&
      (f.back || f.bed !== null)
    ) {
      return false
    }

    if (
      !f.id.toLowerCase().includes(
        search.trim().toLowerCase()
      )
    ) {
      return false
    }

    if (
      hospital !== "" &&
      f.zone !== Number(hospital)
    ) {
      return false
    }

    if (
      shelter !== "" &&
      f.bed !== Number(shelter)
    ) {
      return false
    }

    if (filter && status(f) !== filter) {
      return false
    }

    if (access && !f.access) return false

    return true
  })

  filtered.sort((a, b) => {
    if (sort === "id") {
      return a.id.localeCompare(
        b.id,
        undefined,
        { numeric: true }
      )
    }

    if (sort === "size") {
      return b.size - a.size
    }

    if (sort === "report") {
      return a.minute - b.minute
    }

    if (sort === "departure") {
      return (
        (getLeaveTime(a, state.sites) ?? Infinity) -
        (getLeaveTime(b, state.sites) ?? Infinity)
      )
    }

    return (
      getWaitingMinutes(b, state.time) -
      getWaitingMinutes(a, state.time)
    )
  })

  const pages = Math.max(
    1,
    Math.ceil(filtered.length / pageSize)
  )

  const current = Math.min(page, pages)

  const start = (current - 1) * pageSize

  const visible = filtered.slice(
    start,
    start + pageSize
  )

  const family = state.requests.find(
    f => f.key === selected
  )

  function resetFilters() {
    setSearch("")
    setHospital("")
    setShelter("")
    setFilter("")
    setAccess(false)
    setPage(1)
  }

  return (
    <section className="rc-panel rc-registry">
      <div className="rc-between">
        <div>
          <h2>
            {mode === "returns"
              ? "Morning departures"
              : mode === "assistance"
              ? "Pending winter assistance"
              : mode === "allocation"
              ? "Proposed assignments"
              : "Registered families"}
          </h2>

          <p className="rc-muted">
            {filtered.length} matching records
          </p>
        </div>

        <button
          className="rc-link"
          onClick={resetFilters}
        >
          Clear filters
        </button>
      </div>

      <div className="rc-filters">
        <label className="rc-search">
          <Search size={17} />

          <input
            aria-label="Search family ticket"
            placeholder="Search R-101..."
            value={search}
            onChange={e => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </label>

        <select
          aria-label="Filter by hospital"
          value={hospital}
          onChange={e => {
            setHospital(e.target.value)
            setPage(1)
          }}
        >
          <option value="">All hospitals</option>

          {state.zones.map(z => (
            <option key={z.id} value={z.id}>
              {z.hospital}
            </option>
          ))}
        </select>

        {(mode === "registry" ||
          mode === "returns") && (
          <select
            aria-label="Filter by shelter"
            value={shelter}
            onChange={e => {
              setShelter(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All shelters</option>

            {state.sites.map((s, i) => (
              <option key={i} value={i}>
                {s.name}
              </option>
            ))}
          </select>
        )}

        {mode === "registry" && (
          <select
            aria-label="Filter by status"
            value={filter}
            onChange={e => {
              setFilter(e.target.value)
              setPage(1)
            }}
          >
            <option value="">All statuses</option>
            <option>Waiting</option>
            <option>Reserved</option>
            <option>Departed</option>
            <option>Returned</option>
          </select>
        )}

        <select
          aria-label="Sort records"
          value={sort}
          onChange={e => {
            setSort(e.target.value)
            setPage(1)
          }}
        >
          <option value="waiting">Longest wait</option>
          <option value="id">Ticket number</option>
          <option value="size">Largest family</option>
          <option value="report">Reporting time</option>
          <option value="departure">Departure time</option>
        </select>
      </div>

      <label className="rc-checkbox">
        <input
          type="checkbox"
          checked={access}
          onChange={e => {
            setAccess(e.target.checked)
            setPage(1)
          }}
        />

        Wheelchair access required
      </label>

      <div className="rc-table-wrap">
        <table className="rc-table">
          <thead>
            <tr>
              <th>Ticket</th>
              <th>People</th>
              <th>Hospital</th>
              <th>
                {mode === "returns"
                  ? "Leave by"
                  : "Current wait"}
              </th>
              <th>Report</th>
              <th>
                {mode === "allocation"
                  ? "Proposed facility"
                  : mode === "assistance"
                  ? "Pending delivery"
                  : "Status"}
              </th>
              <th>Details</th>
            </tr>
          </thead>

          <tbody>
            {visible.map(f => {
              const leave = getLeaveTime(
                f,
                state.sites
              )

              const proposed =
                state.proposal.assign[f.id]

              const pendingItems = [
                !f.helped ? "Blanket" : "",
                !f.drink ? "Drink" : "",
              ]
                .filter(Boolean)
                .join(" · ")

              return (
                <tr key={f.id}>
                  <td>
                    <div className="rc-inline">
                      <strong>{f.id}</strong>

                      {f.access && (
                        <Accessibility
                          size={15}
                          color="#84D7FF"
                          aria-label="Wheelchair access"
                        />
                      )}
                    </div>
                  </td>

                  <td>{f.size}</td>

                  <td>
                    {state.zones.find(
                      z => z.id === f.zone
                    )?.hospital}
                  </td>

                  <td>
                    {mode === "returns"
                      ? leave !== null
                        ? formatTime(leave)
                        : "—"
                      : f.bed === null && !f.back
                      ? formatDuration(
                          getWaitingMinutes(
                            f,
                            state.time
                          )
                        )
                      : "—"}
                  </td>

                  <td>{formatTime(f.minute)}</td>

                  <td>
                    {mode === "allocation" ? (
                      <span className="rc-amber">
                        {proposed == null ||
                        proposed < 0
                          ? "Waitlist"
                          : state.sites[proposed]?.name}
                      </span>
                    ) : mode === "assistance" ? (
                      <span className="rc-amber">
                        {pendingItems}
                      </span>
                    ) : (
                      <span
                        className={`rc-badge rc-${status(
                          f
                        ).toLowerCase()}`}
                      >
                        {status(f)}
                      </span>
                    )}
                  </td>

                  <td>
                    <button
                      className="rc-link"
                      aria-label={`View ${f.id}`}
                      onClick={() => setSelected(f.key)}
                    >
                      View →
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {visible.length === 0 && (
          <p className="rc-empty">
            No matching family records.
          </p>
        )}
      </div>

      <div className="rc-pagination">
        <span>
          {filtered.length
            ? `${start + 1}–${start + visible.length}`
            : "0"}{" "}
          of {filtered.length}
        </span>

        <div className="rc-inline">
          <button
            className="rc-icon-button"
            disabled={current === 1}
            aria-label="Previous page"
            onClick={() => setPage(current - 1)}
          >
            <ChevronLeft size={16} />
          </button>

          <span>
            {current} / {pages}
          </span>

          <button
            className="rc-icon-button"
            disabled={current === pages}
            aria-label="Next page"
            onClick={() => setPage(current + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {family && (
        <FamilyDrawer
          family={family}
          state={state}
          busy={busy}
          run={run}
          close={() => setSelected(null)}
        />
      )}
    </section>
  )
}