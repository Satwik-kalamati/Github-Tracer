import React, { useState } from 'react'
import {
  X,
  Plus,
  Search,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Star,
  GitFork,
  FolderKanban,
  GitBranch,
} from 'lucide-react'
import { GlassCard, Button, Badge } from '../shared'
import { api } from '../../services/api'

export default function TrackNewRepositoryModal({ isOpen, onClose, notify, onRepoTracked }) {
  const [repoInput, setRepoInput] = useState('')
  const [courseRef, setCourseRef] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [tracking, setTracking] = useState(false)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState(null)

  if (!isOpen) return null

  const handleVerify = async (e) => {
    e?.preventDefault()
    if (!repoInput.trim()) return

    setVerifying(true)
    setError(null)
    setPreview(null)

    try {
      const res = await api.verifyRepository(repoInput.trim())
      setPreview(res)
    } catch (err) {
      setError(err.message || 'Could not verify repository on GitHub.')
    } finally {
      setVerifying(false)
    }
  }

  const handleTrack = async () => {
    if (!preview) return

    setTracking(true)
    setError(null)

    try {
      await api.trackRepository({
        repoInput: preview.fullName || repoInput.trim(),
        courseRef: courseRef.trim(),
      })
      notify?.(`Repository '${preview.fullName}' is now actively tracked!`)
      onRepoTracked?.()
      onClose()
    } catch (err) {
      setError(err.message || 'Failed to track repository.')
    } finally {
      setTracking(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg rounded-[16px] bg-[#120206] border border-white/20 shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#c8102e] to-[#ff4d6a] flex items-center justify-center shadow-lg shadow-[#c8102e]/30">
            <FolderKanban className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-[10px] font-mono tracking-widest text-[#ff4d6a] uppercase">
              Course Codebase Registry
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white">Track New Repository</h2>
          </div>
        </div>

        <p className="text-xs text-white/70 leading-relaxed mb-5">
          Enter a repository name (<code className="text-[#ff4d6a] font-mono">owner/repo</code>) or full GitHub URL.
          The system will verify the repository against GitHub REST API and begin syncing telemetry.
        </p>

        {/* Input Form */}
        <form onSubmit={handleVerify} className="space-y-4 mb-5">
          <div>
            <label className="block text-xs font-bold text-white/80 uppercase tracking-wider mb-1.5">
              Repository Name or GitHub URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={repoInput}
                onChange={(e) => {
                  setRepoInput(e.target.value)
                  setPreview(null)
                  setError(null)
                }}
                placeholder="e.g. facebook/react or https://github.com/org/repo"
                className="flex-1 px-3 py-2 rounded-[8px] bg-white/[0.06] border border-white/15 text-xs text-white placeholder-white/40 focus:outline-none focus:border-[#c8102e]"
              />
              <button
                type="submit"
                disabled={verifying || !repoInput.trim()}
                className="px-4 py-2 rounded-[8px] bg-white/[0.08] hover:bg-white hover:text-[#c8102e] border border-white/20 text-xs font-bold text-white transition-all disabled:opacity-50 cursor-pointer"
              >
                {verifying ? 'Checking...' : 'Verify'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-white/80 uppercase tracking-wider mb-1.5">
              Course or Capstone Project Tag (Optional)
            </label>
            <input
              type="text"
              value={courseRef}
              onChange={(e) => setCourseRef(e.target.value)}
              placeholder="e.g. CS401 - Advanced Distributed Systems"
              className="w-full px-3 py-2 rounded-[8px] bg-white/[0.06] border border-white/15 text-xs text-white placeholder-white/40 focus:outline-none focus:border-[#c8102e]"
            />
          </div>
        </form>

        {/* Error message */}
        {error && (
          <div className="p-3 mb-4 rounded-lg bg-red-500/10 border border-red-500/30 flex items-center gap-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Verified Preview Card */}
        {preview && (
          <div className="p-4 rounded-xl bg-white/[0.04] border border-emerald-500/30 mb-5 relative animate-in fade-in duration-150">
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex items-center gap-2.5">
                <img
                  src={preview.owner?.avatarUrl || 'https://github.com/identicons/user.png'}
                  alt={preview.owner?.login}
                  className="w-8 h-8 rounded-full border border-white/20"
                />
                <div>
                  <a
                    href={preview.htmlUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold text-sm text-white hover:text-[#ff4d6a] transition-colors flex items-center gap-1"
                  >
                    <span>{preview.fullName}</span>
                    <ExternalLink className="w-3 h-3 text-white/50" />
                  </a>
                  <span className="text-[10px] text-white/50 font-mono">
                    Branch: {preview.defaultBranch}
                  </span>
                </div>
              </div>

              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold uppercase">
                Verified
              </span>
            </div>

            {preview.description ? (
              <p className="text-xs text-white/70 line-clamp-2 my-2 font-sans">
                {preview.description}
              </p>
            ) : null}

            <div className="pt-2 border-t border-white/10 flex items-center gap-4 text-xs font-mono text-white/70">
              <span className="text-emerald-400 font-semibold">{preview.primaryLanguage}</span>
              <span className="flex items-center gap-1">
                <Star className="w-3 h-3 text-amber-400" />
                <span>{preview.stars}</span>
              </span>
              <span className="flex items-center gap-1">
                <GitFork className="w-3 h-3 text-sky-400" />
                <span>{preview.forks}</span>
              </span>
              <span>{preview.openIssues} open issues</span>
            </div>
          </div>
        )}

        {/* Action Footer */}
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
            disabled={!preview || tracking}
            onClick={handleTrack}
            className="px-5 py-2 rounded-[8px] bg-gradient-to-r from-[#c8102e] to-[#ff4d6a] text-white font-bold text-xs hover:brightness-110 transition-all shadow-lg shadow-[#c8102e]/30 disabled:opacity-50 cursor-pointer"
          >
            {tracking ? 'Ingesting Repository...' : 'Track & Initialize Sync'}
          </button>
        </div>
      </div>
    </div>
  )
}
