import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ erro: 'nao_autenticado' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const formato = searchParams.get('formato') || 'csv'
  const mes = searchParams.get('mes')
  const ano = searchParams.get('ano')

  const hoje = new Date()
  const mesNum = mes ? parseInt(mes) : hoje.getMonth() + 1
  const anoNum = ano ? parseInt(ano) : hoje.getFullYear()
  const inicio = `${anoNum}-${String(mesNum).padStart(2, '0')}-01`
  const fimDate = new Date(anoNum, mesNum, 0)
  const fim = `${anoNum}-${String(mesNum).padStart(2, '0')}-${String(fimDate.getDate()).padStart(2, '0')}`

  const [lancRes, cofresRes, perfRes] = await Promise.all([
    supabase.from('lancamentos')
      .select('*, cofre_origem:cofres!cofre_origem_id(nome), cofre_destino:cofres!cofre_destino_id(nome), categoria:categorias(nome)')
      .eq('user_id', user.id)
      .gte('data_lancamento', inicio)
      .lte('data_lancamento', fim)
      .order('data_lancamento', { ascending: true }),
    supabase.from('cofres').select('nome,tipo,saldo_atual').eq('user_id', user.id).eq('ativo', true),
    supabase.from('users').select('nome,email').eq('id', user.id).single(),
  ])

  const lancamentos = lancRes.data || []
  const cofres = cofresRes.data || []

  const mesesNomes = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

  if (formato === 'json') {
    return NextResponse.json({
      periodo: `${mesesNomes[mesNum - 1]} ${anoNum}`,
      gerado_em: hoje.toISOString(),
      usuario: perfRes.data?.nome || '',
      resumo: {
        receitas: lancamentos.filter(l => l.natureza === 'entrada').reduce((a, l) => a + l.valor, 0),
        gastos: lancamentos.filter(l => l.natureza === 'saida').reduce((a, l) => a + l.valor, 0),
        total_lancamentos: lancamentos.length,
        patrimonio_total: cofres.reduce((a, c) => a + c.saldo_atual, 0),
      },
      cofres,
      lancamentos: lancamentos.map(l => ({
        data: l.data_lancamento,
        descricao: l.descricao,
        valor: l.valor,
        natureza: l.natureza,
        tipo: l.tipo_movimento,
        cofre: (l.cofre_origem as any)?.nome || (l.cofre_destino as any)?.nome || '',
        categoria: (l.categoria as any)?.nome || '',
        observacao: l.observacao || '',
      })),
    })
  }

  // CSV
  const linhas = [
    `# Finzen — Backup de ${mesesNomes[mesNum - 1]} ${anoNum}`,
    `# Gerado em: ${hoje.toLocaleString('pt-BR')}`,
    `# Usuário: ${perfRes.data?.email || ''}`,
    '',
    '# RESUMO DOS COFRES',
    'Cofre,Tipo,Saldo Atual',
    ...cofres.map(c => `"${c.nome}","${c.tipo}","${c.saldo_atual.toFixed(2)}"`),
    '',
    '# LANÇAMENTOS',
    'data,descricao,valor,natureza,tipo,cofre,categoria,observacao',
    ...lancamentos.map(l => [
      l.data_lancamento,
      `"${l.descricao.replace(/"/g, '""')}"`,
      l.valor.toFixed(2),
      l.natureza,
      l.tipo_movimento,
      `"${((l.cofre_origem as any)?.nome || (l.cofre_destino as any)?.nome || '').replace(/"/g, '""')}"`,
      `"${((l.categoria as any)?.nome || '').replace(/"/g, '""')}"`,
      `"${(l.observacao || '').replace(/"/g, '""')}"`,
    ].join(',')),
  ]

  const csv = linhas.join('\n')
  const nomeArquivo = `finzen-backup-${anoNum}-${String(mesNum).padStart(2, '0')}.csv`

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${nomeArquivo}"`,
    },
  })
}
