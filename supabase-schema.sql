-- casa.fin — Schema
-- Executar no Supabase SQL Editor

CREATE TABLE IF NOT EXISTS meses (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  ano        INTEGER     NOT NULL,
  mes        INTEGER     NOT NULL,  -- 0 = Janeiro, 11 = Dezembro
  ju_pago    NUMERIC(12,2) NOT NULL DEFAULT 0,
  dani_pago  NUMERIC(12,2) NOT NULL DEFAULT 0,
  saldo      NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(ano, mes)
);

CREATE TABLE IF NOT EXISTS contas (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  mes_id          UUID        NOT NULL REFERENCES meses(id) ON DELETE CASCADE,
  descricao       TEXT        NOT NULL,
  valor           NUMERIC(12,2) NOT NULL,
  tipo            TEXT        NOT NULL CHECK (tipo IN ('fixo','variavel','cartao','receita')),
  quem            TEXT        NOT NULL,
  obs             TEXT        NOT NULL DEFAULT '',
  notas           TEXT        NOT NULL DEFAULT '',
  pago            BOOLEAN     NOT NULL DEFAULT FALSE,
  recorrente      BOOLEAN     NOT NULL DEFAULT FALSE,
  rec_valor       NUMERIC(12,2),
  rec_dias        INTEGER,
  rec_ultimo      DATE,
  rec_pagas       JSONB       NOT NULL DEFAULT '{}',
  venc_dia        INTEGER,
  base_valor      NUMERIC(12,2),
  multa_pct       NUMERIC(5,2),
  juros_pct_mes   NUMERIC(5,2),
  ordem           INTEGER     NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pagamentos_avulsos (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  mes_id     UUID        NOT NULL REFERENCES meses(id) ON DELETE CASCADE,
  descricao  TEXT        NOT NULL,
  valor      NUMERIC(12,2) NOT NULL,
  quem       TEXT        NOT NULL CHECK (quem IN ('Ju','Dani')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS público (sem autenticação — adicionar auth depois se necessário)
ALTER TABLE meses              ENABLE ROW LEVEL SECURITY;
ALTER TABLE contas             ENABLE ROW LEVEL SECURITY;
ALTER TABLE pagamentos_avulsos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "acesso_publico" ON meses              FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "acesso_publico" ON contas             FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "acesso_publico" ON pagamentos_avulsos FOR ALL USING (true) WITH CHECK (true);

-- Índices
CREATE INDEX IF NOT EXISTS idx_contas_mes   ON contas(mes_id);
CREATE INDEX IF NOT EXISTS idx_avulsos_mes  ON pagamentos_avulsos(mes_id);
CREATE INDEX IF NOT EXISTS idx_meses_anomes ON meses(ano, mes);
