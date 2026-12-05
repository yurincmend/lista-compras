// Cloudflare Worker gratuito: intermediário entre o app e a API do Cosmos (Bluesoft).
// Ele guarda o seu token em segredo (variável COSMOS_TOKEN) e devolve só o nome do produto.
//
// Variáveis (Settings > Variables and Secrets no painel da Cloudflare):
//   COSMOS_TOKEN      (Secret) -> seu token do Cosmos (aparece em cosmos.bluesoft.com.br/api quando logado)
//   COSMOS_USER_AGENT (Text)   -> o User-Agent que o Cosmos mostra logo abaixo do token
//   ALLOWED_ORIGIN    (Text)   -> endereço do seu app, ex.: https://seu-usuario.github.io
//
// Uso: GET https://SEU-WORKER.workers.dev/?gtin=7891910000197

export default {
  async fetch(request, env, ctx) {
    const origin = env.ALLOWED_ORIGIN || '*';
    const cors = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Vary': 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });

    const reqOrigin = request.headers.get('Origin');
    if (origin !== '*' && reqOrigin && reqOrigin !== origin) {
      return new Response('origem não permitida', { status: 403, headers: cors });
    }

    const gtin = new URL(request.url).searchParams.get('gtin') || '';
    if (!/^\d{8,14}$/.test(gtin)) return json({ error: 'gtin inválido' }, 400, cors);
    if (!env.COSMOS_TOKEN) return json({ error: 'COSMOS_TOKEN não configurado' }, 500, cors);

    // Cache de 30 dias: o mesmo código não gasta consulta do Cosmos de novo.
    const cache = caches.default;
    const key = new Request('https://cache.local/gtin/' + gtin);
    const hit = await cache.match(key);
    if (hit) return withCors(hit, cors);

    const r = await fetch(`https://api.cosmos.bluesoft.com.br/gtins/${gtin}.json`, {
      headers: {
        'X-Cosmos-Token': env.COSMOS_TOKEN,
        'User-Agent': env.COSMOS_USER_AGENT || 'Cosmos-API-Request',
        'Content-Type': 'application/json',
      },
    });
    if (r.status === 404) return json({ name: '' }, 200, cors);
    if (r.status === 429) return json({ error: 'limite de consultas do Cosmos atingido' }, 429, cors);
    if (r.status === 401 || r.status === 403) return json({ error: 'token ou User-Agent do Cosmos recusado' }, 502, cors);
    if (!r.ok) return json({ error: 'cosmos ' + r.status }, 502, cors);

    const p = await r.json();
    const body = {
      name: p.description || '',
      brand: (p.brand && p.brand.name) || '',
      category: (p.gpc && p.gpc.description) || '',
      avg_price: p.avg_price || null,
    };
    const resp = json(body, 200, { 'Cache-Control': 'public, max-age=2592000' });
    ctx.waitUntil(cache.put(key, resp.clone()));
    return withCors(resp, cors);
  },
};

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}
function withCors(resp, cors) {
  const r = new Response(resp.body, resp);
  for (const [k, v] of Object.entries(cors)) r.headers.set(k, v);
  return r;
}
