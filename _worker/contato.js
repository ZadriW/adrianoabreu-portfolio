/**
 * Worker da Cloudflare para o formulário de contato do adrianoabreu.dev
 * Rota: adrianoabreu.dev/api/contato
 * A pasta _worker não é publicada pelo GitHub Pages (o Jekyll ignora pastas com _).
 *
 * Segredos e variáveis (Workers > contato > Settings > Variables and Secrets):
 *   TURNSTILE_SECRET  chave secreta do widget Turnstile (obrigatória)
 *
 * Saída A, recomendada: e-mail pela Cloudflare (Email Service)
 *   binding de e-mail chamado EMAIL
 *   EMAIL_TO          seu e-mail, verificado como destino na Cloudflare
 *   EMAIL_FROM        remetente no seu domínio, por exemplo contato@adrianoabreu.dev
 *
 * Saída B: Pageclip (usada só se não houver binding EMAIL)
 *   PAGECLIP_URL      URL de envio de um form do Pageclip que não esteja no HTML
 */
const ORIGIN = 'https://adrianoabreu.dev';
const LIMITES = { name: 100, email: 254, subject: 200, message: 5000 };

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors() });
    if (request.method !== 'POST') return json({ ok: false, erro: 'metodo' }, 405);
    if (request.headers.get('Origin') !== ORIGIN) return json({ ok: false, erro: 'origem' }, 403);

    let dados;
    try {
      const tipo = request.headers.get('Content-Type') || '';
      dados = tipo.includes('application/json')
        ? await request.json()
        : Object.fromEntries(await request.formData());
    } catch { return json({ ok: false, erro: 'formato' }, 400); }

    // Honeypot: humano nunca preenche
    if (dados.website) return json({ ok: true }); // finge sucesso para o bot

    // Campos obrigatórios e tamanhos
    for (const [campo, max] of Object.entries(LIMITES)) {
      const v = String(dados[campo] || '').trim();
      if (!v || v.length > max) return json({ ok: false, erro: 'campos' }, 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(dados.email).trim())) return json({ ok: false, erro: 'email' }, 400);

    // Verificação do Turnstile no servidor
    const token = dados['cf-turnstile-response'];
    if (!token) return json({ ok: false, erro: 'captcha' }, 400);
    const form = new FormData();
    form.append('secret', env.TURNSTILE_SECRET);
    form.append('response', token);
    form.append('remoteip', request.headers.get('CF-Connecting-IP') || '');
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const v = await r.json();
    if (!v.success || v.hostname !== 'adrianoabreu.dev' || (v.action && v.action !== 'contato')) {
      return json({ ok: false, erro: 'captcha' }, 403);
    }

    const msg = {
      name: String(dados.name).trim(),
      email: String(dados.email).trim(),
      subject: String(dados.subject).trim(),
      message: String(dados.message).trim(),
    };

    const enviado = env.EMAIL ? await enviarEmail(env, msg) : await enviarPageclip(env, msg);
    if (!enviado) return json({ ok: false, erro: 'envio' }, 502);
    return json({ ok: true });
  },
};

async function enviarEmail(env, msg) {
  try {
    await env.EMAIL.send({
      from: { email: env.EMAIL_FROM, name: 'Portfólio adrianoabreu.dev' },
      to: env.EMAIL_TO,
      replyTo: { email: msg.email, name: msg.name },
      subject: 'Contato pelo portfólio: ' + msg.subject,
      text: 'Nome: ' + msg.name + '\nE-mail: ' + msg.email + '\nAssunto: ' + msg.subject +
            '\n\n' + msg.message + '\n\n(Turnstile conferido no servidor)',
    });
    return true;
  } catch (e) {
    console.error('envio de e-mail falhou', e);
    return false;
  }
}

async function enviarPageclip(env, msg) {
  // Mesmos cabeçalhos que o pageclip.js usa ao enviar um formulário
  const r = await fetch(env.PAGECLIP_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-REQMETHOD': 'form-v1',
      'X-REQTRANSPORT': 'xhr',
      Origin: ORIGIN,
      Referer: ORIGIN + '/',
    },
    redirect: 'manual',
    body: JSON.stringify({ ...msg, verificacao: 'Turnstile conferido no servidor' }),
  });
  return r.status === 200;
}

function cors() {
  return {
    'Access-Control-Allow-Origin': ORIGIN,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}
function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...cors() } });
}
