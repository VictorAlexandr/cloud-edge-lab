type Usuario = { id: number; login: string };

// PKCE: o GitHub recebe só o hash agora e confere o original na troca do código.
async function desafio(verifier: string) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

export async function urlDeLogin(env: Env, state: string, verifier: string) {
  const url = new URL("/login/oauth/authorize", env.GITHUB_URL);
  url.search = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID,
    redirect_uri: `${env.ISSUER}/callback`,
    state,
    code_challenge: await desafio(verifier),
    code_challenge_method: "S256",
  }).toString();
  return url.toString();
}

export async function buscarUsuario(env: Env, code: string, verifier: string): Promise<Usuario> {
  const troca = await fetch(new URL("/login/oauth/access_token", env.GITHUB_URL), {
    method: "POST",
    headers: { accept: "application/json" },
    body: new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      redirect_uri: `${env.ISSUER}/callback`,
      code,
      code_verifier: verifier,
    }),
  });
  const { access_token } = await troca.json<{ access_token?: string }>();
  if (!troca.ok || !access_token) throw new Error("O GitHub recusou o código de login");

  const perfil = await fetch(new URL("/user", env.GITHUB_API_URL), {
    headers: { authorization: `Bearer ${access_token}`, "user-agent": "edge-auth" },
  });
  if (!perfil.ok) throw new Error(`O GitHub respondeu ${perfil.status} ao buscar o perfil`);
  return perfil.json<Usuario>();
}