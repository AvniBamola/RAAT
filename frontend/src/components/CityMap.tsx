import { useRef, useState } from "react"

import {
  Accessibility,
  BedDouble,
  Building2,
  Flame,
  MapPinned,
  Minus,
  Plus,
  RotateCcw,
  Route,
  Snowflake,
  Users,
  Clock,
  Hospital,
  Moon,
  Sunrise,
} from "lucide-react"

import type { ShiftState } from "../types"

import {
  getZoneStats,
  getShelterStatus,
  formatTime,
  formatMoney,
  formatDuration,
} from "../api"

import "./city-map.css"

interface Props {
  state: ShiftState
}

type Selection =
  | { type: "hospital"; id: number }
  | { type: "shelter"; id: number }

const WIDTH = 1100
const HEIGHT = 760

function mapX(value: number) {
  return 55 + value * 9.9
}

function mapY(value: number) {
  return 72 + value * 6.65
}

const lights = Array.from(
  { length: 190 },
  (_, i) => ({
    x: 25 + ((i * 173 + 31) % 1050),
    y: 115 + ((i * 89 + 41) % 610),
    size: 1 + (i % 3) * 0.6,
    opacity: 0.12 + (i % 5) * 0.09,
  })
)

const stars = Array.from(
  { length: 80 },
  (_, i) => ({
    x: (i * 137 + 19) % WIDTH,
    y: (i * 71 + 13) % 145,
    radius: 0.7 + (i % 3) * 0.4,
  })
)

const roads = [
  "M -20 340 Q 170 290 310 355 T 610 390 T 1120 300",
  "M 90 760 Q 300 540 425 500 T 640 230 L 740 0",
  "M 510 780 Q 550 640 530 490 T 580 170",
  "M -20 490 Q 240 450 440 520 T 850 590 L 1130 520",
  "M 170 100 Q 330 260 520 300 T 980 185",
  "M 220 780 Q 340 620 580 580 T 1100 650",
  "M 0 220 Q 240 160 400 245 T 790 265 L 1120 150",
  "M 850 780 Q 790 520 850 410 T 930 60",
]

export default function CityMap({ state }: Props) {
  const [selection, setSelection] =
    useState<Selection>({
      type: "hospital",
      id: 0,
    })

  const [zoneFilter, setZoneFilter] =
    useState<number | null>(null)

  const [zoom, setZoom] = useState(1)
  const [showRoutes, setShowRoutes] = useState(true)
  const [showDemand, setShowDemand] = useState(true)

  const viewport = useRef<HTMLDivElement>(null)

  const drag = useRef<{
    x: number
    y: number
    left: number
    top: number
  } | null>(null)

  const morning =
    state.time >= 1440 + 330 &&
    state.time < 1440 + 720

  const selectedHospital =
    selection.type === "hospital"
      ? state.zones.find(z => z.id === selection.id)
      : null

  const selectedSite =
    selection.type === "shelter"
      ? state.sites[selection.id]
      : null

  const selectedStats = selectedHospital
    ? getZoneStats(state, selectedHospital.id)
    : null

  const selectedFamilies = state.requests.filter(
    family =>
      !family.back &&
      selection.type === "shelter" &&
      family.bed === selection.id
  )

  const routes = new Map<
    string,
    {
      zone: number
      site: number
      people: number
      confirmed: boolean
    }
  >()

  for (const family of state.requests) {
    if (family.back) continue

    if (
      zoneFilter !== null &&
      family.zone !== zoneFilter
    ) {
      continue
    }

    const siteId =
      family.bed ??
      state.proposal.assign[family.id]

    if (siteId == null) continue

    const site = state.sites[siteId]

    if (!site || !site.open) continue

    const confirmed = family.bed !== null

    const key =
      `${family.zone}-${siteId}-${confirmed}`

    const previous = routes.get(key)

    if (previous) {
      previous.people += family.size
    } else {
      routes.set(key, {
        zone: family.zone,
        site: siteId,
        people: family.size,
        confirmed,
      })
    }
  }

  function changeZoom(amount: number) {
    setZoom(current =>
      Math.max(
        1,
        Math.min(2.5, current + amount)
      )
    )
  }

  function resetMap() {
    setZoom(1)

    viewport.current?.scrollTo({
      left: 0,
      top: 0,
    })

    setZoneFilter(null)

    setSelection({
      type: "hospital",
      id: 0,
    })
  }

  function chooseHospital(id: number) {
    setSelection({
      type: "hospital",
      id,
    })

    setZoneFilter(id)
  }

  return (
    <section className="raat-city">
      <div className="city-heading">
        <div>
          <div className="city-eyebrow">
            <MapPinned size={16} />
            DEHRADUN · WINTER RESPONSE
          </div>

          <h2>City shelter network</h2>

          <p>
            {state.zones.length} hospitals ·{" "}
            {
              state.sites.filter(
                site => !site.emergency
              ).length
            }{" "}
            shelters ·{" "}
            {
              state.sites.filter(
                site => site.emergency
              ).length
            }{" "}
            emergency facilities
          </p>
        </div>

        <div className="city-weather">
          {morning ? (
            <Sunrise size={23} />
          ) : state.coldWave ? (
            <Snowflake size={23} />
          ) : (
            <Moon size={23} />
          )}

          <div>
            <strong>
              {state.temperature}°C
            </strong>

            <span>
              {formatTime(state.time)} · IST
            </span>
          </div>
        </div>
      </div>

      <div className="city-filters">
        <button
          className={
            zoneFilter === null ? "selected" : ""
          }
          onClick={() => setZoneFilter(null)}
        >
          Entire city
        </button>

        {state.zones.map(zone => (
          <button
            key={zone.id}
            className={
              zoneFilter === zone.id
                ? "selected"
                : ""
            }
            onClick={() => chooseHospital(zone.id)}
          >
            {zone.name}
          </button>
        ))}
      </div>

      <div className="city-layout">
        <div className="city-map-wrapper">
          <div className="city-tools">
            <button
              aria-label="Zoom in"
              onClick={() => changeZoom(0.25)}
            >
              <Plus size={18} />
            </button>

            <button
              aria-label="Zoom out"
              onClick={() => changeZoom(-0.25)}
            >
              <Minus size={18} />
            </button>

            <button
              aria-label="Reset map"
              onClick={resetMap}
            >
              <RotateCcw size={17} />
            </button>
          </div>

          <div className="city-layers">
            <button
              aria-pressed={showRoutes}
              className={
                showRoutes ? "enabled" : ""
              }
              onClick={() =>
                setShowRoutes(!showRoutes)
              }
            >
              <Route size={15} />
              Routes
            </button>

            <button
              aria-pressed={showDemand}
              className={
                showDemand ? "enabled" : ""
              }
              onClick={() =>
                setShowDemand(!showDemand)
              }
            >
              <Users size={15} />
              Demand
            </button>
          </div>

          <div
            ref={viewport}
            className="city-viewport"
            onPointerDown={event => {
              if (
                event.pointerType !== "mouse" ||
                event.button !== 0 ||
                (event.target as Element)
                  .closest('[role="button"]')
              ) {
                return
              }

              const element = event.currentTarget

              drag.current = {
                x: event.clientX,
                y: event.clientY,
                left: element.scrollLeft,
                top: element.scrollTop,
              }

              element.setPointerCapture(
                event.pointerId
              )
            }}
            onPointerMove={event => {
              if (!drag.current) return

              const element = event.currentTarget

              element.scrollLeft =
                drag.current.left -
                (event.clientX - drag.current.x)

              element.scrollTop =
                drag.current.top -
                (event.clientY - drag.current.y)
            }}
            onPointerUp={() => {
              drag.current = null
            }}
            onPointerCancel={() => {
              drag.current = null
            }}
            onLostPointerCapture={() => {
              drag.current = null
            }}
          >
            <svg
              viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
              style={{
                width: `${zoom * 100}%`,
                minWidth: `${760 * zoom}px`,
              }}
              className="city-svg"
              aria-label="Illustrative winter response map"
            >
              <defs>
                <linearGradient
                  id="citySky"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor={
                      morning
                        ? "#715364"
                        : state.coldWave
                        ? "#173C59"
                        : "#091A2D"
                    }
                  />

                  <stop
                    offset="45%"
                    stopColor={
                      morning
                        ? "#344B60"
                        : "#102A3D"
                    }
                  />

                  <stop
                    offset="100%"
                    stopColor="#071827"
                  />
                </linearGradient>

                <radialGradient id="demandHeat">
                  <stop
                    offset="0%"
                    stopColor="#FB8E5B"
                    stopOpacity=".42"
                  />

                  <stop
                    offset="100%"
                    stopColor="#FB8E5B"
                    stopOpacity="0"
                  />
                </radialGradient>

                <radialGradient id="cityFog">
                  <stop
                    offset="0%"
                    stopColor="#C7E5FF"
                    stopOpacity=".12"
                  />

                  <stop
                    offset="100%"
                    stopColor="#C7E5FF"
                    stopOpacity="0"
                  />
                </radialGradient>

                <pattern
                  id="cityStreets"
                  width="95"
                  height="76"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(-16)"
                >
                  <rect
                    width="84"
                    height="65"
                    rx="8"
                    fill="#132F40"
                    opacity=".42"
                  />

                  <path
                    d="M0 33 H84 M42 0 V65"
                    stroke="#25465A"
                    strokeWidth="1.5"
                    opacity=".6"
                  />

                  <rect
                    x="8"
                    y="7"
                    width="24"
                    height="16"
                    rx="3"
                    fill="#193B4C"
                    opacity=".5"
                  />

                  <rect
                    x="52"
                    y="40"
                    width="21"
                    height="15"
                    rx="3"
                    fill="#193B4C"
                    opacity=".5"
                  />
                </pattern>

                <filter
                  id="cityGlow"
                  x="-100%"
                  y="-100%"
                  width="300%"
                  height="300%"
                >
                  <feGaussianBlur
                    stdDeviation="5"
                    result="blur"
                  />

                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              <rect
                width={WIDTH}
                height={HEIGHT}
                fill="url(#citySky)"
              />

              {!morning &&
                stars.map((star, i) => (
                  <circle
                    key={i}
                    cx={star.x}
                    cy={star.y}
                    r={star.radius}
                    fill="#DFEEFF"
                    opacity=".65"
                  />
                ))}

              {morning ? (
                <circle
                  cx="927"
                  cy="79"
                  r="33"
                  fill="#FFD197"
                  filter="url(#cityGlow)"
                />
              ) : (
                <path
                  d="M934 29 A33 33 0 1 0 970 76
                     A29 29 0 0 1 934 29"
                  fill="#FFE6A9"
                  filter="url(#cityGlow)"
                />
              )}

              <path
                d="M0 150 L110 47 L190 115
                   L302 23 L390 105 L456 55
                   L560 139 L690 38 L780 112
                   L849 61 L960 143 L1040 71
                   L1100 118 V230 H0 Z"
                fill="#29465D"
              />

              <path
                d="M250 68 L302 23 L357 75
                   L321 60 L304 71 L287 51 Z
                   M652 68 L690 38 L735 78
                   L700 64 L684 74 Z
                   M76 79 L110 47 L143 76
                   L112 65 Z"
                fill="#A7C7DC"
                opacity=".65"
              />

              <path
                d="M0 180 L135 107 L230 161
                   L370 81 L490 158 L595 103
                   L700 165 L860 99 L1010 165
                   L1100 123 V260 H0 Z"
                fill="#142F42"
              />

              <rect
                y="150"
                width="1100"
                height="610"
                fill="url(#cityStreets)"
                opacity=".76"
              />

              <path
                d="M180 110 Q270 240 180 320
                   T250 500 T330 760"
                fill="none"
                stroke="#15536B"
                strokeWidth="20"
                opacity=".7"
              />

              <path
                d="M180 110 Q270 240 180 320
                   T250 500 T330 760"
                fill="none"
                stroke="#33728A"
                strokeWidth="3"
                opacity=".75"
              />

              {roads.map((road, i) => (
                <g key={i}>
                  <path
                    d={road}
                    fill="none"
                    stroke="#071A28"
                    strokeWidth="16"
                    strokeLinecap="round"
                  />

                  <path
                    d={road}
                    fill="none"
                    stroke="#315062"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />

                  <path
                    d={road}
                    fill="none"
                    stroke="#88A4AF"
                    strokeWidth="1"
                    strokeDasharray="6 9"
                    opacity=".35"
                  />
                </g>
              ))}

              {lights.map((light, i) => (
                <circle
                  key={i}
                  cx={light.x}
                  cy={light.y}
                  r={light.size}
                  fill={
                    i % 4 === 0
                      ? "#A6DBFF"
                      : "#FFCE80"
                  }
                  opacity={light.opacity}
                />
              ))}

              <ellipse
                cx="450"
                cy="310"
                rx="420"
                ry="100"
                fill="url(#cityFog)"
                className="city-fog"
              />

              {state.coldWave && (
                <>
                  <ellipse
                    cx="730"
                    cy="540"
                    rx="470"
                    ry="175"
                    fill="url(#cityFog)"
                    className="city-fog"
                  />

                  <rect
                    width="1100"
                    height="760"
                    fill="#85CFFF"
                    opacity=".06"
                  />
                </>
              )}

              {showDemand &&
                state.zones.map(zone => {
                  const stats = getZoneStats(
                    state,
                    zone.id
                  )

                  if (stats.waiting === 0) {
                    return null
                  }

                  return (
                    <circle
                      key={zone.id}
                      cx={mapX(zone.x)}
                      cy={mapY(zone.y)}
                      r={Math.min(
                        120,
                        45 + stats.waiting * 1.8
                      )}
                      fill="url(#demandHeat)"
                      opacity={
                        zoneFilter === null ||
                        zoneFilter === zone.id
                          ? 1
                          : 0.2
                      }
                    />
                  )
                })}

              {showRoutes &&
                Array.from(routes.values()).map(
                  (route, i) => {
                    const hospital = state.zones.find(
                      zone => zone.id === route.zone
                    )

                    const site = state.sites[route.site]

                    if (!hospital || !site) return null

                    const x1 = mapX(hospital.x)
                    const y1 = mapY(hospital.y)
                    const x2 = mapX(site.x)
                    const y2 = mapY(site.y)

                    const path =
                      `M${x1} ${y1} ` +
                      `Q${(x1 + x2) / 2 + 16} ` +
                      `${(y1 + y2) / 2 - 24} ` +
                      `${x2} ${y2}`

                    const color = route.confirmed
                      ? "#66E5B5"
                      : "#FFC773"

                    return (
                      <g key={i}>
                        <path
                          d={path}
                          fill="none"
                          stroke={color}
                          strokeWidth="6"
                          opacity=".12"
                        />

                        <path
                          d={path}
                          fill="none"
                          stroke={color}
                          strokeWidth={Math.min(
                            4,
                            1.5 + route.people / 10
                          )}
                          strokeDasharray="7 7"
                          className="city-route"
                          opacity=".9"
                        >
                          <title>
                            {hospital.hospital} to{" "}
                            {site.name} · {route.people} people
                          </title>
                        </path>
                      </g>
                    )
                  }
                )}

              {state.sites.map((site, index) => {
                const x = mapX(site.x)
                const y = mapY(site.y)

                const status = getShelterStatus(
                  site,
                  state.free[index],
                  state.time
                )

                const selected =
                  selection.type === "shelter" &&
                  selection.id === index

                const color =
                  status === "Heating failure"
                    ? "#FB7185"
                    : status === "Standby"
                    ? "#C4B5FD"
                    : status === "Preparing"
                    ? "#7DD3FC"
                    : status === "Full"
                    ? "#FCD34D"
                    : status === "Available"
                    ? "#6EE7B7"
                    : "#94A3B8"

                const related =
                  zoneFilter === null ||
                  site.zone === zoneFilter ||
                  Array.from(routes.values()).some(
                    route => route.site === index
                  )

                const occupancy = site.open
                  ? Math.max(
                      0,
                      Math.min(
                        1,
                        (site.capacity -
                          state.free[index]) /
                          site.capacity
                      )
                    )
                  : 0

                return (
                  <g
                    key={site.id}
                    transform={`translate(${x},${y})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${site.name}, ${status}`}
                    className="city-marker"
                    opacity={related ? 1 : 0.35}
                    onClick={() =>
                      setSelection({
                        type: "shelter",
                        id: index,
                      })
                    }
                    onKeyDown={event => {
                      if (
                        event.key === "Enter" ||
                        event.key === " "
                      ) {
                        event.preventDefault()

                        setSelection({
                          type: "shelter",
                          id: index,
                        })
                      }
                    }}
                  >
                    <title>
                      {site.name} · {status}
                    </title>

                    {selected && (
                      <circle
                        r="27"
                        fill={color}
                        fillOpacity=".14"
                        stroke={color}
                        strokeWidth="1.5"
                      />
                    )}

                    <rect
                      x="-17"
                      y="-17"
                      width="34"
                      height="34"
                      rx={site.emergency ? 5 : 11}
                      fill="#0B2132"
                      stroke={color}
                      strokeWidth="1.8"
                    />

                    {site.emergency ? (
                      <path
                        d="M0 -11 C4 -6 9 -2 8 4
                           C7 11 -7 11 -8 4
                           C-9 0 -5 -4 -3 -6
                           L-2 1 C2 -1 2 -6 0 -11 Z"
                        fill={color}
                      />
                    ) : (
                      <>
                        <path
                          d="M-10 -1 L0 -10 L10 -1
                             V9 H3 V2 H-3 V9 H-10 Z"
                          fill="none"
                          stroke={color}
                          strokeWidth="2"
                          strokeLinejoin="round"
                        />

                        {site.heated && site.open && (
                          <rect
                            x="-7"
                            y="0"
                            width="3"
                            height="4"
                            fill="#FFD395"
                          />
                        )}
                      </>
                    )}

                    {site.accessible && (
                      <g transform="translate(14,-14)">
                        <circle
                          r="7"
                          fill="#1479A7"
                        />

                        <text
                          textAnchor="middle"
                          y="4"
                          fill="white"
                          fontSize="11"
                        >
                          ♿
                        </text>
                      </g>
                    )}

                    {site.open && (
                      <>
                        <rect
                          x="-15"
                          y="21"
                          width="30"
                          height="4"
                          rx="2"
                          fill="#071522"
                        />

                        <rect
                          x="-15"
                          y="21"
                          width={30 * occupancy}
                          height="4"
                          rx="2"
                          fill={color}
                        />
                      </>
                    )}

                    {(selected || zoom >= 1.5) && (
                      <text
                        y="39"
                        textAnchor="middle"
                        fill="#F8FAFC"
                        fontSize="12"
                        paintOrder="stroke"
                        stroke="#071522"
                        strokeWidth="4"
                        strokeLinejoin="round"
                      >
                        {site.name}
                      </text>
                    )}
                  </g>
                )
              })}

              {state.zones.map(zone => {
                const x = mapX(zone.x)
                const y = mapY(zone.y)

                const stats = getZoneStats(
                  state,
                  zone.id
                )

                const selected =
                  selection.type === "hospital" &&
                  selection.id === zone.id

                return (
                  <g
                    key={zone.id}
                    transform={`translate(${x},${y})`}
                    className="city-marker"
                    role="button"
                    tabIndex={0}
                    aria-label={
                      `${zone.hospital}, ` +
                      `${stats.waiting} people waiting`
                    }
                    onClick={() =>
                      chooseHospital(zone.id)
                    }
                    onKeyDown={event => {
                      if (
                        event.key === "Enter" ||
                        event.key === " "
                      ) {
                        event.preventDefault()
                        chooseHospital(zone.id)
                      }
                    }}
                  >
                    <title>{zone.hospital}</title>

                    {selected && (
                      <circle
                        r="33"
                        fill="#60A5FA"
                        fillOpacity=".16"
                        stroke="#93C5FD"
                        strokeWidth="1.5"
                      />
                    )}

                    <rect
                      x="-22"
                      y="-22"
                      width="44"
                      height="44"
                      rx="13"
                      fill="#2563A8"
                      stroke="#93C5FD"
                      strokeWidth="2"
                    />

                    <path
                      d="M-4 -13 H4 V-4
                         H13 V4 H4 V13
                         H-4 V4 H-13 V-4 H-4 Z"
                      fill="#F5FAFF"
                    />

                    {stats.waiting > 0 && (
                      <g transform="translate(22,-22)">
                        <circle
                          r="14"
                          fill="#FFBB70"
                          stroke="#11283A"
                          strokeWidth="2"
                        />

                        <text
                          y="4"
                          textAnchor="middle"
                          fill="#172737"
                          fontWeight="700"
                          fontSize="11"
                        >
                          {stats.waiting}
                        </text>
                      </g>
                    )}

                    <text
                      y="43"
                      textAnchor="middle"
                      fill="#F1F5F9"
                      fontWeight="600"
                      fontSize="15"
                      paintOrder="stroke"
                      stroke="#071522"
                      strokeWidth="5"
                      strokeLinejoin="round"
                    >
                      {zone.name}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>

          <div className="city-legend">
            <span>
              <i style={{ background: "#60A5FA" }} />
              Hospital
            </span>

            <span>
              <i style={{ background: "#6EE7B7" }} />
              Available
            </span>

            <span>
              <i style={{ background: "#FCD34D" }} />
              Full
            </span>

            <span>
              <i style={{ background: "#C4B5FD" }} />
              Standby
            </span>

            <span>
              <i style={{ background: "#FB7185" }} />
              Heating failure
            </span>

            <span>
              <i style={{ background: "#FFC773" }} />
              Proposed route
            </span>
            <span>
                <i style={{ background: "#66E5B5" }} />
                Confirmed route
                </span>

                <span>
                <i style={{ background: "#7DD3FC" }} />
                Preparing
                </span>
          </div>

          <p className="city-disclaimer">
            Fictional facilities and illustrative routes ·
            Not for navigation
          </p>
        </div>

        <aside className="city-detail">
          {selectedHospital && selectedStats && (
            <>
              <div className="city-detail-icon">
                <Hospital size={25} />
              </div>

              <div className="city-eyebrow">
                SELECTED HOSPITAL
              </div>

              <h3>{selectedHospital.hospital}</h3>

              <p className="city-muted">
                {selectedHospital.name} · Dehradun
              </p>

              <div className="city-demand-number">
                {selectedStats.waiting}
              </div>

              <p className="city-muted">
                People awaiting shelter
              </p>

              <div className="city-detail-list">
                <div>
                  <Users size={17} />
                  Families waiting
                  <b>{selectedStats.waitingFamilies}</b>
                </div>

                <div>
                  <BedDouble size={17} />
                  Local available beds
                  <b>{selectedStats.availableBeds}</b>
                </div>

                <div>
                  <Accessibility size={17} />
                  Accessible requests
                  <b>{selectedStats.accessibleWaiting}</b>
                </div>

                <div>
                  <Clock size={17} />
                  Longest wait
                  <b>
                    {formatDuration(
                      selectedStats.longestWait
                    )}
                  </b>
                </div>

                <div>
                  <Building2 size={17} />
                  Regular shelters
                  <b>{selectedStats.regularShelters}</b>
                </div>
              </div>

              <h4>Nearby facilities</h4>

              <div className="city-facilities">
                {state.sites
                  .filter(
                    site =>
                      site.zone === selectedHospital.id
                  )
                  .map(site => (
                    <button
                      key={site.id}
                      onClick={() =>
                        setSelection({
                          type: "shelter",
                          id: site.id,
                        })
                      }
                    >
                      <span>{site.name}</span>

                      <small>
                        {getShelterStatus(
                          site,
                          state.free[site.id],
                          state.time
                        )}
                      </small>
                    </button>
                  ))}
              </div>
            </>
          )}

          {selectedSite && (
            <>
              <div className="city-detail-icon">
                {selectedSite.emergency ? (
                  <Flame size={25} />
                ) : (
                  <Building2 size={25} />
                )}
              </div>

              <div className="city-eyebrow">
                {selectedSite.emergency
                  ? "EMERGENCY FACILITY"
                  : "SELECTED SHELTER"}
              </div>

              <h3>{selectedSite.name}</h3>

              <p className="city-muted">
                {
                  state.zones[selectedSite.zone]
                    ?.name
                }
              </p>

              <p className="city-status-text">
                {getShelterStatus(
                  selectedSite,
                  state.free[selectedSite.id],
                  state.time
                )}
              </p>

              <div className="city-demand-number">
                {selectedSite.open
                  ? state.free[selectedSite.id]
                  : 0}

                <small>
                  {" "}/ {selectedSite.capacity}
                </small>
              </div>

              <p className="city-muted">
                Unreserved beds in open facility
              </p>

              <div className="city-detail-list">
                <div>
                  <Clock size={17} />
                  Local walking time
                  <b>{selectedSite.walk} min</b>
                </div>

                <div>
                  <Accessibility size={17} />
                  Wheelchair access
                  <b>
                    {selectedSite.accessible
                      ? "Yes"
                      : "No"}
                  </b>
                </div>

                <div>
                  <Flame size={17} />
                  Heating
                  <b>
                    {selectedSite.heated
                      ? "Yes"
                      : "No"}
                  </b>
                </div>

                <div>
                  <Clock size={17} />
                  Closes
                  <b>
                    {formatTime(selectedSite.closes)}
                  </b>
                </div>
              </div>

              {selectedSite.emergency && (
                <div className="city-emergency-info">
                  <p>Activation cost</p>

                  <strong>
                    {formatMoney(selectedSite.cost)}
                  </strong>

                  <p>
                    {selectedSite.setup} min preparation
                  </p>

                  <p>
                    Remaining budget{" "}
                    {formatMoney(state.budget)}
                  </p>
                </div>
              )}

              <h4>
                Reserved families ·{" "}
                {selectedFamilies.length}
              </h4>

              <div className="city-facilities">
                {selectedFamilies.map(family => (
                  <div
                    key={family.id}
                    className="city-family"
                  >
                    <span>{family.id}</span>
                    <small>{family.size} guests</small>
                  </div>
                ))}

                {selectedFamilies.length === 0 && (
                  <p className="city-muted">
                    No confirmed reservations.
                  </p>
                )}
              </div>

              <button
                className="city-back"
                onClick={() =>
                  chooseHospital(selectedSite.zone)
                }
              >
                ← View local hospital
              </button>
            </>
          )}
        </aside>
      </div>
    </section>
  )
}