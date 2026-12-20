import { useEffect, useState } from "react"
import type { ReactNode } from "react"

import Sidebar from "./Sidebar"
import CommandHeader from "./CommandHeader"

import type { Page } from "./Sidebar"
import type { ShiftState } from "../../types"

import "./command-layout.css"

interface Props {
  state: ShiftState
  busy: boolean
  page: Page
  navigate: (page: Page) => void
  refresh: () => void
  logout: () => void
  openKiosk: () => void
  openVolunteer: () => void
  children: ReactNode
}

export default function CommandLayout({
  state,
  busy,
  page,
  navigate,
  refresh,
  logout,
  openKiosk,
  openVolunteer,
  children,
}: Props) {
  const [collapsed, setCollapsed] = useState(false)

  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileOpen(false)
      }
    }

    window.addEventListener("keydown", handleKey)

    return () =>
      window.removeEventListener("keydown", handleKey)
  }, [])

  return (
    <div
      className={`rc-shell ${
        collapsed ? "rc-shell-compact" : ""
      }`}
    >
      <Sidebar
        page={page}
        onNavigate={navigate}
        collapsed={collapsed}
        toggle={() => setCollapsed(v => !v)}
        mobileOpen={mobileOpen}
        closeMobile={() => setMobileOpen(false)}
        logout={logout}
        busy={busy}
      />

      <div className="rc-workspace">
        <CommandHeader
          state={state}
          page={page}
          busy={busy}
          openMenu={() => setMobileOpen(true)}
          refresh={refresh}
          openKiosk={openKiosk}
          openVolunteer={openVolunteer}
        />

        <main className="rc-main">
          {children}
        </main>

        <footer className="rc-footer">
          <span>
            RAAT · A Warmer Wait
          </span>

          <span>
            Fictional city simulation · Shift v{state.rev}
          </span>
        </footer>
      </div>
    </div>
  )
}