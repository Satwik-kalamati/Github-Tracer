import React from 'react'

export default function GlassCard({
  as: Component = 'div',
  children,
  hoverable = true,
  className = '',
  padding = 'p-5 md:p-6',
  ...props
}) {
  return (
    <Component
      className={`rounded-[12px] bg-surface border border-border shadow-md transition-all duration-200 text-text ${hoverable
        ? 'hover:-translate-y-[2px] hover:border-white/20 hover:shadow-lg'
        : ''
        } ${padding} ${className}`}
      {...props}
    >
      {children}
    </Component>
  )
}
