import type { Conta, MesData, PagamentoAvulso, Calculos } from '@/types'

export function fmt(v: number): string {
  return 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function pR(s: string | number): number {
  if (typeof s === 'number') return s
  return parseFloat(String(s).replace(/[R$\s]/g, '').replace(/\./g, '').replace(',', '.')) || 0
}

export function isDebito(q: string): boolean {
  return (q || '').toLowerCase().includes('débito')
}

export function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export function fmtD(d: Date): string {
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`
}

export function calcJuros(
  base: number, vencDia: number, multaPct: number, jurosMes: number, y: number, m: number
) {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const venc = new Date(y, m, vencDia)
  if (hoje <= venc) return { multa: 0, juros: 0, total: base, diasAtraso: 0 }
  const dias = Math.floor((hoje.getTime() - venc.getTime()) / 86400000)
  const multa = base * (multaPct / 100)
  const juros = base * (jurosMes / 100 / 30) * dias
  return { multa, juros, total: base + multa + juros, diasAtraso: dias }
}

export function calcVR(c: Conta, curY: number, curM: number): number {
  if (c.venc_dia && c.base_valor && !c.pago) {
    return calcJuros(c.base_valor, c.venc_dia, c.multa_pct || 0, c.juros_pct_mes || 0, curY, curM).total
  }
  return c.valor
}

export function calcParcelas(recUltimo: string | null, dias: number, y: number, m: number): Date[] {
  if (!recUltimo) return []
  const parts = recUltimo.split('-').map(Number)
  let d = new Date(parts[0], parts[1] - 1, parts[2])
  const ini = new Date(y, m, 1)
  const fim = new Date(y, m + 1, 0)
  const ms = dias * 86400000
  while (d >= ini) d = new Date(d.getTime() - ms)
  d = new Date(d.getTime() + ms)
  const out: Date[] = []
  while (d <= fim) {
    if (d >= ini) out.push(new Date(d))
    d = new Date(d.getTime() + ms)
  }
  return out
}

export function calcTudo(
  contas: Conta[],
  avulsos: PagamentoAvulso[],
  mes: Pick<MesData, 'ju_pago' | 'dani_pago' | 'saldo'>,
  curY: number,
  curM: number
): Calculos {
  const gastos = contas.filter(c => c.tipo !== 'receita' && c.tipo !== 'cartao')
  const receitas = contas.filter(c => c.tipo === 'receita')
  const cartoes = contas.filter(c => c.tipo === 'cartao')

  const totG = gastos.reduce((s, c) => s + calcVR(c, curY, curM), 0)
  const totR = receitas.reduce((s, c) => s + c.valor, 0)
  const totC = cartoes.reduce((s, c) => s + c.valor, 0)
  const totL = totG - totR
  const meia = totL / 2

  const descJu   = gastos.filter(c => c.quem === 'Débito Ju')  .reduce((s, c) => s + calcVR(c, curY, curM), 0)
  const descDani  = gastos.filter(c => c.quem === 'Débito Dani').reduce((s, c) => s + calcVR(c, curY, curM), 0)
  const avJu      = avulsos.filter(a => a.quem === 'Ju')  .reduce((s, a) => s + a.valor, 0)
  const avDani    = avulsos.filter(a => a.quem === 'Dani').reduce((s, a) => s + a.valor, 0)

  const mLJ = meia - descJu - avJu
  const mLD = meia - descDani - avDani
  const mAJ = mLJ
  const mAD = mLD

  const { ju_pago: juPago, dani_pago: daniPago, saldo } = mes

  const transJuExato    = Math.max(0, mAJ - juPago)
  const transDaniExato  = Math.max(0, mAD - daniPago)
  const transJuFinal    = transJuExato
  const transDaniArr    = transDaniExato

  const totRP = receitas.filter(c => !c.pago).reduce((s, c) => s + c.valor, 0)

  const gastosAb = gastos.filter(c => {
    if (c.quem === 'Débito Ju' || c.quem === 'Débito Dani') return false
    if (c.recorrente) {
      const list = calcParcelas(c.rec_ultimo, c.rec_dias || 15, curY, curM)
      const p = c.rec_pagas || {}
      return list.some(d => !p[fmtD(d)])
    }
    return !c.pago
  })

  const totAbP = gastosAb.reduce((s, c) => {
    if (c.recorrente) {
      const list = calcParcelas(c.rec_ultimo, c.rec_dias || 15, curY, curM)
      const p = c.rec_pagas || {}
      return s + list.filter(d => !p[fmtD(d)]).length * (c.rec_valor || 0)
    }
    return s + calcVR(c, curY, curM)
  }, 0)

  const projFinal = saldo + transJuFinal + transDaniArr + totRP - totAbP

  const excessoJu   = Math.max(0, juPago - mLJ)
  const excessoDani = Math.max(0, daniPago - mLD)

  let acVal = 0, acDe: string | null = null, acPara: string | null = null
  if (excessoJu > 0.01 || excessoDani > 0.01) {
    const dif = excessoJu - excessoDani
    acVal  = Math.abs(dif) / 2
    acDe   = dif > 0 ? 'Dani' : (dif < 0 ? 'Ju'   : null)
    acPara = dif > 0 ? 'Ju'   : (dif < 0 ? 'Dani' : null)
  }

  return {
    gastos, receitas, cartoes,
    totG, totR, totC, totL, meia,
    descJu, descDani, avJu, avDani,
    mLJ, mLD, mAJ, mAD,
    transJuExato, transDaniExato, transJuFinal, transDaniArr,
    totRP, totAbP, gastosAb, recPend: receitas.filter(c => !c.pago),
    projFinal, excessoJu, excessoDani, acVal, acDe, acPara,
  }
}
