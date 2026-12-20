import { useState } from "react"
import { motion } from "framer-motion"
import {
  Users,
  Accessibility,
  Clock,
  Minus,
  Plus,
  ArrowRight,
  ArrowLeft,
  Languages,
  Moon,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react"

interface Props {
  onBack: () => void
  register: (
    size: number,
    access: boolean,
    minute: number
  ) => Promise<string>
}

export default function Kiosk({
  onBack,
  register,
}: Props) {
  const [hindi, setHindi] = useState(false)
  const [size, setSize] = useState(2)
  const [access, setAccess] = useState(false)
  const [time, setTime] = useState("08:00")
  const [ticket, setTicket] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function submit() {
    if (busy || !time) return

    setBusy(true)
    setError("")

    try {
      const [h, m] = time.split(":").map(Number)

      const id = await register(
        size,
        access,
        h * 60 + m
      )

      setTicket(id)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Registration failed"
      )
    } finally {
      setBusy(false)
    }
  }

  function reset() {
    setSize(2)
    setAccess(false)
    setTime("08:00")
    setTicket("")
    setError("")
  }

  return (
    <div
      lang={hindi ? "hi" : "en"}
      className="min-h-screen bg-[#071522] text-white"
    >
      <header className="flex justify-between items-center px-[6%] py-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <Moon
            size={28}
            fill="#FFBC63"
            stroke="#FFBC63"
          />

          <span className="text-xl font-semibold tracking-[0.3em]">
            RAAT
          </span>
        </div>

        <button
          onClick={() => setHindi(!hindi)}
          className="flex items-center gap-2 px-5 py-3 rounded-xl border border-white/15 hover:bg-white/5"
        >
          <Languages size={20} />
          {hindi ? "English" : "हिन्दी"}
        </button>
      </header>

      <main className="max-w-2xl mx-auto px-5 py-12">
        <button
          onClick={onBack}
          disabled={busy}
          className="flex items-center gap-2 text-slate-400 mb-8 hover:text-white"
        >
          <ArrowLeft size={18} />
          {hindi ? "वापस जाएँ" : "Back"}
        </button>

        {ticket ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-[32px] bg-[#102337] border border-emerald-400/20 p-10 text-center"
          >
            <CheckCircle2
              size={65}
              className="mx-auto text-emerald-300"
            />

            <h1 className="mt-6 text-3xl font-semibold">
              {hindi
                ? "अनुरोध दर्ज हो गया"
                : "Request registered"}
            </h1>

            <p className="mt-4 text-slate-400">
              {hindi
                ? "आपकी टिकट संख्या"
                : "Your family ticket number"}
            </p>

            <p className="text-5xl font-semibold text-amber-300 mt-5 tracking-wider">
              {ticket}
            </p>

            <p className="mt-7 text-slate-300 leading-7">
              {hindi
                ? "कृपया स्वयंसेवक की पुष्टि की प्रतीक्षा करें। अभी बिस्तर आरक्षित नहीं हुआ है।"
                : "Please wait for a volunteer to confirm your placement. A bed has not yet been reserved."}
            </p>

            <button
              onClick={reset}
              className="mt-8 w-full bg-[#FFBC63] text-[#071522] font-semibold rounded-2xl py-4"
            >
              {hindi ? "नया अनुरोध" : "New registration"}
            </button>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p className="text-xs tracking-[0.2em] text-amber-300">
              {hindi ? "परिवार पंजीकरण" : "FAMILY KIOSK"}
            </p>

            <h1 className="mt-4 text-4xl md:text-5xl font-semibold tracking-tight leading-tight">
              {hindi
                ? "आपका परिवार, एक साथ।"
                : "Keep your family together."}
            </h1>

            <p className="mt-4 text-slate-400 leading-7">
              {hindi
                ? "रात में ठहरने के लिए अपनी जानकारी भरें।"
                : "Tell us what your family needs for tonight."}
            </p>

            <div className="mt-8 rounded-[30px] border border-white/10 bg-[#102337] p-6 md:p-8 space-y-8">

              <div>
                <div className="flex items-center gap-3">
                  <Users className="text-amber-300" />

                  <h2 className="font-semibold text-lg">
                    {hindi
                      ? "परिवार में कितने लोग हैं?"
                      : "How many people need shelter?"}
                  </h2>
                </div>

                <div className="mt-5 flex items-center justify-between bg-[#071522] rounded-2xl p-4">

                  <button
                    onClick={() => setSize(Math.max(1, size - 1))}
                    disabled={size === 1}
                    aria-label={hindi ? "घटाएँ" : "Decrease"}
                    className="rounded-xl p-4 bg-white/10 disabled:opacity-30"
                  >
                    <Minus size={24} />
                  </button>

                  <span className="text-4xl font-semibold">
                    {size}
                  </span>

                  <button
                    onClick={() => setSize(size + 1)}
                    aria-label={hindi ? "बढ़ाएँ" : "Increase"}
                    className="rounded-xl p-4 bg-white/10"
                  >
                    <Plus size={24} />
                  </button>
                </div>
              </div>

              <div className="border-t border-white/10" />

              <button
                onClick={() => setAccess(!access)}
                aria-pressed={access}
                className={`w-full flex items-center justify-between gap-4 rounded-2xl p-5 border transition ${
                  access
                    ? "border-sky-400 bg-sky-400/10"
                    : "border-white/10 bg-white/5"
                }`}
              >
                <div className="flex items-center gap-4 text-left">
                  <Accessibility
                    size={28}
                    className="text-sky-300 shrink-0"
                  />

                  <div>
                    <p className="font-semibold">
                      {hindi
                        ? "व्हीलचेयर की सुविधा"
                        : "Wheelchair access"}
                    </p>

                    <p className="mt-1 text-sm text-slate-400">
                      {hindi
                        ? "यदि आवश्यक हो तो चुनें"
                        : "Select if required"}
                    </p>
                  </div>
                </div>

                <div
                  className={`w-12 h-7 rounded-full p-1 shrink-0 ${
                    access ? "bg-sky-400" : "bg-slate-600"
                  }`}
                >
                  <motion.div
                    animate={{ x: access ? 20 : 0 }}
                    className="w-5 h-5 rounded-full bg-white"
                  />
                </div>
              </button>

              <div>
                <label
                  htmlFor="report-time"
                  className="flex items-center gap-3 font-semibold text-lg"
                >
                  <Clock className="text-emerald-300" />

                  {hindi
                    ? "सुबह अस्पताल कब पहुँचना है?"
                    : "When must you return to hospital?"}
                </label>

                <input
                  id="report-time"
                  type="time"
                  value={time}
                  onChange={e => setTime(e.target.value)}
                  className="mt-5 w-full bg-[#071522] border border-white/10 rounded-2xl p-5 text-xl outline-none focus:border-amber-300 [color-scheme:dark]"
                />
              </div>

              {error && (
                <p role="alert" className="text-red-300">
                  {error}
                </p>
              )}

              <button
                onClick={submit}
                disabled={busy || !time}
                className="w-full flex items-center justify-center gap-3 rounded-2xl py-5 bg-[#FFBC63] text-[#071522] font-semibold text-lg hover:bg-amber-300 disabled:opacity-50"
              >
                {busy
                  ? hindi ? "कृपया प्रतीक्षा करें" : "Registering..."
                  : hindi ? "टिकट बनाएँ" : "Create family ticket"}

                <ArrowRight size={22} />
              </button>
            </div>

            <div className="flex items-center justify-center gap-2 mt-7 text-sm text-slate-400">
              <ShieldCheck
                size={18}
                className="text-emerald-300"
              />

              {hindi
                ? "नाम या चिकित्सा जानकारी आवश्यक नहीं है।"
                : "No names or medical information required."}
            </div>
          </motion.div>
        )}
      </main>
    </div>
  )
}