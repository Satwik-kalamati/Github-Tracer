import React from 'react'

/**
 * Shared <Toggle /> Switch Component
 *
 * Specifications:
 * - 44x24px track
 * - 20px white circular knob
 * - OFF: track rgba(255, 255, 255, 0.18), knob left
 * - ON: track #c8102e, knob right
 * - 150ms smooth transition
 * - Accessible: role="switch", aria-checked, keyboard navigable
 */
export default function Toggle({
  checked = false,
  onChange,
  disabled = false,
  ariaLabel = 'Toggle switch',
  id,
  className = '',
}) {
  const handleClick = (e) => {
    e.stopPropagation()
    if (!disabled && onChange) {
      onChange(!checked)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      if (!disabled && onChange) {
        onChange(!checked)
      }
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      id={id}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={`relative inline-flex items-center shrink-0 w-[44px] h-[24px] rounded-full p-[2px] transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#1a0208] ${
        disabled ? 'opacity-40 cursor-not-allowed' : ''
      } ${
        checked ? 'bg-[#c8102e]' : 'bg-white/[0.18]'
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none inline-block w-[20px] h-[20px] rounded-full bg-white shadow-md transform transition-transform duration-150 ease-in-out ${
          checked ? 'translate-x-[20px]' : 'translate-x-0'
        }`}
      />
    </button>
  )
}
