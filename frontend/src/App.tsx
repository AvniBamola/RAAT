import Shift from "./components/Shift"
import { useState } from "react"
import { motion } from "framer-motion"
import {
  Moon,
  ArrowRight,
  Users,
  BedDouble,
  Clock,
  HeartHandshake,
  Accessibility,
  MapPin,
} from "lucide-react"

function App() {
  const [started, setStarted] = useState(
  () => /^#ticket=[a-f0-9]{16}$/i.test(window.location.hash)
)

  if (started) {
  return <Shift onBack={() => setStarted(false)} />
  }
  const shelters = [
    { name: "Asha", beds: 2, walk: 15, accessible: true },
    { name: "Kiran", beds: 3, walk: 8, accessible: false },
    { name: "Noor", beds: 2, walk: 12, accessible: false },
  ]

  return (
    <div className="min-h-screen bg-[#071522] text-white">
      <header className="flex items-center justify-between px-[7%] py-7 border-b border-white/10">
        <div className="flex items-center gap-3">
          <Moon
            size={30}
            fill="#FFBC63"
            stroke="#FFBC63"
          />

          <span className="text-2xl font-semibold tracking-[0.28em]">
            RAAT
          </span>
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-300">
          <span className="h-2 w-2 rounded-full bg-amber-300" />
          Winter simulation
        </div>
      </header>

      {!started ? (
        <main className="relative overflow-hidden">
          <div className="absolute top-0 right-0 h-[600px] w-[600px] rounded-full bg-blue-500/10 blur-[130px] pointer-events-none" />

          <div className="relative grid lg:grid-cols-2 gap-16 items-center max-w-[1500px] mx-auto px-[7%] py-20 lg:py-32">

            <motion.div
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/5 px-4 py-2 text-xs tracking-widest text-amber-200">
                <Moon size={14} />
                WINTER NIGHT RESPONSE
              </div>

              <h1 className="mt-8 text-5xl sm:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.1]">
                No family
                <br />
                should wait
                <br />
                <span className="text-[#FFBC63]">
                  in the cold.
                </span>
              </h1>

              <p className="mt-7 max-w-md text-lg leading-8 text-slate-400">
                RAAT helps hospital volunteers find overnight
                shelter for families, keep them together and
                coordinate their return the next morning.
              </p>

              <button
                onClick={() => setStarted(true)}
                className="mt-9 flex items-center gap-5 rounded-2xl bg-[#FFBC63] px-7 py-4 font-semibold text-[#071522] transition hover:bg-amber-300 hover:-translate-y-1"
              >
                Explore tonight's shift
                <ArrowRight size={20} />
              </button>

              <p className="mt-5 text-sm text-slate-500">
                Interactive preview · Fictional data
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8 }}
              className="relative rounded-[32px] border border-white/10 bg-gradient-to-br from-[#17334C] to-[#0B1D2E] p-7 sm:p-10 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-400">
                    Tonight's scenario
                  </p>

                  <h2 className="mt-2 text-4xl font-semibold">
                    11:47 PM
                  </h2>
                </div>

                <div className="rounded-2xl bg-amber-300/10 p-4">
                  <Moon
                    size={32}
                    className="text-amber-300"
                  />
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 text-sm text-slate-400">
                <MapPin size={16} />
                Dehradun · Simulated hospital campus
              </div>

              <div className="my-8 border-t border-white/10" />

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white/5 p-5">
                  <Users className="text-amber-300" />

                  <p className="mt-5 text-4xl font-semibold">
                    08
                  </p>

                  <p className="mt-2 text-sm text-slate-400">
                    People waiting
                  </p>
                </div>

                <div className="rounded-2xl bg-white/5 p-5">
                  <BedDouble className="text-emerald-300" />

                  <p className="mt-5 text-4xl font-semibold">
                    07
                  </p>

                  <p className="mt-2 text-sm text-slate-400">
                    Available beds
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-4">
                  <Accessibility
                    size={20}
                    className="text-sky-300"
                  />

                  <span className="text-sm text-slate-300">
                    One family needs wheelchair access
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <Clock
                    size={20}
                    className="text-amber-300"
                  />

                  <span className="text-sm text-slate-300">
                    First hospital return at 8:00 AM
                  </span>
                </div>
              </div>

              <div className="mt-8 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-5">
                <div className="flex items-center gap-3">
                  <HeartHandshake className="text-emerald-300" />

                  <p className="font-medium text-emerald-200">
                    Can we shelter more people without
                    splitting families?
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </main>
      ) : (
        <main className="max-w-[1400px] mx-auto px-[7%] py-16">
          <button
            onClick={() => setStarted(false)}
            className="mb-8 text-slate-400 hover:text-white"
          >
            ← Back to overview
          </button>

          <h1 className="text-4xl font-semibold">
            Tonight's shelters
          </h1>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {shelters.map((s) => (
              <div
                key={s.name}
                className="rounded-3xl border border-white/10 bg-white/5 p-7"
              >
                <BedDouble className="text-amber-300" />

                <h2 className="mt-5 text-2xl font-semibold">
                  {s.name}
                </h2>

                <p className="mt-3 text-slate-400">
                  {s.beds} beds · {s.walk} min walk
                </p>

                {s.accessible && (
                  <p className="mt-3 text-emerald-300">
                    Wheelchair accessible
                  </p>
                )}
              </div>
            ))}
          </div>
        </main>
      )}

      <footer className="border-t border-white/10 px-[7%] py-6 text-sm text-slate-500">
        RAAT · A warmer wait · Winter Hacks 2026
      </footer>
    </div>
  )
}

export default App