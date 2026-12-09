// Formulario de contato: revalida, filtra robo e envia pela Resend.
// Nunca registra em log o conteudo da mensagem nem os dados da pessoa.

const DESTINO = 'axisfitomed@gmail.com';
// sem dominio verificado: a Resend so entrega do onboarding@resend.dev para o e-mail dono da conta (o DESTINO)
const REMETENTE = 'Site Axis FitoMed <onboarding@resend.dev>';
const ASSUNTOS = ['Quero me associar', 'Dúvida sobre a associação', 'Quero apoiar a associação', 'Imprensa', 'Outro'];
const LIMITE = { nome: 120, email: 254, telefone: 40, cidade: 80, mensagem: 5000 };
const EMAIL_OK = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/;

// shortcut: memoria de uma instancia (zera a cada cold start, nao e global entre instancias); trocar por KV se o spam passar
const JANELA_MS = 10 * 60 * 1000, MAX_POR_JANELA = 5;
const envios = new Map();
function estourou(ip) {
  const agora = Date.now();
  const lista = (envios.get(ip) || []).filter((t) => agora - t < JANELA_MS);
  lista.push(agora);
  envios.set(ip, lista);
  if (envios.size > 5000) envios.clear();
  return lista.length > MAX_POR_JANELA;
}

// campos de uma linha: sem quebra (vai para o assunto do e-mail) e sem espaco sobrando
const linha = (v) => (typeof v === 'string' ? v.replace(/[\r\n\t]+/g, ' ').trim() : '');

function valida(b) {
  const d = {
    nome: linha(b.nome),
    email: linha(b.email),
    telefone: linha(b.telefone),
    cidade: linha(b.cidade),
    assunto: linha(b.assunto),
    mensagem: typeof b.mensagem === 'string' ? b.mensagem.replace(/\r\n?/g, '\n').trim() : ''
  };
  const erros = [];
  if (d.nome.length < 2) erros.push('nome');
  if (!EMAIL_OK.test(d.email)) erros.push('email');
  if (!ASSUNTOS.includes(d.assunto)) erros.push('assunto');
  if (!d.mensagem && d.assunto !== 'Quero me associar') erros.push('mensagem');
  if (b.consent !== true) erros.push('consent');
  for (const k in LIMITE) if (d[k].length > LIMITE[k]) erros.push(k);
  return { d, erros };
}

function dataHora() {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'medium'
  }).format(new Date()) + ' (horário de Brasília)';
}

function corpo(d) {
  return [
    'Nome: ' + d.nome,
    'E-mail: ' + d.email,
    'WhatsApp/Telefone: ' + d.telefone,
    'Cidade: ' + d.cidade,
    'Assunto: ' + d.assunto,
    '',
    'Mensagem:',
    d.mensagem || '(sem mensagem)',
    '',
    '---',
    'Consentimento LGPD: aceito (enviado pelo formulario do site)',
    'Recebido em: ' + dataHora()
  ].join('\n');
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false });
  }
  const b = req.body && typeof req.body === 'object' ? req.body : null;
  if (!b) return res.status(400).json({ ok: false });

  // campo-isca: invisivel para gente, robo preenche. Finge sucesso e nao envia.
  if (typeof b.site === 'string' && b.site.trim()) return res.status(200).json({ ok: true });

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'sem-ip';
  if (estourou(ip)) return res.status(429).json({ ok: false });

  const { d, erros } = valida(b);
  if (erros.length) return res.status(400).json({ ok: false, campos: erros });

  const chave = process.env.RESEND_API_KEY;
  if (!chave) { console.error('contato: RESEND_API_KEY ausente'); return res.status(500).json({ ok: false }); }

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + chave, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: REMETENTE,
        to: [DESTINO],
        reply_to: d.email,
        subject: 'Contato site — ' + d.assunto + ' — ' + d.nome,
        text: corpo(d)
      })
    });
    if (!r.ok) { console.error('contato: Resend respondeu ' + r.status); return res.status(502).json({ ok: false }); }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('contato: falha de rede com a Resend');
    return res.status(502).json({ ok: false });
  }
};

module.exports.valida = valida;
