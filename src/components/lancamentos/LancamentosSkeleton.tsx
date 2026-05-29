'use client'
import React from 'react'

export default function LancamentosSkeleton() {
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <div style={{ ...pulse, width: 80, height: 11, marginBottom: 10 }} />
          <div style={{ ...pulse, width: 220, height: 32 }} />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ ...pulse, width: 80, height: 42, borderRadius: 12 }} />
          <div style={{ ...pulse, width: 80, height: 42, borderRadius: 12 }} />
          <div style={{ ...pulse, width: 170, height: 42, borderRadius: 12 }} />
        </div>
      </div>

      {/* Seletor de período */}
      <div style={{ ...cardStyle, padding: '14px 18px', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ ...pulse, width: 60, height: 12 }} />
          <div style={{ display: 'flex', gap: 6, flex: 1, flexWrap: 'wrap' }}>
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} style={{ ...pulse, width: 45, height: 26, borderRadius: 20 }} />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} style={{ ...pulse, width: 55, height: 26, borderRadius: 20 }} />
            ))}
          </div>
        </div>
      </div>

      {/* Busca e filtros */}
      <div style={{ ...cardStyle, padding: '14px 18px', marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ flex: 1 }}><div style={{ ...pulse, width: '100%', height: 40, borderRadius: 10 }} /></div>
          <div style={{ ...pulse, width: 100, height: 40, borderRadius: 10 }} />
        </div>
      </div>

      {/* Filtros rápidos */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} style={{ ...pulse, width: 65, height: 28, borderRadius: 20 }} />
        ))}
      </div>

      {/* KPIs Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} style={{ ...cardStyle, padding: '14px 16px' }}>
            <div style={{ ...pulse, width: 60, height: 10, marginBottom: 8 }} />
            <div style={{ ...pulse, width: '70%', height: 24 }} />
          </div>
        ))}
      </div>

      {/* Tabela de Lançamentos */}
      <div style={{ ...cardStyle, padding: 0, overflow: 'hidden' }}>
        {/* Table Header */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 2fr 1fr 1fr 90px', padding: '12px 20px', background: '#111827', borderBottom: '1px solid #1a2540' }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: i === 4 ? 'flex-end' : 'flex-start' }}>
              <div style={{ ...pulse, width: 70, height: 10 }} />
            </div>
          ))}
          <div />
        </div>

        {/* Table Rows */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 2fr 1fr 1fr 90px', padding: '13px 20px', alignItems: 'center', borderBottom: '1px solid #1a2540' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ ...pulse, width: 32, height: 32, borderRadius: 9 }} />
                <div>
                  <div style={{ ...pulse, width: 130, height: 12, marginBottom: 6 }} />
                  <div style={{ ...pulse, width: 70, height: 9 }} />
                </div>
              </div>
              <div><div style={{ ...pulse, width: 60, height: 18, borderRadius: 20 }} /></div>
              <div><div style={{ ...pulse, width: 100, height: 11 }} /></div>
              <div><div style={{ ...pulse, width: 70, height: 11 }} /></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}><div style={{ ...pulse, width: 60, height: 13 }} /></div>
              <div style={{ display: 'flex', gap: 5, justifyContent: 'flex-end' }}>
                <div style={{ ...pulse, width: 28, height: 28, borderRadius: 7 }} />
                <div style={{ ...pulse, width: 28, height: 28, borderRadius: 7 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
