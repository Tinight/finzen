'use client'
import React from 'react'

export default function DashboardSkeleton() {
  const pulseStyle = `
    @keyframes pulse {
      0%, 100% { opacity: 0.25; }
      50% { opacity: 0.55; }
    }
  `

  const pulse = {
    animation: 'pulse 1.6s cubic-bezier(0.4, 0, 0.6, 1) infinite',
    background: '#1b2640',
    borderRadius: 8,
  }

  const cardStyle: React.CSSProperties = {
    background: '#0d1220',
    border: '1px solid #1a2540',
    borderRadius: 16,
    padding: 20,
  }

  return (
    <div style={{ padding: 32, maxWidth: 1200, color: '#e8f0ff' }}>
      <style>{pulseStyle}</style>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <div style={{ ...pulse, width: 80, height: 11, marginBottom: 10 }} />
          <div style={{ ...pulse, width: 180, height: 32 }} />
        </div>
        <div style={{ ...pulse, width: 170, height: 42, borderRadius: 12 }} />
      </div>

      {/* KPIs Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} style={cardStyle}>
            <div style={{ ...pulse, width: '60%', height: 10, marginBottom: 14 }} />
            <div style={{ ...pulse, width: '80%', height: 28, marginBottom: 8 }} />
            <div style={{ ...pulse, width: '40%', height: 10 }} />
          </div>
        ))}
      </div>

      {/* Middle Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        {/* Cofres Card */}
        <div style={{ ...cardStyle, padding: 22 }}>
          <div style={{ ...pulse, width: 100, height: 14, marginBottom: 22 }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ ...pulse, width: 36, height: 36, borderRadius: 10 }} />
                  <div>
                    <div style={{ ...pulse, width: 90, height: 12, marginBottom: 6 }} />
                    <div style={{ ...pulse, width: 50, height: 10 }} />
                  </div>
                </div>
                <div style={{ ...pulse, width: 70, height: 14 }} />
              </div>
            ))}
          </div>
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #1a2540', display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ ...pulse, width: 100, height: 11 }} />
            <div style={{ ...pulse, width: 80, height: 15 }} />
          </div>
        </div>

        {/* Categoria Card */}
        <div style={{ ...cardStyle, padding: 22 }}>
          <div style={{ ...pulse, width: 140, height: 14, marginBottom: 20 }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginTop: 10 }}>
            {/* Chart Circle */}
            <div style={{ ...pulse, width: 120, height: 120, borderRadius: '50%', flexShrink: 0 }} />
            {/* Categories Details List */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ ...pulse, width: 8, height: 8, borderRadius: '50%' }} />
                    <div style={{ ...pulse, width: 80, height: 11 }} />
                  </div>
                  <div style={{ ...pulse, width: 50, height: 11 }} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Lançamentos Card */}
      <div style={{ ...cardStyle, padding: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
          <div style={{ ...pulse, width: 150, height: 14 }} />
          <div style={{ ...pulse, width: 80, height: 12 }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 2fr 1fr 1fr', padding: 12, alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ ...pulse, width: 32, height: 32, borderRadius: 9 }} />
                <div>
                  <div style={{ ...pulse, width: 110, height: 12, marginBottom: 6 }} />
                  <div style={{ ...pulse, width: 60, height: 9 }} />
                </div>
              </div>
              <div><div style={{ ...pulse, width: 60, height: 18, borderRadius: 20 }} /></div>
              <div><div style={{ ...pulse, width: 120, height: 11 }} /></div>
              <div><div style={{ ...pulse, width: 80, height: 11 }} /></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}><div style={{ ...pulse, width: 60, height: 13 }} /></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
