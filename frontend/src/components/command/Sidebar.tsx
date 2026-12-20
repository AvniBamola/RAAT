import {
  Moon,
  LayoutDashboard,
  Map,
  Users,
  Hospital,
  House,
  Route,
  HandHeart,
  Package,
  Sunrise,
  Snowflake,
  Zap,
  ChartColumn,
  History,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  X,
} from "lucide-react"

export type Page =
  | "overview"
  | "map"
  | "families"
  | "hospitals"
  | "shelters"
  | "allocation"
  | "assistance"
  | "inventory"
  | "returns"
  | "emergency"
  | "crisis"
  | "analytics"
  | "history"

export const pageTitles: Record<Page, string> = {
  overview: "City overview",
  map: "Live city map",
  families: "Family registry",
  hospitals: "Hospital network",
  shelters: "Shelter network",
  allocation: "Allocation engine",
  assistance: "Assistance queue",
  inventory: "Resource inventory",
  returns: "Morning recall",
  emergency: "Winter emergency",
  crisis: "Crisis simulator",
  analytics: "Impact analytics",
  history: "Incident history",
}

const groups = [
  {
    title: "Operations",
    items: [
      { id: "overview", icon: LayoutDashboard },
      { id: "map", icon: Map },
      { id: "families", icon: Users },
      { id: "hospitals", icon: Hospital },
      { id: "shelters", icon: House },
    ],
  },
  {
    title: "Coordination",
    items: [
      { id: "allocation", icon: Route },
      { id: "assistance", icon: HandHeart },
      { id: "inventory", icon: Package },
      { id: "returns", icon: Sunrise },
    ],
  },
  {
    title: "Winter response",
    items: [
      { id: "emergency", icon: Snowflake },
      { id: "crisis", icon: Zap },
    ],
  },
  {
    title: "Reporting",
    items: [
      { id: "analytics", icon: ChartColumn },
      { id: "history", icon: History },
    ],
  },
] as const

interface Props {
  page: Page
  onNavigate: (page: Page) => void
  collapsed: boolean
  toggle: () => void
  mobileOpen: boolean
  closeMobile: () => void
  logout: () => void
  busy: boolean
}

export default function Sidebar({
  page,
  onNavigate,
  collapsed,
  toggle,
  mobileOpen,
  closeMobile,
  logout,
  busy,
}: Props) {
  return (
    <>
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          className="rc-overlay"
          onClick={closeMobile}
        />
      )}

      <aside
        className={`rc-sidebar ${
          collapsed ? "rc-collapsed" : ""
        } ${mobileOpen ? "rc-mobile-open" : ""}`}
      >
        <div className="rc-brand">
          <Moon
            size={25}
            fill="#FFBD68"
            stroke="#FFBD68"
          />

          <span className="rc-nav-label">
            RAAT
          </span>

          <button
            className="rc-collapse-button"
            onClick={toggle}
            aria-label={
              collapsed
                ? "Expand sidebar"
                : "Collapse sidebar"
            }
          >
            {collapsed ? (
              <PanelLeftOpen size={18} />
            ) : (
              <PanelLeftClose size={18} />
            )}
          </button>

          <button
            className="rc-mobile-only"
            onClick={closeMobile}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav
          className="rc-navigation"
          aria-label="City Command"
        >
          {groups.map(group => (
            <div
              className="rc-nav-group"
              key={group.title}
            >
              <p className="rc-group-label">
                {group.title}
              </p>

              {group.items.map(item => {
                const Icon = item.icon

                return (
                  <button
                    key={item.id}
                    title={pageTitles[item.id]}
                    aria-label={pageTitles[item.id]}
                    aria-current={
                      page === item.id
                        ? "page"
                        : undefined
                    }
                    onClick={() => {
                      onNavigate(item.id)
                      closeMobile()
                    }}
                    className={`rc-nav-item ${
                      page === item.id
                        ? "rc-active"
                        : ""
                    }`}
                  >
                    <Icon size={18} />

                    <span className="rc-nav-label">
                      {pageTitles[item.id]}
                    </span>
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="rc-sidebar-bottom">
          <button
            className="rc-nav-item"
            onClick={logout}
            disabled={busy}
            title="End session"
            aria-label="End session"
          >
            <LogOut size={18} />

            <span className="rc-nav-label">
              End session
            </span>
          </button>

          <p className="rc-nav-label rc-version">
            Winter simulation · Dehradun
          </p>
        </div>
      </aside>
    </>
  )
}