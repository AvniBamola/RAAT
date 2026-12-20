import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  LockKeyhole,
  Moon,
  Hospital,
} from "lucide-react"

import { motion } from "framer-motion"

import Volunteer from "./Volunteer"
import VolunteerDispatch from "./VolunteerDispatch"
import Ticket from "./Ticket"
import Kiosk from "./Kiosk"
import Dashboard from "./Dashboard"
import FacilityDesk from "./FacilityDesk"
import PortalHub from "./PortalHub"

import type { Portal } from "./PortalHub"

import {
  getShift,
  updateShift,
  getTicket,
  getEmergencyOptions,
} from "../api"

import type {
  Family,
  ShiftState,
  Operation,
  ApiArgs,
} from "../types"

interface Props {
  onBack: () => void
}

export default function Shift({ onBack }: Props) {
  const [pin, setPin] = useState("")

  const [portal, setPortal] =
  useState<Portal | "dispatch" | null>(null)

  const [previous, setPrevious] =
    useState<"command" | null>(null)

  const [zone, setZone] =
    useState<number | null>(null)

  const [scanKey, setScanKey] = useState("")

  const [ticketData, setTicketData] = useState<{
    family: Family
    rows: string[]
  } | null>(null)

  const [state, setState] =
    useState<ShiftState | null>(null)

  const [busy, setBusy] = useState(false)

  const [error, setError] = useState("")

  const [offline, setOffline] = useState(false)

  const lock = useRef(false)

  useEffect(() => {
    function checkTicket() {
      const match = window.location.hash.match(
        /^#ticket=([a-f0-9]{16})$/i
      )

      if (!match) return

      setScanKey(match[1].toLowerCase())
      setPortal("volunteer")
      setPrevious(null)
      setZone(null)
      setTicketData(null)
    }

    checkTicket()

    window.addEventListener(
      "hashchange",
      checkTicket
    )

    return () => {
      window.removeEventListener(
        "hashchange",
        checkTicket
      )
    }
  }, [])

  function clearTicketLink() {
    if (
      /^#ticket=[a-f0-9]{16}$/i.test(
        window.location.hash
      )
    ) {
      window.history.replaceState(
        null,
        "",
        window.location.pathname +
          window.location.search
      )
    }
  }

  async function login() {
    if (!pin.trim() || lock.current) return

    lock.current = true
    setBusy(true)
    setError("")

    try {
      const data = await getShift(pin)

      setState(data)
      setOffline(false)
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
          : await updateShift(
              op,
              pin,
              state.rev,
              args
            )

      setState(data)
      setOffline(false)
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

          setOffline(false)
        }
      } catch {
        if (active) {
          setOffline(true)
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
    } catch {
      setError(
        `${family.id} was registered, but its QR ticket could not be generated. Do not register again.`
      )
    }
  }

  async function register(
    size: number,
    access: boolean,
    minute: number
  ): Promise<string> {
    if (!state || lock.current) {
      throw new Error(
        "Please try again in a moment."
      )
    }

    if (zone === null) {
      throw new Error(
        "Please select your hospital."
      )
    }

    lock.current = true
    setBusy(true)
    setError("")

    try {
      const args = {
        size,
        access,
        minute,
        zone,
      }

      const data = await updateShift(
        "register",
        pin,
        state.rev,
        args
      )

      setState(data)

      if (!data.created) {
        throw new Error(
          "Ticket number unavailable. Check the family list before retrying."
        )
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

  function openPortal(next: Portal) {
    setPrevious(null)
    setPortal(next)
    setZone(null)
    setScanKey("")
    setTicketData(null)
    setError("")

    window.scrollTo(0, 0)
  }

  function backToHub() {
    if (busy) return

    clearTicketLink()

    setPortal(null)
    setPrevious(null)
    setZone(null)
    setScanKey("")
    setTicketData(null)
    setError("")

    window.scrollTo(0, 0)
  }

  function closeWorkspace() {
    if (busy) return

    clearTicketLink()

    setPortal(previous)
    setPrevious(null)
    setZone(null)
    setScanKey("")
    setTicketData(null)
    setError("")

    window.scrollTo(0, 0)
  }

  function logout() {
    if (busy) return

    clearTicketLink()

    setState(null)
    setPin("")
    setPortal(null)
    setPrevious(null)
    setZone(null)
    setScanKey("")
    setTicketData(null)
    setError("")
    setOffline(false)

    onBack()
  }

  if (state) {
    return (
      <>
        {offline && (
          <div
            role="status"
            className="bg-amber-950 text-amber-200 text-center p-3"
          >
            Connection interrupted. Showing the last
            synchronized shift. Retrying automatically.
          </div>
        )}

        {portal === null && (
          <PortalHub
            state={state}
            onSelect={openPortal}
            logout={logout}
          />
        )}

        {portal === "hospital" && (
          <FacilityDesk
            key="hospital"
            state={state}
            mode="hospital"
            busy={busy}
            run={run}
            onBack={backToHub}
          />
        )}

        {portal === "shelter" && (
          <FacilityDesk
            key="shelter"
            state={state}
            mode="shelter"
            busy={busy}
            run={run}
            onBack={backToHub}
          />
        )}

        {portal === "volunteer" && (
          <Volunteer
            key={scanKey}
            state={state}
            busy={busy}
            run={run}
            initialKey={scanKey}
            onBack={closeWorkspace}
          />
        )}

        {portal === "family" && zone === null && (
          <div className="min-h-screen bg-[#071522] text-white px-6 py-12">
            <div className="max-w-3xl mx-auto">
              <button
                onClick={closeWorkspace}
                className="flex items-center gap-2 text-slate-300 hover:text-white"
              >
                <ArrowLeft size={18} />
                Back
              </button>

              <div className="mt-12 flex items-center gap-3">
                <Moon
                  size={28}
                  fill="#FFBC63"
                  stroke="#FFBC63"
                />

                <span className="tracking-[0.3em] font-semibold">
                  RAAT
                </span>
              </div>

              <h1 className="mt-8 text-3xl md:text-5xl font-semibold">
                Which hospital are you at?
              </h1>

              <p
                lang="hi"
                className="mt-4 text-xl text-amber-200"
              >
                आप किस अस्पताल में हैं?
              </p>

              <p className="mt-4 text-slate-400">
                Choose your hospital to find suitable
                overnight accommodation nearby.
              </p>

              <div className="mt-9 grid gap-4">
                {state.zones.map(z => (
                  <button
                    key={z.id}
                    onClick={() => setZone(z.id)}
                    className="flex items-center justify-between gap-4 rounded-3xl border border-white/10 bg-[#102337] p-6 text-left hover:border-amber-300/60 transition"
                  >
                    <div className="flex items-center gap-5">
                      <div className="rounded-2xl bg-sky-400/10 p-4">
                        <Hospital
                          size={25}
                          className="text-sky-300"
                        />
                      </div>

                      <div>
                        <h2 className="text-lg font-semibold">
                          {z.hospital}
                        </h2>

                        <p className="mt-1 text-sm text-slate-400">
                          {z.name} · Dehradun
                        </p>
                      </div>
                    </div>

                    <ArrowRight
                      size={21}
                      className="text-amber-300"
                    />
                  </button>
                ))}
              </div>

              <p className="mt-8 text-sm text-slate-400">
                Fictional hospital network · Winter simulation
              </p>
            </div>
          </div>
        )}

        {portal === "family" && zone !== null && (
          <>
            <Kiosk
              onBack={() => {
                if (busy) return

                setZone(null)
                setTicketData(null)
                setError("")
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
          </>
        )}
        {portal === "dispatch" && (
  <VolunteerDispatch
    state={state}
    busy={busy || offline}
    run={run}
    onBack={() => {
      setPortal("command")
      setError("")
      window.scrollTo(0, 0)
    }}
  />
)}
        {portal === "command" && (
          <>
            <div className="bg-[#071522] px-[5%] pt-4 flex justify-between">
              <button
                onClick={backToHub}
                disabled={busy}
                className="flex items-center gap-2 text-sm text-amber-200 hover:text-white"
              >
                <ArrowLeft size={16} />
                All portals
              </button>

             <button
              disabled={busy}
              onClick={() => {
                setPortal("dispatch")
                setError("")
                window.scrollTo(0, 0)
              }}
              className="flex items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-300/10 px-4 py-2 text-sm font-medium text-amber-200 hover:bg-amber-300/20"
            >
              Volunteer dispatch
              <ArrowRight size={16} />
            </button>
            </div>

            <Dashboard
              state={state}
              busy={busy}
              run={run}
              logout={logout}
              openKiosk={() => {
                setPrevious("command")
                setZone(null)
                setPortal("family")
              }}
              openVolunteer={() => {
                setPrevious("command")
                setScanKey("")
                setPortal("volunteer")
              }}
              loadRecovery={rev =>
                getEmergencyOptions(pin, rev)
              }
            />
          </>
        )}

        {error && (
          <div
            role="alert"
            className="fixed bottom-5 left-5 right-5 z-[100] mx-auto max-w-2xl bg-red-950 text-red-100 border border-red-400/20 rounded-xl p-4 shadow-xl"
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

  return (
    <div className="min-h-screen bg-[#071522] text-white flex items-center justify-center px-5 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <button
          onClick={logout}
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
            Enter your access code to join Dehradun's
            simulated winter response network.
          </p>

          <form
            className="mt-8"
            onSubmit={e => {
              e.preventDefault()
              void login()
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
              className="mt-3 w-full rounded-xl bg-[#071522] border border-white/10 px-4 py-4 outline-none focus:border-amber-300 text-white"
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
              className="mt-6 w-full rounded-xl bg-[#FFBC63] text-[#071522] py-4 font-semibold flex items-center justify-center gap-3 hover:bg-amber-300 disabled:opacity-50"
            >
              {busy
                ? "Connecting..."
                : scanKey
                ? "Open ticket"
                : "Enter RAAT"}

              <ArrowRight size={19} />
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-slate-400 mt-7">
          Winter simulation · Fictional data only
        </p>
      </motion.div>
    </div>
  )
}