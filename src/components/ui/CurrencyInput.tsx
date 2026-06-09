'use client'
import { useState, useRef } from 'react'

interface Props {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  required?: boolean
  style?: React.CSSProperties
  disabled?: boolean
}

function formatarExibicao(cents: number): string {
  if (cents === 0) return ''
  const reais = cents / 100
  return reais.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function parseCurrency(formatted: string): number {
  if (!formatted) return 0
  const clean = formatted.replace(/\./g, '').replace(',', '.')
  return parseFloat(clean) || 0
}

export default function CurrencyInput({ value, onChange, placeholder = '0,00', required, style, disabled }: Props) {
  const [displayValue, setDisplayValue] = useState(() => {
    if (!value) return ''
    const num = parseFloat(value)
    if (!num) return ''
    return num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  })

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const onlyDigits = e.target.value.replace(/\D/g, '')
    if (!onlyDigits) { setDisplayValue(''); onChange(''); return }
    const cents = parseInt(onlyDigits, 10)
    const formatted = formatarExibicao(cents)
    setDisplayValue(formatted)
    onChange(String(cents / 100))
  }

  function handleBlur() {
    if (displayValue) {
      const num = parseCurrency(displayValue)
      if (num > 0) setDisplayValue(num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
    }
  }

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
      <span style={{ position: 'absolute', left: 14, fontSize: 13, color: '#5a7aa8', pointerEvents: 'none', userSelect: 'none' }}>R$</span>
      <input
        type="text"
        inputMode="numeric"
        value={displayValue}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        style={{ ...style, paddingLeft: 36 }}
      />
    </div>
  )
}
