'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Conta, ContaForm, MesData, PagamentoAvulso } from '@/types'
import { calcTudo, calcVR, calcParcelas, calcJuros, fmtD, fmt, pR, isDebito, pad } from '@/lib/calculos'
import ModalConta from './ModalConta'
import ModalAvulso from './ModalAvulso'

const MONTHS = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

const C = {
  ju:'#7c6ef0', juS:'rgba(124,110,240,.16)',
  da:'#29c88a', daS:'rgba(41,200,138,.16)',
  wa:'#f59e42', waS:'rgba(245,158,66,.14)',
  re:'#f26b6b', reS:'rgba(242,107,107,.14)',
  gr:'#29c88a', grS:'rgba(41,200,138,.14)',
  ac:'#7c6ef0', mut:'#7b82a0', txt:'#e8eaf0',
  sur:'#1a1d27', su2:'#22263a', bor:'#2e3349',
}

const SAMPLE_CONTAS: Omit<ContaForm, 'rec_pagas'>[] = [
  { descricao:'Condomínio Vilagio de Siena',    valor:612.76,   tipo:'fixo',    quem:'Nubank',      obs:'',     notas:'', pago:false, recorrente:false, rec_valor:null, rec_dias:null, rec_ultimo:null, venc_dia:10, base_valor:612.76, multa_pct:2, juros_pct_mes:1 },
  { descricao:'Aluguel Cotegipe + Condomínio',  valor:4100.00,  tipo:'variavel',quem:'Nubank',      obs:'',     notas:'', pago:false, recorrente:false, rec_valor:null, rec_dias:null, rec_ultimo:null, venc_dia:null, base_valor:null, multa_pct:null, juros_pct_mes:null },
  { descricao:'Aluguel Vilagio de Siena',       valor:2000.00,  tipo:'receita', quem:'Nubank',      obs:'prog', notas:'Recebe dia 15', pago:false, recorrente:false, rec_valor:null, rec_dias:null, rec_ultimo:null, venc_dia:null, base_valor:null, multa_pct:null, juros_pct_mes:null },
  { descricao:'Alessandra',                     valor:860.00,   tipo:'fixo',    quem:'Nubank',      obs:'prog', notas:'', pago:false, recorrente:true,  rec_valor:430,  rec_dias:15,   rec_ultimo:'2026-06-09', venc_dia:null, base_valor:null, multa_pct:null, juros_pct_mes:null },
  { descricao:'Paty',                           valor:870.00,   tipo:'fixo',    quem:'Nubank',      obs:'prog', notas:'', pago:false, recorrente:false, rec_valor:null, rec_dias:null, rec_ultimo:null, venc_dia:null, base_valor:null, multa_pct:null, juros_pct_mes:null },
  { descricao:'Net/Claro',                      valor:100.00,   tipo:'fixo',    quem:'Débito Dani', obs:'',     notas:'', pago:true,  recorrente:false, rec_valor:null, rec_dias:null, rec_ultimo:null, venc_dia:null, base_valor:null, multa_pct:null, juros_pct_mes:null },
  { descricao:'EletroPaulo Cotegipe',           valor:310.00,   tipo:'variavel',quem:'Débito Ju',   obs:'',     notas:'', pago:true,  recorrente:false, rec_valor:null, rec_dias:null, rec_ultimo:null, venc_dia:null, base_valor:null, multa_pct:null, juros_pct_mes:null },
  { descricao:'Escola Pedro Adicional + Regular',valor:3562.50, tipo:'fixo',    quem:'Nubank',      obs:'',     notas:'', pago:false, recorrente:false, rec_valor:null, rec_dias:null, rec_ultimo:null, venc_dia:null, base_valor:null, multa_pct:null, juros_pct_mes:null },
  { descricao:'Esporte Pedro',                  valor:219.00,   tipo:'cartao',  quem:'Cartão',      obs:'',     notas:'', pago:true,  recorrente:false, rec_valor:null, rec_dias:null, rec_ultimo:null, venc_dia:null, base_valor:null, multa_pct:null, juros_pct_mes:null },
  { descricao:'Netflix',                        valor:49.90,    tipo:'cartao',  quem:'Cartão',      obs:'',     notas:'', pago:true,  recorrente:false, rec_valor:null, rec_dias:null, rec_ultimo:null, venc_dia:null, base_valor:null, multa_pct:null, juros_pct_mes:null },
  { descricao:'Cartão de Crédito Casa e Pedro', valor:11811.76, tipo:'variavel',quem:'Nubank',      obs:'',     notas:'', pago:false, recorrente:false, rec_valor:null, rec_dias:null, rec_ultimo:null, venc_dia:null, base_valor:null, multa_pct:null, juros_pct_mes:null },
  { descricao:'Aluguel Vaga de Garagem',        valor:300.00,   tipo:'fixo',    quem:'Nubank',      obs:'',     notas:'', pago:false, recorrente:false, rec_valor:null, rec_dias:null, rec_ultimo:null, venc_dia:null, base_valor:null, multa_pct:null, juros_pct_mes:null },
]

const QUEM_MAP: Record<string, { bg: string; c: string }> = {
  'Nubank':      { bg: C.juS, c: C.ju },
  'Débito Ju':   { bg: C.juS, c: C.ju },
  'Débito Dani': { bg: C.daS, c: C.da },
  'Cartão':      { bg: C.waS, c: C.wa },
  'Ambos':       { bg: 'rgba(255,255,255,.07)', c: C.mut },
}

const TIPO_MAP: Record<string, { bg: string; c: string; l: string }> = {
  fixo:    { bg: C.juS, c: C.ju, l: 'F' },
  variavel:{ bg: C.waS, c: C.wa, l: 'V' },
  cartao:  { bg: C.waS, c: C.wa, l: 'C' },
  receita: { bg: C.grS, c: C.gr, l: '↑' },
}

const OBS_MAP: Record<string, { bg: string; c: string; l: string }> = {
  prog:  { bg: C.waS, c: C.wa,  l: 'prog'  },
  est:   { bg: 'rgba(255,255,255,.06)', c: C.mut, l: 'est' },
  reimb: { bg: C.grS, c: C.gr,  l: 'reimb' },
}

export default function CasaFin() {
  const now = new Date()
  const [curY, setCurY] = useState(now.getFullYear())
  const [curM, setCurM] = useState(now.getMonth())
  const [mes, setMes] = useState<MesData>({ id: '', ano: 0, mes: 0, ju_pago: 0, dani_pago: 0, saldo: 0 })
  const [contas, setContas] = useState<Conta[]>([])
  const [avulsos, setAvulsos] = useState<PagamentoAvulso[]>([])
  const [loading, setLoading] = useState(true)
  const [curView, setCurView] = useState<'simples' | 'completa'>('simples')
  const [showModalConta, setShowModalConta] = useState(false)
  const [editConta, setEditConta] = useState<Conta | null>(null)
  const [showModalAvulso, setShowModalAvulso] = useState(false)
  const [calcDetalhe, setCalcDetalhe] = useState(false)

  const loadMonth = useCallback(async (y: number, m: number) => {
    setLoading(true)
    try {
      const sb = createClient()

      // busca ou cria o mês
      let { data: mesData } = await sb.from('meses').select('*').eq('ano', y).eq('mes', m).single()

      if (!mesData) {
        // busca mês anterior para copiar saldo e contas
        const pm = m === 0 ? 11 : m - 1
        const py = m === 0 ? y - 1 : y
        const { data: mesPrev } = await sb.from('meses').select('*').eq('ano', py).eq('mes', pm).single()
        const saldoInicial = mesPrev ? (mesPrev as MesData).saldo : 0

        const { data: novo } = await sb.from('meses')
          .insert({ ano: y, mes: m, ju_pago: 0, dani_pago: 0, saldo: saldoInicial })
          .select('*').single()
        mesData = novo

        if (mesData) {
          if (mesPrev) {
            const { data: prev } = await sb.from('contas').select('*').eq('mes_id', (mesPrev as MesData).id).order('ordem')
            if (prev?.length) {
              await sb.from('contas').insert(prev.map((c: Conta) => ({
                mes_id: mesData!.id,
                descricao: c.descricao,
                valor: c.valor,
                tipo: c.tipo,
                quem: c.quem,
                obs: c.obs,
                notas: c.notas,
                pago: c.tipo === 'receita' ? false : isDebito(c.quem) || c.tipo === 'cartao',
                recorrente: c.recorrente,
                rec_valor: c.rec_valor,
                rec_dias: c.rec_dias,
                rec_ultimo: c.rec_ultimo,
                rec_pagas: {},
                venc_dia: c.venc_dia,
                base_valor: c.base_valor,
                multa_pct: c.multa_pct,
                juros_pct_mes: c.juros_pct_mes,
                ordem: c.ordem,
              })))
            }
          } else {
            // sem mês anterior — insere dados de exemplo
            await sb.from('contas').insert(SAMPLE_CONTAS.map((c, i) => ({
              ...c,
              mes_id: mesData!.id,
              rec_pagas: {},
              ordem: i,
            })))
          }
        }
      }

      if (!mesData) return

      const [{ data: cData }, { data: aData }] = await Promise.all([
        sb.from('contas').select('*').eq('mes_id', mesData.id).order('ordem'),
        sb.from('pagamentos_avulsos').select('*').eq('mes_id', mesData.id).order('created_at'),
      ])

      setMes(mesData as MesData)
      setContas((cData || []) as Conta[])
      setAvulsos((aData || []) as PagamentoAvulso[])
    } catch (err) {
      console.error('Erro ao carregar mês:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadMonth(curY, curM) }, [curY, curM, loadMonth])

  function goMonth(d: number) {
    let nm = curM + d, ny = curY
    if (nm > 11) { nm = 0; ny++ }
    if (nm < 0)  { nm = 11; ny-- }
    setCurM(nm); setCurY(ny)
  }

  async function resetMes() {
    if (!confirm(`Apagar dados de ${MONTHS[curM]} ${curY}?`)) return
    const sb = createClient()
    await sb.from('meses').delete().eq('id', mes.id)
    loadMonth(curY, curM)
  }

  // ── CRUD ─────────────────────────────────────────────────────────────────

  async function togglePago(c: Conta) {
    const newPago = !c.pago
    let newValor = c.valor
    if (newPago && c.venc_dia && c.base_valor) {
      const j = calcJuros(c.base_valor, c.venc_dia, c.multa_pct || 0, c.juros_pct_mes || 0, curY, curM)
      newValor = Math.round(j.total * 100) / 100
    }
    const sb = createClient()
    await sb.from('contas').update({ pago: newPago, valor: newValor }).eq('id', c.id)
    setContas(prev => prev.map(x => x.id === c.id ? { ...x, pago: newPago, valor: newValor } : x))
  }

  async function toggleParcela(c: Conta, key: string) {
    const newPagas = { ...c.rec_pagas, [key]: !c.rec_pagas[key] }
    const sb = createClient()
    await sb.from('contas').update({ rec_pagas: newPagas }).eq('id', c.id)
    setContas(prev => prev.map(x => x.id === c.id ? { ...x, rec_pagas: newPagas } : x))
  }

  async function updateValor(c: Conta, rawVal: string) {
    const v = pR(rawVal)
    if (isNaN(v)) return
    const sb = createClient()
    await sb.from('contas').update({ valor: v }).eq('id', c.id)
    setContas(prev => prev.map(x => x.id === c.id ? { ...x, valor: v } : x))
  }

  async function updateMesField(field: 'ju_pago' | 'dani_pago' | 'saldo', rawVal: string) {
    const v = pR(rawVal)
    if (isNaN(v)) return
    const sb = createClient()
    await sb.from('meses').update({ [field]: v }).eq('id', mes.id)
    setMes(prev => ({ ...prev, [field]: v }))
  }

  async function delConta(c: Conta) {
    if (!confirm('Excluir?')) return
    const sb = createClient()
    await sb.from('contas').delete().eq('id', c.id)
    setContas(prev => prev.filter(x => x.id !== c.id))
  }

  async function saveConta(form: ContaForm, editId?: string) {
    const sb = createClient()
    if (editId) {
      const { data } = await sb.from('contas').update(form).eq('id', editId).select('*').single()
      if (data) setContas(prev => prev.map(x => x.id === editId ? (data as Conta) : x))
    } else {
      const { data } = await sb.from('contas')
        .insert({ ...form, mes_id: mes.id, ordem: contas.length })
        .select('*').single()
      if (data) setContas(prev => [...prev, data as Conta])
    }
    setShowModalConta(false); setEditConta(null)
  }

  async function saveAvulso(descricao: string, valor: number, quem: 'Ju' | 'Dani') {
    const sb = createClient()
    const { data } = await sb.from('pagamentos_avulsos')
      .insert({ mes_id: mes.id, descricao, valor, quem })
      .select('*').single()
    if (data) setAvulsos(prev => [...prev, data as PagamentoAvulso])
    setShowModalAvulso(false)
  }

  async function delAvulso(a: PagamentoAvulso) {
    if (!confirm('Excluir?')) return
    const sb = createClient()
    await sb.from('pagamentos_avulsos').delete().eq('id', a.id)
    setAvulsos(prev => prev.filter(x => x.id !== a.id))
  }

  // ── HELPERS DE RENDER ────────────────────────────────────────────────────

  function Badge({ quem }: { quem: string }) {
    const s = QUEM_MAP[quem] || { bg: 'rgba(255,255,255,.07)', c: C.mut }
    return <span className="badge" style={{ background: s.bg, color: s.c }}>{quem}</span>
  }

  function Chips({ tipo, obs }: { tipo: string; obs: string }) {
    const t = TIPO_MAP[tipo], o = OBS_MAP[obs]
    return <>
      {t && <span className="chip" style={{ background: t.bg, color: t.c }}>{t.l}</span>}
      {o && <span className="chip" style={{ background: o.bg, color: o.c }}>{o.l}</span>}
    </>
  }

  function StatusBtn({ c }: { c: Conta }) {
    if (c.tipo === 'cartao') return <span className="sbtn" style={{ background: C.waS, color: C.wa }}>cartão</span>
    if (c.recorrente) {
      const list = calcParcelas(c.rec_ultimo, c.rec_dias || 15, curY, curM)
      const n = list.filter(d => !!c.rec_pagas[fmtD(d)]).length
      return <span style={{ fontSize: 10, fontWeight: 600, color: n === list.length ? C.gr : C.re }}>{n}/{list.length}</span>
    }
    const isPago = c.pago
    const label = c.tipo === 'receita' ? (isPago ? '✓ recebido' : '✗ aguardando') : (isPago ? '✓ pago' : '✗ aberto')
    return (
      <button className="sbtn" onClick={() => togglePago(c)}
        style={{ background: isPago ? 'rgba(41,200,138,.15)' : C.reS, color: isPago ? C.gr : C.re }}>
        {label}
      </button>
    )
  }

  // ── RENDER TABELA DE CONTAS ───────────────────────────────────────────────

  function ContaRow({ c }: { c: Conta }) {
    const vE = calcVR(c, curY, curM)
    const jInfo = c.venc_dia && c.base_valor && !c.pago
      ? calcJuros(c.base_valor, c.venc_dia, c.multa_pct || 0, c.juros_pct_mes || 0, curY, curM)
      : null

    return (
      <tr className={c.pago && !c.recorrente ? 'pago-row' : ''}>
        <td>
          <div style={{ fontWeight: 500, fontSize: 12 }}>
            {c.descricao}<Chips tipo={c.tipo} obs={c.obs} />
          </div>
          {jInfo && jInfo.diasAtraso > 0 && (
            <div style={{ marginTop: 2, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 3, background: 'var(--reS)', color: 'var(--re)', fontWeight: 700 }}>{jInfo.diasAtraso}d atraso</span>
              <span style={{ fontSize: 10, color: 'var(--mut)' }}>{fmt(jInfo.multa)} +{fmt(jInfo.juros)}</span>
            </div>
          )}
          {c.recorrente && (() => {
            const list = calcParcelas(c.rec_ultimo, c.rec_dias || 15, curY, curM)
            const pg = c.rec_pagas || {}
            const nP = list.filter(d => !!pg[fmtD(d)]).length
            const ab = list.length - nP
            const abV = ab * (c.rec_valor || 0)
            return (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                {list.map(d => {
                  const k = fmtD(d); const ip = !!pg[k]
                  return <button key={k} className="parc-btn" onClick={() => toggleParcela(c, k)}
                    style={{ background: ip ? 'rgba(41,200,138,.18)' : 'var(--reS)', color: ip ? C.gr : C.re }}>
                    {ip ? '✓ ' : ''}{k}
                  </button>
                })}
                <span style={{ fontSize: 10, color: abV > 0 ? C.re : C.gr }}>{nP}/{list.length}{abV > 0 ? ` · falta ${fmt(abV)}` : ' · tudo pago'}</span>
              </div>
            )
          })()}
        </td>
        <td>
          {c.venc_dia && c.base_valor
            ? <span className="mono" style={{ fontSize: 12, fontWeight: 500, color: c.pago ? C.txt : C.re }}>{fmt(vE)}</span>
            : <input className="vinput" defaultValue={fmt(vE)}
                onBlur={e => updateValor(c, e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
                style={{ color: c.tipo === 'receita' ? C.gr : c.tipo === 'cartao' ? C.wa : C.txt }} />
          }
        </td>
        <td><Badge quem={c.quem} /></td>
        <td><StatusBtn c={c} /></td>
        <td style={{ whiteSpace: 'nowrap' }}>
          <button className="act-btn" onClick={() => { setEditConta(c); setShowModalConta(true) }}>✎</button>
          <button className="act-btn act-del" onClick={() => delConta(c)}>✕</button>
        </td>
      </tr>
    )
  }

  // ── VIEW COMPLETA ────────────────────────────────────────────────────────

  function ViewCompleta() {
    const cl = calcTudo(contas, avulsos, mes, curY, curM)

    function DivCard({ label, cor, meia2, desc, av, mLiq, pago, diff, field, ped }:
      { label: string; cor: string; meia2: number; desc: number; av: number; mLiq: number; pago: number; diff: number; field: 'ju_pago' | 'dani_pago'; ped: number }) {
      return (
        <div style={{ background: 'var(--sur)', border: '1px solid var(--bor)', borderRadius: 'var(--r)', overflow: 'hidden', flex: 1, minWidth: 140 }}>
          <div style={{ padding: '9px 13px', borderBottom: '1px solid var(--bor)', fontWeight: 600, fontSize: 12, display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: cor, display: 'inline-block' }} />
            {label}
          </div>
          {[
            { lbl: 'Meia total', val: fmt(meia2), c: cor },
            ...(desc > 0 ? [{ lbl: '− Débito próprio', val: '− ' + fmt(desc), c: C.gr }] : []),
            ...(av > 0   ? [{ lbl: '− Avulsos',        val: '− ' + fmt(av),   c: C.gr }] : []),
            ...(desc > 0 || av > 0 ? [{ lbl: 'Meia líquida', val: fmt(mLiq), c: cor, hl: true }] : []),
          ].map(r => (
            <div key={r.lbl} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 13px', borderBottom: '1px solid var(--bor)', fontSize: 12, background: (r as {hl?:boolean}).hl ? 'rgba(124,110,240,.06)' : undefined }}>
              <span style={{ color: (r as {hl?:boolean}).hl ? C.txt : C.mut, fontWeight: (r as {hl?:boolean}).hl ? 600 : undefined }}>{r.lbl}</span>
              <span className="mono" style={{ fontSize: 12, fontWeight: 500, color: r.c }}>{r.val}</span>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 13px', borderBottom: '1px solid var(--bor)', fontSize: 12, background: 'var(--su2)' }}>
            <span style={{ color: C.txt, fontWeight: 600 }}>Pago</span>
            <input className="ninput" defaultValue={pago > 0 ? fmt(pago) : ''} placeholder="R$ 0,00"
              onBlur={e => updateMesField(field, e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} />
          </div>
          {ped > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 13px', borderBottom: '1px solid var(--bor)', fontSize: 12 }}>
              <span style={{ color: cor }}>A pedir agora</span>
              <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: cor }}>{fmt(ped)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 13px', fontSize: 12, background: 'var(--su2)' }}>
            <span style={{ color: C.mut, fontWeight: 600 }}>Diferença</span>
            <span className="mono" style={{ fontSize: 12, fontWeight: 500, color: diff >= 0 ? C.gr : C.re }}>{fmt(diff)}</span>
          </div>
        </div>
      )
    }

    const { gastos, receitas, cartoes, totG, totR, totC, totL, meia, mLJ, mLD, mAJ, mAD, transJuFinal, transDaniArr, totRP, totAbP, projFinal, acVal, acDe, acPara, gastosAb, recPend } = cl

    return (
      <div>
        {/* Hero */}
        <div style={{ background: 'var(--sur)', border: '1px solid var(--bor)', borderRadius: 'var(--r)', marginBottom: 12, overflow: 'hidden' }}>
          <div style={{ padding: '14px 16px 10px', borderBottom: '1px solid var(--bor)' }}>
            <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '.1em', color: C.mut, fontWeight: 600, marginBottom: 10 }}>Saldo Projetado · {MONTHS[curM]}</div>
            <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 32, fontWeight: 700, letterSpacing: -1, color: projFinal >= 0 ? C.gr : C.re }}>{fmt(projFinal)}</div>
            <div style={{ fontSize: 11, color: projFinal >= 0 ? C.gr : C.re, marginTop: 2 }}>{projFinal >= 0 ? '▲ reserva na conta após pagamentos' : '▼ ainda falta cobrir ' + fmt(-projFinal)}</div>
          </div>
          {/* Cards transferência */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, padding: '10px 16px' }}>
            {[
              { nome: 'Juliane', cor: C.ju, trans: transJuFinal, pago: mes.ju_pago, meia2: mAJ },
              { nome: 'Dani',    cor: C.da, trans: transDaniArr, pago: mes.dani_pago, meia2: mAD },
            ].map(({ nome, cor, trans, pago, meia2 }) => (
              <div key={nome} style={{ background: 'var(--su2)', borderRadius: 10, padding: '10px 12px', borderLeft: `3px solid ${cor}` }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: cor, marginBottom: 6 }}>{nome}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3, fontSize: 11 }}>
                  <span style={{ color: C.mut }}>Meia</span><span className="mono" style={{ fontWeight: 600, color: C.mut }}>{fmt(meia2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 11 }}>
                  <span style={{ color: C.mut }}>Já pago</span><span className="mono" style={{ fontWeight: 600 }}>{fmt(pago)}</span>
                </div>
                <hr style={{ border: 'none', borderTop: '1px solid var(--bor)', margin: '5px 0' }} />
                {trans > 0.01
                  ? <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}><span style={{ fontWeight: 600 }}>→ conta</span><span className="mono" style={{ fontSize: 15, fontWeight: 700, color: cor }}>{fmt(trans)}</span></div>
                  : <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}><span style={{ fontWeight: 600 }}>→ conta</span><span style={{ fontSize: 11, color: C.gr }}>✓ ok</span></div>
                }
              </div>
            ))}
          </div>
          {/* Acerto */}
          {acVal > 0.01 && acDe && (
            <div style={{ padding: '10px 16px', borderTop: '1px solid var(--bor)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(41,200,138,.05)' }}>
              <span style={{ fontSize: 13 }}>
                <span style={{ color: acDe === 'Ju' ? C.ju : C.da, fontWeight: 600 }}>{acDe}</span>
                {' → '}
                <span style={{ color: acPara === 'Ju' ? C.ju : C.da, fontWeight: 600 }}>{acPara}</span>
                {' '}<span style={{ fontSize: 11, color: C.mut }}>(acerto pessoal)</span>
              </span>
              <span className="mono" style={{ fontSize: 15, fontWeight: 700, color: C.gr }}>{fmt(acVal)}</span>
            </div>
          )}
          {/* Saldo input */}
          <div style={{ padding: '8px 14px', borderTop: '1px solid var(--bor)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: C.mut }}>Saldo atual em conta</span>
            <input className="ninput" style={{ width: 110 }} defaultValue={mes.saldo > 0 ? fmt(mes.saldo) : ''} placeholder="R$ 0,00"
              onBlur={e => updateMesField('saldo', e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} />
          </div>
        </div>

        {/* Pendências */}
        {(gastosAb.length > 0 || recPend.length > 0) && (
          <div style={{ background: 'var(--sur)', border: '1px solid var(--bor)', borderRadius: 'var(--r)', marginBottom: 12, overflow: 'hidden' }}>
            <div style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--bor)' }}>
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: C.re }}>{gastosAb.length + recPend.length} pendência{gastosAb.length + recPend.length > 1 ? 's' : ''}</span>
              <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: C.re }}>{fmt(totAbP)}</span>
            </div>
            {recPend.map(c => (
              <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', borderBottom: '1px solid var(--bor)' }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: C.gr }}>▲ {c.descricao}</div>
                <span className="mono" style={{ fontSize: 13, fontWeight: 600, color: C.gr }}>+ {fmt(c.valor)}</span>
              </div>
            ))}
            {gastosAb.map(c => {
              let vAb = calcVR(c, curY, curM), det = ''
              if (c.recorrente) {
                const list = calcParcelas(c.rec_ultimo, c.rec_dias || 15, curY, curM)
                const ab = list.filter(d => !c.rec_pagas[fmtD(d)])
                vAb = ab.length * (c.rec_valor || 0)
                det = ab.map(fmtD).join(', ')
              }
              return (
                <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', borderBottom: '1px solid var(--bor)' }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{c.descricao}</div>
                    {det && <div style={{ fontSize: 10, color: C.mut }}>{det}</div>}
                  </div>
                  <span className="mono" style={{ fontSize: 13, fontWeight: 600, color: C.re }}>{fmt(vAb)}</span>
                </div>
              )
            })}
          </div>
        )}

        {/* Tabela contas */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, padding: '0 2px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: C.mut, display: 'flex', alignItems: 'center', gap: 7 }}>
              <span style={{ width: 3, height: 13, background: C.ac, borderRadius: 2, display: 'inline-block' }} />Contas da Casa
            </div>
          </div>
          <div style={{ background: 'var(--sur)', border: '1px solid var(--bor)', borderRadius: 'var(--r)', overflowX: 'auto' }}>
            <table>
              <thead><tr>
                <th style={{ width: '42%' }}>Descrição</th>
                <th style={{ width: '16%' }}>Valor</th>
                <th style={{ width: '14%' }}>Quem</th>
                <th style={{ width: '14%' }}>Status</th>
                <th style={{ width: 44 }}></th>
              </tr></thead>
              <tbody>
                {gastos.length > 0 && <tr className="grp"><td colSpan={5}>Gastos</td></tr>}
                {gastos.map(c => <ContaRow key={c.id} c={c} />)}
                <tr className="ft">
                  <td style={{ fontWeight: 700 }}>Total Gastos</td>
                  <td style={{ color: C.ac, fontWeight: 700 }}>{fmt(totG)}</td>
                  <td colSpan={3}></td>
                </tr>
                {receitas.length > 0 && <>
                  <tr className="grp"><td colSpan={5}>Receitas</td></tr>
                  {receitas.map(c => <ContaRow key={c.id} c={c} />)}
                  <tr className="ft">
                    <td style={{ color: C.mut }}>Total Receitas</td>
                    <td style={{ color: C.gr }}>↑ {fmt(totR)}</td>
                    <td colSpan={3}></td>
                  </tr>
                </>}
                <tr className="ft2">
                  <td style={{ fontWeight: 700 }}>Líquido</td>
                  <td style={{ color: C.ac, fontWeight: 700 }}>{fmt(totL)}</td>
                  <td colSpan={2} style={{ fontSize: 11, color: C.mut, fontFamily: 'inherit' }}>meia: {fmt(meia)}</td>
                  <td></td>
                </tr>
                {cartoes.length > 0 && <>
                  <tr className="grp"><td colSpan={5}>No cartão (info)</td></tr>
                  {cartoes.map(c => <ContaRow key={c.id} c={c} />)}
                  <tr className="ft">
                    <td style={{ color: C.mut }}>Total cartão</td>
                    <td style={{ color: C.wa }}>{fmt(totC)}</td>
                    <td colSpan={3}></td>
                  </tr>
                </>}
              </tbody>
            </table>
          </div>
        </div>

        {/* Divisão detalhada */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8, padding: '0 2px' }}>
            <span style={{ width: 3, height: 13, background: C.ac, borderRadius: 2, display: 'inline-block' }} />
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: C.mut }}>Divisão Detalhada</span>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <DivCard label="Juliane" cor={C.ju} meia2={meia} desc={cl.descJu} av={cl.avJu} mLiq={mLJ} pago={mes.ju_pago} diff={(mes.ju_pago) - mAJ} field="ju_pago" ped={transJuFinal} />
            <DivCard label="Dani"    cor={C.da} meia2={meia} desc={cl.descDani} av={cl.avDani} mLiq={mLD} pago={mes.dani_pago} diff={(mes.dani_pago) - mAD} field="dani_pago" ped={transDaniArr} />
          </div>
        </div>

        {/* Saldo detalhado */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8, padding: '0 2px' }}>
            <span style={{ width: 3, height: 13, background: C.ac, borderRadius: 2, display: 'inline-block' }} />
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: C.mut }}>Saldo em Conta</span>
          </div>
          <div style={{ background: 'var(--sur)', border: '1px solid var(--bor)', borderRadius: 'var(--r)', overflow: 'hidden' }}>
            {[
              { lbl: 'Receitas a receber', val: `+ ${fmt(totRP)}`, c: totRP > 0 ? C.gr : C.mut },
              { lbl: 'Contas a pagar',     val: `− ${fmt(totAbP)}`, c: C.re },
              { lbl: 'Dani transfere',     val: `+ ${fmt(transDaniArr)}`, c: C.da },
              { lbl: 'Ju transfere',       val: `+ ${fmt(transJuFinal)}`, c: C.ju },
            ].map(r => (
              <div key={r.lbl} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 13px', borderBottom: '1px solid var(--bor)', fontSize: 12 }}>
                <span style={{ color: C.mut }}>{r.lbl}</span>
                <span className="mono" style={{ fontSize: 12, color: r.c }}>{r.val}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 13px', background: 'var(--su2)', fontSize: 12 }}>
              <span style={{ fontWeight: 600 }}>Saldo projetado</span>
              <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: projFinal >= 0 ? C.gr : C.re }}>{fmt(projFinal)}</span>
            </div>
          </div>
        </div>

        {/* Avulsos */}
        <div style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, padding: '0 2px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <span style={{ width: 3, height: 13, background: C.ac, borderRadius: 2, display: 'inline-block' }} />
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: C.mut }}>Pagamentos Avulsos</span>
            </div>
            <button onClick={() => setShowModalAvulso(true)}
              style={{ background: C.ac, color: '#fff', border: 'none', borderRadius: 8, padding: '4px 9px', fontSize: 11, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit' }}>
              + Registrar
            </button>
          </div>
          {avulsos.length === 0
            ? <div style={{ background: 'var(--sur)', border: '1px solid var(--bor)', borderRadius: 'var(--r)', padding: '11px 13px', color: C.mut, fontSize: 12 }}>Nenhum pagamento avulso.</div>
            : <div style={{ background: 'var(--sur)', border: '1px solid var(--bor)', borderRadius: 'var(--r)', overflow: 'hidden' }}>
                {avulsos.map(a => {
                  const cor = a.quem === 'Ju' ? C.ju : C.da
                  return (
                    <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', borderBottom: '1px solid var(--bor)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ background: a.quem === 'Ju' ? C.juS : C.daS, color: cor, fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 20 }}>{a.quem}</span>
                        <span style={{ fontSize: 12, fontWeight: 500 }}>{a.descricao}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="mono" style={{ fontSize: 12, fontWeight: 600, color: cor }}>{fmt(a.valor)}</span>
                        <button className="act-btn act-del" onClick={() => delAvulso(a)}>✕</button>
                      </div>
                    </div>
                  )
                })}
                <div style={{ display: 'flex', gap: 14, padding: '8px 12px', background: 'var(--su2)' }}>
                  {(['Ju', 'Dani'] as const).map(q => {
                    const t = avulsos.filter(a => a.quem === q).reduce((s, a) => s + a.valor, 0)
                    const cor = q === 'Ju' ? C.ju : C.da
                    return <span key={q} style={{ fontSize: 11, color: C.mut }}>{q}: <b className="mono" style={{ color: cor }}>{fmt(t)}</b></span>
                  })}
                </div>
              </div>
          }
        </div>
      </div>
    )
  }

  // ── VIEW SIMPLES ─────────────────────────────────────────────────────────

  function ViewSimples() {
    const cl = calcTudo(contas, avulsos, mes, curY, curM)
    const { mLJ, mLD, mAJ, mAD, transJuFinal, transDaniArr, totRP, totAbP, projFinal,
      excessoJu, excessoDani, acVal, acDe, acPara, gastosAb, recPend } = cl

    const juPago = mes.ju_pago, daniPago = mes.dani_pago, saldo = mes.saldo
    const totFJ = juPago + transJuFinal, totFD = daniPago + transDaniArr
    const acJuPaga   = acDe === 'Ju'   ? acVal : 0
    const acDaniPaga = acDe === 'Dani' ? acVal : 0
    const totalEfetivoJu   = juPago   + cl.descJu   + transJuFinal  + acJuPaga   - acDaniPaga
    const totalEfetivoDani = daniPago + cl.descDani + transDaniArr  + acDaniPaga - acJuPaga
    const apagarJu   = transJuFinal  + acJuPaga
    const apagarDani = transDaniArr  + acDaniPaga

    const pixMsg = `Oi Dani! Transfere ${fmt(apagarDani)} via Pix para julianecbn@yahoo.com.br. Obrigada! 😊\n\nBy Claude da Ju`

    return (
      <div>
        {/* Saldo grande */}
        <div style={{ background: 'var(--sur)', border: '1px solid var(--bor)', borderRadius: 14, padding: 16, marginBottom: 10 }}>
          <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '.1em', color: C.mut, fontWeight: 600, marginBottom: 6 }}>Saldo Projetado · {MONTHS[curM]}</div>
          <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 36, fontWeight: 700, letterSpacing: -1.5, color: projFinal >= 0 ? C.gr : C.re }}>{fmt(projFinal)}</div>
          {projFinal >= 0
            ? <div style={{ fontSize: 11, color: C.gr, marginTop: 3 }}>▲ reserva na conta após pagar tudo</div>
            : <div style={{ fontSize: 11, color: C.re, marginTop: 3 }}>▼ conta ficará negativa se pagar as pendências com saldo atual</div>
          }
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--bor)' }}>
            <span style={{ fontSize: 12, color: C.mut }}>Saldo atual em conta</span>
            <input className="ninput" style={{ width: 110 }} defaultValue={saldo > 0 ? fmt(saldo) : ''} placeholder="R$ 0,00"
              onBlur={e => updateMesField('saldo', e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} />
          </div>
        </div>

        {/* Cards transferência */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
          {[
            { nome: 'Juliane', cor: C.ju, trans: transJuFinal, pago: juPago },
            { nome: 'Dani',    cor: C.da, trans: transDaniArr, pago: daniPago },
          ].map(({ nome, cor, trans, pago }) => (
            <div key={nome} style={{ background: 'var(--sur)', border: '1px solid var(--bor)', borderRadius: 12, padding: 12, borderTop: `3px solid ${cor}` }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: cor, marginBottom: 8 }}>{nome}</div>
              <div style={{ fontSize: 10, color: C.mut, marginBottom: 2 }}>Já pago</div>
              <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 13, fontWeight: 600, marginBottom: 8 }}>{fmt(pago)}</div>
              <div style={{ fontSize: 10, color: C.mut, marginBottom: 2 }}>Transferir agora</div>
              {trans > 0.01
                ? <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 18, fontWeight: 700, color: cor }}>{fmt(trans)}</div>
                : <div style={{ fontSize: 12, color: C.gr, fontWeight: 600 }}>✓ ok</div>
              }
            </div>
          ))}
        </div>

        {/* Acerto pessoal + detalhes */}
        <div style={{ background: 'rgba(41,200,138,.08)', border: '1px solid rgba(41,200,138,.2)', borderRadius: 12, overflow: 'hidden', marginBottom: 10 }}>
          <div style={{ padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 10, color: C.mut, marginBottom: 3 }}>Acerto pessoal</div>
              {acVal > 0.01 && acDe
                ? <div style={{ fontSize: 13, fontWeight: 600 }}>
                    <span style={{ color: acDe === 'Ju' ? C.ju : C.da }}>{acDe}</span>
                    {' → '}
                    <span style={{ color: acPara === 'Ju' ? C.ju : C.da }}>{acPara}</span>
                  </div>
                : <div style={{ fontSize: 13, fontWeight: 600, color: C.gr }}>✓ Sem acerto este mês</div>
              }
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {acVal > 0.01 && <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 20, fontWeight: 700, color: C.gr }}>{fmt(acVal)}</div>}
              <button onClick={() => setCalcDetalhe(p => !p)}
                style={{ background: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.1)', borderRadius: 8, color: C.mut, fontSize: 11, padding: '4px 8px', cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'inherit' }}>
                {calcDetalhe ? 'fechar' : 'como?'}
              </button>
            </div>
          </div>

          {calcDetalhe && (
            <div style={{ borderTop: '1px solid rgba(41,200,138,.2)', padding: '12px 14px', background: 'rgba(0,0,0,.2)' }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: C.mut, marginBottom: 10 }}>Como calculamos</div>

              {/* Passo 1 */}
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 10, color: C.mut, marginBottom: 4 }}>① Meia bruta (Total Líquido ÷ 2)</div>
                <div style={{ fontSize: 11, color: C.txt, fontFamily: "'DM Mono',monospace", background: 'var(--su2)', borderRadius: 6, padding: '6px 8px' }}>
                  ({fmt(cl.totG)} − {fmt(cl.totR)}) ÷ 2 = <b style={{ color: C.ac }}>{fmt(cl.meia)}</b>
                </div>
              </div>

              {/* Passo 2 */}
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 10, color: C.mut, marginBottom: 4 }}>② Meia líquida (desconta débitos próprios)</div>
                <div style={{ fontSize: 11, fontFamily: "'DM Mono',monospace", background: 'var(--su2)', borderRadius: 6, padding: '6px 8px' }}>
                  <div><span style={{ color: C.ju }}>Ju:</span> {fmt(cl.meia)}{cl.descJu > 0 ? ` − ${fmt(cl.descJu)}` : ''}{cl.avJu > 0 ? ` − ${fmt(cl.avJu)} (avulsos)` : ''} = <b style={{ color: C.ju }}>{fmt(mLJ)}</b></div>
                  <div style={{ marginTop: 3 }}><span style={{ color: C.da }}>Dani:</span> {fmt(cl.meia)}{cl.descDani > 0 ? ` − ${fmt(cl.descDani)}` : ''}{cl.avDani > 0 ? ` − ${fmt(cl.avDani)} (avulsos)` : ''} = <b style={{ color: C.da }}>{fmt(mLD)}</b></div>
                </div>
              </div>

              {/* Passo 3 */}
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 10, color: C.mut, marginBottom: 4 }}>③ Total pago por cada uma</div>
                <div style={{ fontSize: 11, fontFamily: "'DM Mono',monospace", background: 'var(--su2)', borderRadius: 6, padding: '6px 8px' }}>
                  <div><span style={{ color: C.ju }}>Ju:</span> {fmt(juPago)} + {fmt(transJuFinal)} = <b style={{ color: C.ju }}>{fmt(totFJ)}</b></div>
                  <div style={{ marginTop: 3 }}><span style={{ color: C.da }}>Dani:</span> {fmt(daniPago)} + {fmt(transDaniArr)} = <b style={{ color: C.da }}>{fmt(totFD)}</b></div>
                </div>
              </div>

              {/* Passo 4 */}
              <div style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 10, color: C.mut, marginBottom: 4 }}>④ Acerto</div>
                <div style={{ fontSize: 11, fontFamily: "'DM Mono',monospace", background: 'var(--su2)', borderRadius: 6, padding: '6px 8px' }}>
                  {acVal > 0.01 && acDe
                    ? <>
                        <div>Excesso Ju: {fmt(excessoJu)} | Excesso Dani: {fmt(excessoDani)}</div>
                        <div style={{ marginTop: 3 }}>|{fmt(excessoJu)} − {fmt(excessoDani)}| ÷ 2 = <b style={{ color: C.gr }}>{fmt(acVal)}</b></div>
                      </>
                    : <div style={{ color: C.gr }}>Excesso Ju: {fmt(excessoJu)} | Excesso Dani: {fmt(excessoDani)} → sem acerto</div>
                  }
                </div>
              </div>

              {/* Somatório */}
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: C.mut, marginBottom: 8 }}>⑤ Somatório final</div>
              {[
                { nome: 'Juliane', cor: C.ju, pago: juPago, desc: cl.descJu, descLabel: 'Débito Ju', trans: transJuFinal, acPaga: acJuPaga, acRecebe: acDaniPaga, apagar: apagarJu, total: totalEfetivoJu },
                { nome: 'Dani',    cor: C.da, pago: daniPago, desc: cl.descDani, descLabel: 'Débito Dani', trans: transDaniArr, acPaga: acDaniPaga, acRecebe: acJuPaga, apagar: apagarDani, total: totalEfetivoDani },
              ].map(p => (
                <div key={p.nome} style={{ background: 'var(--su2)', borderRadius: 6, padding: '8px 10px', marginBottom: 6, fontSize: 11, fontFamily: "'DM Mono',monospace" }}>
                  <div style={{ color: p.cor, fontWeight: 700, marginBottom: 5 }}>{p.nome}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: C.mut }}>Já pagou</span><span>{fmt(p.pago)}</span></div>
                  {p.desc > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: C.mut }}>+ {p.descLabel}</span><span>+ {fmt(p.desc)}</span></div>}
                  {p.trans > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: C.mut }}>+ Transferência agora</span><span>+ {fmt(p.trans)}</span></div>}
                  {p.acPaga > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: C.mut }}>+ Acerto pago</span><span style={{ color: C.re }}>+ {fmt(p.acPaga)}</span></div>}
                  {p.acRecebe > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: C.mut }}>− Acerto recebido</span><span style={{ color: C.gr }}>− {fmt(p.acRecebe)}</span></div>}
                  <div style={{ borderTop: '1px solid var(--bor)', marginTop: 4, paddingTop: 4, display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: C.wa, fontWeight: 600 }}>▶ A pagar agora</span><span style={{ color: C.wa, fontWeight: 700 }}>{fmt(p.apagar)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2, fontWeight: 700 }}>
                    <span style={{ color: p.cor }}>Total efetivo</span><span style={{ color: p.cor }}>{fmt(p.total)}</span>
                  </div>
                </div>
              ))}

              {/* Botão copiar Dani */}
              {apagarDani > 0.01 && (
                <button onClick={() => navigator.clipboard?.writeText(pixMsg).catch(() => alert(pixMsg))}
                  style={{ width: '100%', padding: 10, border: '1px dashed rgba(41,200,138,.4)', borderRadius: 10, background: 'transparent', color: C.gr, fontSize: 12, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', marginBottom: 8 }}>
                  📋 Copiar mensagem para Dani
                </button>
              )}

              {/* Bate? */}
              {(() => {
                const diff5 = Math.abs(totalEfetivoJu - totalEfetivoDani)
                const bate = diff5 < 0.02
                return (
                  <div style={{ background: bate ? 'rgba(41,200,138,.1)' : 'rgba(242,107,107,.1)', border: `1px solid ${bate ? 'rgba(41,200,138,.3)' : 'rgba(242,107,107,.3)'}`, borderRadius: 6, padding: '7px 10px', fontSize: 11, fontFamily: "'DM Mono',monospace" }}>
                    <div style={{ color: bate ? C.gr : C.re, fontWeight: 700, marginBottom: 3 }}>{bate ? '✓ Equilibrado' : '✗ Desequilibrado'}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: C.mut }}><span>Ju desembolsou</span><span style={{ color: C.ju }}>{fmt(totalEfetivoJu)}</span></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: C.mut }}><span>Dani desembolsou</span><span style={{ color: C.da }}>{fmt(totalEfetivoDani)}</span></div>
                    {!bate && <div style={{ color: C.re, marginTop: 3 }}>Diferença: {fmt(diff5)}</div>}
                  </div>
                )
              })()}
            </div>
          )}
        </div>

        {/* Pendências */}
        {(gastosAb.length > 0 || recPend.length > 0)
          ? (
            <div style={{ background: 'var(--sur)', border: '1px solid var(--bor)', borderRadius: 12, overflow: 'hidden' }}>
              <div style={{ padding: '8px 14px', background: 'var(--su2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: C.re }}>Pendências</span>
                <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: C.re }}>{fmt(totAbP)}</span>
              </div>
              {recPend.map(c => (
                <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid var(--bor)' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, color: C.gr, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>▲ {c.descricao}</div>
                    <div style={{ fontSize: 10, color: C.mut }}>receita aguardando</div>
                  </div>
                  <button onClick={() => togglePago(c)}
                    style={{ background: 'var(--reS)', color: C.re, border: 'none', borderRadius: 20, fontSize: 11, fontWeight: 600, padding: '4px 10px', cursor: 'pointer', whiteSpace: 'nowrap', marginLeft: 10, fontFamily: 'inherit' }}>
                    ✗ aguardando
                  </button>
                </div>
              ))}
              {gastosAb.map(c => {
                if (c.recorrente) {
                  const list = calcParcelas(c.rec_ultimo, c.rec_dias || 15, curY, curM)
                  const ab = list.filter(d => !c.rec_pagas[fmtD(d)])
                  const vAb = ab.length * (c.rec_valor || 0)
                  return (
                    <div key={c.id} style={{ padding: '10px 14px', borderBottom: '1px solid var(--bor)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '60%' }}>{c.descricao}</span>
                        <span className="mono" style={{ fontSize: 13, fontWeight: 600, color: C.re }}>{fmt(vAb)}</span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {ab.map(d => {
                          const k = fmtD(d)
                          return <button key={k} onClick={() => toggleParcela(c, k)}
                            style={{ background: 'var(--reS)', color: C.re, border: 'none', borderRadius: 20, fontSize: 10, fontWeight: 600, padding: '3px 8px', cursor: 'pointer', marginRight: 4, fontFamily: 'inherit' }}>
                            ✗ {k}
                          </button>
                        })}
                      </div>
                    </div>
                  )
                }
                return (
                  <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 14px', borderBottom: '1px solid var(--bor)' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.descricao}</div>
                      <input className="vinput" defaultValue={fmt(calcVR(c, curY, curM))}
                        onBlur={e => updateValor(c, e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
                        style={{ fontSize: 12, marginTop: 2, width: 100 }} />
                    </div>
                    <button onClick={() => togglePago(c)}
                      style={{ background: 'var(--reS)', color: C.re, border: 'none', borderRadius: 20, fontSize: 11, fontWeight: 600, padding: '4px 10px', cursor: 'pointer', whiteSpace: 'nowrap', marginLeft: 10, fontFamily: 'inherit' }}>
                      ✗ aberto
                    </button>
                  </div>
                )
              })}
            </div>
          )
          : <div style={{ background: 'var(--sur)', border: '1px solid var(--bor)', borderRadius: 12, padding: 14, textAlign: 'center', color: C.gr, fontSize: 13, fontWeight: 600 }}>✓ Nenhuma pendência</div>
        }
      </div>
    )
  }

  // ── RENDER PRINCIPAL ─────────────────────────────────────────────────────

  return (
    <>
      {/* Header */}
      <div style={{ background: 'var(--sur)', borderBottom: '1px solid var(--bor)', padding: '0 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 52, position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ fontWeight: 700, fontSize: 15, letterSpacing: '-.3px' }}>
          casa<span style={{ color: C.ac }}>.</span>fin
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button onClick={() => goMonth(-1)} style={{ background: 'var(--su2)', border: '1px solid var(--bor)', color: C.mut, width: 30, height: 30, borderRadius: '50%', cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>‹</button>
          <span style={{ fontWeight: 600, fontSize: 13, minWidth: 110, textAlign: 'center' }}>{MONTHS[curM]} {curY}</span>
          <button onClick={() => goMonth(1)}  style={{ background: 'var(--su2)', border: '1px solid var(--bor)', color: C.mut, width: 30, height: 30, borderRadius: '50%', cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>›</button>
        </div>
        <div style={{ display: 'flex', gap: 5 }}>
          <button onClick={resetMes} style={{ padding: '6px 10px', borderRadius: 8, border: '1px solid rgba(242,107,107,.35)', background: 'transparent', color: C.re, cursor: 'pointer', fontSize: 12, fontWeight: 500, fontFamily: 'inherit' }}>↺</button>
          <button onClick={() => setCurView(v => v === 'simples' ? 'completa' : 'simples')}
            style={{ padding: '6px 10px', borderRadius: 8, background: 'var(--su2)', border: '1px solid var(--bor)', color: C.txt, cursor: 'pointer', fontSize: 12, fontWeight: 500, fontFamily: 'inherit' }}>
            {curView === 'simples' ? '☰ Simples' : '↑ Completa'}
          </button>
          <button onClick={() => { setEditConta(null); setShowModalConta(true) }}
            style={{ padding: '6px 10px', borderRadius: 8, background: C.ac, border: 'none', color: '#fff', cursor: 'pointer', fontSize: 12, fontWeight: 500, fontFamily: 'inherit' }}>
            + Conta
          </button>
        </div>
      </div>

      {/* Conteúdo */}
      <div style={{ maxWidth: 600, margin: '0 auto', padding: '12px 12px 80px' }}>
        {loading
          ? <div style={{ textAlign: 'center', color: C.mut, fontSize: 13, padding: 40 }}>Carregando…</div>
          : curView === 'simples' ? <ViewSimples /> : <ViewCompleta />
        }
      </div>

      {/* Modais */}
      {showModalConta && (
        <ModalConta
          conta={editConta}
          onSave={saveConta}
          onClose={() => { setShowModalConta(false); setEditConta(null) }}
        />
      )}
      {showModalAvulso && (
        <ModalAvulso
          onSave={saveAvulso}
          onClose={() => setShowModalAvulso(false)}
        />
      )}
    </>
  )
}
