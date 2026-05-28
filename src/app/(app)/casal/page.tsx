import ModoCasal from '@/components/casal/ModoCasal'
export const dynamic = 'force-dynamic'

export default function CasalPage() {
  return (
    <div style={{ padding: 32, maxWidth: 900 }}>
      <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Compartilhado</div>
      <div style={{ fontSize: 28, fontWeight: 800, marginBottom: 28 }}>Modo Casal</div>
      <ModoCasal />
    </div>
  )
}
