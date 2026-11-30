import React from 'react'

export default function OutlinedTitle({
  as: Component = 'h1',
  children,
  size = 'md',
  className = '',
  ...props
}) {
  const sizeClasses = {
    sm: 'text-base font-bold',
    md: 'font-heading text-2xl font-bold tracking-tight',
    inner: 'font-heading text-2xl font-bold tracking-tight',
    xl: 'font-heading text-display font-extrabold tracking-tight',
  }

  return (
    <Component
      className={`inline-block font-heading text-white select-none ${sizeClasses[size] || sizeClasses.md
        } ${className}`}
      {...props}
    >
      {children}
    </Component>
  )
}
