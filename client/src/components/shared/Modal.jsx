import React, { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'

export function Modal({
  isOpen,
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-xl',
}) {
  const visible = isOpen ?? open
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && visible) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [visible, onClose])

  if (!visible) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
        {/* Backdrop blur */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-md transition-opacity"
        />

        {/* Modal Surface */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className={`relative w-full ${maxWidth} rounded-[14px] bg-surface border border-border p-6 sm:p-7 shadow-2xl backdrop-blur-xl z-10 text-text`}
        >
          <div className="flex items-start justify-between gap-4 mb-5 border-b border-border pb-4">
            <div>
              {title && (
                <h2 className="text-xl sm:text-2xl font-bold font-sans tracking-tight text-text">
                  {title}
                </h2>
              )}
              {subtitle && <p className="text-xs sm:text-sm text-white/60 mt-1">{subtitle}</p>}
            </div>
            <button
              onClick={onClose}
              className="text-white/60 hover:text-white p-1.5 rounded-md hover:bg-white/10 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div>{children}</div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}

export function Drawer({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
}) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-[#1a0208]/80 backdrop-blur-sm"
        />

        {/* Drawer surface */}
        <motion.aside
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-full max-w-md bg-[#22030a]/95 border-l border-white/20 h-full p-6 sm:p-7 shadow-2xl backdrop-blur-2xl z-10 overflow-y-auto text-white flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-3 mb-6 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-xl font-bold font-sans text-white">{title}</h2>
                {subtitle && <p className="text-xs text-white/60 mt-0.5">{subtitle}</p>}
              </div>
              <button
                onClick={onClose}
                className="text-white/60 hover:text-white p-1.5 rounded-md hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Close drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div>{children}</div>
          </div>
        </motion.aside>
      </div>
    </AnimatePresence>
  )
}

export default Modal

