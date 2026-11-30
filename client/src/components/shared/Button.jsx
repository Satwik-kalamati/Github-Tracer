import React from 'react'
import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'

/**
 * Shared Button Component
 * Typography: Inter 14px, weight 600, tracking 0.01em
 * Landing hero buttons: 16px (size="lg")
 */
export default function Button({
  variant = 'primary', // 'primary' | 'secondary' | 'ghost' | 'danger'
  size = 'md', // 'sm' | 'md' | 'lg'
  to,
  href,
  onClick,
  disabled = false,
  loading = false,
  icon: Icon,
  iconRight: IconRight,
  children,
  className = '',
  type = 'button',
  ...props
}) {
  const baseClasses =
    'inline-flex items-center justify-center font-body text-button font-semibold tracking-[0.01em] rounded-[8px] cursor-pointer transition-all duration-200 select-none focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none'

  const sizeClasses = {
    sm: 'text-body-sm px-3.5 py-1.5 gap-1.5',
    md: 'text-button px-4 py-2 gap-2',
    lg: 'text-base px-6 py-3.5 gap-2.5', // 16px for hero buttons
  }

  const variantClasses = {
    primary:
      'bg-accent text-white hover:bg-rose-700 active:translate-y-0 shadow-sm border border-transparent',
    secondary:
      'bg-transparent text-text border border-border hover:bg-surface-2 active:translate-y-0 shadow-sm',
    ghost:
      'bg-transparent text-text hover:bg-surface-2 border border-transparent',
    danger:
      'bg-transparent text-rose-400 border border-rose-500/30 hover:bg-rose-500/10 active:translate-y-0',
  }

  const combinedClasses = `${baseClasses} ${sizeClasses[size] || sizeClasses.md} ${variantClasses[variant]} ${className}`

  const content = (
    <>
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : (
        Icon && <Icon className="w-4 h-4 shrink-0" />
      )}
      <span>{children}</span>
      {IconRight && !loading && <IconRight className="w-4 h-4 shrink-0" />}
    </>
  )

  if (to) {
    return (
      <Link to={to} className={combinedClasses} {...props}>
        {content}
      </Link>
    )
  }

  if (href) {
    return (
      <a href={href} className={combinedClasses} target="_blank" rel="noreferrer" {...props}>
        {content}
      </a>
    )
  }

  return (
    <button
      type={type}
      className={combinedClasses}
      onClick={onClick}
      disabled={disabled || loading}
      {...props}
    >
      {content}
    </button>
  )
}
