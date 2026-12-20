import Volunteer from "./Volunteer"
import Ticket from "./Ticket"
import {
  getTicket,
  getEmergencyOptions,
} from "../api"
import type { Family } from "../types"
import Kiosk from "./Kiosk"
import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ArrowRight, LockKeyhole, Moon } from "lucide-react"
import { motion } from "framer-motion"
import Dashboard from "./Dashboard"
import { getShift, updateShift } from "../api"
import type { ShiftState, Operation, ApiArgs } from "../types"

interface Props {
  onBack: () => void
}

export default function Shift({ onBack }: Props) {
  const [pin, setPin] = useState("")
  const [kiosk, setKiosk] = useState(false)
  const [volunteer, setVolunteer] = useState(false)
  const [scanKey, setScanKey] = useState("")
  const [ticketData, setTicketData] = useState<{
    family: Family
    rows: string[]
  } | null>(null)
  const [state, setState] = useState<ShiftState | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const lock = useRef(false)
  
  useEffect(() => {
  function checkTicket() {
    const match = window.location.hash.match(
      /^#ticket=([a-f0-9]{16})$/i
    )

    if (match) {
      setScanKey(match[1].toLowerCase())
      setVolunteer(true)
      setKiosk(false)
      setTicketData(null)
    }
  }

  checkTicket()

  window.addEventListener("hashchange", checkTicket)

  return () => {
    window.removeEventListener("hashchange", checkTicket)
  }
}, [])

  async function login() {
    if (!pin.trim() || lock.current) return

    lock.current = true
    setBusy(true)
    setError("")

    try {
      const data = await getShift(pin)
      setState(data)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to open shift"
      )
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  async function run(
    op: Operation,
    args: ApiArgs = {}
  ) {
    if (!state) return

if (lock.current) {
  setError(
    "Another update is in progress. Please try again."
  )
  return
}

    lock.current = true
    setBusy(true)
    setError("")

    try {
      const data =
        op === "read"
          ? await getShift(pin, state.rev)
          : await updateShift(op, pin, state.rev, args)

      setState(data)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      )
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  const loggedIn = state !== null

  useEffect(() => {
    if (!loggedIn) return

    let active = true

    const timer = setInterval(async () => {
      if (document.hidden || lock.current) return

      lock.current = true

      try {
        const data = await getShift(pin)

        if (active) {
          setState(prev =>
            prev?.rev === data.rev ? prev : data
          )
        }
      } catch {
        if (active) {
          setError("Connection interrupted. Try refreshing.")
        }
      } finally {
        lock.current = false
      }
    }, 3000)

    return () => {
      active = false
      clearInterval(timer)
    }
  }, [loggedIn, pin])
  async function showTicket(
  family: Family,
  rev: number
) {
  try {
    const data = await getTicket(
      pin,
      rev,
      family.id
    )

    setTicketData({
      family,
      rows: data.rows,
    })
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to generate QR ticket"
    )
  }
}
  async function register(
  size: number,
  access: boolean,
  minute: number
): Promise<string> {
  if (!state || lock.current) {
    throw new Error("Please try again in a moment.")
  }

  lock.current = true
  setBusy(true)

  try {
    const data = await updateShift(
      "register",
      pin,
      state.rev,
      { size, access, minute }
    )

    setState(data)

    if (!data.created) {
      throw new Error("Ticket number unavailable. Check the family list before retrying.")
    }

    const family = data.requests.find(
  f => f.id === data.created
)

if (family) {
  await showTicket(family, data.rev)
}

return data.created
  } finally {
    lock.current = false
    setBusy(false)
  }
}

  function logout() {
    setState(null)
    setPin("")
    setError("")
    onBack()
  }
  if (state && volunteer) {
  return (
    <>
      <Volunteer
        key={scanKey}
        state={state}
        busy={busy}
        run={run}
        initialKey={scanKey}
        onBack={() => {
          setVolunteer(false)
          setScanKey("")

          window.history.replaceState(
            null,
            "",
            window.location.pathname
          )
        }}
      />

      {error && (
        <div
          role="alert"
          className="fixed bottom-5 left-5 right-5 bg-red-950 text-red-200 rounded-xl p-4"
        >
          {error}

          <button
            className="ml-4 underline"
            onClick={() => setError("")}
          >
            Dismiss
          </button>
        </div>
      )}
    </>
  )
}

  if (state && kiosk) {
  return (
    <>
      <Kiosk
        onBack={() => {
          setKiosk(false)
          setTicketData(null)
        }}
        register={register}
      />

      {ticketData && (
        <Ticket
          family={ticketData.family}
          rows={ticketData.rows}
          onClose={() => setTicketData(null)}
        />
      )}

      {error && (
        <div
          role="alert"
          className="fixed bottom-5 left-5 right-5 bg-red-950 text-red-200 rounded-xl p-4"
        >
          {error}
          <button
            className="ml-4 underline"
            onClick={() => setError("")}
          >
            Dismiss
          </button>
        </div>
      )}
    </>
  )
}
  if (state) {
    return (
      <>
        {error && (
          <div
            role="alert"
            className="bg-red-950 text-red-200 text-center p-3"
          >
            {error}
          </div>
        )}

        <Dashboard
            state={state}
            busy={busy}
            run={run}
            logout={logout}
            openKiosk={() => setKiosk(true)}
            openVolunteer={() => setVolunteer(true)}
            loadRecovery={rev =>
                getEmergencyOptions(pin, rev)
            }
/>
      </>
    )
  }

  return (
    <div className="min-h-screen bg-[#071522] text-white flex items-center justify-center px-5">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <button
          onClick={onBack}
          disabled={busy}
          className="flex items-center gap-2 mb-8 text-slate-400 hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to home
        </button>

        <div className="bg-[#102337] border border-white/10 rounded-[30px] p-8 md:p-10 shadow-2xl">
          <div className="flex items-center gap-3 mb-10">
            <Moon
              size={28}
              fill="#FFBC63"
              stroke="#FFBC63"
            />

            <span className="text-xl font-semibold tracking-[0.3em]">
              RAAT
            </span>
          </div>

          <div className="w-fit p-4 rounded-2xl bg-amber-400/10">
            <LockKeyhole
              size={26}
              className="text-amber-300"
            />
          </div>

          <h1 className="text-3xl font-semibold mt-6">
            Open your shift
          </h1>

          <p className="text-slate-400 mt-3 leading-6">
            Enter your demo access code to coordinate
            tonight's shelter operations.
          </p>

          <form
            className="mt-8"
            onSubmit={e => {
              e.preventDefault()
              login()
            }}
          >
            <label
              htmlFor="pin"
              className="text-sm text-slate-300"
            >
              Access code
            </label>

            <input
              id="pin"
              type="password"
              value={pin}
              onChange={e => setPin(e.target.value)}
              placeholder="Enter access code"
              required
              disabled={busy}
              className="mt-3 w-full rounded-xl bg-[#071522] border border-white/10 px-4 py-4 outline-none focus:border-amber-300 transition text-white placeholder:text-slate-500"
            />

            {error && (
              <p
                role="alert"
                className="mt-4 text-sm text-red-300"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy || !pin.trim()}
              className="mt-6 w-full rounded-xl bg-[#FFBC63] text-[#071522] py-4 font-semibold flex items-center justify-center gap-3 hover:bg-amber-300 transition disabled:opacity-50"
            >
              {busy ? "Connecting..." : "Enter dashboard"}
              <ArrowRight size={19} />
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-slate-500 mt-7">
          Winter simulation · Fictional data only
        </p>
      </motion.div>
    </div>
  )
}