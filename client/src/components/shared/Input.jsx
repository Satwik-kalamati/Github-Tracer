import React, { forwardRef } from 'react'

export const Input = forwardRef(function Input(
  {
    label,
    error,
    helperText,
    icon: Icon,
    className = '',
    containerClassName = '',
    ...props
  },
  ref
) {
  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <label className="text-xs uppercase font-semibold tracking-wider text-text font-sans">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {Icon && (
          <div className="absolute left-3.5 text-text-muted pointer-events-none">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <input
          ref={ref}
          className={`w-full bg-surface border ${error ? 'border-rose-500' : 'border-border'
            } rounded-[8px] text-text placeholder:text-text-muted text-sm px-3.5 py-2.5 font-sans transition-all duration-150 focus:border-accent focus:bg-surface focus:outline-none focus:ring-1 focus:ring-accent ${Icon ? 'pl-10' : ''
            } ${className}`}
          {...props}
        />
      </div>
      {error && <span className="text-xs text-rose-500 font-sans mt-0.5">{error}</span>}
      {helperText && !error && (
        <span className="text-xs text-text-muted font-sans mt-0.5">{helperText}</span>
      )}
    </div>
  )
})

export const Textarea = forwardRef(function Textarea(
  {
    label,
    error,
    helperText,
    className = '',
    containerClassName = '',
    rows = 3,
    ...props
  },
  ref
) {
  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <label className="text-xs uppercase font-semibold tracking-wider text-text font-sans">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        rows={rows}
        className={`w-full bg-surface border ${error ? 'border-rose-500' : 'border-border'
          } rounded-[8px] text-text placeholder:text-text-muted text-sm p-3 font-sans transition-all duration-150 focus:border-accent focus:bg-surface focus:outline-none focus:ring-1 focus:ring-accent resize-y ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-rose-500 font-sans mt-0.5">{error}</span>}
      {helperText && !error && (
        <span className="text-xs text-text-muted font-sans mt-0.5">{helperText}</span>
      )}
    </div>
  )
})

export const Select = forwardRef(function Select(
  {
    label,
    error,
    children,
    className = '',
    containerClassName = '',
    ...props
  },
  ref
) {
  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <label className="text-xs uppercase font-semibold tracking-wider text-text font-sans">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          className={`w-full bg-surface border ${error ? 'border-rose-500' : 'border-border'
            } rounded-[8px] text-text text-sm px-3.5 py-2.5 font-sans transition-all duration-150 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent cursor-pointer appearance-none ${className}`}
          {...props}
        >
          {children}
        </select>
        <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-text-muted text-xs">
          ▼
        </div>
      </div>
      {error && <span className="text-xs text-rose-500 font-sans mt-0.5">{error}</span>}
    </div>
  )
})
