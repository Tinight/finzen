'use client'
import { useState } from 'react'
import type { Categoria } from '@/types'
import { api } from '@/lib/api'

interface Perfil { id: string; nome: string; email: string; created_at: string }
interface Props { perfil: Perfil; categorias: Categoria[] }

const TIPOS_CAT = ['gasto', 'receita', 'investimento', 'transferencia'] as const
const ICONES = ['🛒','🚗','🏠','💊','🎮','📚','👗','🔁','💰','💻','📈','💵','📊','↔️','💳','✈️','🍕','☕','💈','🐾','🎵','🎬','⚽','🏋️']
const CORES_PRE = ['#00D4FF','#9B6DFF','#FF9F43','#00E5A0','#FFD166','#FF4060','#38BDF8','#F472B6','#A78BFA','#34D399']

const S: React.CSSProperties = { width: '100%', padding: '10px 13px', background: '#111827', border: '1px solid #1a2540', borderRadius: 10, color: '#e8f0ff', fontSize: 13 }
const L: React.CSSProperties = { fontSize: 11, color: '#5a7aa8', display: 'block', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.8 }

export default function PerfilClient({ perfil: perfilInicial, categorias: catsIniciais }: Props) {
  const [perfil, setPerfil] = useState(perfilInicial)
  const [categorias, setCategorias] = useState(catsIniciais)
  const [nome, setNome] = useState(perfilInicial.nome)
  const [salvando, setSalvando] = useState(false)
  const [salvoOk, setSalvoOk] = useState(false)

  const [showNovaCat, setShowNovaCat] = useState(false)
  const [catNome, setCatNome] = useState('')
  const [catTipo, setCatTipo] = useState<typeof TIPOS_CAT[number]>('gasto')
  const [catIcone, setCatIcone] = useState('📦')
  const [catCor, setCatCor] = useState('#64748B')
  const [catLoading, setCatLoading] = useState(false)

  async function salvarPerfil(e: React.FormEvent) {
    e.preventDefault(); setSalvando(true)
    try {
      const { perfil: p } = await fetch('/api/v1/perfil', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome }) }).then(r => r.json())
      setPerfil(p); setSalvoOk(true); setTimeout(() => setSalvoOk(false), 2000)
    } catch { } finally { setSalvando(false) }
  }

  async function criarCategoria(e: React.FormEvent) {
    e.preventDefault(); setCatLoading(true)
    try {
      const { categoria } = await api.listarCategorias().then(() =>
        fetch('/api/v1/categorias', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nome: catNome, icone: catIcone, cor: catCor, tipo: catTipo }) }).then(r => r.json())
      )
      setCategorias(prev => [...prev, categoria])
      setShowNovaCat(false); setCatNome(''); setCatIcone('📦'); setCatCor('#64748B')
    } catch { } finally { setCatLoading(false) }
  }

  async function excluirCategoria(id: string) {
    if (!confirm('Excluir esta categoria?')) return
    await fetch(`/api/v1/categorias?id=${id}`, { method: 'DELETE' })
    setCategorias(prev => prev.filter(c => c.id !== id))
  }

  const catsProprias = categorias.filter(c => c.user_id)
  const catsSistema = categorias.filter(c => !c.user_id)

  return (
    <div style={{ padding: 'clamp(16px, 3vw, 32px)', maxWidth: 900 }}>
      <div style={{ fontSize: 11, color: '#5a7aa8', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6 }}>Configurações</div>
      <div style={{ fontSize: 28, fontWeight: 800, marginBottom: 28 }}>Perfil</div>

      {/* Dados pessoais */}
      <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 24, marginBottom: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 20 }}>Dados pessoais</div>
        <form onSubmit={salvarPerfil} style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 420 }}>
          <div>
            <label style={L}>Nome</label>
            <input value={nome} onChange={e => setNome(e.target.value)} required style={S} />
          </div>
          <div>
            <label style={L}>Email</label>
            <input value={perfil.email} disabled style={{ ...S, opacity: 0.5, cursor: 'not-allowed' }} />
            <span style={{ fontSize: 11, color: '#5a7aa8', marginTop: 4, display: 'block' }}>O email não pode ser alterado</span>
          </div>
          <div>
            <label style={L}>Membro desde</label>
            <input value={new Date(perfil.created_at).toLocaleDateString('pt-BR')} disabled style={{ ...S, opacity: 0.5, cursor: 'not-allowed' }} />
          </div>
          <button type="submit" disabled={salvando} style={{ padding: '11px 24px', borderRadius: 10, border: 'none', background: salvoOk ? '#00e5a0' : salvando ? '#1a2540' : '#00d4ff', color: salvoOk ? '#05080f' : salvando ? '#5a7aa8' : '#05080f', fontSize: 13, fontWeight: 700, cursor: salvando ? 'not-allowed' : 'pointer', width: 'fit-content' }}>
            {salvoOk ? '✓ Salvo!' : salvando ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </form>
      </div>

      {/* Categorias personalizadas */}
      <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Categorias personalizadas</div>
            <div style={{ fontSize: 12, color: '#5a7aa8', marginTop: 2 }}>Crie suas próprias categorias além das padrão do sistema</div>
          </div>
          <button onClick={() => setShowNovaCat(true)} style={{ padding: '8px 16px', borderRadius: 10, border: 'none', background: '#00d4ff', color: '#05080f', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>+ Nova</button>
        </div>

        {catsProprias.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '20px 0', color: '#5a7aa8', fontSize: 13 }}>Nenhuma categoria personalizada. Crie a primeira!</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
            {catsProprias.map(c => (
              <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', background: '#111827', borderRadius: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: c.cor + '30', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>{c.icone}</div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{c.nome}</div>
                    <div style={{ fontSize: 11, color: '#5a7aa8', textTransform: 'capitalize' }}>{c.tipo}</div>
                  </div>
                </div>
                <button onClick={() => excluirCategoria(c.id)} style={{ width: 28, height: 28, borderRadius: 7, background: '#ff406018', border: '1px solid #ff406030', color: '#ff6080', fontSize: 13, cursor: 'pointer' }}>🗑</button>
              </div>
            ))}
          </div>
        )}

        <div style={{ borderTop: '1px solid #1a2540', paddingTop: 16 }}>
          <div style={{ fontSize: 12, color: '#5a7aa8', marginBottom: 12 }}>Categorias do sistema ({catsSistema.length})</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {catsSistema.map(c => (
              <span key={c.id} style={{ padding: '5px 12px', borderRadius: 20, background: c.cor + '20', border: `1px solid ${c.cor}40`, color: c.cor, fontSize: 12 }}>
                {c.icone} {c.nome}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Modal nova categoria */}
      {showNovaCat && (
        <div style={{ position: 'fixed', inset: 0, background: '#00000090', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ width: '100%', maxWidth: 440, background: '#0d1220', border: '1px solid #1a2540', borderRadius: 20, padding: '28px 24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 22 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>Nova Categoria</div>
              <button onClick={() => setShowNovaCat(false)} style={{ background: 'none', border: 'none', color: '#5a7aa8', fontSize: 20, cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={criarCategoria} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div><label style={L}>Nome</label><input value={catNome} onChange={e => setCatNome(e.target.value)} required placeholder="Ex: Pets, Viagens..." style={S} /></div>
              <div>
                <label style={L}>Tipo</label>
                <select value={catTipo} onChange={e => setCatTipo(e.target.value as any)} style={{ ...S, appearance: 'none' }}>
                  <option value="gasto">Gasto</option>
                  <option value="receita">Receita</option>
                  <option value="investimento">Investimento</option>
                  <option value="transferencia">Transferência</option>
                </select>
              </div>
              <div>
                <label style={L}>Ícone</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {ICONES.map(ic => (
                    <button key={ic} type="button" onClick={() => setCatIcone(ic)} style={{ width: 38, height: 38, borderRadius: 9, border: `2px solid ${catIcone === ic ? '#00d4ff' : '#1a2540'}`, background: catIcone === ic ? '#00d4ff20' : '#111827', fontSize: 18, cursor: 'pointer' }}>{ic}</button>
                  ))}
                  <input value={catIcone} onChange={e => setCatIcone(e.target.value)} placeholder="ou emoji" style={{ ...S, width: 80 }} />
                </div>
              </div>
              <div>
                <label style={L}>Cor</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  {CORES_PRE.map(cor => (
                    <button key={cor} type="button" onClick={() => setCatCor(cor)} style={{ width: 28, height: 28, borderRadius: '50%', background: cor, border: `3px solid ${catCor === cor ? '#fff' : 'transparent'}`, cursor: 'pointer' }} />
                  ))}
                  <input type="color" value={catCor} onChange={e => setCatCor(e.target.value)} style={{ width: 36, height: 36, borderRadius: 8, border: '1px solid #1a2540', background: 'none', cursor: 'pointer' }} />
                </div>
              </div>
              <button type="submit" disabled={catLoading} style={{ padding: 13, borderRadius: 12, border: 'none', background: catLoading ? '#1a2540' : '#00d4ff', color: catLoading ? '#5a7aa8' : '#05080f', fontSize: 13, fontWeight: 700, cursor: catLoading ? 'not-allowed' : 'pointer', marginTop: 4 }}>
                {catLoading ? 'Criando...' : 'Criar categoria'}
              </button>
            </form>
          </div>
        </div>
      )}
      {/* Backup */}
      <div style={{ background: '#0d1220', border: '1px solid #1a2540', borderRadius: 16, padding: 24, marginTop: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Backup de Dados</div>
        <div style={{ fontSize: 12, color: '#5a7aa8', marginBottom: 16 }}>Exporte seus lançamentos em CSV ou JSON para guardar ou importar em outra ferramenta</div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {[1, 2, 3].map(mesesAtras => {
            const d = new Date(); d.setMonth(d.getMonth() - (mesesAtras - 1))
            const m = d.getMonth() + 1; const a = d.getFullYear()
            const mesesNomes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
            return (
              <a key={mesesAtras} href={`/api/v1/backup?mes=${m}&ano=${a}&formato=csv`} download
                style={{ padding: '8px 16px', borderRadius: 10, background: '#111827', border: '1px solid #1a2540', color: '#8ba4c8', fontSize: 12, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
                📥 {mesesNomes[m - 1]}/{a}
              </a>
            )
          })}
          <a href="/api/v1/backup?formato=json" download
            style={{ padding: '8px 16px', borderRadius: 10, background: '#111827', border: '1px solid #1a2540', color: '#8ba4c8', fontSize: 12, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
            📋 JSON (mês atual)
          </a>
        </div>
      </div>

      {/* Link para Modo Casal */}
      <a href="/casal" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#0d1220', border: '1px solid #9b6dff40', borderRadius: 16, padding: '20px 24px', marginTop: 20, textDecoration: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: '#9b6dff22', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>💑</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#e8f0ff' }}>Modo Casal</div>
            <div style={{ fontSize: 12, color: '#5a7aa8', marginTop: 2 }}>Visualize as finanças do casal juntas</div>
          </div>
        </div>
        <span style={{ color: '#9b6dff', fontSize: 18 }}>›</span>
      </a>
    </div>
  )
}
