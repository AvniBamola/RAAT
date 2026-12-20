import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import {
  Moon,
  Sun,
  Sunrise,
  Sunset,
  Snowflake,
  Wind,
  Thermometer,
  MapPin,
  Play,
  Pause,
  RotateCcw,
  AlertTriangle,
  ShieldCheck,
  Clock,
  Activity,
  ArrowRight,
  Radio,
  Building2,
} from "lucide-react"

import type { ShiftState } from "../types"
import { getStats, getLeaveTime, formatTime } from "../api"
import "./command.css"

interface Props {
  state: ShiftState
  openVolunteer: () => void
  openReturns: () => void
  openFamilies: () => void
}

const timeline = [
  { label: "6 PM", value: 1080 },
  { label: "9 PM", value: 1260 },
  { label: "12 AM", value: 1440 },
  { label: "3 AM", value: 1620 },
  { label: "6 AM", value: 1800 },
  { label: "8 AM", value: 1920 },
]

function getWeather(time: number, cold: boolean) {
  if (cold) {
    return {
      temperature: 2,
      feels: -1,
      wind: 18,
      condition: "Cold wave",
      phase: "Cold wave response",
      icon: Snowflake,
      theme: "cold",
    }
  }

  if (time < 1200) {
    return {
      temperature: 10,
      feels: 8,
      wind: 6,
      condition: "Evening haze",
      phase: "Evening preparation",
      icon: Sunset,
      theme: "evening",
    }
  }

  if (time < 1380) {
    return {
      temperature: 7,
      feels: 5,
      wind: 8,
      condition: "Light mist",
      phase: "Night registration",
      icon: Moon,
      theme: "night",
    }
  }

  if (time < 1560) {
    return {
      temperature: 4,
      feels: 1,
      wind: 11,
      condition: "Cold and foggy",
      phase: "Overnight coordination",
      icon: Moon,
      theme: "midnight",
    }
  }

  if (time < 1740) {
    return {
      temperature: 3,
      feels: 0,
      wind: 13,
      condition: "Dense fog",
      phase: "Winter assistance",
      icon: Snowflake,
      theme: "late",
    }
  }

  if (time < 1860) {
    return {
      temperature: 5,
      feels: 3,
      wind: 7,
      condition: "Morning mist",
      phase: "Morning preparations",
      icon: Sunrise,
      theme: "dawn",
    }
  }

  return {
    temperature: 8,
    feels: 6,
    wind: 5,
    condition: "Clearing skies",
    phase: "Hospital returns",
    icon: Sun,
    theme: "morning",
  }
}

function clock(time: number) {
  const hour = Math.floor(time / 60) % 24
  const minute = time % 60

  return `${hour % 12 || 12}:${String(minute).padStart(
    2,
    "0"
  )} ${hour >= 12 ? "PM" : "AM"}`
}

export default function WinterCommand({
  state,
  openVolunteer,
  openReturns,
  openFamilies,
}: Props) {
  const [time, setTime] = useState(1427)
  const [playing, setPlaying] = useState(false)
  const [cold, setCold] = useState(false)
  const [incident, setIncident] = useState<number | null>(null)

  const weather = getWeather(time, cold)
  const WeatherIcon = weather.icon

  const stats = getStats(state)

  useEffect(() => {
    if (!playing) return

    const timer = setInterval(() => {
      setTime(current => Math.min(current + 5, 1920))
    }, 500)

    return () => clearInterval(timer)
  }, [playing])

  useEffect(() => {
    if (time >= 1920) {
      setPlaying(false)
    }
  }, [time])

  const waiting = state.requests.filter(
    family => !family.back && family.bed === null
  )

  const unassisted = waiting.filter(
    family => !family.helped
  )

  const peopleNeedingHelp = unassisted.reduce(
    (sum, family) => sum + family.size,
    0
  )

  const accessibleWaiting = waiting.filter(
    family => family.access
  )

  const remaining = Math.max(
    0,
    stats.waiting - state.proposal.total
  )

  const returns = state.requests
    .filter(family => family.bed !== null && !family.back)
    .map(family => ({
      id: family.id,
      leave: getLeaveTime(family, state.sites),
    }))
    .filter(
      (family): family is { id: string; leave: number } =>
        family.leave !== null
    )
    .sort((a, b) => a.leave - b.leave)

  const due = returns.filter(
    family => family.leave + 1440 <= time
  )

  const upcoming = returns.filter(
    family =>
      family.leave + 1440 > time &&
      family.leave + 1440 <= time + 30
  )

  const selectedSite =
    incident === null ? null : state.sites[incident]

  const displaced =
    incident === null || !selectedSite?.open
      ? []
      : state.requests.filter(
          family => !family.back && family.bed === incident
        )

  const displacedPeople = displaced.reduce(
    (sum, family) => sum + family.size,
    0
  )

  const remainingBeds = state.sites.reduce(
    (sum, site, index) => {
      if (!site.open || index === incident) return sum
      return sum + state.free[index]
    },
    0
  )

  const shortage = Math.max(
    0,
    stats.waiting + displacedPeople - remainingBeds
  )

  function resetSimulation() {
    setPlaying(false)
    setCold(false)
    setTime(1427)
    setIncident(null)
  }

  function jump(value: number) {
    setPlaying(false)
    setTime(value)
    setCold(false)
  }

  return (
    <div className="winter-command">

      <div className="command-heading">
        <div>
          <div className="command-kicker">
            <span className="command-live-dot" />
            WINTER OPERATIONS
          </div>

          <h1>Tonight in Dehradun</h1>

          <p>
            Coordinate shelter, warmth and the journey back.
          </p>
        </div>

        <div className="command-simulation-label">
          <Radio size={15} />
          Scenario simulator
        </div>
      </div>

      <section
        className={`command-weather command-${weather.theme}`}
      >
        <div className="command-sky" aria-hidden="true">

          {Array.from({ length: 65 }, (_, i) => (
            <span
              key={i}
              className="command-star"
              style={{
                left: `${(i * 137.5) % 100}%`,
                top: `${(i * 29.6) % 65}%`,
                animationDelay: `${i % 6}s`,
              }}
            />
          ))}

          <div className="command-orb">
            <WeatherIcon size={62} strokeWidth={1.1} />
          </div>

          <svg
            viewBox="0 0 1200 300"
            preserveAspectRatio="none"
            className="command-mountains"
          >
            <path
              d="M0 230 L130 130 L230 180 L350 65
              L470 155 L600 35 L720 145 L820 75
              L910 150 L1050 30 L1200 140 V300 H0Z"
              fill="#8BA8CE"
              opacity=".22"
            />

            <path
              d="M510 111 L600 35 L678 107
              L619 80 L594 91 L574 65Z"
              fill="#D9E8FA"
              opacity=".38"
            />

            <path
              d="M972 97 L1050 30 L1130 89
              L1070 70 L1046 79 L1030 58Z"
              fill="#D9E8FA"
              opacity=".4"
            />

            <path
              d="M0 250 L190 160 L315 225 L450 125
              L590 210 L780 110 L930 210 L1080 120
              L1200 200 V300 H0Z"
              fill="#183349"
              opacity=".85"
            />

            <path
              d="M0 260 Q200 190 420 240
              T850 215 T1200 230 V300 H0Z"
              fill="#102738"
            />

            {Array.from({ length: 85 }, (_, i) => (
              <rect
                key={i}
                x={(i * 137.3) % 1200}
                y={235 + (i * 17.3) % 55}
                width={i % 3 === 0 ? 4 : 2}
                height="2"
                fill="#FFD28C"
                opacity=".65"
              />
            ))}
          </svg>

          <div className="command-mist" />

          {cold && (
            <div className="command-snow">
              {Array.from({ length: 50 }, (_, i) => (
                <span
                  key={i}
                  style={{
                    left: `${(i * 37.3) % 100}%`,
                    animationDelay: `${-(i * 0.7)}s`,
                    animationDuration: `${5 + i % 7}s`,
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <div className="command-weather-content">

          <div className="command-location">
            <MapPin size={16} />
            Dehradun · Simulated hospital campus
          </div>

          <div className="command-time">
            {clock(time)}
          </div>

          <div className="command-date">
            {time < 1440 ? "24 December" : "25 December"}
            {" · "}
            {weather.phase}
          </div>

          <div className="command-temperature">
            <span>{weather.temperature}°C</span>
            <span>{weather.condition}</span>
          </div>

          <div className="command-weather-details">
            <span>
              <Thermometer size={17} />
              Feels like {weather.feels}°C
            </span>

            <span>
              <Wind size={17} />
              {weather.wind} km/h
            </span>
          </div>

          <div className="command-weather-disclaimer">
            Simulated weather · Local scenario controls
          </div>
        </div>
      </section>

      <section className="command-timeline">

        <div className="command-timeline-heading">
          <div>
            <h2>
              <Clock size={19} />
              Through the night
            </h2>

            <p>
              Explore how the shift changes from dusk to dawn.
            </p>
          </div>

          <div className="command-controls">
            <button
              onClick={() => {
                if (time >= 1920) setTime(1080)
                setPlaying(!playing)
              }}
            >
              {playing ? (
                <Pause size={16} />
              ) : (
                <Play size={16} />
              )}

              {playing ? "Pause" : "Play night"}
            </button>

            <button
              onClick={() => jump(Math.min(time + 30, 1920))}
              disabled={time >= 1920}
            >
              +30 min
            </button>

            <button
              onClick={resetSimulation}
              aria-label="Reset simulation controls"
              title="Reset simulation controls"
            >
              <RotateCcw size={17} />
            </button>
          </div>
        </div>

        <input
          type="range"
          min={1080}
          max={1920}
          value={time}
          step={1}
          aria-label="Simulated time"
          aria-valuetext={clock(time)}
          onChange={event => jump(Number(event.target.value))}
          className="command-slider"
        />

        <div className="command-time-labels">
          {timeline.map(point => (
            <button
              key={point.value}
              onClick={() => jump(point.value)}
              className={
                Math.abs(time - point.value) < 30
                  ? "command-time-selected"
                  : ""
              }
            >
              {point.label}
            </button>
          ))}
        </div>

        <div className="command-event-buttons">
          <button
            className={cold ? "command-cold-active" : ""}
            onClick={() => {
              setPlaying(false)
              if (!cold) setTime(1620)
              setCold(!cold)
            }}
          >
            <Snowflake size={18} />
            {cold ? "End cold wave" : "Simulate cold wave"}
          </button>

          <button onClick={() => jump(1830)}>
            <Sunrise size={18} />
            Jump to sunrise
          </button>

          <button onClick={() => jump(1920)}>
            <Sun size={18} />
            Morning returns
          </button>
        </div>
      </section>

      {cold && (
        <motion.section
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="command-alert"
        >
          <div className="command-alert-heading">
            <Snowflake size={25} />

            <div>
              <h2>Cold wave response activated</h2>

              <p>
                Simulated temperature has fallen to 2°C.
                Review all outstanding winter assistance requests.
              </p>
            </div>
          </div>

          <div className="command-alert-grid">
            <div>
              <strong>{stats.waiting}</strong>
              <span>People awaiting shelter</span>
            </div>

            <div>
              <strong>{peopleNeedingHelp}</strong>
              <span>Awaiting blanket confirmation</span>
            </div>

            <div>
              <strong>{accessibleWaiting.length}</strong>
              <span>Accessible family requests</span>
            </div>

            <div>
              <strong>{remaining}</strong>
              <span>Unplaced after current proposal</span>
            </div>
          </div>

          {unassisted.length > 0 && (
            <div className="command-family-tags">
              {unassisted.map(family => (
                <span key={family.id}>
                  {family.id} · {family.size}
                  {family.size === 1 ? " guest" : " guests"}
                </span>
              ))}
            </div>
          )}

          {unassisted.length > 0 ? (
            <button
              onClick={openVolunteer}
              className="command-action"
            >
              Review volunteer assistance
              <ArrowRight size={17} />
            </button>
          ) : (
            <p className="command-clear">
              All currently waiting families have recorded
              blanket assistance or no families are waiting.
            </p>
          )}
        </motion.section>
      )}

      <section className="command-intelligence">
        <div className="command-section-title">
          <Activity size={21} />
          <h2>Recommended actions</h2>
        </div>

        <div className="command-recommendations">

          {state.proposal.total > 0 && (
            <div className="command-recommendation success">
              <ShieldCheck size={22} />

              <div>
                <h3>
                  {state.proposal.total} people can be sheltered
                </h3>

                <p>
                  Review the proposed placements below.
                  Existing reservations remain protected.
                </p>
              </div>
            </div>
          )}

          {remaining > 0 && (
            <div className="command-recommendation warning">
              <AlertTriangle size={22} />

              <div>
                <h3>
                  {remaining}
                  {remaining === 1 ? " person remains" : " people remain"}
                  {" "}without a proposed bed
                </h3>

                <p>
                  Review additional heated capacity and
                  winter assistance requirements.
                </p>

                <button onClick={openFamilies}>
                  View families <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {accessibleWaiting.length > 0 && (
            <div className="command-recommendation info">
              <Building2 size={22} />

              <div>
                <h3>Accessible accommodation required</h3>

                <p>
                  {accessibleWaiting.map(f => f.id).join(", ")}
                  {" "}require wheelchair-accessible accommodation.
                </p>
              </div>
            </div>
          )}

          {due.length > 0 && (
            <div className="command-recommendation warning">
              <Clock size={22} />

              <div>
                <h3>
                  {due.length} departure times reached
                </h3>

                <p>
                  {due.map(family => family.id).join(", ")}
                  {" "}need a return status check.
                </p>

                <button onClick={openReturns}>
                  Review returns <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {upcoming.length > 0 && (
            <div className="command-recommendation info">
              <Sunrise size={22} />

              <div>
                <h3>Upcoming departures</h3>

                {upcoming.map(family => (
                  <p key={family.id}>
                    {family.id} · Leave by {formatTime(family.leave)}
                  </p>
                ))}

                <button onClick={openReturns}>
                  View schedule <ArrowRight size={15} />
                </button>
              </div>
            </div>
          )}

          {stats.waiting === 0 &&
            due.length === 0 &&
            upcoming.length === 0 && (
              <div className="command-recommendation success">
                <ShieldCheck size={22} />

                <div>
                  <h3>No outstanding shelter requests</h3>
                  <p>
                    Continue monitoring the shift and
                    upcoming hospital returns.
                  </p>
                </div>
              </div>
            )}
        </div>
      </section>

      <section className="command-incident">
        <div className="command-section-title">
          <AlertTriangle size={21} />
          <h2>What if a shelter loses heating?</h2>
        </div>

        <p className="command-incident-description">
          Select an open shelter to preview the consequences
          of a heating failure before making any changes.
        </p>

        <div className="command-incident-sites">
          {state.sites.map((site, index) => (
            <button
              key={site.name}
              disabled={!site.open}
              onClick={() =>
                setIncident(incident === index ? null : index)
              }
              className={
                incident === index
                  ? "command-site-selected"
                  : ""
              }
            >
              <Building2 size={17} />
              {site.name}
              {!site.open && " · Closed"}
            </button>
          ))}
        </div>

        {selectedSite?.open && (
          <motion.div
            key={incident}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="command-impact"
          >
            <div className="command-impact-header">
              <span>HEATING FAILURE PREVIEW</span>

              <button onClick={() => setIncident(null)}>
                Clear preview
              </button>
            </div>

            <h3>{selectedSite.name} becomes unavailable</h3>

            <div className="command-impact-grid">
              <div>
                <strong>{displacedPeople}</strong>
                <span>Guests displaced</span>
              </div>

              <div>
                <strong>{stats.waiting + displacedPeople}</strong>
                <span>People requiring placement</span>
              </div>

              <div>
                <strong>{remainingBeds}</strong>
                <span>Other free beds</span>
              </div>

              <div>
                <strong>{shortage}</strong>
                <span>Minimum additional beds needed</span>
              </div>
            </div>

            {displaced.length > 0 && (
              <p>
                Affected families ·{" "}
                {displaced.map(family => family.id).join(", ")}
              </p>
            )}

            <p className="command-impact-note">
              Capacity estimate only. Family size and accessibility
              may increase the actual requirement.
              No reservations have been changed.
            </p>
          </motion.div>
        )}
      </section>
    </div>
  )
}