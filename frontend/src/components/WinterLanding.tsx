import {
  ArrowRight,
  MapPin,
  Moon,
  Snowflake,
  Thermometer,
} from "lucide-react"

import WinterScene from "./WinterScene"
import "./winter.css"

type Props = {
  onStart: () => void
}

export default function WinterLanding({ onStart }: Props) {
  return (
    <div className="winter-page">

      <div className="winter-art">
        <WinterScene />
      </div>

      <div className="winter-shade" />

      <div className="winter-particles" aria-hidden="true">
        {Array.from({ length: 42 }, (_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 37.7) % 100}%`,
              animationDelay: `${-(i * 1.7)}s`,
              animationDuration: `${14 + (i % 8) * 3}s`,
              width: `${1 + (i % 3)}px`,
              height: `${1 + (i % 3)}px`,
            }}
          />
        ))}
      </div>

      <header className="winter-header">
        <div className="winter-logo">
          <Moon size={29} fill="#FFBC63" strokeWidth={1.5} />

          <span>RAAT</span>

          <div className="winter-logo-divider" />

          <span lang="hi" className="winter-hindi">
            रात
          </span>
        </div>

        <div className="winter-location">
          <MapPin size={16} />
          Dehradun, Uttarakhand
        </div>
      </header>

      <main className="winter-content">
        <div className="winter-eyebrow">
          <span className="winter-line" />
          A WINTER NIGHT IN DEHRADUN
        </div>

        <h1>
          When the city
          <br />
          sleeps, some
          <br />
          families are
          <br />
          <em>still waiting.</em>
        </h1>

        <p className="winter-description">
          Outside a hospital, eight people are waiting
          in the cold. Seven beds are available.
          Help them find warmth, stay together and
          return in time for morning care.
        </p>

        <button
          type="button"
          className="winter-start"
          onClick={onStart}
        >
          Begin tonight's response
          <ArrowRight size={21} />
        </button>

        <div className="winter-note">
          <span />
          Interactive simulation · Fictional scenario
        </div>
      </main>

      <footer className="winter-footer">
        <div className="winter-details">
          <div>
            <small>DATE</small>
            <strong>24 December</strong>
          </div>

          <div>
            <small>LOCAL TIME</small>
            <strong>11:47 PM</strong>
          </div>

          <div>
            <small>TEMPERATURE</small>
            <strong>
              <Thermometer size={18} />
              4°C
            </strong>
          </div>

          <div>
            <small>CONDITIONS</small>
            <strong>
              <Snowflake size={17} />
              Cold & foggy
            </strong>
          </div>
        </div>

        <div className="winter-chapter">
          <span>01</span>
          <div />
          THE NIGHT BEGINS
        </div>
      </footer>

    </div>
  )
}