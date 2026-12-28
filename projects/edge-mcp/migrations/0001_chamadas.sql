CREATE TABLE chamadas (
  id INTEGER PRIMARY KEY,
  quando TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  agente TEXT NOT NULL,
  ferramenta TEXT NOT NULL,
  decisao TEXT NOT NULL CHECK (decisao IN ('permitida', 'limite', 'esquema', 'politica', 'falha')),
  motivo TEXT,
  duracao_ms INTEGER NOT NULL,
  colo TEXT NOT NULL
);

CREATE INDEX chamadas_por_data ON chamadas (quando);