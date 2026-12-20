import { useState } from "react"

import CommandLayout from "./command/CommandLayout"
import Overview from "./command/Overview"
import FamilyRegistry from "./command/FamilyRegistry"

import CityMap from "./CityMap"
import CrisisSimulator from "./CrisisSimulator"

import type { Page } from "./command/Sidebar"

import {
  getStats,
  getZoneStats,
  getShelterStatus,
  formatMoney,
  formatTime,
  formatDuration,
  countPeople,
} from "../api"

import type {
  ShiftState,
  Operation,
  ApiArgs,
  EmergencyResponse,
} from "../types"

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
  const [page, setPage] =
    useState<Page>("overview")

  const [historyPage, setHistoryPage] =
    useState(1)

  const [shelterPage, setShelterPage] =
    useState(1)

  const [recovery, setRecovery] =
    useState<EmergencyResponse | null>(null)

  const [planning, setPlanning] =
    useState(false)

  const [error, setError] = useState("")

  const stats = getStats(state)

  const history = [...state.history].reverse()

  const historyPages = Math.max(
    1,
    Math.ceil(history.length / 10)
  )

  const currentHistory = Math.min(
    historyPage,
    historyPages
  )

  const shelterPages = Math.max(
    1,
    Math.ceil(state.sites.length / 10)
  )

  const currentShelter = Math.min(
    shelterPage,
    shelterPages
  )

  const validRecovery =
    recovery?.rev === state.rev
      ? recovery
      : null

  const [showPlans, setShowPlans] =
    useState(false)

  function navigate(next: Page) {
    setPage(next)
    setError("")
    setHistoryPage(1)
    setShelterPage(1)

    window.scrollTo(0, 0)
  }

  async function calculateRecovery() {
    if (planning || busy) return

    setPlanning(true)
    setError("")
    setShowPlans(false)

    try {
      const result = await loadRecovery(
        state.rev
      )

      setRecovery(result)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to calculate recovery."
      )
    } finally {
      setPlanning(false)
    }
  }

  const assistanceFamilies =
    state.requests.filter(
      f =>
        !f.back &&
        f.bed === null &&
        f.arrival <= state.time &&
        (!f.helped || !f.drink)
    )

  const benchmark = [
    {
      name: "First come, first fit",
      value: state.proposal.baseline,
    },
    {
      name: "Nearest facility",
      value: state.proposal.nearest,
    },
    {
      name: "RAAT planner",
      value: state.proposal.total,
    },
  ]

  return (
    <CommandLayout
      state={state}
      busy={busy}
      page={page}
      navigate={navigate}
      refresh={() => void run("read")}
      logout={logout}
      openKiosk={openKiosk}
      openVolunteer={openVolunteer}
    >
      <div className="rc-stack" key={page}>
        {page === "overview" && (
          <Overview
            state={state}
            navigate={navigate}
          />
        )}

        {page === "map" && (
          <CityMap state={state} />
        )}

        {page === "families" && (
          <FamilyRegistry
            state={state}
            busy={busy}
            run={run}
          />
        )}

        {page === "hospitals" && (
          <section className="rc-panel">
            <h2>Hospital operations</h2>

            <p className="rc-muted">
              Demand and accommodation across all
              simulated hospital zones.
            </p>

            <div
              className="rc-table-wrap"
              style={{ marginTop: 22 }}
            >
              <table className="rc-table">
                <thead>
                  <tr>
                    <th>Hospital</th>
                    <th>Zone</th>
                    <th>Families</th>
                    <th>Waiting people</th>
                    <th>Reserved</th>
                    <th>Local free beds</th>
                    <th>Longest wait</th>
                  </tr>
                </thead>

                <tbody>
                  {state.zones.map(zone => {
                    const z = getZoneStats(
                      state,
                      zone.id
                    )

                    return (
                      <tr key={zone.id}>
                        <td>
                          <strong>
                            {zone.hospital}
                          </strong>
                        </td>

                        <td>{zone.name}</td>
                        <td>{z.families}</td>

                        <td>
                          <span className="rc-amber">
                            {z.waiting}
                          </span>
                        </td>

                        <td>{z.reserved}</td>
                        <td>{z.availableBeds}</td>

                        <td>
                          {formatDuration(
                            z.longestWait
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div
              className="rc-button-row"
              style={{ marginTop: 22 }}
            >
              <button
                className="rc-secondary"
                onClick={() => navigate("families")}
              >
                Open family registry
              </button>

              <button
                className="rc-primary"
                onClick={openKiosk}
              >
                Register family
              </button>
            </div>
          </section>
        )}

        {page === "shelters" && (
          <section className="rc-panel">
            <h2>Facility management</h2>

            <p className="rc-muted">
              Regular shelters and emergency facilities
            </p>

            <div
              className="rc-table-wrap"
              style={{ marginTop: 22 }}
            >
              <table className="rc-table">
                <thead>
                  <tr>
                    <th>Facility</th>
                    <th>Type</th>
                    <th>Reserved</th>
                    <th>Heating</th>
                    <th>Accessible</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {state.sites
                    .map((site, index) => ({
                      site,
                      index,
                    }))
                    .slice(
                      (currentShelter - 1) * 10,
                      currentShelter * 10
                    )
                    .map(({ site, index }) => {
                      const reserved = countPeople(
                        state.requests.filter(
                          f =>
                            !f.back &&
                            f.bed === index
                        )
                      )

                      const status =
                        getShelterStatus(
                          site,
                          state.free[index],
                          state.time
                        )

                      return (
                        <tr key={site.id}>
                          <td>
                            <strong>{site.name}</strong>
                          </td>

                          <td>
                            {site.emergency
                              ? "Emergency"
                              : "Regular"}
                          </td>

                          <td>
                            {reserved} / {site.capacity}
                          </td>

                          <td>
                            {site.failed
                              ? "Failed"
                              : site.heated
                              ? "Yes"
                              : "No"}
                          </td>

                          <td>
                            {site.accessible
                              ? "Yes"
                              : "No"}
                          </td>

                          <td>
                            {state.coldWave &&
                            !site.heated &&
                            site.open &&
                            !site.failed
                              ? "Cold wave restriction"
                              : status}
                          </td>

                          <td>
                            {site.failed ? (
                              <button
                                className="rc-link"
                                onClick={() =>
                                  navigate("crisis")
                                }
                              >
                                Review
                              </button>
                            ) : site.emergency ? (
                              <button
                                className="rc-link"
                                onClick={() =>
                                  navigate("emergency")
                                }
                              >
                                View
                              </button>
                            ) : (
                              <button
                                className="rc-link"
                                disabled={busy}
                                onClick={() => {
                                  if (
                                    site.open &&
                                    !window.confirm(
                                      `Close ${site.name} and release ${reserved} reserved beds?`
                                    )
                                  ) {
                                    return
                                  }

                                  void run("toggle", {
                                    index,
                                  })
                                }}
                              >
                                {site.open
                                  ? "Close"
                                  : "Reopen"}
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                </tbody>
              </table>
            </div>

            <div className="rc-pagination">
              <button
                className="rc-secondary"
                disabled={currentShelter === 1}
                onClick={() =>
                  setShelterPage(currentShelter - 1)
                }
              >
                Previous
              </button>

              <span>
                {currentShelter} / {shelterPages}
              </span>

              <button
                className="rc-secondary"
                disabled={
                  currentShelter === shelterPages
                }
                onClick={() =>
                  setShelterPage(currentShelter + 1)
                }
              >
                Next
              </button>
            </div>
          </section>
        )}

        {page === "allocation" && (
          <>
            <section className="rc-panel">
              <div className="rc-between">
                <div>
                  <h2>Placement recommendation</h2>

                  <p className="rc-muted">
                    {state.proposal.total} of{" "}
                    {stats.waiting} waiting people can
                    receive a reservation.
                  </p>
                </div>

                <button
                  className="rc-primary"
                  disabled={
                    busy ||
                    state.proposal.total === 0
                  }
                  onClick={() => {
                    if (
                      window.confirm(
                        `Confirm reservations for ${state.proposal.total} additional people?`
                      )
                    ) {
                      void run("apply")
                    }
                  }}
                >
                  Confirm placements
                </button>
              </div>

              <div className="rc-demand-list">
                {benchmark.map(item => (
                  <div key={item.name}>
                    <div className="rc-between">
                      <strong>{item.name}</strong>

                      <strong>
                        {item.value} / {stats.waiting}
                      </strong>
                    </div>

                    <div className="rc-progress">
                      <div
                        style={{
                          width: `${
                            stats.waiting
                              ? (item.value /
                                  stats.waiting) *
                                100
                              : 0
                          }%`,
                          background:
                            item.name === "RAAT planner"
                              ? "#70dfba"
                              : "#7895ae",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="rc-resource-row">
                <span>Selected planning strategy</span>
                <strong>{state.proposal.mode}</strong>
              </div>

              <div className="rc-resource-row">
                <span>Difference from first fit</span>

                <strong className="rc-green">
                  {stats.additionalPeople > 0
                    ? "+"
                    : ""}
                  {stats.additionalPeople} people
                </strong>
              </div>

              <div className="rc-resource-row">
                <span>
                  Accessible families in proposal
                </span>

                <strong>
                  {state.proposal.accessibleFamilies}
                </strong>
              </div>

              <div className="rc-resource-row">
                <span>Remaining after proposal</span>

                <strong className="rc-amber">
                  {state.proposal.remaining}
                </strong>
              </div>
            </section>

            <FamilyRegistry
              state={state}
              busy={busy}
              run={run}
              mode="allocation"
            />
          </>
        )}

        {page === "assistance" && (
          <>
            <section className="rc-panel">
              <div className="rc-between">
                <div>
                  <h2>
                    {assistanceFamilies.length} families
                    awaiting assistance review
                  </h2>

                  <p className="rc-muted">
                    Sorted by outdoor waiting duration.
                    Open a family to record a delivery.
                  </p>
                </div>

                <button
                  className="rc-primary"
                  onClick={openVolunteer}
                >
                  Open volunteer workspace
                </button>
              </div>
            </section>

            <FamilyRegistry
              state={state}
              busy={busy}
              run={run}
              mode="assistance"
            />
          </>
        )}

        {page === "inventory" && (
          <div className="rc-columns">
            <section className="rc-panel">
              <h2>Winter supplies</h2>

              <p className="rc-muted">
                Current shared simulation inventory
              </p>

              {[
                ["Blankets", state.inventory.blankets],
                ["Warm drinks", state.inventory.drinks],
                [
                  "Wheelchairs",
                  state.inventory.wheelchairs,
                ],
              ].map(([title, value]) => (
                <div
                  key={title}
                  className="rc-resource-row"
                >
                  <span>{title}</span>
                  <strong>{value}</strong>
                </div>
              ))}

              <div className="rc-resource-row">
                <span>Transport</span>

                <strong>
                  {state.transport
                    ? "Available"
                    : "Unavailable"}
                </strong>
              </div>
            </section>

            <section className="rc-panel">
              <h2>Emergency funding</h2>

              <div className="rc-resource-row">
                <span>Initial budget</span>

                <strong>
                  {formatMoney(state.initialBudget)}
                </strong>
              </div>

              <div className="rc-resource-row">
                <span>Committed</span>

                <strong>
                  {formatMoney(state.spent)}
                </strong>
              </div>

              <div className="rc-resource-row">
                <span>Remaining</span>

                <strong className="rc-green">
                  {formatMoney(state.budget)}
                </strong>
              </div>

              <button
                className="rc-link"
                onClick={() => navigate("emergency")}
              >
                Evaluate emergency facilities →
              </button>
            </section>
          </div>
        )}

        {page === "returns" && (
          <>
            <section className="rc-panel">
              <h2>Morning coordination</h2>

              <p className="rc-muted">
                Departure schedules account for the
                backend's travel and accessibility estimates.
              </p>

              <div className="rc-resource-row">
                <span>Overdue departures</span>

                <strong className="rc-amber">
                  {stats.overdueFamilies}
                </strong>
              </div>

              <div className="rc-resource-row">
                <span>People returned</span>

                <strong className="rc-green">
                  {stats.returned}
                </strong>
              </div>
            </section>

            <FamilyRegistry
              state={state}
              busy={busy}
              run={run}
              mode="returns"
            />
          </>
        )}

        {page === "emergency" && (
          <>
            <section className="rc-panel">
              <div className="rc-between">
                <div>
                  <h2>Emergency recovery planning</h2>

                  <p className="rc-muted">
                    Evaluate additional heated facilities
                    within the remaining simulated budget.
                  </p>
                </div>

                <button
                  className="rc-primary"
                  disabled={busy || planning}
                  onClick={calculateRecovery}
                >
                  {planning
                    ? "Calculating..."
                    : "Calculate recovery plans"}
                </button>
              </div>

              <div className="rc-resource-row">
                <span>Remaining budget</span>

                <strong>
                  {formatMoney(state.budget)}
                </strong>
              </div>

              <div className="rc-resource-row">
                <span>Standby facilities</span>
                <strong>{stats.standbyEmergency}</strong>
              </div>

              <div className="rc-resource-row">
                <span>Heating failures</span>
                <strong>{stats.heatingFailures}</strong>
              </div>

              <div className="rc-resource-row">
                <span>
                  People remaining after proposal
                </span>

                <strong>{state.proposal.remaining}</strong>
              </div>

              {error && (
                <p className="rc-warning" role="alert">
                  {error}
                </p>
              )}

              {recovery && !validRecovery && (
                <p className="rc-warning">
                  The shift has changed. Recalculate
                  before approving a plan.
                </p>
              )}
            </section>

            {validRecovery && (
              <section className="rc-panel">
                <h2>
                  {validRecovery.options.length} recovery
                  options
                </h2>

                {!validRecovery.recommended && (
                  <p className="rc-empty">
                    No additional feasible recovery plan
                    was returned for this shift.
                  </p>
                )}

                {validRecovery.options
                  .slice(
                    0,
                    showPlans
                      ? validRecovery.options.length
                      : 3
                  )
                  .map(plan => (
                    <div
                      key={plan.indices.join("-")}
                      style={{
                        padding: "22px 0",
                        borderBottom:
                          "1px solid #ffffff15",
                      }}
                    >
                      <div className="rc-between">
                        <h3>
                          {plan.facilities.join(" + ")}
                        </h3>

                        <strong className="rc-green">
                          +{plan.additionalPeople} people
                        </strong>
                      </div>

                      <p className="rc-muted">
                        {formatMoney(plan.cost)} ·{" "}
                        {plan.setup} min preparation ·{" "}
                        {plan.remaining} people remaining
                      </p>

                      <button
                        style={{ marginTop: 15 }}
                        className="rc-secondary"
                        disabled={busy || planning}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Approve ${plan.facilities.join(
                                ", "
                              )} for ${formatMoney(
                                plan.cost
                              )}?\n\nPreparation takes ${
                                plan.setup
                              } minutes. Reservations require separate approval.`
                            )
                          ) {
                            void run("activate", {
                              indices: plan.indices,
                            })
                          }
                        }}
                      >
                        Approve activation
                      </button>
                    </div>
                  ))}

                {validRecovery.options.length > 3 && (
                  <button
                    className="rc-link"
                    style={{ marginTop: 18 }}
                    onClick={() =>
                      setShowPlans(v => !v)
                    }
                  >
                    {showPlans
                      ? "Show fewer options"
                      : "Compare all options"}
                  </button>
                )}
              </section>
            )}
          </>
        )}

        {page === "crisis" && (
          <CrisisSimulator
            state={state}
            busy={busy}
            run={run}
            loadRecovery={loadRecovery}
          />
        )}

        {page === "analytics" && (
          <div className="rc-columns">
            <section className="rc-panel">
              <h2>Current shift outcomes</h2>

              <p className="rc-muted">
                Calculated from the current simulation
                records.
              </p>

              {[
                ["Registered people", stats.totalPeople],
                ["Registered families", stats.families],
                ["People waiting", stats.waiting],
                [
                  "People with reservations",
                  stats.sheltered,
                ],
                ["People returned", stats.returned],
                [
                  "Bed reservation utilization",
                  `${stats.utilization}%`,
                ],
                [
                  "Mean current family wait",
                  formatDuration(stats.averageWait),
                ],
              ].map(([title, value]) => (
                <div
                  key={title}
                  className="rc-resource-row"
                >
                  <span>{title}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </section>

            <section className="rc-panel">
              <h2>Assistance and accessibility</h2>

              {[
                [
                  "Accessible families waiting",
                  stats.accessibleWaiting,
                ],
                [
                  "People in families with blanket delivery",
                  stats.assistanceDelivered,
                ],
                [
                  "People in families with drink delivery",
                  countPeople(
                    state.requests.filter(f => f.drink)
                  ),
                ],
                [
                  "Emergency facilities activated",
                  stats.activeEmergency,
                ],
                [
                  "Simulated emergency spending",
                  formatMoney(state.spent),
                ],
              ].map(([title, value]) => (
                <div
                  key={title}
                  className="rc-resource-row"
                >
                  <span>{title}</span>
                  <strong>{value}</strong>
                </div>
              ))}

              <p className="rc-muted">
                Verified overnight arrivals will be
                measured separately once check-in is
                implemented.
              </p>
            </section>
          </div>
        )}

        {page === "history" && (
          <section className="rc-panel">
            <h2>Recorded incidents</h2>

            <p className="rc-muted">
              {history.length} retained events · Latest first
            </p>

            {history.length === 0 && (
              <p className="rc-empty">
                No recorded incidents.
              </p>
            )}

            {history
              .slice(
                (currentHistory - 1) * 10,
                currentHistory * 10
              )
              .map((item, i) => (
                <div
                  key={`${item.time}-${i}`}
                  className="rc-event"
                >
                  <time>{formatTime(item.time)}</time>

                  <div>
                    <strong>
                      {item.event.replaceAll("_", " ")}
                    </strong>

                    <small>{item.message}</small>
                  </div>
                </div>
              ))}

            <div className="rc-pagination">
              <button
                className="rc-secondary"
                disabled={currentHistory === 1}
                onClick={() =>
                  setHistoryPage(currentHistory - 1)
                }
              >
                Previous
              </button>

              <span>
                {currentHistory} / {historyPages}
              </span>

              <button
                className="rc-secondary"
                disabled={
                  currentHistory === historyPages
                }
                onClick={() =>
                  setHistoryPage(currentHistory + 1)
                }
              >
                Next
              </button>
            </div>
          </section>
        )}
      </div>
    </CommandLayout>
  )
}