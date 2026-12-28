#!/usr/bin/env bash
# Mede a mesma chamada barrada na borda e na região, com a conexão já aberta.
set -euo pipefail
export LC_ALL=C

BORDA="${BORDA:-https://edge-mcp-bench.victoralexandr.workers.dev/}"
REGIAO="${REGIAO:-https://edge-mcp-bench.vercel.app/api/checar}"
CHAMADA='{"titulo":"fulano@exemplo.com"}'
RODADAS=10
POR_RODADA=11 # a primeira de cada rodada só abre a conexão e fica fora da conta

pasta=$(mktemp -d)
trap 'rm -rf "$pasta"' EXIT

medir() { # nome, endereço, cabeçalho que diz o lugar
  curl -sS --fail -o /dev/null -d "$CHAMADA" \
    -w "%{num_connects} %{time_total} %header{$3}\n" "$2?n=[1-$POR_RODADA]" >>"$pasta/$1"
}

resumir() {
  awk '$1 == 0 { print $2 * 1000 }' "$pasta/$1" | sort -n | awk -v nome="$1" '
    function p(q,  i) { i = int(NR * q); if (i < NR * q) i++; return v[i] }
    { v[NR] = $1 }
    END { printf "%-8s %4d chamadas   p50 %4.0f ms   p95 %4.0f ms\n", nome, NR, p(0.50), p(0.95) }'
}

for url in "$BORDA" "$REGIAO"; do
  curl -sS --fail -d "$CHAMADA" "$url" | grep -q '"politica"' || { echo "$url não barrou a chamada"; exit 1; }
done

# Alterna os dois lados, para uma oscilação da rede pesar igual em ambos.
for ((i = 0; i < RODADAS; i++)); do
  medir borda "$BORDA" cf-ray
  medir regiao "$REGIAO" x-vercel-id
done

resumir borda
resumir regiao
echo "borda respondeu de:          $(awk '{ sub(/.*-/, "", $3); print $3 }' "$pasta/borda" | sort -u | xargs)"
echo "região (entrada::execução):  $(awk '{ split($3, l, "::"); print l[1] "::" l[2] }' "$pasta/regiao" | sort -u | xargs)"