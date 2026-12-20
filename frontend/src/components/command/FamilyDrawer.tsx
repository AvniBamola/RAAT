import { useEffect, useRef } from "react"
import { X, Accessibility } from "lucide-react"

import {
  formatTime,
  formatDuration,
  getLeaveTime,
  getWaitingMinutes,
} from "../../api"

import type {
  Family,
  ShiftState,
  Operation,
  ApiArgs,
} from "../../types"

interface Props {
  state: ShiftState
  family: Family
  busy: boolean
  close: () => void
  run: (
    op: Operation,
    args?: ApiArgs
  ) => Promise<void>
}

export default function FamilyDrawer({
  state,
  family,
  busy,
  close,
  run,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current

    element?.showModal()

    return () => {
      element?.close()
    }
  }, [])

  const zone = state.zones.find(
    z => z.id === family.zone
  )

  const site =
    family.bed !== null
      ? state.sites[family.bed]
      : null

  const explanation =
    state.proposal.explanations[family.id]

  const leave = getLeaveTime(
    family,
    state.sites
  )

  const waiting =
    !family.back && family.bed === null

  const journey = [
    {
      label: "Registered",
      time: family.arrival,
    },
    {
      label: "Blanket delivered",
      time: family.blanketAt,
    },
    {
      label: "Warm drink delivered",
      time: family.drinkAt,
    },
    {
      label: "Reservation recorded",
      time: family.reservedAt,
    },
    {
      label: "Departed for hospital",
      time: family.departedAt,
    },
    {
      label: "Hospital return confirmed",
      time: family.returnedAt,
    },
  ]
    .filter(
      (item): item is { label: string; time: number } =>
        typeof item.time === "number" &&
        item.time <= state.time
    )
    .sort((a, b) => a.time - b.time)

  function deliver(op: "blanket" | "drink") {
    const item =
      op === "blanket" ? "blankets" : "warm drinks"

    if (
      window.confirm(
        `Confirm ${item} were delivered to ${family.id}?`
      )
    ) {
      void run(op, {
        id: family.id,
        key: family.key,
      })
    }
  }

  return (
    <dialog
      ref={dialog}
      className="rc-drawer"
      aria-labelledby="family-title"
      onCancel={e => {
        e.preventDefault()
        close()
      }}
    >
      <div className="rc-between">
        <div>
          <p className="rc-eyebrow">
            Family record
          </p>

          <h2 id="family-title">
            {family.id}
          </h2>
        </div>

        <button
          className="rc-icon-button"
          aria-label="Close family details"
          onClick={close}
        >
          <X size={19} />
        </button>
      </div>

      <div className="rc-drawer-section">
        <h3>Registration details</h3>

        <div className="rc-resource-row">
          <span>Hospital</span>
          <strong>{zone?.hospital}</strong>
        </div>

        <div className="rc-resource-row">
          <span>Family size</span>
          <strong>{family.size}</strong>
        </div>

        <div className="rc-resource-row">
          <span>Reporting time</span>
          <strong>{formatTime(family.minute)}</strong>
        </div>

        {family.access && (
          <p className="rc-access">
            <Accessibility size={18} />
            Wheelchair access required
          </p>
        )}
      </div>

      <div className="rc-drawer-section">
        <h3>Accommodation</h3>

        <div className="rc-resource-row">
          <span>Status</span>

          <strong>
            {family.back
              ? "Returned"
              : family.departed
              ? "Departed"
              : site
              ? "Reserved"
              : "Waiting"}
          </strong>
        </div>

        {site && (
          <div className="rc-resource-row">
            <span>Facility</span>
            <strong>{site.name}</strong>
          </div>
        )}

        {waiting && (
          <div className="rc-resource-row">
            <span>Current wait</span>

            <strong>
              {formatDuration(
                getWaitingMinutes(family, state.time)
              )}
            </strong>
          </div>
        )}

        {leave !== null && !family.back && (
          <div className="rc-resource-row">
            <span>Leave by</span>

            <strong>{formatTime(leave)}</strong>
          </div>
        )}

        {family.heatingReview && (
          <p className="rc-warning">
            Heating conditions require review.
          </p>
        )}

        {family.preparing && (
          <p className="rc-warning">
            Emergency facility is being prepared.
          </p>
        )}

        {explanation && waiting && (
          <div className="rc-explanation">
            <h3>Planner recommendation</h3>

            <strong>{explanation.decision}</strong>

            <ul>
              {explanation.reasons.map((reason, i) => (
                <li key={i}>{reason}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="rc-drawer-section">
        <h3>Winter assistance</h3>

        <div className="rc-resource-row">
          <span>Blanket</span>

          <strong>
            {family.helped
              ? "Delivered"
              : "No delivery recorded"}
          </strong>
        </div>

        <div className="rc-resource-row">
          <span>Warm drink</span>

          <strong>
            {family.drink
              ? "Delivered"
              : "No delivery recorded"}
          </strong>
        </div>

        {waiting && (
          <div className="rc-button-row">
            {!family.helped && (
              <button
                className="rc-secondary"
                disabled={
                  busy ||
                  state.inventory.blankets <= 0
                }
                onClick={() => deliver("blanket")}
              >
                Confirm blanket
              </button>
            )}

            {!family.drink && (
              <button
                className="rc-secondary"
                disabled={
                  busy ||
                  state.inventory.drinks <= 0
                }
                onClick={() => deliver("drink")}
              >
                Confirm drink
              </button>
            )}
          </div>
        )}
      </div>

      <div className="rc-drawer-section">
        <h3>Recorded journey</h3>

        {journey.map(item => (
          <div
            className="rc-event"
            key={item.label}
          >
            <time>{formatTime(item.time)}</time>

            <strong>{item.label}</strong>
          </div>
        ))}
      </div>

      {!family.back && !family.departed && (
        <button
          className="rc-secondary"
          disabled={busy || family.minute < 30}
          onClick={() => {
            if (
              window.confirm(
                `Move ${family.id}'s appointment 30 minutes earlier?`
              )
            ) {
              void run("earlier", {
                id: family.id,
              })
            }
          }}
        >
          Move appointment 30 minutes earlier
        </button>
      )}
    </dialog>
  )
}