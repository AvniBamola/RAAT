import {
  Menu,
  RefreshCw,
  Moon,
  Snowflake,
  Sunrise,
  UserPlus,
  HandHeart,
} from "lucide-react"

import { formatTime } from "../../api"

import type { ShiftState } from "../../types"
import { pageTitles } from "./Sidebar"
import type { Page } from "./Sidebar"

interface Props {
  state: ShiftState
  page: Page
  busy: boolean
  openMenu: () => void
  refresh: () => void
  openKiosk: () => void
  openVolunteer: () => void
}

export default function CommandHeader({
  state,
  page,
  busy,
  openMenu,
  refresh,
  openKiosk,
  openVolunteer,
}: Props) {
  const morning =
    state.time >= 1770 && state.time < 2160

  const WeatherIcon = state.coldWave
    ? Snowflake
    : morning
    ? Sunrise
    : Moon

  return (
    <header className="rc-header">
      <div className="rc-header-left">
        <button
          className="rc-mobile-only"
          onClick={openMenu}
          aria-label="Open navigation"
        >
          <Menu size={22} />
        </button>

        <div>
          <div className="rc-eyebrow">
            Dehradun · City Command
          </div>

          <h1>{pageTitles[page]}</h1>
        </div>
      </div>

      <div className="rc-header-actions">
        <div
          className={`rc-weather ${
            state.coldWave ? "rc-freezing" : ""
          }`}
        >
          <WeatherIcon size={19} />

          <div>
            <strong>
              {state.temperature}°C
            </strong>

            <small>
              {formatTime(state.time)} IST
            </small>
          </div>
        </div>

        <button
          className="rc-icon-button"
          onClick={refresh}
          disabled={busy}
          title={`Refresh shift v${state.rev}`}
          aria-label="Refresh shift"
        >
          <RefreshCw
            size={17}
            className={busy ? "rc-spin" : ""}
          />
        </button>

        <button
          className="rc-secondary"
          onClick={openVolunteer}
          disabled={busy}
        >
          <HandHeart size={17} />

          <span className="rc-action-label">
            Volunteer
          </span>
        </button>

        <button
          className="rc-primary"
          onClick={openKiosk}
          disabled={busy}
        >
          <UserPlus size={17} />

          <span className="rc-action-label">
            New family
          </span>
        </button>
      </div>
    </header>
  )
}