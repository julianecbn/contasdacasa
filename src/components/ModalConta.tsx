'use client'

import { useState, useEffect } from 'react'
import type { Conta, ContaForm } from '@/types'

interface Props {
  conta: Conta | null
  onSave: (form: ContaForm, editId?: string) => void
  onClose: () => void
}

const TIPOS = [
  { v: 'fixo',     l: 'Fixo'     },
  { v: 'variavel', l: 'Variável'  },
  { v: 'cartao',   l: 'Cartão'   },
  { v: 'receita',  l: 'Receita'  },
]

const QUEM_OPTS = ['Nubank','Débito Ju','Débito Dani','Cartão','Ambos']
const OBS_OPTS  = [{ v: '',      l: '—'     }, { v: 'prog', l: 'prog' }, { v: 'est', l: 'est' }, { v: 'reimb', l: 'reimb' }]

export default function ModalConta({ conta, onSave, onClose }: Props) {
  const [form, setForm] = useState<ContaForm>({
    descricao:    '',
    valor:        0,
    tipo:         'fixo',
    quem:         'Nubank',
    obs:          '',
    notas:        '',
    pago:         false,
    recorrente:   false,
    rec_valor:    null,
    rec_dias:     null,
    rec_ultimo:   null,
    rec_pagas:    {},
    venc_dia:     null,
    base_valor:   null,
    multa_pct:    null,
    juros_pct_mes:null,
  })

  useEffect(() => {
    if (conta) {
      setForm({
        descricao:     conta.descricao,
        valor:         conta.valor,
        tipo:          conta.tipo,
        quem:          conta.quem,
        obs:           conta.obs,
        notas:         conta.notas,
        pago:          conta.pago,
        recorrente:    conta.recorrente,
        rec_valor:     conta.rec_valor,
        rec_dias:      conta.rec_dias,
        rec_ultimo:    conta.rec_ultimo,
        rec_pagas:     conta.rec_pagas || {},
        venc_dia:      conta.venc_dia,
        base_valor:    conta.base_valor,
        multa_pct:     conta.multa_pct,
        juros_pct_mes: conta.juros_pct_mes,
      })
    }
  }, [conta])

  function set(k: keyof ContaForm, v: unknown) {
    setForm(p => ({ ...p, [k]: v }))
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    onSave(form, conta?.id)
  }

  const inp: React.CSSProperties = {
    width: '100%', background: 'var(--su2)', border: '1px solid var(--bor)',
    borderRadius: 8, color: 'var(--txt)', padding: '8px 10px',
    fontSize: 13, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box',
  }
  const lbl: React.CSSProperties = { fontSize: 11, fontWeight: 600, color: 'var(--mut)', marginBottom: 4, display: 'block' }
  const row: React.CSSProperties = { marginBottom: 12 }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.8)', zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: 'var(--sur)', border: '1px solid var(--bor)', borderRadius: '16px 16px 0 0', width: '100%', maxWidth: 560, maxHeight: '92vh', overflowY: 'auto' }}>
        {/* Header */}
        <div style={{ padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--bor)', position: 'sticky', top: 0, background: 'var(--sur)', zIndex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{conta ? 'Editar Conta' : 'Nova Conta'}</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--mut)', cursor: 'pointer', fontSize: 22, lineHeight: 1 }}>×</button>
        </div>

        <form onSubmit={submit} style={{ padding: 16 }}>
          {/* Descrição */}
          <div style={row}>
            <label style={lbl}>Descrição</label>
            <input style={inp} value={form.descricao} onChange={e => set('descricao', e.target.value)} required autoFocus />
          </div>

          {/* Valor + Tipo */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
            <div>
              <label style={lbl}>Valor (R$)</label>
              <input style={inp} type="number" step="0.01" min="0"
                value={form.valor || ''} onChange={e => set('valor', parseFloat(e.target.value) || 0)} />
            </div>
            <div>
              <label style={lbl}>Tipo</label>
              <select style={inp} value={form.tipo} onChange={e => set('tipo', e.target.value)}>
                {TIPOS.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}
              </select>
            </div>
          </div>

          {/* Quem + Obs */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
            <div>
              <label style={lbl}>Quem paga</label>
              <select style={inp} value={form.quem} onChange={e => set('quem', e.target.value)}>
                {QUEM_OPTS.map(q => <option key={q} value={q}>{q}</option>)}
              </select>
            </div>
            <div>
              <label style={lbl}>Marcador</label>
              <select style={inp} value={form.obs} onChange={e => set('obs', e.target.value)}>
                {OBS_OPTS.map(o => <option key={o.v} value={o.v}>{o.l}</option>)}
              </select>
            </div>
          </div>

          {/* Notas */}
          <div style={row}>
            <label style={lbl}>Notas</label>
            <input style={inp} value={form.notas} onChange={e => set('notas', e.target.value)} placeholder="observação opcional" />
          </div>

          {/* Pago */}
          <div style={{ ...row, display: 'flex', alignItems: 'center', gap: 10 }}>
            <input type="checkbox" id="pago-cb" checked={form.pago} onChange={e => set('pago', e.target.checked)} style={{ width: 16, height: 16, accentColor: 'var(--ac)', cursor: 'pointer' }} />
            <label htmlFor="pago-cb" style={{ fontSize: 13, cursor: 'pointer' }}>Marcado como pago</label>
          </div>

          {/* Juros */}
          <details style={{ marginBottom: 12 }}>
            <summary style={{ fontSize: 12, fontWeight: 600, color: 'var(--mut)', cursor: 'pointer', marginBottom: 8, userSelect: 'none' }}>+ Juros/Multa por atraso</summary>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 8 }}>
              <div>
                <label style={lbl}>Venc. dia</label>
                <input style={inp} type="number" min="1" max="31"
                  value={form.venc_dia ?? ''} onChange={e => set('venc_dia', e.target.value ? parseInt(e.target.value) : null)} />
              </div>
              <div>
                <label style={lbl}>Multa (%)</label>
                <input style={inp} type="number" step="0.1" min="0"
                  value={form.multa_pct ?? ''} onChange={e => set('multa_pct', e.target.value ? parseFloat(e.target.value) : null)} />
              </div>
              <div>
                <label style={lbl}>Juros /mês (%)</label>
                <input style={inp} type="number" step="0.1" min="0"
                  value={form.juros_pct_mes ?? ''} onChange={e => set('juros_pct_mes', e.target.value ? parseFloat(e.target.value) : null)} />
              </div>
            </div>
            <div style={{ marginTop: 8 }}>
              <label style={lbl}>Valor base (sem juros)</label>
              <input style={inp} type="number" step="0.01" min="0"
                value={form.base_valor ?? ''} onChange={e => set('base_valor', e.target.value ? parseFloat(e.target.value) : null)} />
            </div>
          </details>

          {/* Recorrente */}
          <details style={{ marginBottom: 16 }}>
            <summary style={{ fontSize: 12, fontWeight: 600, color: 'var(--mut)', cursor: 'pointer', marginBottom: 8, userSelect: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
              + Pagamento recorrente
            </summary>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, marginBottom: 10 }}>
              <input type="checkbox" id="rec-cb" checked={form.recorrente} onChange={e => set('recorrente', e.target.checked)} style={{ width: 16, height: 16, accentColor: 'var(--ac)', cursor: 'pointer' }} />
              <label htmlFor="rec-cb" style={{ fontSize: 13, cursor: 'pointer' }}>Ativar pagamento recorrente</label>
            </div>
            {form.recorrente && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={lbl}>Valor por parcela (R$)</label>
                  <input style={inp} type="number" step="0.01" min="0"
                    value={form.rec_valor ?? ''} onChange={e => set('rec_valor', e.target.value ? parseFloat(e.target.value) : null)} />
                </div>
                <div>
                  <label style={lbl}>A cada quantos dias</label>
                  <input style={inp} type="number" min="1"
                    value={form.rec_dias ?? ''} onChange={e => set('rec_dias', e.target.value ? parseInt(e.target.value) : null)} />
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={lbl}>Data do último pagamento</label>
                  <input style={inp} type="date"
                    value={form.rec_ultimo ?? ''} onChange={e => set('rec_ultimo', e.target.value || null)} />
                </div>
              </div>
            )}
          </details>

          {/* Botões */}
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={onClose}
              style={{ flex: 1, padding: 11, borderRadius: 10, border: '1px solid var(--bor)', background: 'transparent', color: 'var(--mut)', cursor: 'pointer', fontSize: 14, fontWeight: 500, fontFamily: 'inherit' }}>
              Cancelar
            </button>
            <button type="submit"
              style={{ flex: 2, padding: 11, borderRadius: 10, border: 'none', background: 'var(--ac)', color: '#fff', cursor: 'pointer', fontSize: 14, fontWeight: 600, fontFamily: 'inherit' }}>
              {conta ? 'Salvar alterações' : 'Adicionar conta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
