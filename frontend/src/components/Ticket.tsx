import { motion } from "framer-motion"
import {
  Moon,
  Users,
  Clock,
  Accessibility,
  Printer,
  X,
  ShieldCheck,
} from "lucide-react"

import type { Family } from "../types"
import { formatTime } from "../api"

interface Props {
  family: Family
  rows: string[]
  onClose: () => void
}

export default function Ticket({
  family,
  rows,
  onClose,
}: Props) {
  const side = rows.length + 8

  const path = rows
    .map((row, y) =>
      [...row]
        .map((bit, x) =>
          bit === "1"
            ? `M${x + 4} ${y + 4}h1v1h-1z`
            : ""
        )
        .join("")
    )
    .join("")

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 overflow-y-auto">
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Family ticket"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="ticket-print relative my-auto w-full max-w-[420px] rounded-[30px] overflow-hidden bg-white text-[#091B30] shadow-2xl"
      >
        <div className="bg-[#102337] text-white p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Moon
                size={24}
                fill="#FFBC63"
                stroke="#FFBC63"
              />

              <span className="font-semibold tracking-[0.3em]">
                RAAT
              </span>
            </div>

            <button
              onClick={onClose}
              aria-label="Close ticket"
              className="print:hidden"
            >
              <X size={22} />
            </button>
          </div>

          <p className="mt-6 text-sm text-slate-300">
            Family ticket · परिवार पर्ची
          </p>

          <h2 className="mt-2 text-4xl font-semibold">
            {family.id}
          </h2>
        </div>

        <div className="p-6">
          <div className="flex justify-center">
            <svg
              viewBox={`0 0 ${side} ${side}`}
              shapeRendering="crispEdges"
              className="w-52 h-52"
              aria-label="Family QR code"
            >
              <rect
                width={side}
                height={side}
                fill="white"
              />

              <path d={path} fill="black" />
            </svg>
          </div>

          <p className="text-center text-sm text-slate-500 mt-2">
            Scan to check placement
          </p>

          <p className="text-center font-mono tracking-wider mt-2 text-sm">
            {family.key}
          </p>

          <div className="my-6 border-t-2 border-dashed border-slate-200" />

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2 text-slate-500">
                <Users size={18} />
                People
              </div>

              <strong>{family.size}</strong>
            </div>

            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2 text-slate-500">
                <Clock size={18} />
                Hospital reporting
              </div>

              <strong>{formatTime(family.minute)}</strong>
            </div>

            {family.access && (
              <div className="flex items-center gap-2 text-blue-600">
                <Accessibility size={18} />
                Wheelchair access required
              </div>
            )}
          </div>

          <div className="mt-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
            This ticket records your request. Please confirm
            your shelter assignment with a volunteer.
          </div>

          <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={16} />
            Keep your ticket private
          </div>

          <button
            onClick={() => window.print()}
            className="print:hidden mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-[#102337] py-4 font-semibold text-white"
          >
            <Printer size={19} />
            Print ticket
          </button>
        </div>
      </motion.div>
    </div>
  )
}