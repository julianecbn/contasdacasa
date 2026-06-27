export type TipoGasto = 'fixo' | 'variavel' | 'cartao' | 'receita'

export interface Conta {
  id: string
  mes_id: string
  descricao: string
  valor: number
  tipo: TipoGasto
  quem: string
  obs: string
  notas: string
  pago: boolean
  recorrente: boolean
  rec_valor: number | null
  rec_dias: number | null
  rec_ultimo: string | null
  rec_pagas: Record<string, boolean>
  venc_dia: number | null
  base_valor: number | null
  multa_pct: number | null
  juros_pct_mes: number | null
  ordem: number
}

export interface ContaForm {
  descricao: string
  valor: number
  tipo: TipoGasto
  quem: string
  obs: string
  notas: string
  pago: boolean
  recorrente: boolean
  rec_valor: number | null
  rec_dias: number | null
  rec_ultimo: string | null
  rec_pagas: Record<string, boolean>
  venc_dia: number | null
  base_valor: number | null
  multa_pct: number | null
  juros_pct_mes: number | null
}

export interface MesData {
  id: string
  ano: number
  mes: number
  ju_pago: number
  dani_pago: number
  saldo: number
}

export interface PagamentoAvulso {
  id: string
  mes_id: string
  descricao: string
  valor: number
  quem: 'Ju' | 'Dani'
}

export interface Calculos {
  gastos: Conta[]
  receitas: Conta[]
  cartoes: Conta[]
  totG: number
  totR: number
  totC: number
  totL: number
  meia: number
  descJu: number
  descDani: number
  avJu: number
  avDani: number
  mLJ: number
  mLD: number
  mAJ: number
  mAD: number
  transJuExato: number
  transDaniExato: number
  transJuFinal: number
  transDaniArr: number
  totRP: number
  totAbP: number
  gastosAb: Conta[]
  recPend: Conta[]
  projFinal: number
  excessoJu: number
  excessoDani: number
  acVal: number
  acDe: string | null
  acPara: string | null
}
