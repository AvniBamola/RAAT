import {
  Users,
  BedDouble,
  House,
  Accessibility,
  ArrowUpRight,
  ArrowRight,
  Snowflake,
  Sunrise,
  Moon,
  Activity,
  Map,
  Clock,
} from "lucide-react"

import {
  getStats,
  getZoneStats,
  formatTime,
  formatMoney,
  formatDuration,
} from "../../api"

import type { ShiftState } from "../../types"
import type { Page } from "./Sidebar"

interface Props {
  state: ShiftState
  navigate: (page: Page) => void
}

export default function Overview({
  state,
  navigate,
}: Props) {
  const stats = getStats(state)

  const morning = state.time >= 1770

  const zones = state.zones
    .map(zone => ({
      ...zone,
      ...getZoneStats(state, zone.id),
    }))
    .sort((a, b) => b.waiting - a.waiting)

  const highestDemand = Math.max(
    1,
    ...zones.map(z => z.waiting)
  )

  const events = [...state.history]
    .reverse()
    .slice(0, 4)

  const metrics = [
    {
      label: "People waiting",
      value: stats.waiting,
      icon: Users,
      color: "#FFBC63",
      page: "families",
      note: `${stats.waitingFamilies} families`,
    },
    {
      label: "Available beds",
      value: stats.availableBeds,
      icon: BedDouble,
      color: "#82D5FF",
      page: "shelters",
      note: `${stats.openShelters} facilities open`,
    },
    {
      label: "People with reservations",
      value: stats.sheltered,
      icon: House,
      color: "#64E4BB",
      page: "allocation",
      note: "Arrival verification pending",
    },
    {
      label: "Accessible requests",
      value: stats.accessibleWaiting,
      icon: Accessibility,
      color: "#C8B4FF",
      page: "families",
      note: "Families awaiting placement",
    },
  ] as const

  const actions: {
    title: string
    description: string
    page: Page
  }[] = []

  if (stats.heatingFailures > 0) {
    actions.push({
      title: "Heating failure reported",
      description:
        `${stats.heatingFailures} facilities require review.`,
      page: "crisis",
    })
  }

  if (stats.overdueFamilies > 0) {
    actions.push({
      title: "Departure review",
      description:
        `${stats.overdueFamilies} families have overdue departures.`,
      page: "returns",
    })
  }

  if (state.proposal.total > 0) {
    actions.push({
      title: "Review placement plan",
      description:
        `${state.proposal.total} additional people can receive reservations.`,
      page: "allocation",
    })
  }

  if (state.proposal.remaining > 0) {
    actions.push({
      title: "Evaluate emergency capacity",
      description:
        `${state.proposal.remaining} people remain after the current proposal.`,
      page: "emergency",
    })
  }

  if (stats.blanketNeeded > 0) {
    actions.push({
      title: "Review blanket assistance",
      description:
        `${stats.blanketNeeded} waiting families have no recorded blanket delivery.`,
      page: "assistance",
    })
  }

  const WeatherIcon = state.coldWave
    ? Snowflake
    : morning
    ? Sunrise
    : Moon

  return (
    <div className="rc-stack">
      <section
        className={`rc-night-banner ${
          state.coldWave
            ? "rc-cold-banner"
            : morning
            ? "rc-dawn-banner"
            : ""
        }`}
      >
        <svg
          className="rc-mountains"
          viewBox="0 0 800 220"
          preserveAspectRatio="xMaxYMax slice"
          aria-hidden="true"
        >
          <path
            d="M0 220L135 110L185 145L308 42L415 125L520 32L680 154L800 60V220Z"
            fill="#608BAC"
            opacity=".25"
          />

          <path
            d="M259 83L308 42L355 80L319 67L302 79L291 66Z
               M469 77L520 32L572 72L530 60L509 74L502 58Z"
            fill="#D5ECFF"
            opacity=".5"
          />

          <path
            d="M0 220L170 147L265 178L396 117L481 167L620 119L800 169V220Z"
            fill="#0A1C30"
            opacity=".7"
          />

          {Array.from({ length: 30 }, (_, i) => (
            <circle
              key={i}
              cx={(i * 137 + 31) % 800}
              cy={(i * 47 + 13) % 125}
              r={i % 5 === 0 ? 1.5 : 0.8}
              fill="#E9F4FF"
              opacity=".55"
            />
          ))}

          {Array.from({ length: 22 }, (_, i) => (
            <circle
              key={i}
              cx={100 + ((i * 59) % 680)}
              cy={170 + ((i * 23) % 32)}
              r="1.8"
              fill="#FFCB83"
              opacity=".7"
            />
          ))}
        </svg>

        <div className="rc-banner-content">
          <div className="rc-eyebrow">
            <WeatherIcon size={15} />
            {state.coldWave
              ? "Cold wave simulation"
              : morning
              ? "Morning response"
              : "Winter night shift"}
          </div>

          <h2>
            {stats.waiting === 0
              ? "No families awaiting placement."
              : `${stats.waiting} ${
                  stats.waiting === 1
                    ? "person is"
                    : "people are"
                } waiting for shelter.`}
          </h2>

          <p>
            {state.zones.length} hospitals ·{" "}
            {state.sites.filter(s => !s.emergency).length}
            {" "}regular shelters ·{" "}
            {state.sites.filter(s => s.emergency).length}
            {" "}emergency facilities
          </p>

          <button
            className="rc-primary"
            onClick={() => navigate("map")}
          >
            <Map size={17} />
            Explore city map
            <ArrowRight size={16} />
          </button>
        </div>

        <div className="rc-banner-weather">
          <WeatherIcon size={29} />

          <strong>{state.temperature}°C</strong>

          <span>{formatTime(state.time)}</span>

          <small>Simulated conditions</small>
        </div>
      </section>

      <div className="rc-metrics">
        {metrics.map(metric => {
          const Icon = metric.icon

          return (
            <button
              key={metric.label}
              className="rc-metric"
              onClick={() => navigate(metric.page)}
            >
              <div className="rc-between">
                <Icon
                  size={21}
                  color={metric.color}
                />

                <ArrowUpRight
                  size={16}
                  color="#8296A9"
                />
              </div>

              <strong>{metric.value}</strong>

              <span>{metric.label}</span>

              <small>{metric.note}</small>
            </button>
          )
        })}
      </div>

      <div className="rc-columns">
        <section className="rc-panel">
          <div className="rc-between">
            <h2>Hospital demand</h2>

            <button
              className="rc-link"
              onClick={() => navigate("hospitals")}
            >
              View network →
            </button>
          </div>

          <p className="rc-muted">
            People currently awaiting placement
          </p>

          <div className="rc-demand-list">
            {zones.map(zone => (
              <div key={zone.id}>
                <div className="rc-between">
                  <div>
                    <strong>{zone.hospital}</strong>

                    <small>{zone.name}</small>
                  </div>

                  <strong className="rc-amber">
                    {zone.waiting}
                  </strong>
                </div>

                <div className="rc-progress">
                  <div
                    style={{
                      width:
                        `${(zone.waiting / highestDemand) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rc-panel">
          <div className="rc-between">
            <h2>Needs attention</h2>

            <Activity
              size={19}
              color="#FFBC63"
            />
          </div>

          <p className="rc-muted">
            Recommended coordinator actions
          </p>

          <div className="rc-actions-list">
            {actions.length === 0 && (
              <p className="rc-empty">
                No outstanding actions from the current rules.
              </p>
            )}

            {actions.map(action => (
              <button
                key={action.title}
                onClick={() => navigate(action.page)}
              >
                <div>
                  <strong>{action.title}</strong>

                  <small>{action.description}</small>
                </div>

                <ArrowRight size={17} />
              </button>
            ))}
          </div>
        </section>
      </div>

      <div className="rc-columns">
        <section className="rc-panel">
          <div className="rc-between">
            <h2>Recent incidents</h2>

            <button
              className="rc-link"
              onClick={() => navigate("history")}
            >
              All incidents →
            </button>
          </div>

          {events.length === 0 && (
            <p className="rc-empty">
              No incidents recorded yet.
            </p>
          )}

          {events.map((event, i) => (
            <div
              key={`${event.time}-${i}`}
              className="rc-event"
            >
              <time>{formatTime(event.time)}</time>

              <div>
                <strong>
                  {event.event.replaceAll("_", " ")}
                </strong>

                <small>{event.message}</small>
              </div>
            </div>
          ))}
        </section>

        <section className="rc-panel">
          <h2>Night shift resources</h2>

          <div className="rc-resource-row">
            <span>Blankets remaining</span>
            <strong>{state.inventory.blankets}</strong>
          </div>

          <div className="rc-resource-row">
            <span>Warm drinks remaining</span>
            <strong>{state.inventory.drinks}</strong>
          </div>

          <div className="rc-resource-row">
            <span>Emergency budget</span>
            <strong>{formatMoney(state.budget)}</strong>
          </div>

          <div className="rc-resource-row">
            <span>
              <Clock size={15} />
              Longest current wait
            </span>

            <strong>
              {formatDuration(stats.longestWait)}
            </strong>
          </div>

          <button
            className="rc-link"
            onClick={() => navigate("inventory")}
          >
            View inventory →
          </button>
        </section>
      </div>
    </div>
  )
}