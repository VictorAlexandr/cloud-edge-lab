const EMAIL = /[^\s@"]+@[^\s@"]+\.[^\s@"]{2,}/;
const ONZE_DIGITOS = /(?<!\d)(?:\d[.\-\s]?){10}\d(?!\d)/g;

// Confere os dois dígitos verificadores, para não barrar qualquer número de 11 dígitos.
function cpfValido(texto: string) {
  const d = [...texto.replace(/\D/g, "")].map(Number);
  if (new Set(d).size === 1) return false;
  const verificador = (n: number) => {
    const soma = d.slice(0, n).reduce((total, digito, i) => total + digito * (n + 1 - i), 0);
    return ((soma * 10) % 11) % 10;
  };
  return verificador(9) === d[9] && verificador(10) === d[10];
}

export function dadoPessoal(entrada: unknown): "e-mail" | "CPF" | undefined {
  const texto = JSON.stringify(entrada).normalize("NFKC");
  if (EMAIL.test(texto)) return "e-mail";
  if (texto.match(ONZE_DIGITOS)?.some(cpfValido)) return "CPF";
}