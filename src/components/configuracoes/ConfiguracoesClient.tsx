'use client'
import { useState, useEffect } from 'react'

interface Config {
  // Notificações
  notif_recorrencias: boolean
  notif_metas: boolean
  notif_vencimentos: boolean
  // Exibição
  mostrar_saldos: boolean
  moeda_simbolo: string
  // IA
  ia_auto_categoria: boolean
  ia_sugestao_recorrencia: boolean
  // Privacidade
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

const STORAGE_KEY = 'finzen-config'

function loadConfig(): Config {
  if (typeof window === 'undefined') return CONFIG_PADRAO
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? { ...CONFIG_PADRAO, ...JSON.parse(saved) } : CONFIG_PADRAO
  } catch { return CONFIG_PADRAO }
}

function saveConfig(config: Config) {
  if (typeof window === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}

export function useConfig(): Config {
  if (typeof window === 'undefined') return CONFIG_PADRAO
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? { ...CONFIG_PADRAO, ...JSON.parse(saved) } : CONFIG_PADRAO
  } catch { return CONFIG_PADRAO }
}

export default function ConfiguracoesClient() {
  const [config, setConfig] = useState<Config>(CONFIG_PADRAO)
  const [salvo, setSalvo] = useState(false)

  useEffect(() => { setConfig(loadConfig()) }, [])

  function atualizar(key: keyof Config, value: any) {
    const nova = { ...config, [key]: value }
    setConfig(nova)
    saveConfig(nova)
    setSalvo(true)
    setTimeout(() => setSalvo(false), 1500)
  }

  const Toggle = ({ label, desc, configKey, icon }: { label: string; desc?: string; configKey: keyof Config; icon: string }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 0', borderBottom: '1px solid #1a2540' }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <span style={{ fontSize: 20, marginTop: 2 }}>{icon}</span>
        <div>
          <div style={{ fontSize: 14, fontWeight: 500, color: '#e8f0ff' }}>{label}</div>
          {desc && <div style={{ fontSize: 12, color: '#5a7aa8', marginTop: 2 }}>{desc}</div>}
        </div>
      </div>
      <button
        onClick={() => atualizar(configKey, !config[configKey])}
        style={{ width: 48, height: 26, borderRadius: 13, border: 'none', background: config[configKey] ? '#00d4ff' : '#1a2540', cursor: 'pointer', position: 'relative', transition: 'background 0.2s', flexShrink: 0 }}
      >
        <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#fff', position: 'absolute', top: 3, left: config[configKey] ? 25 : 3, transition: 'left 0.2s' }} />
      </button>
    </div>
  )

  const Secao = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
    <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: '20px 22px', marginBottom: 16 }}>
      <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 4 }}>{titulo}</div>
      {children}
    </div>
  )

  return (
    <div style={{ padding: 'clamp(16px, 3vw, 32px)', maxWidth: 700 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>App</div>
          <div style={{ fontSize: 28, fontWeight: 800 }}>Configurações</div>
        </div>
        {salvo && (
          <div style={{ background: '#00e5a020', border: '1px solid #00e5a040', borderRadius: 10, padding: '6px 14px', fontSize: 12, color: '#00e5a0' }}>
            ✓ Salvo
          </div>
        )}
      </div>

      <Secao titulo="🔔 Notificações">
        <Toggle label="Recorrências vencendo" desc="Avisa quando um gasto fixo está próximo do vencimento" configKey="notif_recorrencias" icon="🔁" />
        <Toggle label="Alertas de metas" desc="Avisa quando está perto do limite de uma meta" configKey="notif_metas" icon="🎯" />
        <Toggle label="Vencimentos de financiamentos" desc="Avisa antes do vencimento de parcelas" configKey="notif_vencimentos" icon="🏦" />
      </Secao>

      <Secao titulo="🤖 Inteligência Artificial">
        <Toggle label="Categorização automática" desc="A IA sugere a categoria ao digitar a descrição" configKey="ia_auto_categoria" icon="🗂" />
        <Toggle label="Sugestão de recorrência" desc="A IA identifica automaticamente gastos mensais fixos" configKey="ia_sugestao_recorrencia" icon="✦" />
      </Secao>

      <Secao titulo="👁 Exibição">
        <Toggle label="Mostrar saldos" desc="Oculta os valores monetários para privacidade" configKey="mostrar_saldos" icon="💰" />
        <Toggle label="Modo privado" desc="Borra os valores em telas compartilhadas" configKey="modo_privado" icon="🔒" />
      </Secao>

      <Secao titulo="📱 Atalhos e Gestos">
        <div style={{ padding: '12px 0', borderBottom: '1px solid #1a2540' }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <span style={{ fontSize: 20 }}>📲</span>
            <div>
              <div style={{ fontSize: 14, fontWeight: 500, color: '#e8f0ff' }}>Instalar como app</div>
              <div style={{ fontSize: 12, color: '#5a7aa8', marginTop: 2 }}>
                Android: menu ⋮ → "Adicionar à tela inicial"<br />
                iPhone: compartilhar ⬆ → "Adicionar à Tela de Início"<br />
                PC: ícone ⊕ na barra de endereço
              </div>
            </div>
          </div>
        </div>
        <div style={{ padding: '12px 0' }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <span style={{ fontSize: 20 }}>🔄</span>
            <div>
              <div style={{ fontSize: 14, fontWeight: 500, color: '#e8f0ff' }}>Widget Android</div>
              <div style={{ fontSize: 12, color: '#5a7aa8', marginTop: 2 }}>
                Instale o app → segure a tela inicial → Widgets → Finzen
              </div>
            </div>
          </div>
        </div>
      </Secao>

      <Secao titulo="ℹ️ Sobre">
        <div style={{ padding: '8px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            ['Versão', '1.0.0'],
            ['Plano', 'Pessoal'],
            ['Ambiente', 'Produção'],
          ].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: '#5a7aa8' }}>{k}</span>
              <span style={{ color: '#e8f0ff' }}>{v}</span>
            </div>
          ))}
          <div style={{ marginTop: 8 }}>
            <a href="/perfil" style={{ fontSize: 13, color: '#00d4ff', textDecoration: 'none' }}>Ir para Perfil e Backup →</a>
          </div>
        </div>
      </Secao>
    </div>
  )
}
