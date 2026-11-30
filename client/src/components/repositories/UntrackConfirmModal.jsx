import React from 'react'
import { AlertTriangle, X } from 'lucide-react'

export default function UntrackConfirmModal({ isOpen, onClose, onConfirm, repoName, loading }) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-md rounded-[16px] bg-[#120206] border border-white/20 shadow-2xl p-6 relative text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shadow-lg">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Untrack Repository?</h3>
            <p className="text-xs text-white/60">Confirm cohort tracking modification</p>
          </div>
        </div>

        <p className="text-xs text-white/70 leading-relaxed mb-6 font-sans">
          Are you sure you want to stop tracking <strong className="text-white font-mono">{repoName}</strong>?
          Historical commits and student score points already registered in MongoDB will remain intact.
        </p>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-[8px] bg-white/[0.08] hover:bg-white/20 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="px-4 py-2 rounded-[8px] bg-amber-500 text-black font-bold text-xs hover:bg-amber-400 transition-colors shadow-md cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Untracking...' : 'Confirm Untrack'}
          </button>
        </div>
      </div>
    </div>
  )
}
