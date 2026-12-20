import {
  ArrowUpRight,
  Building2,
  HandHeart,
  Hospital,
  House,
  LogOut,
  Moon,
  ShieldCheck,
  Snowflake,
  Users,
  Radio,
} from "lucide-react"

import {
  motion,
  useReducedMotion,
} from "framer-motion"

import type { ShiftState } from "../types"

import {
  formatTime,
  getStats,
} from "../api"

import "./portal-hub.css"

export type Portal =
  | "family"
  | "hospital"
  | "shelter"
  | "volunteer"
  | "command"

interface Props {
  state: ShiftState
  onSelect: (portal: Portal) => void
  logout: () => void
}

export default function PortalHub({
  state,
  onSelect,
  logout,
}: Props) {
  const stats = getStats(state)
  const reducedMotion = useReducedMotion()

  const portals = [
    {
      id: "family" as const,
      title: "Family assistance",
      hindi: "परिवार सहायता",
      description:
        "Request a warm place to stay and get help for your family.",
      action: "Find warmth",
      icon: Users,
      theme: "amber",
      number: "01",
    },
    {
      id: "hospital" as const,
      title: "Hospital desk",
      hindi: "अस्पताल सहायता केंद्र",
      description:
        "Coordinate attendants, appointments and morning returns.",
      action: "Open hospital desk",
      icon: Hospital,
      theme: "blue",
      number: "02",
    },
    {
      id: "shelter" as const,
      title: "Shelter manager",
      hindi: "आश्रय प्रबंधन",
      description:
        "Manage incoming families, available beds and winter resources.",
      action: "Manage shelter",
      icon: House,
      theme: "green",
      number: "03",
    },
    {
      id: "volunteer" as const,
      title: "Volunteer",
      hindi: "स्वयंसेवक",
      description:
        "Assist waiting families, verify tickets and coordinate escorts.",
      action: "Start volunteering",
      icon: HandHeart,
      theme: "rose",
      number: "04",
    },
  ]

  return (
    <div className="portal-page">
      <div
        className="portal-atmosphere"
        aria-hidden="true"
      />

      <header className="portal-header">
        <div className="portal-logo">
          <Moon
            size={29}
            fill="#FFBC63"
            stroke="#FFBC63"
          />

          <span>RAAT</span>
        </div>

        <div className="portal-header-right">
          <div className="portal-connected">
            <span />
            Shift v{state.rev}
          </div>

          <button
            onClick={logout}
            aria-label="Leave demonstration"
            className="portal-logout"
          >
            <LogOut size={19} />
          </button>
        </div>
      </header>

      <main className="portal-main">
        <motion.div
          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 20 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="portal-intro"
        >
          <div>
            <div className="portal-eyebrow">
              <span />
              DEHRADUN · WINTER RESPONSE
            </div>

            <h1>
              One city.
              <br />
              <em>Many hands.</em>
            </h1>

            <p>
              Every family deserves a warmer night.
              Choose how you would like to participate
              in tonight's response.
            </p>
          </div>

          <div className="portal-night">
            <div className="portal-clock-icon">
              {state.coldWave ? (
                <Snowflake size={28} />
              ) : (
                <Moon size={28} />
              )}
            </div>

            <div>
              <strong>
                {formatTime(state.time)}
              </strong>

              <span>
                {state.temperature}°C ·{" "}
                {state.coldWave
                  ? "Cold wave"
                  : "Winter simulation"}
              </span>
            </div>
          </div>
        </motion.div>

        <div className="portal-section-label">
          <span>CHOOSE YOUR PORTAL</span>
          <div />
        </div>

        <div className="portal-grid">
          {portals.map((portal, index) => {
            const Icon = portal.icon

            return (
              <motion.button
                key={portal.id}
                initial={
                  reducedMotion
                    ? false
                    : { opacity: 0, y: 24 }
                }
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                transition={{
                  duration: 0.4,
                  delay: reducedMotion
                    ? 0
                    : index * 0.08,
                }}
                onClick={() =>
                  onSelect(portal.id)
                }
                className={
                  `portal-card portal-${portal.theme}`
                }
              >
                <div className="portal-card-top">
                  <div className="portal-icon">
                    <Icon size={27} />
                  </div>

                  <span>{portal.number}</span>
                </div>

                <div className="portal-card-copy">
                  <h2>{portal.title}</h2>

                  <div
                    className="portal-hindi"
                    lang="hi"
                  >
                    {portal.hindi}
                  </div>

                  <p>{portal.description}</p>
                </div>

                <div className="portal-action">
                  {portal.action}
                  <ArrowUpRight size={19} />
                </div>
              </motion.button>
            )
          })}
        </div>

        <motion.button
          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 20 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.5,
            delay: reducedMotion ? 0 : 0.35,
          }}
          className="portal-command"
          onClick={() => onSelect("command")}
        >
          <div className="portal-command-content">
            <div className="portal-command-icon">
              <Radio size={28} />
            </div>

            <div>
              <div className="portal-command-label">
                CITY-WIDE OPERATIONS
              </div>

              <h2>City Command Centre</h2>

              <p>
                Coordinate shelters, emergency
                response and resources across
                Dehradun.
              </p>
            </div>
          </div>

          <div className="portal-command-stats">
            <div>
              <Hospital size={19} />
              <strong>{state.zones.length}</strong>
              <span>Hospitals</span>
            </div>

            <div>
              <Building2 size={19} />
              <strong>{state.sites.length}</strong>
              <span>Facilities</span>
            </div>

            <div>
              <Users size={19} />
              <strong>{stats.waiting}</strong>
              <span>Waiting</span>
            </div>
          </div>

          <div className="portal-command-arrow">
            <ArrowUpRight size={25} />
          </div>
        </motion.button>

        <footer className="portal-footer">
          <div>
            <ShieldCheck size={16} />

            Fictional demonstration · Shared
            simulation data
          </div>

          <span>
            RAAT · A Warmer Wait
          </span>
        </footer>
      </main>
    </div>
  )
}