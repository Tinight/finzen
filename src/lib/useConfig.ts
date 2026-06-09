'use client'
import { useState, useEffect } from 'react'

interface Config {
  notif_recorrencias: boolean
  notif_metas: boolean
  notif_vencimentos: boolean
  mostrar_saldos: boolean
  moeda_simbolo: string
  ia_auto_categoria: boolean
  ia_sugestao_recorrencia: boolean
  modo_privado: boolean
}

const CONFIG_PADRAO: Config = {
  notif_recorrencias: true,
  notif_metas: true,
  notif_vencimentos: true,
  mostrar_saldos: true,
  moeda_simbolo: 'R$',
  ia_auto_categoria: true,
  ia_sugestao_recorrencia: true,
  modo_privado: false,
}

export function useConfig() {
  const [config, setConfig] = useState<Config>(CONFIG_PADRAO)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('finzen-config')
      if (saved) setConfig({ ...CONFIG_PADRAO, ...JSON.parse(saved) })
    } catch { }
  }, [])

  return config
}

// Formata valor respeitando modo privado
export function formatarValor(valor: number, mostrarSaldos: boolean): string {
  if (!mostrarSaldos) return '••••'
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
