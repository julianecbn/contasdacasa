'use client'

import { useState } from 'react'

interface Props {
  onSave: (descricao: string, valor: number, quem: 'Ju' | 'Dani') => void
  onClose: () => void
}

export default function ModalAvulso({ onSave, onClose }: Props) {
  const [descricao, setDescricao] = useState('')
  const [valor, setValor] = useState('')
  const [quem, setQuem] = useState<'Ju' | 'Dani'>('Dani')

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const v = parseFloat(valor.replace(',', '.'))
    if (!descricao || isNaN(v) || v <= 0) return
    onSave(descricao, v, quem)
  }

  const inp: React.CSSProperties = {
    width: '100%', background: 'var(--su2)', border: '1px solid var(--bor)',
    borderRadius: 8, color: 'var(--txt)', padding: '8px 10px',
    fontSize: 13, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box',
  }
  const lbl: React.CSSProperties = { fontSize: 11, fontWeight: 600, color: 'var(--mut)', marginBottom: 4, display: 'block' }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.8)', zIndex: 200, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ background: 'var(--sur)', border: '1px solid var(--bor)', borderRadius: '16px 16px 0 0', width: '100%', maxWidth: 560 }}>
        {/* Header */}
        <div style={{ padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--bor)' }}>
          <div style={{ fontWeight: 700, fontSize: 15 }}>Pagamento Avulso</div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--mut)', cursor: 'pointer', fontSize: 22, lineHeight: 1 }}>×</button>
        </div>

        <form onSubmit={submit} style={{ padding: 16 }}>
          <div style={{ marginBottom: 12 }}>
            <label style={lbl}>Descrição</label>
            <input style={inp} value={descricao} onChange={e => setDescricao(e.target.value)} required autoFocus placeholder="ex: Supermercado" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
            <div>
              <label style={lbl}>Valor (R$)</label>
              <input style={inp} inputMode="decimal" value={valor} onChange={e => setValor(e.target.value)} required placeholder="0,00" />
            </div>
            <div>
              <label style={lbl}>Quem pagou</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['Ju', 'Dani'] as const).map(q => {
                  const sel = quem === q
                  const cor = q === 'Ju' ? '#7c6ef0' : '#29c88a'
                  return (
                    <button key={q} type="button" onClick={() => setQuem(q)}
                      style={{ flex: 1, padding: '8px 0', borderRadius: 8, border: `1px solid ${sel ? cor : 'var(--bor)'}`, background: sel ? `${cor}22` : 'var(--su2)', color: sel ? cor : 'var(--mut)', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit' }}>
                      {q}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={onClose}
              style={{ flex: 1, padding: 11, borderRadius: 10, border: '1px solid var(--bor)', background: 'transparent', color: 'var(--mut)', cursor: 'pointer', fontSize: 14, fontWeight: 500, fontFamily: 'inherit' }}>
              Cancelar
            </button>
            <button type="submit"
              style={{ flex: 2, padding: 11, borderRadius: 10, border: 'none', background: 'var(--ac)', color: '#fff', cursor: 'pointer', fontSize: 14, fontWeight: 600, fontFamily: 'inherit' }}>
              Registrar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
