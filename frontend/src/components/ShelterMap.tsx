import { useState } from "react"
import { motion } from "framer-motion"
import {
  Hospital,
  House,
  Accessibility,
  Footprints,
  MapPinned,
} from "lucide-react"

import type { ShiftState } from "../types"

interface Props {
  state: ShiftState
}

export default function ShelterMap({ state }: Props) {
  const [selected, setSelected] = useState(0)

  const positions = [
    { x: 19, y: 24 },
    { x: 80, y: 25 },
    { x: 68, y: 78 },
  ]

  const hospital = { x: 43, y: 51 }

  const site = state.sites[selected]

  const families = state.requests.filter(
    f => f.bed === selected && !f.back
  )

  return (
    <section className="mt-8 rounded-3xl border border-white/10 bg-[#102337] overflow-hidden">
      <div className="p-6 flex flex-wrap gap-4 items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <MapPinned size={22} className="text-amber-300" />

            <h2 className="text-xl font-semibold">
              Shelter network
            </h2>
          </div>

          <p className="mt-2 text-sm text-slate-400">
            Dehradun · Simulated hospital campus
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-400">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 bg-emerald-400 rounded-full" />
            Available
          </span>

          <span className="flex items-center gap-2">
            <span className="w-2 h-2 bg-amber-300 rounded-full" />
            Full
          </span>

          <span className="flex items-center gap-2">
            <span className="w-2 h-2 bg-red-400 rounded-full" />
            Closed
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_300px] border-t border-white/10">

        <div
          className="relative h-[400px] md:h-[460px] overflow-hidden bg-[#091B2B]"
          style={{
            backgroundImage: `
              linear-gradient(
                rgba(255,255,255,0.035) 1px,
                transparent 1px
              ),
              linear-gradient(
                90deg,
                rgba(255,255,255,0.035) 1px,
                transparent 1px
              )
            `,
            backgroundSize: "35px 35px",
          }}
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
          >
            <path
              d="M0 40 L28 40 L43 51 L100 51"
              fill="none"
              stroke="#183044"
              strokeWidth="3"
            />

            <path
              d="M55 0 L55 34 L43 51 L43 100"
              fill="none"
              stroke="#183044"
              strokeWidth="3"
            />

            <path
              d="M0 80 L28 80 L43 65 L100 65"
              fill="none"
              stroke="#183044"
              strokeWidth="2"
            />

            {state.sites.map((s, i) => {
              const pos = positions[i]

              if (!pos) return null

              const color = !s.open
                ? "#F87171"
                : state.free[i] === 0
                ? "#FCD34D"
                : "#34D399"

              const path = `
                M ${hospital.x} ${hospital.y}
                L ${pos.x} ${hospital.y}
                L ${pos.x} ${pos.y}
              `

              return (
                <g key={s.name}>
                  <path
                    d={path}
                    fill="none"
                    stroke={color}
                    strokeWidth="0.6"
                    opacity="0.2"
                  />

                  <motion.path
                    d={path}
                    fill="none"
                    stroke={color}
                    strokeWidth={selected === i ? 0.55 : 0.3}
                    strokeDasharray="1.5 1.5"
                    opacity={s.open ? 0.9 : 0.35}
                    animate={{
                      strokeDashoffset: s.open ? [0, -6] : 0,
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  />
                </g>
              )
            })}
          </svg>

          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
            style={{
              left: `${hospital.x}%`,
              top: `${hospital.y}%`,
            }}
          >
            <div className="relative">
              <div className="absolute inset-0 rounded-2xl bg-blue-400/30 animate-ping" />

              <div className="relative bg-blue-500 rounded-2xl p-4 shadow-lg shadow-blue-500/30">
                <Hospital size={29} />
              </div>
            </div>

            <span className="mt-3 text-sm font-semibold bg-[#091B2B] px-2 py-1 rounded-lg">
              Hospital
            </span>
          </div>

          {state.sites.map((s, i) => {
            const pos = positions[i]

            if (!pos) return null

            const color = !s.open
              ? "text-red-300 border-red-400/40"
              : state.free[i] === 0
              ? "text-amber-300 border-amber-300/40"
              : "text-emerald-300 border-emerald-300/40"

            return (
              <button
                key={s.name}
                onClick={() => setSelected(i)}
                aria-pressed={selected === i}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                style={{
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                }}
              >
                <motion.div
                  whileHover={{ scale: 1.1 }}
                  animate={{
                    scale: selected === i ? 1.08 : 1,
                  }}
                  className={`relative rounded-2xl border p-3 bg-[#122B40] ${color} ${
                    selected === i
                      ? "ring-2 ring-white/20"
                      : ""
                  }`}
                >
                  <House size={25} />

                  {s.accessible && (
                    <div className="absolute -right-2 -top-2 rounded-full bg-sky-500 p-1">
                      <Accessibility
                        size={13}
                        className="text-white"
                      />
                    </div>
                  )}
                </motion.div>

                <div className="mt-3 bg-[#091B2B] rounded-lg px-2 py-1">
                  <p className="text-sm font-semibold">
                    {s.name}
                  </p>

                  <p className="text-xs text-slate-400">
                    {s.walk} min walk
                  </p>
                </div>
              </button>
            )
          })}

          <span className="absolute bottom-4 left-4 text-[11px] text-slate-500">
            Illustrative routes · Not for navigation
          </span>
        </div>

        {site && (
          <motion.aside
            key={site.name}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            className="border-t lg:border-t-0 lg:border-l border-white/10 p-6"
          >
            <p className="text-xs tracking-[0.2em] text-slate-400">
              SELECTED SHELTER
            </p>

            <h3 className="mt-3 text-3xl font-semibold">
              {site.name}
            </h3>

            <p
              className={`mt-2 text-sm ${
                !site.open
                  ? "text-red-300"
                  : state.free[selected] === 0
                  ? "text-amber-300"
                  : "text-emerald-300"
              }`}
            >
              {!site.open
                ? "Temporarily closed"
                : state.free[selected] === 0
                ? "At full capacity"
                : "Beds available"}
            </p>

            <div className="mt-7 space-y-4">
              <div className="flex items-center gap-3 text-sm text-slate-300">
                <Footprints size={18} />

                {site.walk} minutes from hospital
              </div>

              <div className="flex items-center gap-3 text-sm text-slate-300">
                <Accessibility size={18} />

                {site.accessible
                  ? "Wheelchair accessible"
                  : "General shelter"}
              </div>
            </div>

            <div className="mt-7 border-t border-white/10 pt-6">
              <p className="text-sm text-slate-400">
                Available beds
              </p>

              <p className="mt-2 text-3xl font-semibold">
                {site.open ? state.free[selected] : 0}

                <span className="text-lg text-slate-500">
                  {" "}/ {site.capacity}
                </span>
              </p>
            </div>

            <div className="mt-7">
              <p className="text-sm text-slate-400">
                Assigned families
              </p>

              <div className="mt-3 space-y-2">
                {families.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No active reservations
                  </p>
                ) : (
                  families.map(f => (
                    <div
                      key={f.id}
                      className="flex justify-between rounded-xl bg-white/5 p-3 text-sm"
                    >
                      <span>{f.id}</span>

                      <span className="text-slate-400">
                        {f.size} guests
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </motion.aside>
        )}
      </div>
    </section>
  )
}