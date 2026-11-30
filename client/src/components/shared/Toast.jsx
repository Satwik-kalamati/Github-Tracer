import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react'

export default function Toast({
  message,
  type = 'success', // 'success' | 'warning' | 'error' | 'info'
  onClose,
  duration = 3500,
}) {
  if (!message) return null

  const icons = {
    success: CheckCircle2,
    warning: AlertTriangle,
    error: AlertCircle,
    info: Info,
  }

  const colors = {
    success: 'border-[#34d399]/40 text-[#34d399]',
    warning: 'border-[#fbbf24]/40 text-[#fbbf24]',
    error: 'border-[#fb7185]/40 text-[#fb7185]',
    info: 'border-white/40 text-white',
  }

  const IconComponent = icons[type] || CheckCircle2

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 25, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-[10px] bg-[#22030a]/92 border border-white/25 backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.55)] text-white font-sans max-w-md"
      >
        <IconComponent className={`w-5 h-5 shrink-0 ${colors[type] || 'text-white'}`} />
        <span className="text-sm font-medium leading-snug">{message}</span>
        {onClose && (
          <button
            onClick={onClose}
            className="text-white/50 hover:text-white p-1 rounded transition-colors ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </motion.div>
    </AnimatePresence>
  )
}
