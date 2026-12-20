import React, { useEffect, useRef } from 'react'
import { useTheme } from '../context/ThemeContext'

export default function SnowParticles() {
  const canvasRef = useRef(null)
  const { theme } = useTheme()

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let animId = null

    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const count = 32
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.4 + 0.6,
      vx: (Math.random() - 0.5) * 0.2,
      vy: Math.random() * 0.3 + 0.12,
    }))

    const fillStyle =
      theme === 'dark' ? 'rgba(231, 215, 186, 0.14)' : 'rgba(27, 39, 74, 0.04)'

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = fillStyle
      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        if (p.y > canvas.height) {
          p.y = -4
          p.x = Math.random() * canvas.width
        }
        if (p.x > canvas.width) p.x = 0
        if (p.x < 0) p.x = canvas.width
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fill()
      }
      animId = requestAnimationFrame(draw)
    }

    animId = requestAnimationFrame(draw)
    return () => {
      window.removeEventListener('resize', resize)
      if (animId) cancelAnimationFrame(animId)
    }
  }, [theme])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  )
}
