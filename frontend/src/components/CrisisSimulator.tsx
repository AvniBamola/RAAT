import { useState } from "react"

import {
  Snowflake,
  Users,
  Flame,
  Truck,
  Clock,
  Wrench,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  History,
  RefreshCw,
  Sun,
  Wallet,
  Building2,
  Activity,
  CheckCircle2,
} from "lucide-react"

import {
  formatTime,
  formatMoney,
  getStats,
} from "../api"

import type {
  ShiftState,
  Operation,
  ApiArgs,
  EmergencyResponse,
  EmergencyPlan,
} from "../types"

import "./crisis.css"

interface Props {
  state: ShiftState
  busy: boolean

  run: (
    op: Operation,
    args?: ApiArgs
  ) => Promise<void>

  loadRecovery: (
    rev: number
  ) => Promise<EmergencyResponse>
}

interface Snapshot {
  rev: number
  action: string
  waiting: number
  available: number
  proposed: number
  reserved: number
}

export default function CrisisSimulator({
  state,
  busy,
  run,
  loadRecovery,
}: Props) {
  const stats = getStats(state)

  const [selectedSite, setSelectedSite] =
    useState("")

  const [recovery, setRecovery] =
    useState<EmergencyResponse | null>(null)

  const [planning, setPlanning] =
    useState(false)

  const [error, setError] = useState("")

  const [before, setBefore] =
    useState<Snapshot | null>(null)

  const [showHistory, setShowHistory] =
    useState(false)

  const [showAll, setShowAll] =
    useState(false)

  const disabled = busy || planning

  const regularSites = state.sites.filter(
    site => !site.emergency
  )

  const selected = regularSites.find(
    site => String(site.id) === selectedSite
  )

  const failedSites = regularSites.filter(
    site => site.failed
  )

  const affectedFamilies = selected
    ? state.requests.filter(
        family =>
          !family.back &&
          family.bed === selected.id
      )
    : []

  const affectedPeople = affectedFamilies.reduce(
    (sum, family) => sum + family.size,
    0
  )

  const remainingAfterProposal = Math.max(
    0,
    stats.waiting - state.proposal.total
  )

  const validRecovery =
    recovery?.rev === state.rev
      ? recovery
      : null

  const latestEvents = [...state.history]
    .reverse()
    .slice(0, 12)

  function snapshot(action: string) {
    setBefore({
      rev: state.rev,
      action,
      waiting: stats.waiting,
      available: stats.availableBeds,
      proposed: state.proposal.total,
      reserved: stats.sheltered,
    })
  }

  async function simulate(
    op: Operation,
    label: string,
    args: ApiArgs = {}
  ) {
    if (disabled) return

    snapshot(label)

    setRecovery(null)
    setError("")

    await run(op, args)
  }

  async function calculateRecovery() {
    if (disabled) return

    setPlanning(true)
    setError("")
    setRecovery(null)
    setShowAll(false)

    try {
      const result = await loadRecovery(state.rev)

      setRecovery(result)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to calculate recovery plans."
      )
    } finally {
      setPlanning(false)
    }
  }

  async function approve(plan: EmergencyPlan) {
    if (!validRecovery || disabled) return

    const approved = window.confirm(
      `Activate ${plan.facilities.join(", ")}?\n\n` +
      `Simulated cost: ${formatMoney(plan.cost)}\n` +
      `Preparation: ${plan.setup} minutes\n` +
      `Additional people possible: ${plan.additionalPeople}\n\n` +
      "Family placements will require separate confirmation."
    )

    if (!approved) return

    await simulate(
      "activate",
      "Emergency facilities activated",
      {
        indices: plan.indices,
      }
    )
  }

  function difference(
    oldValue: number,
    newValue: number
  ) {
    const change = newValue - oldValue

    if (change === 0) return "No change"

    return change > 0
      ? `+${change}`
      : `${change}`
  }

  const changes = before
    ? [
        {
          label: "People waiting",
          old: before.waiting,
          current: stats.waiting,
        },
        {
          label: "Available beds",
          old: before.available,
          current: stats.availableBeds,
        },
        {
          label: "Proposed placements",
          old: before.proposed,
          current: state.proposal.total,
        },
        {
          label: "People with reservations",
          old: before.reserved,
          current: stats.sheltered,
        },
      ]
    : []

  return (
    <section className="crisis-shell">
      <div className="crisis-heading">
        <div>
          <div className="crisis-eyebrow">
            <Activity size={16} />
            WINTER RESPONSE SIMULATOR
          </div>

          <h2>What happens next?</h2>

          <p>
            Introduce a disruption and evaluate
            the city's response.
          </p>
        </div>

        <div
          className={
            state.coldWave
              ? "crisis-weather cold"
              : "crisis-weather"
          }
        >
          {state.coldWave ? (
            <Snowflake size={25} />
          ) : (
            <Sun size={25} />
          )}

          <div>
            <strong>
              {state.temperature}°C
            </strong>

            <span>
              {state.coldWave
                ? "Cold wave active"
                : "Winter night"}
            </span>
          </div>
        </div>
      </div>

      <div className="crisis-warning">
        <AlertTriangle size={17} />

        <span>
          Simulation controls affect the shared
          demonstration shift on all connected devices.
        </span>
      </div>

      <div className="crisis-actions">
        <button
          disabled={disabled}
          className={
            state.coldWave
              ? "crisis-action active-blue"
              : "crisis-action"
          }
          onClick={() =>
            simulate(
              state.coldWave
                ? "normal_weather"
                : "cold_wave",
              state.coldWave
                ? "Weather restored"
                : "Cold wave"
            )
          }
        >
          <div className="crisis-icon ice">
            <Snowflake size={24} />
          </div>

          <strong>
            {state.coldWave
              ? "Restore weather"
              : "Trigger cold wave"}
          </strong>

          <span>
            {state.coldWave
              ? "Return to 4°C"
              : "Drop temperature to −2°C"}
          </span>
        </button>

        <button
          disabled={
            disabled ||
            state.requests.length > 180
          }
          className="crisis-action"
          onClick={() => {
            if (
              window.confirm(
                "Add 20 fictional families to this shift?"
              )
            ) {
              simulate(
                "surge",
                "20 new families arrived"
              )
            }
          }}
        >
          <div className="crisis-icon amber">
            <Users size={24} />
          </div>

          <strong>Demand surge</strong>

          <span>
            Register 20 additional families
          </span>
        </button>

        <button
          disabled={disabled}
          className={
            !state.transport
              ? "crisis-action active-red"
              : "crisis-action"
          }
          onClick={() =>
            simulate(
              "transport",
              state.transport
                ? "Transport suspended"
                : "Transport restored"
            )
          }
        >
          <div className="crisis-icon purple">
            <Truck size={24} />
          </div>

          <strong>
            {state.transport
              ? "Suspend transport"
              : "Restore transport"}
          </strong>

          <span>
            {state.transport
              ? "Restrict new cross-zone placements"
              : "Allow cross-zone placements"}
          </span>
        </button>

        <button
          disabled={
            disabled ||
            state.time + 30 > 2160
          }
          className="crisis-action"
          onClick={() =>
            simulate(
              "advance",
              "Clock advanced 30 minutes",
              { minutes: 30 }
            )
          }
        >
          <div className="crisis-icon green">
            <Clock size={24} />
          </div>

          <strong>Advance 30 min</strong>

          <span>
            Current time · {formatTime(state.time)}
          </span>
        </button>
      </div>

      {state.coldWave && (
        <div className="crisis-cold-banner">
          <Snowflake size={25} />

          <div>
            <strong>
              Cold Wave Mode activated
            </strong>

            <p>
              New placements require heated
              facilities. Existing reservations
              remain protected.
            </p>

            {stats.heatingReview > 0 && (
              <p>
                {stats.heatingReview} people have
                reservations in unheated facilities
                and require coordinator review.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="crisis-failure">
        <div>
          <div className="crisis-subheading">
            <Flame size={19} />
            Shelter heating failure
          </div>

          <p>
            Simulate a heating breakdown and
            release affected reservations.
          </p>
        </div>

        <div className="crisis-failure-controls">
          <select
            value={selectedSite}
            disabled={disabled}
            onChange={event =>
              setSelectedSite(event.target.value)
            }
          >
            <option value="">
              Select shelter
            </option>

            {regularSites
              .filter(
                site => site.open && site.heated
              )
              .map(site => (
                <option
                  key={site.id}
                  value={site.id}
                >
                  {site.name} ·{" "}
                  {
                    state.zones[site.zone]
                      ?.name
                  }
                </option>
              ))}
          </select>

          <button
            className="crisis-danger-button"
            disabled={
              disabled ||
              !selected ||
              !selected.open ||
              !selected.heated
            }
            onClick={async () => {
              if (!selected) return

              const confirmed = window.confirm(
                `Simulate heating failure at ${selected.name}?\n\n` +
                `${affectedFamilies.length} families ` +
                `(${affectedPeople} people) will lose their reservations.`
              )

              if (!confirmed) return

              await simulate(
                "heating_failure",
                `${selected.name} heating failure`,
                { index: selected.id }
              )

              setSelectedSite("")
            }}
          >
            <AlertTriangle size={16} />
            Simulate failure
          </button>
        </div>
      </div>

      {selected && selected.open && (
        <p className="crisis-preview">
          Impact preview ·{" "}
          {affectedFamilies.length} families ·{" "}
          {affectedPeople} people affected
        </p>
      )}

      {failedSites.map(site => (
        <div
          key={site.id}
          className="crisis-failed-site"
        >
          <span>
            {site.name} · Heating unavailable
          </span>

          <button
            disabled={disabled}
            onClick={() =>
              simulate(
                "repair",
                `${site.name} repaired`,
                { index: site.id }
              )
            }
          >
            <Wrench size={16} />
            Restore heating
          </button>
        </div>
      ))}

      {before &&
        state.rev === before.rev + 1 && (
          <div className="crisis-comparison">
            <div className="crisis-subheading">
              <Activity size={18} />
              Shift changes · {before.action}
            </div>

            <div className="comparison-grid">
              {changes.map(item => (
                <div
                  className="comparison-item"
                  key={item.label}
                >
                  <span>{item.label}</span>

                  <div>
                    <span>{item.old}</span>

                    <ArrowRight size={17} />

                    <strong>{item.current}</strong>
                  </div>

                  <small>
                    {difference(
                      item.old,
                      item.current
                    )}
                  </small>
                </div>
              ))}
            </div>
          </div>
        )}

      <div className="recovery-section">
        <div className="recovery-header">
          <div>
            <div className="crisis-eyebrow">
              <ShieldCheck size={16} />
              EMERGENCY RECOVERY
            </div>

            <h3>
              {remainingAfterProposal > 0
                ? `${remainingAfterProposal} people still need space`
                : "Current demand can be covered"}
            </h3>

            <p>
              After applying the current proposed
              placements.
            </p>
          </div>

          <div className="recovery-budget">
            <Wallet size={20} />

            <div>
              <small>Available budget</small>

              <strong>
                {formatMoney(state.budget)}
              </strong>
            </div>
          </div>
        </div>

        <div className="recovery-progress">
          <div>
            <span>
              {formatMoney(state.spent)} committed
            </span>

            <span>
              {formatMoney(state.initialBudget)} total
            </span>
          </div>

          <div className="recovery-bar">
            <div
              style={{
                width: `${
                  state.initialBudget > 0
                    ? Math.min(
                        100,
                        (state.spent /
                          state.initialBudget) *
                          100
                      )
                    : 0
                }%`,
              }}
            />
          </div>
        </div>

        <button
          className="recovery-calculate"
          disabled={disabled}
          onClick={calculateRecovery}
        >
          <RefreshCw
            size={18}
            className={
              planning
                ? "animate-spin"
                : ""
            }
          />

          {planning
            ? "Evaluating recovery plans..."
            : "Calculate emergency recovery"}

          <ArrowRight size={18} />
        </button>

        {error && (
          <p
            role="alert"
            className="crisis-error"
          >
            {error}
          </p>
        )}

        {recovery &&
          recovery.rev !== state.rev && (
            <p className="crisis-preview">
              The shift changed. Recalculate recovery
              options before approval.
            </p>
          )}

        {validRecovery &&
          !validRecovery.recommended && (
            <div className="recovery-empty">
              No additional feasible placements
              were found within the remaining
              activation budget.
            </div>
          )}

        {validRecovery?.recommended && (
          <>
            <div className="recovery-result-heading">
              <CheckCircle2 size={18} />

              {validRecovery.options.length} feasible
              recovery plans found
            </div>

            <div className="recovery-plans">
              {validRecovery.options
                .slice(
                  0,
                  showAll
                    ? validRecovery.options.length
                    : 3
                )
                .map((plan, index) => (
                  <article
                    key={plan.indices.join("-")}
                    className={
                      index === 0
                        ? "recovery-plan recommended"
                        : "recovery-plan"
                    }
                  >
                    <div className="plan-number">
                      {index === 0
                        ? "RECOMMENDED"
                        : `ALTERNATIVE ${index}`}
                    </div>

                    <div className="plan-impact">
                      +{plan.additionalPeople}
                    </div>

                    <p>
                      Additional people with
                      feasible placements
                    </p>

                    <div className="plan-facilities">
                      {plan.facilities.map(name => (
                        <div key={name}>
                          <Building2 size={15} />
                          <span>{name}</span>
                        </div>
                      ))}
                    </div>

                    <div className="plan-details">
                      <div>
                        <span>Activation cost</span>

                        <b>
                          {formatMoney(plan.cost)}
                        </b>
                      </div>

                      <div>
                        <span>Preparation</span>

                        <b>{plan.setup} min</b>
                      </div>

                      <div>
                        <span>New placements</span>

                        <b>{plan.total}</b>
                      </div>

                      <div>
                        <span>Still waiting</span>

                        <b>{plan.remaining}</b>
                      </div>

                      <div>
                        <span>Accessible families placed</span>

                        <b>
                          {plan.accessibleFamilies}
                        </b>
                      </div>

                      <div>
                        <span>Budget remaining</span>

                        <b>
                          {formatMoney(
                            state.budget - plan.cost
                          )}
                        </b>
                      </div>
                    </div>

                    <button
                      disabled={disabled}
                      onClick={() => approve(plan)}
                    >
                      Approve activation
                      <ArrowRight size={16} />
                    </button>
                  </article>
                ))}
            </div>

            {validRecovery.options.length > 3 && (
              <button
                className="crisis-text-button"
                onClick={() => setShowAll(!showAll)}
              >
                {showAll
                  ? "Show fewer plans"
                  : `View all ${validRecovery.options.length} recovery plans`}
              </button>
            )}

            <p className="recovery-note">
              Recommendations compare feasible
              facility combinations against the
              current plan. Approval activates the
              selected facilities. Reservations
              require separate confirmation.
            </p>
          </>
        )}
      </div>

      <div className="crisis-history">
        <button
          onClick={() =>
            setShowHistory(!showHistory)
          }
        >
          <History size={18} />

          Incident history

          <span>
            {state.history.length} recorded events
          </span>

          <span>
            {showHistory ? "−" : "+"}
          </span>
        </button>

        {showHistory && (
          <div className="history-list">
            {latestEvents.map((event, i) => (
              <div
                className="history-event"
                key={`${event.time}-${i}`}
              >
                <time>
                  {formatTime(event.time)}
                </time>

                <div>
                  <strong>
                    {event.event.replaceAll("_", " ")}
                  </strong>

                  <p>{event.message}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}