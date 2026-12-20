import { useState } from "react"
import {
  ArrowUpRight,
  BedDouble,
  Building2,
  HandHeart,
  Hospital,
  House,
  LogOut,
  Moon,
  RadioTower,
  Snowflake,
  Sun,
  Users,
} from "lucide-react"

import type { ShiftState } from "../types"
import { formatTime, getStats } from "../api"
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

const portals = [
  {
    id: "family",
    title: "Family assistance",
    hindi: "परिवार सहायता",
    description:
      "Register your family and request a warm place to stay.",
    icon: Users,
    x: 32,
    y: 81,
    color: "#ffd18b",
  },
  {
    id: "hospital",
    title: "Hospital desk",
    hindi: "अस्पताल सहायता केंद्र",
    description:
      "Coordinate families, appointments and hospital returns.",
    icon: Hospital,
    x: 16,
    y: 49,
    color: "#a3d8ff",
  },
  {
    id: "command",
    title: "City Command",
    hindi: "शहर नियंत्रण केंद्र",
    description:
      "Coordinate shelters, resources and emergency response across the city.",
    icon: RadioTower,
    x: 50,
    y: 35,
    color: "#ffcb78",
  },
  {
    id: "shelter",
    title: "Shelter manager",
    hindi: "आश्रय प्रबंधन",
    description:
      "Manage reservations, incoming families and facility availability.",
    icon: House,
    x: 84,
    y: 49,
    color: "#94e7cc",
  },
  {
    id: "volunteer",
    title: "Volunteer",
    hindi: "स्वयंसेवक",
    description:
      "Verify tickets and assist families waiting outside.",
    icon: HandHeart,
    x: 68,
    y: 81,
    color: "#ffb9c9",
  },
] as const

function Pine({
  x,
  y,
  scale = 1,
}: {
  x: number
  y: number
  scale?: number
}) {
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`}>
      <rect x="-3" y="-10" width="6" height="12" fill="#152b39" />

      <path
        d="M0 -75 L-18 -39 L-10 -42 L-27 -15 L-15 -20 L-31 -3 L31 -3 L15 -20 L27 -15 L10 -42 L18 -39 Z"
        fill="#102c3e"
      />

      <path
        d="M0 -75 L-13 -48 L0 -56 L12 -49 Z
           M-9 -40 L-22 -21 L-4 -30 L9 -26 Z"
        fill="#a6c8dc"
        opacity=".6"
      />
    </g>
  )
}

function Lamp({
  x,
  y,
}: {
  x: number
  y: number
}) {
  return (
    <g transform={`translate(${x},${y})`}>
      <ellipse
        cx="0"
        cy="0"
        rx="54"
        ry="12"
        fill="#ffc875"
        opacity=".09"
      />

      <path
        d="M-6 -65 L-42 0 L42 0 L6 -65 Z"
        fill="url(#raat-lamp)"
      />

      <path
        d="M0 0 V-70"
        stroke="#30495a"
        strokeWidth="4"
      />

      <path
        d="M-9 -69 L0 -78 L9 -69 Z"
        fill="#40556b"
      />

      <rect
        x="-6"
        y="-69"
        width="12"
        height="12"
        rx="3"
        fill="#ffe0a2"
        className="rh-light"
      />

      <circle
        cy="-63"
        r="34"
        fill="url(#raat-glow)"
      />
    </g>
  )
}

function WinterTown({
  morning,
}: {
  morning: boolean
}) {
  return (
    <svg
      className="rh-landscape"
      viewBox="0 0 1200 600"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="raat-sky" x2="0" y2="1">
          <stop
            offset="0%"
            stopColor={morning ? "#415f83" : "#071727"}
          />
          <stop
            offset="65%"
            stopColor={morning ? "#df9978" : "#25465f"}
          />
          <stop
            offset="100%"
            stopColor={morning ? "#f8cc9e" : "#385872"}
          />
        </linearGradient>

        <linearGradient id="raat-ground" x2="0" y2="1">
          <stop offset="0%" stopColor="#254359" />
          <stop offset="100%" stopColor="#0b2132" />
        </linearGradient>

        <radialGradient id="raat-glow">
          <stop offset="0%" stopColor="#ffd68a" stopOpacity=".7" />
          <stop offset="100%" stopColor="#ffd68a" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="raat-moon">
          <stop offset="0%" stopColor="#d6eaff" stopOpacity=".32" />
          <stop offset="100%" stopColor="#d6eaff" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="raat-lamp" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffd187" stopOpacity=".28" />
          <stop offset="100%" stopColor="#ffd187" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="raat-road" x2="0" y2="1">
          <stop offset="0%" stopColor="#344d60" />
          <stop offset="100%" stopColor="#233b4e" />
        </linearGradient>
      </defs>

      <rect width="1200" height="600" fill="url(#raat-sky)" />

      {!morning &&
        Array.from({ length: 105 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 137 + 37) % 1200}
            cy={(i * 73 + 11) % 190}
            r={i % 5 === 0 ? 1.5 : 0.8}
            fill="#e2f2ff"
            opacity={0.25 + (i % 6) * 0.1}
          />
        ))}

      <circle
        cx="1010"
        cy="77"
        r="112"
        fill="url(#raat-moon)"
      />

      {morning ? (
        <circle cx="1010" cy="77" r="33" fill="#ffe0a7" />
      ) : (
        <path
          d="M1024 44
             A35 35 0 1 0 1040 103
             A38 38 0 0 1 1024 44"
          fill="#fff0c4"
        />
      )}

      <path
        d="M0 190 L115 91 L205 165 L320 54
           L410 145 L495 95 L640 176 L750 65
           L850 164 L931 108 L1035 174 L1140 83
           L1200 125 V300 H0 Z"
        fill="#45647c"
      />

      <path
        d="M73 128 L115 91 L160 128 L124 117 L111 128 L99 117 Z
           M254 118 L320 54 L383 118 L344 96 L328 108 L312 89 L290 118 Z
           M690 126 L750 65 L801 115 L765 102 L749 110 L735 94 Z
           M1095 126 L1140 83 L1185 117 L1151 110 L1136 113 L1125 103 Z"
        fill="#bfd4e4"
        opacity=".78"
      />

      <path
        d="M0 170 L120 130 L238 207 L375 130
           L495 195 L637 104 L785 199 L944 141
           L1050 195 L1200 135 V320 H0 Z"
        fill="#29485f"
      />

      <path
        d="M0 214 Q160 158 300 218
           T600 204 T900 205 T1200 202
           V340 H0 Z"
        fill="#17384e"
      />

      {Array.from({ length: 65 }, (_, i) => {
        const x = (i * 109) % 1200
        const y = 176 + ((i * 43) % 60)

        return (
          <rect
            key={i}
            x={x}
            y={y}
            width={i % 3 === 0 ? 4 : 2.5}
            height="2"
            rx="1"
            fill="#ffd188"
            opacity=".65"
          />
        )
      })}

      <path
        d="M0 238 Q225 185 390 231
           Q620 263 801 222
           Q1000 187 1200 238
           V600 H0 Z"
        fill="url(#raat-ground)"
      />

      <g
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M600 212 V298
             Q600 340 540 350
             L215 290
             M600 319 L1003 294
             M540 350 Q461 370 387 482
             M600 319 Q710 340 813 482
             M387 482 Q590 415 813 482
             M600 445 L600 630"
          stroke="#7092a5"
          strokeWidth="29"
          opacity=".25"
        />

        <path
          d="M600 212 V298
             Q600 340 540 350
             L215 290
             M600 319 L1003 294
             M540 350 Q461 370 387 482
             M600 319 Q710 340 813 482
             M387 482 Q590 415 813 482
             M600 445 L600 630"
          stroke="url(#raat-road)"
          strokeWidth="23"
        />

        <path
          d="M600 220 V319
             M221 290 L540 350
             M600 319 L1003 294
             M540 350 Q461 370 387 482
             M600 319 Q710 340 813 482
             M387 482 Q590 415 813 482"
          stroke="#a1bfce"
          strokeWidth="1.5"
          strokeDasharray="6 12"
          opacity=".42"
        />
      </g>

      {[
        [30, 285, 1.2],
        [73, 265, 0.8],
        [330, 260, 0.9],
        [365, 244, 0.7],
        [458, 253, 1.1],
        [755, 250, 1],
        [803, 248, 0.75],
        [1120, 260, 1],
        [1170, 272, 1.3],
        [45, 482, 1.7],
        [115, 445, 1.15],
        [160, 515, 1.6],
        [1050, 500, 1.5],
        [1106, 451, 1.2],
        [1175, 503, 1.8],
        [85, 580, 1.25],
        [1129, 590, 1.25],
      ].map(([x, y, scale], i) => (
        <Pine key={i} x={x} y={y} scale={scale} />
      ))}

      <Lamp x={287} y={357} />
      <Lamp x={913} y={357} />
      <Lamp x={490} y={439} />
      <Lamp x={710} y={437} />
      <Lamp x={563} y={550} />
      <Lamp x={637} y={550} />

      <g opacity=".8">
        <path
          d="M95 390 Q185 425 277 390"
          stroke="#7b8e98"
          fill="none"
        />

        {Array.from({ length: 14 }, (_, i) => {
          const t = i / 13

          return (
            <circle
              key={i}
              cx={95 + t * 182}
              cy={390 + 70 * t * (1 - t)}
              r="2.5"
              fill={i % 3 === 0 ? "#9be1cd" : "#ffd18a"}
              className="rh-light"
            />
          )
        })}
      </g>

      <path
        d="M0 558 Q145 520 300 570
           Q465 606 600 575
           Q850 540 1200 566 V600 H0 Z"
        fill="#0a1c2c"
        opacity=".82"
      />
    </svg>
  )
}

function Person({
  x,
  y,
  coat,
  scale = 1,
}: {
  x: number
  y: number
  coat: string
  scale?: number
}) {
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`}>
      <path
        d="M-7 -17 L-9 0 M7 -17 L9 0"
        stroke="#162c3d"
        strokeWidth="7"
        strokeLinecap="round"
      />

      <path
        d="M-10 -49 Q0 -55 10 -49 L17 -15
           Q0 -10 -17 -15 Z"
        fill={coat}
      />

      <path
        d="M-10 -44 L-18 -27 M10 -44 L18 -27"
        stroke={coat}
        strokeWidth="7"
        strokeLinecap="round"
      />

      <circle cy="-59" r="10" fill="#b98060" />

      <path
        d="M-11 -58 Q-12 -73 0 -73
           Q12 -73 11 -58 Z"
        fill={coat}
      />

      <rect
        x="-12"
        y="-60"
        width="24"
        height="5"
        rx="2"
        fill="#c2d8e3"
      />

      <path
        d="M-10 -49 Q2 -42 11 -49"
        stroke="#f5d8ad"
        strokeWidth="4"
        fill="none"
      />
    </g>
  )
}

function Building({ id }: { id: Portal }) {
  return (
    <svg
      viewBox="0 0 210 145"
      className="rh-building"
      aria-hidden="true"
    >
      <ellipse
        cx="105"
        cy="132"
        rx="87"
        ry="10"
        fill="#061625"
        opacity=".45"
      />

      {id === "hospital" && (
        <>
          <rect
            x="20"
            y="42"
            width="170"
            height="87"
            rx="4"
            fill="#405f78"
          />

          <rect
            x="15"
            y="36"
            width="180"
            height="9"
            rx="3"
            fill="#bdcfdd"
          />

          <rect
            x="76"
            y="10"
            width="58"
            height="33"
            rx="3"
            fill="#29455f"
          />

          <path
            d="M105 17 V36 M95 26 H115"
            stroke="#ff807b"
            strokeWidth="7"
            strokeLinecap="round"
          />

          {Array.from({ length: 12 }, (_, i) => (
            <rect
              key={i}
              x={31 + (i % 6) * 27}
              y={54 + Math.floor(i / 6) * 23}
              width="15"
              height="13"
              rx="1"
              fill={i % 4 === 0 ? "#7290a9" : "#ffdb97"}
            />
          ))}

          <rect
            x="65"
            y="99"
            width="80"
            height="32"
            fill="#2a4259"
          />

          <rect
            x="82"
            y="104"
            width="46"
            height="27"
            fill="#ffcf84"
          />

          <path
            d="M105 104 V131"
            stroke="#8a6c51"
            strokeWidth="3"
          />

          <rect
            x="57"
            y="92"
            width="96"
            height="12"
            rx="2"
            fill="#9b4d50"
          />

          <text
            x="105"
            y="100.5"
            textAnchor="middle"
            fontSize="7"
            letterSpacing="1.5"
            fill="#fff1dd"
          >
            HOSPITAL
          </text>
        </>
      )}

      {id === "shelter" && (
        <>
          <path
            d="M146 51 V22 H161 V65"
            fill="#865a44"
          />

          <path
            d="M155 17 Q141 8 156 1"
            fill="none"
            stroke="#d2e4eb"
            strokeWidth="5"
            opacity=".4"
            className="rh-smoke"
          />

          <path
            d="M32 69 L105 20 L178 69 V130 H32 Z"
            fill="#886349"
          />

          <path
            d="M18 74 L105 14 L192 74"
            fill="none"
            stroke="#d6e6ed"
            strokeWidth="12"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          <path
            d="M26 78 L105 25 L184 78"
            fill="none"
            stroke="#59463f"
            strokeWidth="8"
          />

          {[47, 135].map(x => (
            <g key={x}>
              <rect
                x={x}
                y="82"
                width="27"
                height="26"
                rx="2"
                fill="#ffcf7d"
                className="rh-light"
              />

              <path
                d={`M${x + 13.5} 82 V108 M${x} 95 h27`}
                stroke="#79563f"
                strokeWidth="3"
              />
            </g>
          ))}

          <rect
            x="89"
            y="82"
            width="32"
            height="48"
            rx="3"
            fill="#493c37"
          />

          <rect
            x="94"
            y="87"
            width="22"
            height="22"
            fill="#ffc76f"
          />

          <circle
            cx="105"
            cy="56"
            r="10"
            fill="#ffe0a8"
          />

          {Array.from({ length: 10 }, (_, i) => (
            <circle
              key={i}
              cx={38 + i * 15}
              cy="75"
              r="2.3"
              fill={i % 2 ? "#ffe2a5" : "#8de3c8"}
            />
          ))}
        </>
      )}

      {id === "command" && (
        <>
          <rect
            x="35"
            y="69"
            width="140"
            height="61"
            rx="4"
            fill="#36536d"
          />

          <rect
            x="50"
            y="42"
            width="110"
            height="49"
            rx="5"
            fill="#4b6c85"
          />

          <rect
            x="43"
            y="39"
            width="124"
            height="7"
            rx="3"
            fill="#c6dce6"
          />

          <path
            d="M105 39 V12"
            stroke="#bbceda"
            strokeWidth="4"
          />

          <circle
            cx="105"
            cy="10"
            r="5"
            fill="#ffb764"
            className="rh-signal"
          />

          <path
            d="M93 3 Q86 11 93 19
               M117 3 Q124 11 117 19"
            stroke="#ffcd83"
            strokeWidth="2"
            fill="none"
          />

          {Array.from({ length: 5 }, (_, i) => (
            <rect
              key={i}
              x={59 + i * 19}
              y="55"
              width="14"
              height="21"
              rx="1"
              fill="#b4e4f6"
            />
          ))}

          <rect
            x="28"
            y="84"
            width="154"
            height="8"
            rx="3"
            fill="#89a7bb"
          />

          <rect
            x="85"
            y="98"
            width="40"
            height="32"
            fill="#ffc67c"
          />

          <path
            d="M105 98 V130"
            stroke="#86694d"
            strokeWidth="2"
          />

          {[46, 139].map(x => (
            <rect
              key={x}
              x={x}
              y="99"
              width="25"
              height="18"
              rx="2"
              fill="#ffdb95"
            />
          ))}
        </>
      )}

      {id === "family" && (
        <>
          <path
            d="M36 94 H170 M36 107 H170"
            stroke="#9c7052"
            strokeWidth="8"
            strokeLinecap="round"
          />

          <path
            d="M48 108 V131 M157 108 V131"
            stroke="#394852"
            strokeWidth="6"
          />

          <Person x={76} y={127} coat="#b76746" />

          <Person
            x={108}
            y={129}
            coat="#5c94a9"
            scale={0.75}
          />

          <Person x={139} y={127} coat="#9776a7" />

          <path
            d="M60 86 Q102 104 153 86 L158 111
               Q108 120 56 110 Z"
            fill="#c48b61"
          />

          <path
            d="M58 98 Q104 111 156 98"
            fill="none"
            stroke="#eed0a3"
            strokeWidth="3"
          />

          <path
            d="M25 130 V36"
            stroke="#41586a"
            strokeWidth="5"
          />

          <path
            d="M13 34 L25 23 L37 34 Z"
            fill="#718898"
          />

          <rect
            x="17"
            y="34"
            width="16"
            height="16"
            rx="3"
            fill="#ffdc92"
            className="rh-light"
          />

          <circle
            cx="25"
            cy="42"
            r="46"
            fill="url(#raat-glow)"
          />
        </>
      )}

      {id === "volunteer" && (
        <>
          <path
            d="M20 65 L52 28 H158 L190 65 Z"
            fill="#d09a61"
          />

          <path
            d="M18 65 H192"
            stroke="#ffe0a3"
            strokeWidth="6"
          />

          <path
            d="M30 65 V130 M180 65 V130"
            stroke="#859ca9"
            strokeWidth="5"
          />

          <path
            d="M105 36 V57 M94 46 H116"
            stroke="#fff2d8"
            strokeWidth="6"
          />

          <rect
            x="45"
            y="92"
            width="79"
            height="37"
            rx="3"
            fill="#785d47"
          />

          {[0, 1, 2].map(i => (
            <rect
              key={i}
              x="52"
              y={84 - i * 7}
              width="53"
              height="7"
              rx="3"
              fill={["#9fbac9", "#d6aa87", "#83b6ad"][i]}
            />
          ))}

          <Person
            x={146}
            y={128}
            coat="#368b7d"
            scale={0.92}
          />

          <path
            d="M146 85 V97 M140 91 H152"
            stroke="#e7f7e7"
            strokeWidth="3"
          />
        </>
      )}
    </svg>
  )
}

export default function PortalHub({
  state,
  onSelect,
  logout,
}: Props) {
  const [active, setActive] = useState<Portal | null>(null)

  const stats = getStats(state)

  const morning =
    state.time % 1440 >= 330 &&
    state.time % 1440 < 1080

  const selected = portals.find(item => item.id === active)

  return (
    <main
      className={`rh-page ${morning ? "rh-morning" : ""} ${
        state.coldWave ? "rh-cold" : ""
      }`}
    >
      <header className="rh-header">
        <div className="rh-brand">
          <Moon size={25} fill="currentColor" />
          <span>RAAT</span>
        </div>

        <div className="rh-header-right">
          <span className="rh-revision">
            Shift v{state.rev}
          </span>

          <button
            type="button"
            onClick={logout}
            aria-label="End session"
            className="rh-exit"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <div className="rh-content">
        <div className="rh-intro">
          <div>
            <div className="rh-eyebrow">
              DEHRADUN · WINTER RESPONSE
            </div>

            <h1>
              Where can you <em>help?</em>
            </h1>

            <p>
              Choose a location to enter your workspace.
            </p>
          </div>

          <div className="rh-weather">
            {morning ? (
              <Sun size={26} />
            ) : state.coldWave ? (
              <Snowflake size={26} />
            ) : (
              <Moon size={26} />
            )}

            <div>
              <strong>{state.temperature}°C</strong>
              <span>
                {formatTime(state.time)} IST
              </span>
            </div>
          </div>
        </div>

        <section
          className="rh-town"
          aria-label="Choose a RAAT workspace"
        >
          <WinterTown morning={morning} />

          <div className="rh-fog" aria-hidden="true" />

          <div className="rh-snow" aria-hidden="true">
            {Array.from(
              { length: state.coldWave ? 85 : 38 },
              (_, i) => (
                <i
                  key={i}
                  style={{
                    left: `${(i * 61.73) % 100}%`,
                    animationDuration: `${8 + (i % 11)}s`,
                    animationDelay: `-${i % 17}s`,
                    width: `${1 + (i % 3)}px`,
                    height: `${1 + (i % 3)}px`,
                  }}
                />
              )
            )}
          </div>

          <nav
            className="rh-destinations"
            aria-label="Operational portals"
          >
            {portals.map(item => {
              const Icon = item.icon

              return (
                <button
                  key={item.id}
                  type="button"
                  className={`rh-place rh-${item.id}`}
                  style={{
                    left: `${item.x}%`,
                    top: `${item.y}%`,
                    color: item.color,
                  }}
                  onMouseEnter={() => setActive(item.id)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(item.id)}
                  onBlur={() => setActive(null)}
                  onClick={() => onSelect(item.id)}
                  aria-label={`${item.title}. ${item.description}`}
                >
                  <Building id={item.id} />

                  <span className="rh-label">
                    <Icon size={17} />

                    <span className="rh-label-text">
                      <strong>{item.title}</strong>
                      <small lang="hi">{item.hindi}</small>
                    </span>

                    <ArrowUpRight
                      className="rh-arrow"
                      size={15}
                    />
                  </span>
                </button>
              )
            })}
          </nav>
        </section>

        <div className="rh-context">
          {selected ? (
            <p>
              <strong>{selected.title}</strong>
              <span>{selected.description}</span>
            </p>
          ) : (
            <p>
              <strong>One city. Many hands.</strong>
              <span>
                Five connected workspaces, one shared winter shift.
              </span>
            </p>
          )}
        </div>

        <footer className="rh-footer">
          <div className="rh-stat">
            <Building2 size={19} />
            <strong>{state.zones.length}</strong>
            <span>Hospital zones</span>
          </div>

          <div className="rh-stat">
            <House size={19} />
            <strong>{state.sites.length}</strong>
            <span>Facilities</span>
          </div>

          <div className="rh-stat">
            <Users size={19} />
            <strong>{stats.waiting}</strong>
            <span>People waiting</span>
          </div>

          <div className="rh-stat">
            <BedDouble size={19} />
            <strong>{stats.availableBeds}</strong>
            <span>Available beds</span>
          </div>

          <span className="rh-disclaimer">
            Illustrative city · Fictional simulation
          </span>
        </footer>
      </div>
    </main>
  )
}