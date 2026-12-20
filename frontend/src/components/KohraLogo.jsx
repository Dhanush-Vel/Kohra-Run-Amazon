import React from 'react'

export default function KohraLogo({
  variant = 'dark',
  compact = false,
  size = 'md',
}) {
  const isLightBg = variant === 'light'
  const textColor = isLightBg ? 'text-[#1B274A]' : 'text-[#F6EEDD]'
  const subColor = isLightBg ? 'text-[#4A5576]' : 'text-[#E7D7BA]/70'
  const badgeSize = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-8 h-8' : 'w-9 h-9'

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      {/* Bespoke Kohra Run Emblem: Navy squircle + Sandal mist layers + Orange route arrow */}
      <svg
        viewBox="0 0 40 40"
        className={`${badgeSize} shrink-0 drop-shadow-sm`}
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="11"
          fill="#1B274A"
          stroke={isLightBg ? 'rgba(27,39,74,0.18)' : 'rgba(231,215,186,0.28)'}
          strokeWidth="1.5"
        />
        {/* Fog / mist bands */}
        <path
          d="M7 23.5c4.5-2.2 8.5 1.8 13 0s8.5-2.2 13 0"
          fill="none"
          stroke="#E7D7BA"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.5"
        />
        <path
          d="M8 29c4-1.8 8 1.5 12 0s8-1.8 12 0"
          fill="none"
          stroke="#E7D7BA"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.85"
        />
        {/* Rising route path cutting through fog */}
        <path
          d="M10 19L18.5 11.5L23.5 16.5L30.5 9.5"
          fill="none"
          stroke="#F38C2B"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="30.5" cy="9.5" r="2.6" fill="#F38C2B" />
      </svg>

      {!compact && (
        <span className="inline-flex flex-col leading-none">
          <span className={`font-display text-lg font-extrabold tracking-[-0.04em] flex items-baseline gap-1 ${textColor}`}>
            <span>kohra</span>
            <span className="font-serif italic font-normal text-[#F38C2B] text-[21px] tracking-normal">
              run
            </span>
          </span>
          <span className={`text-[9px] uppercase tracking-[0.2em] font-semibold mt-0.5 ${subColor}`}>
            Fog-Safe Dispatch
          </span>
        </span>
      )}
    </span>
  )
}
