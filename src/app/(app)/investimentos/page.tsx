export const dynamic = 'force-dynamic'

export default function InvestimentosPage() {
  return (
    <div style={{ padding: 32 }}>
      <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Investimentos</div>
      <div style={{ fontSize: 28, fontWeight: 800, marginBottom: 24 }}>Investimentos</div>
      <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 48, textAlign: 'center', color: '#5a7aa8' }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>📈</div>
        <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Em construção</div>
        <div style={{ fontSize: 13 }}>Este módulo está sendo desenvolvido</div>
      </div>
    </div>
  )
}
