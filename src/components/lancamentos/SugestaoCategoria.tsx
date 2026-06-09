'use client'
import { useState, useEffect, useRef } from 'react'
import type { Categoria } from '@/types'

interface Props {
  descricao: string
  categorias: Categoria[]
  onSugerir: (catId: string, catNome: string) => void
  categoriaSelecionada?: string
}

const REGRAS: { palavras: string[]; nome: string }[] = [
  { palavras: ['mercado','supermercado','feira','hortifruti','padaria','açougue','ifood','rappi','uber eats'], nome: 'Alimentação' },
  { palavras: ['uber','taxi','99','gasolina','posto','combustível','ônibus','metro','metrô','estacionamento','pedágio'], nome: 'Transporte' },
  { palavras: ['netflix','spotify','amazon','disney','hbo','youtube','cinema','jogo','steam','psn','xbox','prime'], nome: 'Lazer' },
  { palavras: ['farmácia','remédio','médico','dentista','hospital','plano de saúde','exame','consulta'], nome: 'Saúde' },
  { palavras: ['aluguel','condomínio','água','luz','energia','internet','telefone','gás','iptu'], nome: 'Moradia' },
  { palavras: ['faculdade','escola','curso','livro','material escolar','mensalidade'], nome: 'Educação' },
  { palavras: ['roupa','sapato','tênis','shopping','vestuário','camiseta','calça','vestido'], nome: 'Vestuário' },
  { palavras: ['salário','pagamento','freelance','renda','recebi','depósito'], nome: 'Salário' },
  { palavras: ['celular','notebook','computador','tablet','televisão','eletrodoméstico','eletrônico'], nome: 'Tecnologia' },
  { palavras: ['academia','gym','suplemento','proteína','nutricionista','personal'], nome: 'Saúde' },
  { palavras: ['pet','veterinário','ração','petshop'], nome: 'Pets' },
  { palavras: ['presente','aniversário','natal','gift'], nome: 'Presentes' },
]

export default function SugestaoCategoria({ descricao, categorias, onSugerir, categoriaSelecionada }: Props) {
  const [sugestao, setSugestao] = useState<Categoria | null>(null)
  const lastDesc = useRef('')

  useEffect(() => {
    if (!descricao || descricao.length < 3 || descricao === lastDesc.current) return
    lastDesc.current = descricao

    const desc = descricao.toLowerCase()
    for (const regra of REGRAS) {
      if (regra.palavras.some(p => desc.includes(p))) {
        const cat = categorias.find(c => c.nome.toLowerCase().includes(regra.nome.toLowerCase()))
        if (cat && cat.id !== categoriaSelecionada) {
          setSugestao(cat)
          return
        }
      }
    }
    setSugestao(null)
  }, [descricao, categorias, categoriaSelecionada])

  if (!sugestao || categoriaSelecionada) return null

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: '#00d4ff10', border: '1px solid #00d4ff30', borderRadius: 10, cursor: 'pointer' }}
      onClick={() => { onSugerir(sugestao.id, sugestao.nome); setSugestao(null) }}>
      <span style={{ fontSize: 14 }}>{sugestao.icone}</span>
      <span style={{ fontSize: 12, color: '#00d4ff' }}>Sugestão: <strong>{sugestao.nome}</strong></span>
      <span style={{ fontSize: 11, color: '#5a7aa8', marginLeft: 'auto' }}>clique para usar</span>
    </div>
  )
}
