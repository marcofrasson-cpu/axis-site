# Gera site/en/*.html a partir das paginas em portugues + en.json.
# Uso: python3 gera-en.py <pasta-do-site>
# Tambem coloca o seletor PT|EN e os hreflang nas paginas em portugues (idempotente).
import re, sys, json, html, os, glob

SITE = sys.argv[1]
AQUI = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(os.path.join(AQUI, 'en.json')))
BASE = 'https://axisfitomed.com.br'
PAGINAS = {'index': '', 'sobre': 'sobre', 'equipe': 'equipe', 'ciencia': 'ciencia', 'contato': 'contato'}

def en_url(p):  # caminho publico da versao em ingles
    return '/en' + ('/' + PAGINAS[p] if PAGINAS[p] else '')
def pt_url(p):
    return '/' + PAGINAS[p]

# strings dentro dos JSON (ld+json e configuracao do filtro da Ciencia)
JSON_EN = {
    '"Associação civil sem fins lucrativos em Florianópolis (SC), que se estrutura para o cultivo, a manipulação e a dispensação de preparações de cannabis aos seus associados, conforme autorização da Anvisa."':
        '"Nonprofit civil association in Florianópolis (SC), Brazil, being set up to grow, prepare and dispense cannabis preparations to its members under Anvisa authorization."',
    '"Diretoria da associação"': '"Board member"',
    '"Sobre a Axis FitoMed"': '"About Axis FitoMed"',
    '"Fale com a equipe — Axis FitoMed"': '"Talk to the team — Axis FitoMed"',
    '"O que a ciência diz sobre cannabis medicinal"': '"What the science says about medical cannabis"',
    '"Seleção comentada de estudos clínicos e revisões sobre cannabis medicinal, organizada por área e por tipo de evidência."':
        '"Annotated selection of clinical studies and reviews on medical cannabis, organized by area and type of evidence."',
    '"Cannabis medicinal"': '"Medical cannabis"',
    '"Pacientes, familiares e profissionais de saúde"': '"Patients, families and health professionals"',
    '"inLanguage": "pt-BR"': '"inLanguage": "en"',
    '"rotulo": "Área"': '"rotulo": "Area"', '"rotulo": "Tipo"': '"rotulo": "Type"',
    '"r": "é" }': '"r": "is" }', '"r": "não é" }': '"r": "is not" }',
    '"é qualquer uma de"': '"is any of"', '"não é nenhuma de"': '"is none of"',
    '"é qualquer um de"': '"is any of"', '"não é nenhum de"': '"is none of"',
    '"Dor e inflamação"': '"Pain and inflammation"', '"Neurologia"': '"Neurology"', '"Saúde mental"': '"Mental health"',
    '"Oncologia"': '"Oncology"', '"Gastroenterologia"': '"Gastroenterology"', '"Saúde da mulher"': '"Women\'s health"',
    '"Geral / Farmacologia"': '"General / Pharmacology"', '"Meta-análise"': '"Meta-analysis"',
    '"Revisão sistemática"': '"Systematic review"', '"Observacional"': '"Observational"', '"Farmacologia"': '"Pharmacology"',
}

ATTR_TRAD = ('alt', 'aria-label', 'title', 'placeholder', 'data-label', 'data-tip')
META_TRAD = re.compile(r'name="(description|twitter:title|twitter:description)"|property="og:(title|description|image:alt)"')
faltou = set()

def trad(t, quote):
    k = ' '.join(html.unescape(t).split())
    if not k or not re.search(r'[A-Za-zÀ-ú]', k): return t
    if k not in T: faltou.add(k); return t
    ini = t[:len(t) - len(t.lstrip())]; fim = t[len(t.rstrip()):]
    return ini + html.escape(T[k], quote=quote) + fim

def trad_tag(tag):
    def at(m):
        nome, val = m.group(1), m.group(2)
        if nome in ATTR_TRAD or (nome == 'content' and META_TRAD.search(tag)):
            return ' %s="%s"' % (nome, trad(val, True))
        return m.group(0)
    return re.sub(r'\s([a-z:-]+)="([^"]*)"', at, tag)

def lang_link(p, para_en):
    # PT mostra "EN"; EN mostra "PT". Leva para a mesma pagina no outro idioma.
    if para_en:
        return '<a class="nav-lang" href="%s" hreflang="en" lang="en" aria-label="English version">EN</a>\n        ' % (en_url(p) if p else '/en')
    return '<a class="nav-lang" href="%s" hreflang="pt-BR" lang="pt-BR" aria-label="Versão em português">PT</a>\n        ' % pt_url(p)

def alternates(p):
    pt, en = BASE + (pt_url(p) if pt_url(p) != '/' else '/'), BASE + en_url(p)
    return ('<link rel="alternate" hreflang="pt-BR" href="%s">\n<link rel="alternate" hreflang="en" href="%s">\n'
            '<link rel="alternate" hreflang="x-default" href="%s">\n') % (pt, en, pt)

def gera(p):
    s = open(os.path.join(SITE, p + '.html')).read()
    # tira o que marca_pt() pos na versao PT (reexecucao)
    s = re.sub(r'<a class="nav-lang"[^>]*>EN</a>\n\s*', '', s)
    s = re.sub(r'<link rel="alternate" hreflang=[^>]*>\n', '', s)
    s = s.replace('<html lang="pt-BR">', '<html lang="en">', 1)
    s = s.replace('content="pt_BR"', 'content="en_US"')
    pagina_pt = BASE + ('/' + PAGINAS[p] if PAGINAS[p] else '/')
    s = s.replace('<link rel="canonical" href="%s">' % pagina_pt, '<link rel="canonical" href="%s">\n%s' % (BASE + en_url(p), alternates(p).rstrip()), 1)
    s = s.replace('<meta property="og:url" content="%s">' % pagina_pt, '<meta property="og:url" content="%s">' % (BASE + en_url(p)), 1)
    # url da propria pagina no ld+json (o @id e o url da associacao ficam)
    if PAGINAS[p]: s = s.replace('"url": "%s"' % pagina_pt, '"url": "%s"' % (BASE + en_url(p)))
    # links internos para as 5 paginas traduzidas
    for q in PAGINAS:
        s = s.replace('href="%s"' % pt_url(q), 'href="%s"' % en_url(q))
    # paginas que so existem em portugues: o link diz isso (o CSS poe "(PT)")
    s = re.sub(r'href="(/(?:servicos|blog|privacidade|termos)(?:[#/][^"]*)?)"', r'href="\1" hreflang="pt-BR"', s)
    # o assunto vai para a API em portugues (lista fechada la); so o texto visivel muda
    s = re.sub(r'<option>([^<]+)</option>', lambda m: '<option value="%s">%s</option>' % (m.group(1), m.group(1)), s)
    s = s.replace('<a class="btn btn-primary nav-btn"', lang_link(p, False) + '<a class="btn btn-primary nav-btn"', 1)
    # JSON
    def js(m):
        b = m.group(0)
        for a, c in JSON_EN.items(): b = b.replace(a, c)
        return b
    s = re.sub(r'<script type="application/(?:ld\+)?json"[^>]*>.*?</script>', js, s, flags=re.S)
    # texto e atributos (fora de script/style/comentario)
    partes = re.split(r'(<script\b.*?</script>|<style\b.*?</style>|<!--.*?-->|<[^>]+>)', s, flags=re.S)
    out = []
    for i, x in enumerate(partes):
        if i % 2 == 0: out.append(trad(x, False))
        elif x.startswith('<script') or x.startswith('<style') or x.startswith('<!--'): out.append(x)
        else: out.append(trad_tag(x))
    os.makedirs(os.path.join(SITE, 'en'), exist_ok=True)
    open(os.path.join(SITE, 'en', p + '.html'), 'w').write(''.join(out))

def marca_pt():
    # seletor EN em todas as paginas em portugues; hreflang nas 5 que tem versao
    for f in glob.glob(os.path.join(SITE, '*.html')) + glob.glob(os.path.join(SITE, 'blog', '*.html')):
        s = open(f).read()
        if 'class="nav-lang"' in s: continue
        p = os.path.splitext(os.path.basename(f))[0]
        p = p if (p in PAGINAS and '/blog/' not in f) else None
        s = s.replace('<a class="btn btn-primary nav-btn"', lang_link(p, True) + '<a class="btn btn-primary nav-btn"', 1)
        if p:
            canon = '<link rel="canonical" href="%s">' % (BASE + ('/' + PAGINAS[p] if PAGINAS[p] else '/'))
            assert canon in s, f
            s = s.replace(canon, canon + '\n' + alternates(p).rstrip(), 1)
        open(f, 'w').write(s)

for p in PAGINAS: gera(p)
marca_pt()
print('sem tradução:', sorted(faltou))
