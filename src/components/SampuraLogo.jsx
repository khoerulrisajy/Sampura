import React from 'react'
import { Link } from 'react-router-dom'

/**
 * SampuraLogo Component
 * Uses the exact master logo asset provided from design.
 * @param {string} variant - 'default' (dark green) or 'white' (for dark green backgrounds)
 * @param {string} size - 'sm', 'md', 'lg', 'xl'
 * @param {boolean} iconOnly - only show the truck icon
 * @param {string} className - extra container classes
 */
export default function SampuraLogo({
  variant = 'default',
  size = 'md',
  iconOnly = false,
  className = '',
  to = '/',
}) {
  const isWhite = variant === 'white'
  
  const heightClasses = {
    sm: 'h-7',
    md: 'h-9',
    lg: 'h-11',
    xl: 'h-14',
  }[size] || 'h-9'

  const src = iconOnly
    ? isWhite
      ? '/truck-icon-white.png'
      : '/truck-icon.png'
    : isWhite
    ? '/logo-white.png'
    : '/logo.png'

  const content = (
    <img
      src={src}
      alt="Sampura Logo"
      className={`${heightClasses} w-auto object-contain transition-transform group-hover:scale-105 duration-200 ${className}`}
      loading="eager"
    />
  )

  if (to) {
    return (
      <Link to={to} className="inline-flex items-center group focus:outline-hidden">
        {content}
      </Link>
    )
  }

  return content
}
