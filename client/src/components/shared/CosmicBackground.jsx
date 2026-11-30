import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

export default function CosmicBackground({
  variant = 'full', // 'full' | 'dim' | 'fixed'
  className = '',
  children,
}) {
  const [photoLoaded, setPhotoLoaded] = useState(false)
  const shouldReduceMotion = useReducedMotion()

  // Generate 150 deterministic procedural twinkling star coordinates
  const stars = useMemo(() => {
    return Array.from({ length: 150 }, (_, i) => {
      const seed = (i * 9301 + 49297) % 233280
      const x = ((seed % 1000) / 10).toFixed(2)
      const y = (((seed * 7) % 850) / 10).toFixed(2)
      const size = (0.8 + ((seed % 20) / 10)).toFixed(1)
      const opacity = (0.3 + ((seed % 70) / 100)).toFixed(2)
      const duration = (2.5 + ((seed % 40) / 10)).toFixed(1)
      const delay = (((seed % 35) / 10)).toFixed(1)

      return { id: i, x, y, size, opacity, duration, delay }
    })
  }, [])

  const isDim = variant === 'dim' || variant === 'dimmed'
  const isFixed = variant === 'fixed' || isDim

  if (isDim) {
    // Inner pages: flat var(--bg) in light mode; subtle cosmic gradient and stars in dark mode
    return (
      <div
        className={`fixed inset-0 pointer-events-none z-0 overflow-hidden ${className}`}
        style={{ backgroundColor: 'var(--bg)' }}
        aria-hidden="true"
      >
        {/* Dark-mode only cosmic background overlays */}
        <div className="hidden dark:block absolute inset-0 w-full h-full">
          {/* Base vertical gradient: #3a0510 at top to #1a0208 at bottom */}
          <div
            data-cosmic-overlay="true"
            className="absolute inset-0 w-full h-full transition-opacity duration-300"
            style={{
              background:
                'linear-gradient(to bottom, #3a0510 0%, #28040d 35%, #1e030a 65%, #1a0208 100%)',
            }}
          />

          {/* Subtle red radial glow (rgba(200, 16, 46, 0.25)) behind the page header */}
          <div
            data-cosmic-overlay="true"
            className="absolute inset-x-0 top-0 h-[420px] transition-opacity duration-300"
            style={{
              background:
                'radial-gradient(ellipse 70% 45% at 50% 12%, rgba(200, 16, 46, 0.25) 0%, rgba(139, 10, 30, 0.10) 50%, transparent 80%)',
            }}
          />

          {/* Very faint twinkling stars at 25% opacity */}
          <div className="absolute inset-0 w-full h-full opacity-25">
            <svg
              className="w-full h-full"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {stars.slice(0, 100).map((star) => (
                <circle
                  key={star.id}
                  cx={`${star.x}%`}
                  cy={`${star.y}%`}
                  r={star.size}
                  fill="#ffffff"
                  opacity={star.opacity}
                />
              ))}
            </svg>
          </div>

          {/* Subtle dark mountain horizon at bottom */}
          <svg
            className="absolute bottom-0 left-0 w-full h-48 opacity-30"
            viewBox="0 0 1440 280"
            preserveAspectRatio="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <polygon
              points="0,280 0,160 180,100 340,150 520,80 700,140 880,70 1060,150 1240,90 1440,140 1440,280"
              fill="#2a0309"
            />
            <polygon
              points="0,280 0,210 120,160 260,195 410,145 560,185 710,135 860,180 1010,145 1160,190 1310,155 1440,185 1440,280"
              fill="#160206"
            />
          </svg>
        </div>

        {children && <div className="relative z-10">{children}</div>}
      </div>
    )
  }

  // Full variant (Landing Hero & Login): Clean generated background (no text anywhere in it)
  return (
    <div
      className={`relative w-full overflow-hidden ${isFixed ? 'fixed inset-0 pointer-events-none z-0' : 'min-h-full'
        } ${className}`}
      style={{
        backgroundColor: 'var(--bg)',
      }}
    >
      {/* Background container with subtle 20s zoom */}
      <motion.div
        className="absolute inset-0 w-full h-full"
        animate={
          shouldReduceMotion
            ? {}
            : {
              scale: [1, 1.04, 1],
            }
        }
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        {/* Optional Clean User Photo at /assets/hero.jpg (only if added later, no text) */}
        <img
          src="/assets/hero.jpg"
          alt=""
          onLoad={() => setPhotoLoaded(true)}
          onError={() => setPhotoLoaded(false)}
          className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500 ${photoLoaded ? 'opacity-70' : 'hidden opacity-0'
            }`}
          aria-hidden="true"
        />

        {/* Clean Generated Cosmic Sky & Starfield */}
        <div className="absolute inset-0 w-full h-full pointer-events-none">
          {/* Deep Milky Way Glow Bands */}
          <div
            className="absolute inset-0 opacity-60"
            style={{
              background:
                'radial-gradient(ellipse 75% 55% at 50% 25%, rgba(255, 120, 150, 0.40) 0%, rgba(200, 16, 46, 0.28) 45%, transparent 75%)',
            }}
          />

          {/* 150 Twinkling White Star Dots */}
          <svg
            className="absolute inset-0 w-full h-full"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {stars.map((star) => (
              <circle
                key={star.id}
                cx={`${star.x}%`}
                cy={`${star.y}%`}
                r={star.size}
                fill="#ffffff"
                opacity={star.opacity}
              >
                {!shouldReduceMotion && (
                  <animate
                    attributeName="opacity"
                    values={`${star.opacity}; 0.15; ${star.opacity}`}
                    dur={`${star.duration}s`}
                    begin={`${star.delay}s`}
                    repeatCount="indefinite"
                  />
                )}
              </circle>
            ))}
          </svg>

          {/* Diagonal Shooting Star Streak (Upper Right) */}
          {!shouldReduceMotion && (
            <div className="shooting-star-container absolute top-6 right-16 w-64 h-32 pointer-events-none overflow-visible">
              <div className="shooting-star" />
            </div>
          )}

          {/* 3 Layered SVG Mountain Silhouettes + Pine Tree Strip in Progressively Darker Reds */}
          <svg
            className="absolute bottom-0 left-0 w-full h-72 sm:h-80 md:h-[420px]"
            viewBox="0 0 1440 450"
            preserveAspectRatio="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* Layer 1: Back Mountain Ridge (deep maroon #4a0612) */}
            <polygon
              points="0,450 0,250 180,160 340,235 520,120 680,205 840,95 1020,225 1180,130 1340,215 1440,175 1440,450"
              fill="#4a0612"
              opacity="0.90"
            />
            {/* Snow Peak Accents on Back Ridge */}
            <polygon
              points="520,120 490,155 550,155"
              fill="#ffffff"
              opacity="0.35"
            />
            <polygon
              points="840,95 805,135 875,135"
              fill="#ffffff"
              opacity="0.45"
            />
            <polygon
              points="1180,130 1150,165 1210,165"
              fill="#ffffff"
              opacity="0.30"
            />

            {/* Layer 2: Middle Mountain Ridge (dark red #2e040c) */}
            <polygon
              points="0,450 0,300 140,230 290,285 460,190 620,275 790,180 960,265 1120,200 1290,285 1440,240 1440,450"
              fill="#2e040c"
              opacity="0.95"
            />

            {/* Layer 3: Foreground Mountain Silhouette (#1a0208) */}
            <polygon
              points="0,450 0,370 90,330 190,365 290,320 400,355 530,310 660,350 800,300 940,345 1070,315 1200,350 1330,320 1440,345 1440,450"
              fill="#1a0208"
            />

            {/* Pine Tree Silhouette Strip at the very bottom (#120105) */}
            <path
              d="M0,450 L0,405 L12,388 L24,407 L36,385 L48,409 L60,390 L72,411 L84,386 L96,412 L108,382 L120,410 L1440,410 L1440,450 Z"
              fill="#120105"
            />
          </svg>
        </div>

        {/* Theme Red Gradient Overlay */}
        <div
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{
            background:
              'linear-gradient(to bottom, rgba(200, 16, 46, 0.55) 0%, rgba(139, 10, 30, 0.70) 35%, rgba(42, 3, 9, 0.88) 70%, #1a0208 100%)',
          }}
        />

        {/* Soft Vignette Overlay */}
        <div
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 140px rgba(26, 2, 8, 0.70)',
          }}
        />
      </motion.div>

      {/* Foreground Content */}
      <div className="relative z-10 w-full">{children}</div>

      {/* Shooting Star Animation */}
      <style>{`
        .shooting-star {
          position: absolute;
          top: 0;
          right: 0;
          width: 140px;
          height: 2px;
          background: linear-gradient(90deg, rgba(255, 255, 255, 0) 0%, #ffffff 80%, #ff4d6a 100%);
          transform: rotate(-32deg);
          box-shadow: 0 0 10px #ffffff, 0 0 20px #ff4d6a;
          opacity: 0;
          animation: shoot 9s infinite ease-in-out;
        }

        @keyframes shoot {
          0%, 65% {
            opacity: 0;
            transform: translate(60px, -40px) rotate(-32deg) scaleX(0.2);
          }
          70% {
            opacity: 1;
          }
          78% {
            opacity: 0;
            transform: translate(-320px, 220px) rotate(-32deg) scaleX(1);
          }
          100% {
            opacity: 0;
            transform: translate(-320px, 220px) rotate(-32deg) scaleX(1);
          }
        }
      `}</style>
    </div>
  )
}
