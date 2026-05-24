import type { RespostaIA, TipoMovimento, NaturezaLancamento } from '@/types'

export async function interpretarMensagem(
  mensagem: string,
  cofres: { id: string; nome: string; tipo: string }[],
  categorias: { id: string; nome: string; tipo: string }[]
): Promise<RespostaIA> {
  const res = await fetch('/api/v1/ia/interpretar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mensagem, cofres, categorias }),
  })
  if (!res.ok) throw new Error('Erro ao interpretar mensagem')
  return res.json()
}

export async function interpretarAudio(audioBlob: Blob): Promise<RespostaIA> {
  const form = new FormData()
  form.append('audio', audioBlob, 'audio.webm')
  const res = await fetch('/api/v1/ia/audio', { method: 'POST', body: form })
  if (!res.ok) throw new Error('Erro ao processar áudio')
  return res.json()
}

export async function interpretarFoto(arquivo: File): Promise<RespostaIA> {
  const form = new FormData()
  form.append('imagem', arquivo)
  const res = await fetch('/api/v1/ia/foto', { method: 'POST', body: form })
  if (!res.ok) throw new Error('Erro ao processar imagem')
  return res.json()
}
