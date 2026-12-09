// Axis FitoMed — site main.js (sem libs)
(function () {
  // Hamburger
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.nav');
  if (toggle && nav) {
    var setMenu = function (open) {
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'fechar menu' : 'abrir menu');
    };
    toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    // Fecha ao clicar em link
    nav.querySelectorAll('.nav-links a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    // Esc fecha e devolve o foco ao botao (o menu abria e so fechava pelo botao)
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
    });
  }

  // Credenciais do heroi: o item que abre linha nova perde o fio separador
  var trust = document.querySelector('.nh-trust');
  if (trust) {
    var itens = [].slice.call(trust.children);
    var marcaLinhas = function () {
      itens.forEach(function (li, i) {
        var ant = itens[i - 1];
        li.classList.toggle('nh-linha', !!ant && li.offsetTop > ant.offsetTop + ant.offsetHeight / 2);
      });
    };
    marcaLinhas();
    window.addEventListener('resize', marcaLinhas);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(marcaLinhas);
  }

  // Header: sombra ao scroll + some ao descer no mobile (volta ao subir)
  var header = document.querySelector('.site-header');
  if (header) {
    var lastY = window.scrollY;
    var onScroll = function () {
      var y = window.scrollY;
      if (y > 20) header.classList.add('scrolled');
      else header.classList.remove('scrolled');
      // 860px: mesmo ponto em que o CSS troca para o menu mobile (styles.css).
      // Estava 720px, deixando 140px de faixa em que o header nao se escondia.
      var isMobile = window.matchMedia('(max-width: 860px)').matches;
      var menuOpen = nav && nav.classList.contains('open');
      if (isMobile && !menuOpen && y > 120 && y > lastY + 4) {
        header.classList.add('header-hidden');       // descendo
      } else if (!isMobile || y <= 120 || y < lastY - 4 || menuOpen) {
        header.classList.remove('header-hidden');     // subindo / topo / desktop / menu aberto
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Marca link ativo pela pagina atual.
  // Antes usava href.replace('/','') — String.replace com padrao string troca so a
  // PRIMEIRA ocorrencia, entao '../sobre.html' virava '..sobre.html' e nunca casava:
  // nos 3 posts do blog nenhum item do menu ficava marcado.
  var path = window.location.pathname;
  var inBlog = path.indexOf('/blog/') !== -1;
  var here = path.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(function (a) {
    var href = a.getAttribute('href') || '';
    var target = href.split('/').pop() || 'index.html';
    var sobe = href.indexOf('../') === 0;          // link que sai da pasta blog/
    var ativo = inBlog
      // dentro de blog/: so o item Blog acende (href relativo, sem ../)
      ? (href.indexOf('blog/') !== -1 || (!sobe && target === 'index.html'))
      : target === here;
    if (ativo) a.classList.add('active');
  });

  // ========== Fade-in on scroll ==========
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('.reveal').forEach(function (el) { revealObserver.observe(el); });
  }

  // Fallback robusto: garante reveal mesmo se o IntersectionObserver falhar
  // (ex.: secoes muito mais altas que a viewport no mobile).
  var revealPending = [].slice.call(document.querySelectorAll('.reveal'));
  var revealScan = function () {
    var vh = window.innerHeight || document.documentElement.clientHeight;
    for (var i = revealPending.length - 1; i >= 0; i--) {
      var r = revealPending[i].getBoundingClientRect();
      if (r.top < vh * 0.92 && r.bottom > 0) {
        revealPending[i].classList.add('is-visible');
        revealPending.splice(i, 1);
      }
    }
  };
  window.addEventListener('scroll', revealScan, { passive: true });
  window.addEventListener('resize', revealScan, { passive: true });
  revealScan();

  // ========== Counter animado ==========
  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var numbers = document.querySelectorAll('.stat-number');
  if (numbers.length) {
    var affix = function (s) { return s ? '<span class="stat-affix">' + s + '</span>' : ''; };
    // Fecha o numero no valor real e marca como resolvido. Toda saida da
    // animacao passa por aqui — e o unico lugar que escreve o valor final.
    var settleCounter = function (el) {
      el.innerHTML = affix(el.dataset.prefix || '') + parseInt(el.dataset.target, 10) +
        affix(el.dataset.suffix || '');
      el.dataset.done = '1';
    };
    var animateCounter = function (el) {
      // rAF nao roda em aba que nao esta em primeiro plano: a contagem ficaria
      // congelada em 0 e a secao anunciaria "0 medicos com RQE" pra quem abriu
      // o link em nova aba. Sem primeiro plano, nao anima — escreve o valor.
      if (prefersReducedMotion || document.visibilityState !== 'visible') {
        settleCounter(el);
        return;
      }
      var target = parseInt(el.dataset.target, 10);
      var prefix = el.dataset.prefix || '';
      var suffix = el.dataset.suffix || '';
      var duration = 1400;
      var start = performance.now();
      var tick = function (now) {
        var elapsed = now - start;
        var progress = Math.min(elapsed / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3);
        var current = Math.round(target * eased);
        el.innerHTML = affix(prefix) + current + affix(suffix);
        if (progress < 1) requestAnimationFrame(tick);
        else settleCounter(el);
      };
      requestAnimationFrame(tick);
    };
    if ('IntersectionObserver' in window) {
      var counterObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });
      numbers.forEach(function (n) { counterObserver.observe(n); });
    } else {
      numbers.forEach(animateCounter);
    }
    // Se o visitante trocou de aba no meio da contagem, o rAF parou onde estava.
    // Ao voltar, fecha nos valores reais o que ficou pendente.
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState !== 'visible') return;
      numbers.forEach(function (n) { if (!n.dataset.done) settleCounter(n); });
    });
  }

  // ========== Formulario de contato (envia por /api/contato) ==========
  // A funcao serverless revalida tudo e envia pela Resend. Se ela falhar, o que
  // foi digitado fica no formulario e aparece o plano B: o mailto, que abre o
  // aplicativo de e-mail da pessoa com a mensagem pronta. Erro de campo aparece
  // em texto (o balao nativo some sozinho e nao fala com leitor de tela).
  var contatoForm = document.getElementById('contatoForm');
  if (contatoForm) {
    var ERROS = {
      nome: 'Informe o seu nome completo.',
      email: 'Informe um e-mail válido, como nome@exemplo.com.',
      mensagem: 'Escreva a sua mensagem.', consent: 'Marque para concordar antes de enviar.'
    };
    var marca = function (el) {
      var id = 'erro-' + el.id, msg = document.getElementById(id), ruim = !el.validity.valid;
      if (ruim && !msg) {
        // dentro do .ct-field (a .ct-row e grid: um irmao viraria celula); o
        // consentimento e um <label>, entao a mensagem vem logo depois dele
        msg = document.createElement('span'); msg.className = 'ct-erro'; msg.id = id;
        var f = el.closest('.ct-field');
        if (f) f.appendChild(msg); else el.closest('.ct-consent').insertAdjacentElement('afterend', msg);
      }
      if (msg) { msg.textContent = ruim ? ERROS[el.id] || 'Confira este campo.' : ''; msg.hidden = !ruim; }
      if (ruim) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', id); }
      else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
      return !ruim;
    };
    // Mensagem so e obrigatoria quando o assunto nao e "Quero me associar"
    var msgEl = document.getElementById('mensagem'), assuntoEl = document.getElementById('assunto');
    var msgLabel = contatoForm.querySelector('label[for="mensagem"]');
    var ajustaMensagem = function () {
      var obrig = assuntoEl.value !== 'Quero me associar';
      msgEl.required = obrig; msgLabel.textContent = obrig ? 'Mensagem *' : 'Mensagem';
      if (msgEl.hasAttribute('aria-invalid')) marca(msgEl);
    };
    assuntoEl.addEventListener('change', ajustaMensagem); ajustaMensagem();
    var campos = [].slice.call(contatoForm.querySelectorAll('[required]')).concat(msgEl);
    campos.forEach(function (el) {
      // so corrige depois da primeira tentativa: nao acusa erro enquanto a pessoa digita pela primeira vez
      el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', function () { if (el.hasAttribute('aria-invalid')) marca(el); });
    });
    var g = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
    var consentEl = document.getElementById('consent');
    var mailto = function () {
      var body = [
        'Nome: ' + g('nome'),
        'E-mail: ' + g('email'),
        'WhatsApp/Telefone: ' + g('telefone'),
        'Cidade: ' + g('cidade'),
        'Assunto: ' + g('assunto'),
        '',
        'Mensagem:',
        g('mensagem'),
        '',
        // registra o aceite: o formulario exige o consentimento, entao ele precisa
        // chegar junto — sem isso a associacao nao guarda prova nenhuma
        '---',
        'Consentimento LGPD: ' + (consentEl.checked ? 'aceito' : 'nao aceito') + ' (enviado pelo formulario do site)'
      ].join('\n');
      return 'mailto:axisfitomed@gmail.com?subject=' +
        encodeURIComponent('Contato site — ' + g('assunto') + ' — ' + g('nome')) + '&body=' + encodeURIComponent(body);
    };
    var botao = contatoForm.querySelector('.ct-submit'), botaoTxt = botao.querySelector('.ct-submit-txt');
    var aviso = document.getElementById('contatoAviso'), planoB = null;
    var falhou = function () {
      aviso.hidden = false; aviso.classList.add('ct-aviso--erro');
      aviso.textContent = 'Não conseguimos enviar agora. O que você escreveu continua aqui — tente de novo em instantes ou envie pelo seu e-mail.';
      if (!planoB) {
        planoB = document.createElement('a'); planoB.className = 'btn btn-ghost ct-planob';
        planoB.textContent = 'Enviar pelo meu e-mail';
        aviso.insertAdjacentElement('afterend', planoB);
      }
      planoB.href = mailto(); // refeito a cada falha: leva o texto atual
    };
    contatoForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (botao.disabled) return;
      var invalidos = campos.filter(function (el) { return !marca(el); });
      if (invalidos.length) { invalidos[0].focus(); return; }
      botao.disabled = true; botaoTxt.textContent = 'Enviando…';
      fetch('/api/contato', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: g('nome'), email: g('email'), telefone: g('telefone'), cidade: g('cidade'),
          assunto: g('assunto'), mensagem: g('mensagem'), consent: consentEl.checked, site: g('site')
        })
      }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(function (d) {
        if (d && d.ok) {
          var ok = document.createElement('p'); ok.className = 'ct-form ct-ok'; ok.tabIndex = -1; ok.setAttribute('role', 'status');
          ok.textContent = 'Recebemos a sua mensagem. Respondemos em até um dia útil.';
          contatoForm.replaceWith(ok); ok.focus();
          return;
        }
        botao.disabled = false; botaoTxt.textContent = 'Enviar';
        falhou();
      });
    });
  }

  // ========== Toggle dos filtros (Ciencia) ==========
  var filterToggle = document.getElementById('filterToggle');
  var filtersPanel = document.getElementById('filtersPanel');
  if (filterToggle && filtersPanel) {
    filterToggle.addEventListener('click', function () {
      var closed = filtersPanel.hasAttribute('hidden');
      if (closed) { filtersPanel.removeAttribute('hidden'); filterToggle.setAttribute('aria-expanded', 'true'); }
      else { filtersPanel.setAttribute('hidden', ''); filterToggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  // ========== Mapa endocanabinoide interativo (hero) ==========
  var nhVisual = document.querySelector('.nh-visual');
  if (nhVisual) {
    var nhTip = nhVisual.querySelector('.nh-tip');
    var nhTipT = nhTip && nhTip.querySelector('.nh-tip-t');
    var nhTipD = nhTip && nhTip.querySelector('.nh-tip-d');
    var nhConn = nhVisual.querySelector('.nh-connector');
    var nhHint = nhVisual.querySelector('.nh-hint');
    var nhLegend = [].slice.call(nhVisual.querySelectorAll('.nh-legend li'));
    var nhNodes = [].slice.call(nhVisual.querySelectorAll('.nh-node'));
    // acende na legenda o termo do no ativo (passe null para apagar todos)
    var nhMark = function (mod) {
      nhLegend.forEach(function (li) {
        li.classList.toggle('is-on', !!mod && li.getAttribute('data-mod') === mod);
      });
    };
    if (nhTip && nhConn && nhNodes.length) {
      // a troca mouse/toque da legenda agora e CSS (@media pointer:coarse)
      var nhActive = null;

      var nhHero = nhVisual.closest('.nh-hero') || nhVisual;
      var nhPlace = function (node) {
        var vr = nhVisual.getBoundingClientRect();
        var hr = nhHero.getBoundingClientRect();
        var nr = node.getBoundingClientRect();
        var cx = nr.left + nr.width / 2 - vr.left;
        var cy = nr.top + nr.height / 2 - vr.top;
        var tw = nhTip.offsetWidth || 180;
        var th = nhTip.offsetHeight || 60;
        cx = Math.max(tw / 2 + 6, Math.min(cx, vr.width - tw / 2 - 6));
        nhTip.style.left = cx + 'px';
        nhTip.style.top = cy + 'px';
        // Acima por padrão; vira pra baixo quando não cabe acima dentro do hero
        // (o hero tem overflow:hidden — sem isso o tooltip é cortado no topo).
        var nodeCenterY = nr.top + nr.height / 2;
        var below = (nodeCenterY - (th + 22)) < hr.top;
        nhTip.classList.toggle('below', below);
      };
      var nhShow = function (node) {
        if (nhActive && nhActive !== node) nhActive.classList.remove('is-active');
        nhActive = node;
        node.classList.add('is-active');
        nhTipT.textContent = node.getAttribute('data-mod') || '';
        nhTipD.textContent = node.getAttribute('data-desc') || '';
        nhPlace(node);
        nhTip.classList.add('is-on');
        nhConn.setAttribute('x2', node.getAttribute('data-cx'));
        nhConn.setAttribute('y2', node.getAttribute('data-cy'));
        nhConn.classList.add('is-on');
        nhMark(node.getAttribute('data-mod'));
        if (nhHint) nhHint.classList.add('is-hidden');
      };
      var nhHide = function (node) {
        if (node) node.classList.remove('is-active');
        if (nhActive === node || !node) nhActive = null;
        nhTip.classList.remove('is-on');
        nhConn.classList.remove('is-on');
        nhMark(null);
      };
      nhNodes.forEach(function (node) {
        // No toque a sequencia e pointerdown → focus → click. O focus mostrava
        // e o click, vendo o no ativo, escondia: precisava de dois toques. O
        // estado que o click alterna e o de ANTES do toque (pointerdown), e o
        // focus so mostra quando vem do teclado.
        var ptr = '', wasOn = false;
        node.addEventListener('pointerdown', function (e) { ptr = e.pointerType; wasOn = (nhActive === node); });
        node.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') nhShow(node); });
        node.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') nhHide(node); });
        node.addEventListener('focus', function () { if (ptr !== 'touch') nhShow(node); });
        node.addEventListener('blur', function () { nhHide(node); });
        node.addEventListener('click', function (e) {
          e.preventDefault();
          var on = ptr ? wasOn : (nhActive === node);
          ptr = ''; wasOn = false;
          if (on) nhHide(node); else nhShow(node);
        });
        node.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); if (nhActive === node) nhHide(node); else nhShow(node); }
        });
      });
      document.addEventListener('click', function (e) { if (nhActive && !nhActive.contains(e.target)) nhHide(nhActive); });
    }
  }

  // ========== Scrollytelling do sistema endocanabinoide ==========
  // Mesmo comportamento no desktop e no mobile: diagrama sticky que transforma
  // pelas cenas conforme cada passo entra em tela (layout muda via CSS).
  var ecs = document.querySelector('.ecs');
  if (ecs && 'IntersectionObserver' in window) {
    var ecsSteps = [].slice.call(ecs.querySelectorAll('.ecs-step'));
    var ecsScene = function (n) { return ecs.querySelector('.ecs-s' + n); };
    var ecsScenes = {};
    [1, 2, 3, 4].forEach(function (n) { ecsScenes[n] = ecsScene(n); });
    var ecsActivate = function (n) {
      ecsSteps.forEach(function (st) { st.classList.toggle('is-current', st.getAttribute('data-scene') === String(n)); });
      [1, 2, 3, 4].forEach(function (k) { if (ecsScenes[k]) ecsScenes[k].classList.toggle('is-active', k === Number(n)); });
    };
    ecsActivate(1);
    var ecsIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) ecsActivate(e.target.getAttribute('data-scene')); });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    ecsSteps.forEach(function (st) { ecsIO.observe(st); });
  }

  // ========== Mapa do corpo (indicações interativas) ==========
  var bmStage = document.querySelector('.bm-stage');
  if (bmStage) {
    var bmCats = [].slice.call(bmStage.querySelectorAll('.bm-cat'));
    // Orbita: o anel gira ate o no da area ficar a 0deg (lado do painel) pelo
    // caminho mais curto; os satelites — um por condicao, tamanho pelo nivel —
    // sao lidos da propria lista da area, entao nao ha dado duplicado.
    var orbit = bmStage.querySelector('[data-orbit]');
    var obNodes = orbit ? [].slice.call(orbit.querySelectorAll('.ob-node')) : [];
    var obSats = orbit && orbit.querySelector('[data-ob-sats]');
    var obRot = 0;
    var OB_R = { forte: 9, media: 7, prelim: 5 }, OB_FILL = { forte: '#5fc89b', media: '#b9c6d4', prelim: '#5d6f84' };
    // Condicao em foco na lista (ponteiro, teclado ou aberta) acende o
    // satelite dela; as outras recuam. O indice vale dentro da area ativa.
    var obHover = -1;
    var obMark = function () {
      var g = obSats && obSats.lastElementChild;
      if (!g) return;
      var ativa = bmStage.querySelector('.bm-cat.is-active'), alvo = obHover;
      if (alvo < 0 && ativa) [].forEach.call(ativa.querySelectorAll('.bm-cond-item'), function (d, i) { if (d.open) alvo = i; });
      [].forEach.call(g.children, function (it, i) { it.classList.toggle('is-hi', i === alvo); });
      obSats.classList.toggle('has-hi', alvo >= 0);
    };
    var obDraw = function (cat) {
      var idx = -1;
      obNodes.forEach(function (n, i) { if (n.getAttribute('data-cat') === cat) idx = i; });
      if (idx < 0) return;
      var d = ((-idx * 60 - obRot) % 360 + 540) % 360 - 180;
      obRot += d;
      orbit.style.setProperty('--rot', obRot + 'deg');
      obNodes.forEach(function (n, i) {
        var on = i === idx, slot = ((i * 60 + obRot) % 360 + 360) % 360;
        n.classList.toggle('is-on', on); n.setAttribute('aria-pressed', on ? 'true' : 'false');
        var cs = Math.cos(slot * Math.PI / 180);   // metade de cima: rotulo acima; quadrante: cresce para fora
        n.classList.toggle('is-top', slot > 180);
        n.classList.toggle('is-left', cs < -0.1 && slot !== 180);
        n.classList.toggle('is-right', cs > 0.1);
      });
      [].forEach.call(orbit.querySelectorAll('.ob-ray'), function (r) { r.classList.toggle('is-on', r.getAttribute('data-cat') === cat); });
      if (!obSats) return;
      var conds = [].slice.call(bmStage.querySelectorAll('.bm-cat[data-cat="' + cat + '"] .bm-cond-item'));
      var span = Math.min(70, conds.length * 16), html = '';   // ate ±35deg: os nos vizinhos estao a ±60deg, e o satelite da ponta cruzava o nome deles
      conds.forEach(function (c, i) {
        var nome = c.querySelector('.bm-cond').textContent, ev = c.querySelector('.bm-ev'), nivel = 'prelim';
        ['forte', 'media'].forEach(function (k) { if (ev && ev.classList.contains('bm-ev--' + k)) nivel = k; });
        var a = (conds.length > 1 ? -span / 2 + span * i / (conds.length - 1) : 0) * Math.PI / 180;
        var x = (280 + 205 * Math.cos(a)).toFixed(1), y = (280 + 205 * Math.sin(a)).toFixed(1);
        var cx = (280 + 180 * Math.cos(a)).toFixed(1), cy = (280 + 180 * Math.sin(a)).toFixed(1);
        html += '<g class="ob-it" style="--d:' + (i * 40) + 'ms">' +
          '<path class="ob-sat-path" pathLength="1" d="M430 280 Q ' + cx + ' ' + cy + ' ' + x + ' ' + y + '"/>' +
          '<circle class="ob-halo" cx="' + x + '" cy="' + y + '" r="13"/>' +
          '<circle class="ob-sat ob-sat--' + nivel + '" cx="' + x + '" cy="' + y + '" r="6">' +
          '<title>' + nome + (ev ? ' — ' + ev.textContent : '') + '</title></circle></g>';
      });
      // o grupo anterior sai em fade enquanto o anel gira; o novo desenha por cima
      [].forEach.call(obSats.children, function (old) { old.classList.add('is-out'); setTimeout(function () { old.remove(); }, 200); });
      var grupo = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      grupo.innerHTML = html; obSats.appendChild(grupo);
      obMark();
    };
    // Cross-fade: paineis empilhados (absolutos). Remove hidden e trava a altura
    // do painel pela maior categoria, p/ nao pular ao trocar.
    var bmPanel = bmStage.querySelector('.bm-panel');
    var bmSize = function () {
      var mx = 0;
      bmCats.forEach(function (c) { if (c.offsetHeight > mx) mx = c.offsetHeight; });
      if (bmPanel && mx) bmPanel.style.minHeight = mx + 'px';
    };
    bmCats.forEach(function (c) {
      c.removeAttribute('hidden');
      c.setAttribute('aria-hidden', c.classList.contains('is-active') ? 'false' : 'true');
    });
    bmSize();
    window.addEventListener('resize', bmSize);
    window.addEventListener('load', bmSize);
    var bmTabs = [].slice.call(document.querySelectorAll('.bm-tab'));
    var bmActivate = function (cat) {
      bmTabs.forEach(function (t) {
        var on = t.getAttribute('data-cat') === cat;
        t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      bmCats.forEach(function (c) {
        var on = c.getAttribute('data-cat') === cat;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      if (orbit) obDraw(cat);
    };
    obNodes.forEach(function (n) { n.addEventListener('click', function () { bmActivate(n.getAttribute('data-cat')); }); });
    bmTabs.forEach(function (t) { t.addEventListener('click', function () { bmActivate(t.getAttribute('data-cat')); }); });
    bmCats.forEach(function (c) {
      [].forEach.call(c.querySelectorAll('.bm-cond-item'), function (d, i) {
        var sm = d.querySelector('summary');
        var em = function () { obHover = i; obMark(); }, fora = function () { obHover = -1; obMark(); };
        sm.addEventListener('pointerenter', em); sm.addEventListener('pointerleave', fora);
        sm.addEventListener('focus', em); sm.addEventListener('blur', fora);
        d.addEventListener('toggle', obMark);
      });
    });
    bmActivate('dor');
  }
})();

// ========== Campo de fluxo (Gateway Flow, porte em canvas puro) ==========
// Curvas de Bezier saem das bordas esquerda e direita e convergem num alvo.
// Particulas percorrem as curvas; um toque solta uma onda que as empurra.
// Era um IIFE amarrado ao heroi. Virou funcao porque a mesma peca passou a
// valer em duas bandas — e duplicar 60 linhas de bezier seria pior. O que
// muda entre elas e so o ALVO da convergencia e a faixa de nascimento.
// Respeita prefers-reduced-motion (um quadro, sem loop) e so anima em tela.
function campoDeFluxo(sec, canvas, opts) {
  if (!sec || !canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  opts = opts || {};

  var width = 0, height = 0, target = { x: 0, y: 0 };
  var band = { top: 0, bottom: 0 };
  var paths = [], explosions = [];
  var running = false, frame = 0;

  function measureTarget() {
    var t = opts.alvo ? opts.alvo(sec, width, height) : null;
    target.x = t ? t.x : width / 2;
    target.y = t ? t.y : height / 2;
    var f = opts.faixa ? opts.faixa(sec, width, height) : null;
    band.top = f ? f.top : 0;
    band.bottom = f ? f.bottom : height;
    if (opts.props) {
      sec.style.setProperty('--nh-flow-top', Math.round(band.top) + 'px');
      sec.style.setProperty('--nh-flow-bottom', Math.round(band.bottom) + 'px');
    }
  }
  function stacked() { return width <= 900; }
  function spawnY(i, count) {
    if (!opts.faixaNoMobile || !stacked()) return (i / count) * height * 1.4 - height * 0.2;
    var span = band.bottom - band.top;
    return band.top - span * 0.12 + (i / (count - 1)) * span * 1.24;
  }
  function buildPaths() {
    var count = Math.max(24, Math.min(80, Math.round(width / 18)));
    if (opts.densidade) count = Math.round(count * opts.densidade);
    paths = [];
    for (var i = 0; i < count; i++) {
      paths.push({ isLeft: i % 2 === 0, startY: spawnY(i, count),
                   t: Math.random(), speed: 0.0015 + Math.random() * 0.002 });
    }
  }
  function resize() {
    var r = sec.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.round(r.width); height = Math.round(r.height);
    if (!width || !height) return;
    canvas.width = width * dpr; canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    measureTarget();
    buildPaths();
    if (reduced) drawFrame(false);
  }
  function bezier(t, p0, p1, p2, p3) {
    var u = 1 - t;
    return { x: u*u*u*p0.x + 3*u*u*t*p1.x + 3*u*t*t*p2.x + t*t*t*p3.x,
             y: u*u*u*p0.y + 3*u*u*t*p1.y + 3*u*t*t*p2.y + t*t*t*p3.y };
  }
  var corLinha = opts.linha || 'rgba(95, 200, 155, 0.28)';
  var corPonto = opts.ponto || 'rgba(168, 236, 202, 0.75)';

  function drawFrame(advance) {
    ctx.clearRect(0, 0, width, height);
    var tx = target.x, ty = target.y;
    if (advance) {
      explosions.forEach(function (e) { e.radius += 15; e.life -= 0.015; });
      explosions = explosions.filter(function (e) { return e.life > 0; });
    }
    for (var i = 0; i < paths.length; i++) {
      var path = paths[i];
      var p0 = { x: path.isLeft ? 0 : width, y: path.startY };
      var p1 = { x: path.isLeft ? tx * 0.5 : width - (width - tx) * 0.5, y: path.startY };
      var p2 = { x: path.isLeft ? tx * 0.8 : width - (width - tx) * 0.8, y: ty };
      var p3 = { x: tx, y: ty };
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
      ctx.strokeStyle = corLinha;
      ctx.lineWidth = 1;
      ctx.setLineDash([1, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (advance) {
        path.t += path.speed;
        if (path.t > 1) {
          path.t = 0; path.startY += (Math.random() - 0.5) * 10;
          if (opts.faixaNoMobile && stacked()) path.startY = Math.max(band.top - 40, Math.min(band.bottom + 40, path.startY));
        }
      }
      var pos = bezier(path.t, p0, p1, p2, p3);
      var dxT = 0, dyT = 0;
      for (var k = 0; k < explosions.length; k++) {
        var e = explosions[k];
        var dx = pos.x - e.x, dy = pos.y - e.y;
        var dist = Math.hypot(dx, dy) || 1;
        if (dist < e.radius + 120 && dist > e.radius - 120) {
          var force = (1 - Math.abs(dist - e.radius) / 120) * e.life;
          dxT += (dx / dist) * force * 80;
          dyT += (dy / dist) * force * 80;
        }
      }
      ctx.fillStyle = corPonto;
      ctx.fillRect(pos.x + dxT - 1.25, pos.y + dyT - 1.25, 2.5, 2.5);
    }
  }
  function loop() { if (!running) return; drawFrame(true); frame = requestAnimationFrame(loop); }
  function start() { if (running || reduced) return; running = true; frame = requestAnimationFrame(loop); }
  function stop() { running = false; if (frame) cancelAnimationFrame(frame); frame = 0; }

  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(sec);
  else window.addEventListener('resize', resize);
  window.addEventListener('load', function () { measureTarget(); if (reduced) drawFrame(false); });

  if (reduced) return;
  if (opts.clique) {
    sec.addEventListener('click', function (ev) {
      var r = sec.getBoundingClientRect();
      explosions.push({ x: ev.clientX - r.left, y: ev.clientY - r.top, radius: 0, life: 1 });
    });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) start(); else stop(); });
    }, { threshold: 0.05 }).observe(sec);
  } else start();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') { if (!running) start(); } else stop();
  });
}

// Heroi: as vias convergem na marca. No mobile o diagrama e uma faixa no meio
// e o CSS mascara o canvas fora dela (--nh-flow-top/bottom).
(function () {
  var hero = document.querySelector('.nh-hero');
  var canvas = hero && hero.querySelector('.nh-flow');
  if (!hero || !canvas) return;
  campoDeFluxo(hero, canvas, {
    props: true, clique: true, faixaNoMobile: true,
    alvo: function (sec, w, h) {
      var mark = sec.querySelector('.axis-mark .hex');
      var hr = sec.getBoundingClientRect();
      if (!mark) return { x: w / 2, y: h / 2 };
      var mr = mark.getBoundingClientRect();
      return { x: mr.left + mr.width / 2 - hr.left, y: mr.top + mr.height / 2 - hr.top };
    },
    faixa: function (sec, w, h) {
      var svg = sec.querySelector('.nh-visual svg');
      if (!svg) return { top: 0, bottom: h };
      var hr = sec.getBoundingClientRect(), sr = svg.getBoundingClientRect();
      return { top: sr.top - hr.top, bottom: sr.bottom - hr.top };
    }
  });
})();

// Percurso (/servicos): as vias convergem num ponto a direita, onde a fotografia
// de fibras convergia. O gesto e o mesmo do heroi e diz a mesma coisa — as
// etapas chegam num lugar. Sem clique: a secao inteira nao e alvo de toque.
(function () {
  var sec = document.querySelector('.pc');
  var canvas = sec && sec.querySelector('.pc-flow');
  if (!sec || !canvas) return;
  campoDeFluxo(sec, canvas, {
    densidade: 0.72,
    linha: 'rgba(95, 200, 155, 0.20)',
    ponto: 'rgba(168, 236, 202, 0.62)',
    alvo: function (s, w, h) { return { x: w * 0.74, y: h * 0.5 }; }
  });
})();

// ========== Campo vivo da faixa final (Velaris, porte em WebGL puro) ==========
// Ruido simplex em duas oitavas e meia misturando quatro verdes da paleta sobre
// o navy, com vinheta, no lugar da foto de fundo do fecho da home. Fica sob o
// mesmo glow e veu que governam o contraste do texto. Meia resolucao: o campo
// e suave, nao perde nada e custa 4x menos. Anima so com a faixa em tela; sob
// prefers-reduced-motion desenha um quadro e para.
(function () {
  var stage = document.querySelector('.finale');
  var canvas = stage && stage.querySelector('.fin-field');
  if (!stage || !canvas) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;   // sem WebGL fica o navy da secao, que e o mesmo do shader

  var VERT = 'attribute vec2 position; varying vec2 vUv; void main(){ vUv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }';
  var FRAG = [
    'precision highp float; varying vec2 vUv;',
    'uniform vec2 u_resolution; uniform float u_time; uniform float u_grain; uniform vec3 u_colors[4]; uniform vec3 u_bg;',
    'vec3 permute(vec3 x){ return mod(((x*34.0)+1.0)*x, 289.0); }',
    'float snoise(vec2 v){',
    '  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);',
    '  vec2 i = floor(v + dot(v, C.yy)); vec2 x0 = v - i + dot(i, C.xx);',
    '  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);',
    '  vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1; i = mod(i, 289.0);',
    '  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));',
    '  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0); m = m*m; m = m*m;',
    '  vec3 x = 2.0 * fract(p * C.www) - 1.0; vec3 h = abs(x) - 0.5; vec3 ox = floor(x + 0.5); vec3 a0 = x - ox;',
    '  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);',
    '  vec3 g; g.x = a0.x * x0.x + h.x * x0.y; g.yz = a0.yz * x12.xz + h.yz * x12.yw;',
    '  return 130.0 * dot(m, g); }',
    'void main(){',
    '  vec2 uv = vUv; float ratio = u_resolution.x / u_resolution.y; vec2 p = uv - 0.5; p.x *= ratio;',
    '  float t = u_time * 0.1;',
    // Escala espacial 1.1/1.5/2.0 (era 0.4/0.55/0.75): com p em +-0.5 no
    // retrato, 0.4 dava um unico borrao plano — nada para se mover.
    '  float n1 = snoise(p * 1.1 + vec2(t * 0.2, -t * 0.3));',
    '  float n2 = snoise(p * 1.5 + vec2(-t * 0.15, t * 0.25) + n1 * 0.25);',
    '  float n3 = snoise(p * 2.0 + vec2(t * 0.1, -t * 0.2) + n2 * 0.2);',
    '  vec3 col = u_bg; float dist = length(p) * 1.5; float vignette = 1.0 - smoothstep(0.3, 1.2, dist);',
    '  col = mix(col, u_colors[0], smoothstep(-0.2, 0.5, n1) * 0.85);',
    '  col = mix(col, u_colors[1], smoothstep(-0.1, 0.6, n2) * 0.7);',
    '  col = mix(col, u_colors[2], smoothstep(-0.3, 0.4, n3) * 0.6);',
    '  col = mix(col, u_colors[3], smoothstep(0.0, 0.7, n1 * n2) * 0.5);',
    '  float glow = smoothstep(0.8, 0.0, dist) * 0.3; col += u_colors[1] * glow;',
    '  col = mix(col * 0.2, col, vignette);',
    '  float grain = fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453 + u_time); col += (grain - 0.5) * u_grain * 0.1;',
    '  gl_FragColor = vec4(col, 1.0); }'
  ].join('\n');

  function shader(type, src) {
    var sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.warn('fin-field shader:', gl.getShaderInfoLog(sh)); return null; }
    return sh;
  }
  var vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var pos = gl.getAttribLocation(prog, 'position'); gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  var U = { res: gl.getUniformLocation(prog, 'u_resolution'), time: gl.getUniformLocation(prog, 'u_time'),
            grain: gl.getUniformLocation(prog, 'u_grain'), colors: gl.getUniformLocation(prog, 'u_colors'), bg: gl.getUniformLocation(prog, 'u_bg') };

  function rgb(hex) { var h = hex.replace('#', ''); return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255]; }
  // Paleta: verde profundo, verde da marca (tambem no brilho central), verde-musgo, navy.
  // SPEED 2.4 (era 0.6): a 0.6 o campo mudava ~1% em 2 s — parecia parado.
  var COLORS = ['#1c5a45', '#3fa57c', '#0f3d2e', '#0d1b2a'], BG = '#08111c', SPEED = 2.4, GRAIN = 0.15;
  var flat = new Float32Array([].concat.apply([], COLORS.map(rgb)));
  gl.uniform3fv(U.colors, flat); gl.uniform3f(U.bg, rgb(BG)[0], rgb(BG)[1], rgb(BG)[2]); gl.uniform1f(U.grain, GRAIN);

  function resize() {
    var r = stage.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2) * 0.5;   // meia resolucao
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (reduced) draw(0);
  }
  function draw(t) {
    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform1f(U.time, t * 0.001 * SPEED);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  var running = false, frame = 0;
  function loop(t) { if (!running) return; draw(t); frame = requestAnimationFrame(loop); }
  function start() { if (running || reduced) return; running = true; frame = requestAnimationFrame(loop); }
  function stop() { running = false; if (frame) cancelAnimationFrame(frame); frame = 0; }

  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);
  if (!reduced) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) start(); else stop(); }); }, { threshold: 0.05 }).observe(stage);
    } else start();
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { if (!running) start(); } else stop(); });
  }
})();

// ========== Equipe em orbita (home) ==========
// Palco de referencia 1200x450, centro dos arcos em (600,580), raios 492 e 372.
// Escala so a geometria (posicoes, altura do palco); o texto fica no tamanho da
// escala tipografica. Abaixo de 640px os angulos sao os de data-angle-m e os
// fatos saem do arco (o CSS os poe em fileira).
(function () {
  var orb = document.querySelector('.orb');
  if (!orb) return;
  var frame = orb.querySelector('.orb-frame'), stage = orb.querySelector('.orb-stage'), facts = orb.querySelector('.orb-facts');
  var W = 1200, H = 450, CX = 600, CY = 580, R = { outer: 492, inner: 372 };   // era 490/620: subiu 40, menos vazio sob o titulo
  var knockRects = [].slice.call(orb.querySelectorAll('.orb-knock')), knocks = [];
  var flow = orb.querySelector('.orb-flow'), ctx = flow && flow.getContext ? flow.getContext('2d') : null;
  var scale = 1, dots = [];
  function layout() {
    var w = frame.clientWidth; if (!w) return;
    var narrow = w < 640;            // angulos de data-angle-m, avatar menor (CSS)
    var factsRow = true;             // fatos sempre na fileira abaixo do A (antes: so < 1000px)
    orb.classList.toggle('orb--facts-row', factsRow);
    var s = Math.min(1, Math.max(0.6, w / W));
    frame.style.height = Math.round(H * s) + 'px';
    stage.style.width = Math.round(W * s) + 'px'; stage.style.height = Math.round(H * s) + 'px';
    var offset = (w - W * s) / 2;   // o palco e centrado no quadro; os fatos sao relativos ao quadro
    orb.querySelectorAll('[data-ring]').forEach(function (el) {
      var inFacts = facts && facts.contains(el);
      if (inFacts && factsRow) { el.style.left = ''; el.style.top = ''; return; }
      var deg = parseFloat((narrow && el.dataset.angleM) ? el.dataset.angleM : el.dataset.angle);
      var a = deg * Math.PI / 180, r = R[el.dataset.ring] * s;
      var x = CX * s + r * Math.cos(a), y = CY * s - r * Math.sin(a);
      if (inFacts) x += offset;
      el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
    });
    var core = orb.querySelector('.orb-core');
    // no estreito o bloco do medico central (nome, especialidade, CRM) desce ate
    // o A: a marca vai mais para baixo (445 em vez de 393)
    if (core) { core.style.left = Math.round(CX * s) + 'px'; core.style.top = Math.round((narrow ? 405 : 353) * s) + 'px'; }
    scale = s;
    // O quadro cresce se algum medico (ancorado pela foto, texto pendente)
    // ultrapassar o palco — entre 640 e 1000px os laterais ficam baixos no arco.
    var sr0 = stage.getBoundingClientRect(), need = H * s;
    orb.querySelectorAll('.orb-doc, .orb-core').forEach(function (d) { need = Math.max(need, d.getBoundingClientRect().bottom - sr0.top + 6); });
    frame.style.height = Math.round(need) + 'px';
    // Recortes: uniao das caixas de nome e CRM de cada medico, com folga, em px
    // do palco (para o canvas) e em unidades do viewBox (px / s, para a mascara
    // do SVG). O arco some atras do texto em qualquer largura.
    var sr = stage.getBoundingClientRect();
    knocks = [];
    orb.querySelectorAll('.orb-doc').forEach(function (doc, i) {
      var parts = [].slice.call(doc.querySelectorAll('.orb-name, .orb-spec, .orb-rqe')).map(function (n) { return n.getBoundingClientRect(); });
      if (!parts.length) return;
      var x1 = Math.min.apply(null, parts.map(function (r) { return r.left; })) - sr.left - 8, x2 = Math.max.apply(null, parts.map(function (r) { return r.right; })) - sr.left + 8;
      var y1 = Math.min.apply(null, parts.map(function (r) { return r.top; })) - sr.top - 5, y2 = Math.max.apply(null, parts.map(function (r) { return r.bottom; })) - sr.top + 5;
      knocks.push({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
      var rect = knockRects[i];
      if (rect) { rect.setAttribute('x', x1 / s); rect.setAttribute('y', y1 / s); rect.setAttribute('width', (x2 - x1) / s); rect.setAttribute('height', (y2 - y1) / s); }
    });
    if (ctx) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      flow.width = Math.round(W * s * dpr); flow.height = Math.round(H * s * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed(w < 640);
    }
  }

  // ---- Moleculas nos arcos: o fluxo do heroi, em orbita ----
  // Pontos saem das duas pontas de cada arco e convergem no apice (como as
  // curvas do heroi convergem na marca), com um rastro curto. Nao passam por
  // cima do texto (mesmos recortes da mascara). So animam com a secao em tela;
  // sob prefers-reduced-motion o canvas fica vazio — os arcos ja descrevem o espaco.
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var running = false, raf = 0;
  function seed(narrow) {
    dots = [];
    [{ r: 'outer', n: narrow ? 8 : 14 }, { r: 'inner', n: narrow ? 6 : 10 }].forEach(function (ring) {
      for (var i = 0; i < ring.n; i++) {
        dots.push({ ring: ring.r, left: i % 2 === 0, t: Math.random(), speed: 0.0009 + Math.random() * 0.0012, trail: [] });
      }
    });
  }
  function inKnock(x, y) {
    for (var k = 0; k < knocks.length; k++) {
      var q = knocks[k];
      if (x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) return true;
    }
    return false;
  }
  function drawFlow() {
    var s = scale, w = W * s, h = H * s;
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      d.t += d.speed;
      if (d.t > 1) { d.t = 0; d.trail = []; }
      var th = d.left ? Math.PI - d.t * Math.PI / 2 : d.t * Math.PI / 2;
      var r = R[d.ring] * s;
      var x = CX * s + r * Math.cos(th), y = CY * s - r * Math.sin(th);
      // entra e some suave nas pontas do trajeto
      var a = Math.min(1, d.t / 0.12) * Math.min(1, (1 - d.t) / 0.15);
      d.trail.push({ x: x, y: y }); if (d.trail.length > 7) d.trail.shift();
      for (var j = 0; j < d.trail.length; j++) {
        var p = d.trail[j];
        if (inKnock(p.x, p.y)) continue;
        var f = (j + 1) / d.trail.length;   // 1 = ponto atual
        var size = 1 + f * 1.6;
        ctx.fillStyle = 'rgba(168, 236, 202, ' + (0.8 * a * f * f).toFixed(3) + ')';
        ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
      }
    }
  }
  function loop() { if (!running) return; drawFlow(); raf = requestAnimationFrame(loop); }
  function start() { if (running || reduced || !ctx) return; running = true; raf = requestAnimationFrame(loop); }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  layout();
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(frame); else window.addEventListener('resize', layout);
  window.addEventListener('load', layout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  if (ctx && !reduced) {
    if ('IntersectionObserver' in window) {
      // observa o canvas, nao a secao: com a pagina no rodape a borda de baixo
      // da orbita (os selos) ainda aparece e o loop seguia pintando no escuro
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) start(); else stop(); }); }, { threshold: 0.05 }).observe(flow || orb);
    } else start();
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { if (!running) start(); } else stop(); });
  }
})();

// ========== Titulos em revelacao por palavra (reveal-text, porte em vanilla) ==========
// Cada palavra de h1/h2 entra com blur + subida, escalonada (45ms), uma vez, ao
// entrar em tela. Marcacao inline (.hl, .accent, <br>) fica: so os nos de texto
// sao envolvidos. O texto continua inteiro no DOM. Sob prefers-reduced-motion
// nao envolve nada. Fora: o kicker do contador e os titulos das paginas legais.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var heads = [].slice.call(document.querySelectorAll('h1, h2')).filter(function (h) {
    return !h.classList.contains('stats-kicker') && !h.closest('.lg-doc');
  });
  if (!heads.length) return;
  // Pontuacao que abre um no de texto colado a um elemento (o "." depois de
  // </span>) nao pode virar caixa propria: entre duas caixas o navegador
  // quebra, e o ponto caia sozinho na linha de baixo. Ela entra na ultima
  // caixa da palavra anterior, com a cor do texto em volta (o ponto nao fica
  // verde) — palavra e ponto sobem juntos e nao se separam. Depois de um
  // link nao entra (mudaria o texto do link): fica inline, sem caixa.
  var PONT = /^[.,;:!?…)\]»”'"]+/;
  function wrap(node, st) {
    if (node.nodeType === 3) {
      var parts = node.nodeValue.split(/(\s+)/), frag = document.createDocumentFragment();
      var prev = node.previousSibling, m = parts[0] && parts[0].match(PONT);
      if (m && prev && prev.nodeType === 1 && prev.tagName !== 'BR') {
        var ws = prev.querySelectorAll('.rt-w'), alvo = prev.tagName !== 'A' && ws[ws.length - 1];
        var pw = document.createElement('span'); pw.textContent = m[0];
        if (alvo) { pw.style.color = getComputedStyle(node.parentNode).color; alvo.appendChild(pw); }
        else { pw.className = 'rt-w rt-p'; pw.style.setProperty('--i', st.i++); frag.appendChild(pw); }
        parts[0] = parts[0].slice(m[0].length);
      }
      parts.forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
        var w = document.createElement('span'); w.className = 'rt-w'; w.style.setProperty('--i', st.i++); w.textContent = p;
        frag.appendChild(w);
      });
      node.parentNode.replaceChild(frag, node);
    } else if (node.nodeType === 1 && node.tagName !== 'BR') {
      [].slice.call(node.childNodes).forEach(function (c) { wrap(c, st); });
    }
  }
  heads.forEach(function (h) { var st = { i: 0 }; [].slice.call(h.childNodes).forEach(function (c) { wrap(c, st); }); h.classList.add('rt'); });
  var show = function (h) { h.classList.add('rt-in'); };
  if (!('IntersectionObserver' in window)) { heads.forEach(show); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
  heads.forEach(function (h) { io.observe(h); });
})();

// ========== Buraco negro (hero de /ciencia, WebGL puro) ==========
// Raio por pixel, integrado passo a passo sob uma gravidade que dobra a luz
// (newtoniana reforcada — nao e relatividade, e o gesto dela). O disco de
// acrecao e um anel no plano y=0 entre dois raios, nos verdes da paleta, com
// bandas de ruido girando e o lado que vem na direcao da camera mais claro
// (doppler). Raio que cai no horizonte = sombra. Meia resolucao; anima so com
// o hero em tela; sob prefers-reduced-motion desenha um quadro e para.
(function () {
  var stage = document.querySelector('.ciencia-hero');
  var canvas = stage && stage.querySelector('.bh-field');
  if (!stage || !canvas) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;

  var VERT = 'attribute vec2 position; varying vec2 vUv; void main(){ vUv = position * 0.5 + 0.5; gl_Position = vec4(position, 0.0, 1.0); }';
  var FRAG = [
    'precision highp float; varying vec2 vUv; uniform vec2 u_res; uniform float u_time; uniform vec2 u_c; uniform float u_s;',
    'float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    'float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x), f.y); }',
    'void main(){',
    // Centro (u_c, px do canvas) e escala (u_s, px por unidade) vem do JS,
    // medidos a partir do fim do texto: o disco nunca sobe ate ele.
    '  vec2 uv = (gl_FragCoord.xy - u_c) / u_s;',
    '  float dist = 22.0;',
    // Camera orbita devagar (±17°) e sobe e desce (±0.35): a lente muda de
    // forma a olho nu. Antes era um balanco de 0.06 a 22 de distancia — parado.
    '  float orb = sin(u_time * 0.2) * 0.35; float bob = sin(u_time * 0.27) * 0.4;',
    '  vec3 ro = vec3(sin(orb) * dist, 2.2 + bob, -cos(orb) * dist); vec3 ta = vec3(0.0);',
    '  vec3 fw = normalize(ta - ro); vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), fw)); vec3 up = cross(fw, rt);',
    '  vec3 v = normalize(fw * 1.6 + uv.x * rt + uv.y * up); vec3 p = ro;',
    '  vec3 col = vec3(0.0); float occ = 0.0; bool captured = false;',
    '  for (int i = 0; i < 128; i++) {',
    '    float r2 = dot(p, p); float r = sqrt(r2);',
    '    if (r < 1.0) { captured = true; break; }',
    '    float dt = 0.06 + 0.035 * r;',
    '    vec3 a = -p * (1.35 / (r2 * r));',
    '    vec3 pn = p + v * dt;',
    '    if (p.y * pn.y < 0.0) {',
    '      float t = p.y / (p.y - pn.y); vec3 hp = mix(p, pn, t); float hr = length(hp.xz);',
    '      if (hr > 2.1 && hr < 6.8) {',
    '        float edge = smoothstep(2.1, 2.6, hr) * (1.0 - smoothstep(5.0, 6.8, hr));',
    '        float ang = atan(hp.z, hp.x);',
    // Rotacao diferencial: o interior gira mais rapido (kepleriano), as
    // bandas se cisalham — e o que da a sensacao de disco girando.
    '        float w = 0.5 + 3.0 / hr;',
    '        float band = 0.35 + 0.65 * noise(vec2(ang * 4.0 + u_time * w, hr * 3.0));',
    '        band *= 0.6 + 0.8 * noise(vec2(ang * 9.0 + u_time * w * 1.6, hr * 1.2));',   // estrias que giram
    '        band *= 0.7 + 0.3 * noise(vec2(hr * 9.0 - u_time * 0.3, ang * 2.0 + u_time * w * 0.5));',
    '        vec3 tang = normalize(vec3(-hp.z, 0.0, hp.x));',
    '        float dop = 1.0 + 0.55 * dot(tang, -normalize(v));',
    '        float heat = smoothstep(6.8, 2.1, hr);',
    '        vec3 c = mix(vec3(0.08, 0.30, 0.24), vec3(0.37, 0.78, 0.60), heat);',
    '        c = mix(c, vec3(0.86, 0.98, 0.92), pow(heat, 4.0) * 0.6);',
    '        c *= band * dop * 1.25;',
    '        col += c * edge * (1.0 - occ); occ += edge * 0.55;',
    '      }',
    '    }',
    '    v = normalize(v + a * dt); p = pn;',
    '    if (r > 40.0) break;',
    '  }',
    '  if (captured) { col += vec3(0.02, 0.04, 0.07) * (1.0 - occ); }',
    '  else {',
    '    vec3 d = normalize(v); vec2 sp = d.xy * 90.0 + d.z * 13.0;',
    '    float s = pow(hash21(floor(sp)), 60.0) * smoothstep(0.85, 1.0, 1.0 - length(fract(sp) - 0.5) * 1.4);',
    '    vec3 bg = vec3(0.045, 0.095, 0.15) + vec3(0.02, 0.07, 0.05) * noise(d.xy * 2.0 + 3.0);',
    '    col += (bg + vec3(0.7, 0.85, 0.8) * s * 1.4) * (1.0 - occ);',
    '  }',
    '  col = col / (1.0 + col * 0.6);',
    '  gl_FragColor = vec4(col, 1.0); }'
  ].join('\n');

  function shader(type, src) {
    var sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.warn('bh-field shader:', gl.getShaderInfoLog(sh)); return null; }
    return sh;
  }
  var vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var pos = gl.getAttribLocation(prog, 'position'); gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  var U = { res: gl.getUniformLocation(prog, 'u_res'), time: gl.getUniformLocation(prog, 'u_time'),
            c: gl.getUniformLocation(prog, 'u_c'), s: gl.getUniformLocation(prog, 'u_s') };
  var copy = stage.querySelector('.container');

  // Geometria a partir do texto (medida em captura: o apice do arco lensado
  // fica 0.31 unidade acima do centro; a sombra, 0.275). O arco comeca 40px
  // abaixo do fim do texto; a unidade (370–560px, 38.5% da largura) fixa o
  // tamanho do buraco — sombra de ~300px no desktop, ~200 no celular. O hero
  // fica exatamente da altura que o buraco precisa.
  function resize() {
    var r = stage.getBoundingClientRect();
    var textBottom = copy ? copy.getBoundingClientRect().bottom - r.top : r.height * 0.45;
    // A secao tem que caber numa tela: o disco (0.36 unidade acima e abaixo do
    // centro) comeca 44px abaixo do texto, entao 0.72 * unit <= altura livre.
    // A secao sobe por baixo do header (margin negativa), que soma ao espaco.
    // A secao sobe por baixo do header (margin negativa), entao ela comeca no
    // topo da viewport: o espaco de uma tela e innerHeight, menos uma folga.
    var avail = window.innerHeight - 24;
    var unit = Math.max(370, Math.min(560, r.width * 0.385));
    unit = Math.max(240, Math.min(unit, (avail - textBottom - 44) / 0.72));
    var centerTop = textBottom + 44 + 0.36 * unit;
    var need = Math.round(centerTop + 0.36 * unit);
    if (Math.abs(need - r.height) > 1) { stage.style.minHeight = need + 'px'; r = stage.getBoundingClientRect(); }
    var dpr = Math.min(window.devicePixelRatio || 1, 2) * 0.5;   // meia resolucao: 128 passos por pixel
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.c, canvas.width / 2, canvas.height - centerTop * dpr);
    gl.uniform1f(U.s, unit * dpr);
    if (reduced) draw(0);
  }
  function draw(t) { gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform1f(U.time, t * 0.001); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  var running = false, frame = 0;
  function loop(t) { if (!running) return; draw(t); frame = requestAnimationFrame(loop); }
  function start() { if (running || reduced) return; running = true; frame = requestAnimationFrame(loop); }
  function stop() { running = false; if (frame) cancelAnimationFrame(frame); frame = 0; }

  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);
  if (!reduced) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) start(); else stop(); }); }, { threshold: 0.05 }).observe(stage);
    } else start();
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { if (!running) start(); } else stop(); });
  }
})();

// ========== Glyph Portal (abertura de /sobre) ==========
// Porte em vanilla do Glyph Portal © 2026 Christian Katzmann, MIT (origem:
// UsefulPortal.astro em ktzm.dk). Uma camera guiada pelo scroll atravessa a
// palavra: o clip (texto SVG) escala do tamanho da palavra ate o miolo da
// letra escolhida — a de maior quadrado opaco, medido num canvas — encher a
// tela; o campo verde cresce 16%; a legenda some; o conteudo entra no fim.
// Escala fica no clipPath e a translacao no texto (limites de pintura de texto
// e zoom do WebKit). Sob prefers-reduced-motion: nada pina, tudo visivel.
(function () {
  var gp = document.querySelector('.gp');
  if (!gp) return;
  var pin = gp.querySelector('.gp-pin'), field = gp.querySelector('.gp-field'), art = gp.querySelector('.gp-art');
  var clip = gp.querySelector('#gpClip'), glyph = gp.querySelector('.gp-glyph'), probe = gp.querySelector('.gp-vh');
  if (!pin || !field || !art || !clip || !glyph) return;
  var text = glyph.textContent.trim() || 'AXIS', LEN = 2.4;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
  var W = 1, H = 1, travel = 1, startScale = 1, endScale = 1, center = { x: 0, y: 0 }, target = null, bounds = null;
  var ready = false, dirty = true, active = true, raf = 0;
  function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }
  function smooth(a, b, n) { var t = clamp((n - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  // Maior quadrado opaco da letra, em tempo linear (funciona em O, S e A —
  // um chute pela haste nao). Desenha a 300px e devolve em unidades de 100px.
  function interior(ch, font) {
    ctx.font = font; var m = ctx.measureText(ch), pad = 8;
    var left = Math.ceil(m.actualBoundingBoxLeft), ascent = Math.ceil(m.actualBoundingBoxAscent);
    canvas.width = Math.max(1, Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight) + pad * 2);
    canvas.height = Math.max(1, Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) + pad * 2);
    ctx.font = font; ctx.fontKerning = 'none'; ctx.fillStyle = '#000';
    ctx.fillText(ch, pad + left, pad + ascent);
    var w = canvas.width, h = canvas.height, px = ctx.getImageData(0, 0, w, h).data;
    var rows = new Uint16Array(w + 1), size = 0, bx = 0, by = 0;
    for (var y = 0; y < h; y++) {
      var diag = 0;
      for (var x = 0; x < w; x++) {
        var above = rows[x + 1];
        rows[x + 1] = px[(y * w + x) * 4 + 3] > 245 ? Math.min(above, rows[x], diag) + 1 : 0;
        diag = above;
        if (rows[x + 1] > size) { size = rows[x + 1]; bx = x; by = y; }
      }
    }
    if (size < 3) return null;
    return { x: (bx + 1 - size / 2 - pad - left) / 3, y: (by + 1 - size / 2 - pad - ascent) / 3, radius: (size / 2 - 1) / 3 };
  }
  function readInk() {
    var cs = getComputedStyle(glyph), fam = cs.fontFamily, wt = cs.fontWeight;
    ctx.font = wt + ' 100px ' + fam; ctx.fontKerning = 'none';
    var m = ctx.measureText(text);
    bounds = { x: -m.actualBoundingBoxLeft, y: -m.actualBoundingBoxAscent,
      width: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, height: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent };
    if (!bounds.width || !bounds.height) return false;
    center = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
    var best = null;
    for (var i = 0; i < text.length; i++) {
      ctx.font = wt + ' 100px ' + fam; ctx.fontKerning = 'none';
      var adv = ctx.measureText(text.slice(0, i)).width;
      var f = interior(text[i], wt + ' 300px ' + fam);
      if (f) { f.x += adv; if (!best || f.radius > best.radius || (f.radius === best.radius && Math.abs(f.x - center.x) < Math.abs(best.x - center.x))) best = f; }
    }
    target = best;
    return true;
  }
  function layout() {
    if (!gp.clientWidth) return;
    W = pin.clientWidth;
    var svh = probe ? probe.offsetHeight : window.innerHeight;
    H = Math.max(1, Math.min(window.innerHeight, svh || window.innerHeight));
    if (motion.matches) H = Math.min(H * 0.75, 480);
    gp.style.setProperty('--gp-h', H + 'px'); travel = H * LEN;
    art.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    if (!ready) ready = readInk();
    if (!ready) return;
    startScale = Math.min(W * 0.84 / bounds.width, H * 0.38 / bounds.height);
    endScale = target ? Math.max(startScale, Math.hypot(W, H) / (target.radius * 1.35)) : startScale;
    gp.style.setProperty('--gp-word-bottom', Math.round(H * 0.46 + bounds.height * startScale / 2) + 'px');
    gp.dataset.gpReady = 'true';
    gp.dataset.gpMotion = (!motion.matches && target) ? 'on' : 'off';
  }
  function position() { return clamp(-gp.getBoundingClientRect().top / travel, 0, 1); }
  function paint(progress) {
    var isStatic = motion.matches || !target;
    var p = isStatic ? 0 : progress, t = clamp(p / 0.78, 0, 1);
    var eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    var scale = Math.exp(Math.log(startScale) + Math.log(endScale / startScale) * eased);
    var blend = endScale === startScale ? 0 : (1 / scale - 1 / startScale) / (1 / endScale - 1 / startScale);
    var tx = target ? target.x : center.x, ty = target ? target.y : center.y;
    var cx = center.x + (tx - center.x) * blend, cy = center.y + (ty - center.y) * blend;
    var roll = -4 * smooth(0.06, 0.5, t) * (1 - smooth(0.62, 0.92, t));
    var rad = roll * Math.PI / 180, dx = W / 2 / scale, dy = (H * 0.46 + H * 0.04 * eased) / scale;
    clip.setAttribute('transform', 'scale(' + scale + ') rotate(' + roll + ')');
    glyph.setAttribute('transform', 'translate(' + (Math.cos(rad) * dx + Math.sin(rad) * dy - cx) + ' ' + (-Math.sin(rad) * dx + Math.cos(rad) * dy - cy) + ')');
    field.style.clipPath = t >= 1 ? 'none' : 'url(#gpClip)';
    gp.style.setProperty('--gp-cap', String(1 - smooth(0.01, 0.16, p)));
    gp.style.setProperty('--gp-reveal', String(isStatic ? 1 : smooth(0.78, 0.9, p)));
    gp.style.setProperty('--gp-fs', String(1 + 0.16 * smooth(0, 0.82, p)));
    gp.style.setProperty('--gp-cap-hit', p < 0.08 ? 'auto' : 'none');
    gp.dataset.gpEntered = String(p >= 0.9);
  }
  function frame() { raf = 0; if (dirty) { dirty = false; layout(); } if (ready) paint(position()); }
  function schedule() { if (!raf && active) raf = requestAnimationFrame(frame); }
  function relayout() { dirty = true; schedule(); }
  function remeasure() { ready = false; relayout(); }   // a fonte chegou: a tinta muda de lugar

  frame();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', relayout);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', relayout);
  if ('ResizeObserver' in window) new ResizeObserver(relayout).observe(gp);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
  if (motion.addEventListener) motion.addEventListener('change', relayout);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      active = es[0].isIntersecting;
      if (active) relayout(); else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }, { rootMargin: '100% 0px' }).observe(gp);
  }
})();

// ========== Bundle de artigos (/ciencia, stack-spread em vanilla) ==========
// Porte do stack-spread (Hyperiux Vault). Os cartoes nascem da lista
// .paper-card (tipo, area, titulo, autores) e vivem em vw/vh no palco
// pegajoso. Progresso do scroll: segura ate 12%, espalha ate 90%, assenta.
// Cada cartao vai de um leque (offset + angulo) ao seu lugar: no desktop, doze
// celulas em volta do texto; no toque (pointer: coarse), uma grade 3x4 sob o
// texto. Depois de espalhado, o ponteiro empurra os cartoes de leve
// (paralaxe por profundidade, com mola simples). Clique leva ao paper na
// lista. Sob prefers-reduced-motion: tudo no lugar final, sem pino.
(function () {
  var ps = document.querySelector('.ps');
  if (!ps) return;
  var stage = ps.querySelector('.ps-stage'), host = ps.querySelector('.ps-cards');
  var papers = [].slice.call(document.querySelectorAll('.paper-card'));
  if (!host || !papers.length) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var coarse = window.matchMedia('(pointer: coarse)');
  var START = 0.12, END = 0.9, PX = 2.6, PY = 2.2, STACK_SCALE = 0.82;

  // Lugares no desktop: grade 5x3 (x em vw, y em vh) sem as tres celulas do meio.
  var DESK = [], xs = [-38, -19, 0, 19, 38], ys = [-26, 0, 34];   // linha de cima livre do header
  ys.forEach(function (y) { xs.forEach(function (x) { if (!(y === 0 && Math.abs(x) < 30)) DESK.push({ x: x, y: y }); }); });
  // No toque: 3 colunas x 4 linhas, abaixo do texto.
  // No toque a grade nasce do fim do texto, medido (offsetTop ignora o scale
  // do .ps-copy): no iPhone o texto descia mais que os vh fixos e os cartoes
  // subiam por cima. A altura do cartao encolhe se as quatro linhas nao couberem.
  var SMALL = [];
  function measureSmall() {
    var copy = ps.querySelector('.ps-copy'), last = copy && copy.lastElementChild;
    var H = stage.clientHeight || window.innerHeight;
    var top = last ? last.offsetTop + last.offsetHeight + 14 : H * 0.45;
    var gap = H * 0.022, rowH = Math.max(56, Math.min(H * 0.12, (H - top - 16 - 3 * gap) / 4));
    ps.style.setProperty('--ps-ch', Math.round(rowH) + 'px');
    SMALL = [];
    for (var r = 0; r < 4; r++) {
      var cy = top + rowH / 2 + r * (rowH + gap);
      [-32, 0, 32].forEach(function (x) { SMALL.push({ x: x, y: (cy / H - 0.5) * 100 }); });
    }
  }

  var cards = papers.map(function (paper, i) {
    var el = document.createElement('div'); el.className = 'ps-card';
    var type = paper.querySelector('.paper-type'), area = paper.querySelector('.paper-area'), h3 = paper.querySelector('h3'), by = paper.querySelector('.paper-authors');
    el.innerHTML = '<div class="ps-meta">' + (type ? '<span class="ps-type">' + type.textContent + '</span>' : '') + (area ? '<span>' + area.textContent + '</span>' : '') + '</div>'
      + '<h3>' + (h3 ? h3.textContent : '') + '</h3>' + (by ? '<p class="ps-by">' + by.textContent + '</p>' : '');
    el.style.zIndex = String(i + 2);
    el.addEventListener('click', function () { paper.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    host.appendChild(el);
    // leque: offsets e angulos espalhados de forma determinista
    var col = i % 4, row = Math.floor(i / 4);
    return {
      el: el,
      stack: { x: -15 + col * 9 + (i % 3) * 2, y: -10 + row * 8 + (i % 2) * 2, r: -18 + ((i * 7) % 36) },
      restR: (i % 2 ? 1 : -1) * (1.5 + (i % 3)),
      depth: papers.length <= 1 ? 1 : 0.55 + (i / (papers.length - 1)) * 0.75
    };
  });

  var small = false, p = 0, spread = false;
  var ptr = { x: 0, y: 0, cx: 0, cy: 0 }, raf = 0, inView = false;
  function readSmall() { small = coarse.matches; ps.dataset.psSmall = String(small); measureSmall(); }
  function progress() {
    var r = ps.getBoundingClientRect(), travel = r.height - window.innerHeight;
    var raw = travel > 0 ? Math.min(1, Math.max(0, -r.top / travel)) : 1;
    return { raw: raw, p: Math.min(1, Math.max(0, (raw - START) / (END - START))) };
  }
  function paint() {
    var pr = reduced ? { raw: 1, p: 1 } : progress();
    p = pr.p;
    var wasSpread = spread; spread = p > 0.985;
    if (spread !== wasSpread) ps.dataset.psSpread = String(spread);
    if (!spread) { ptr.x = ptr.y = 0; }
    ptr.cx += (ptr.x - ptr.cx) * 0.08; ptr.cy += (ptr.y - ptr.cy) * 0.08;
    var drift = (!small && !reduced) ? 1 : 0;
    cards.forEach(function (c, i) {
      var end = small ? SMALL[i % SMALL.length] : DESK[i % DESK.length];
      var tx = c.stack.x + (end.x - c.stack.x) * p, ty = c.stack.y + (end.y - c.stack.y) * p;
      var dx = tx - ptr.cx * PX * c.depth * p * drift, dy = ty - ptr.cy * PY * c.depth * p * drift;
      var rot = reduced ? 0 : c.stack.r + (((small ? 0 : c.restR)) - c.stack.r) * p;
      var sc = STACK_SCALE + (1 - STACK_SCALE) * p;
      c.el.style.transform = 'translate(calc(-50% + ' + dx.toFixed(3) + 'vw), calc(-50% + ' + dy.toFixed(3) + 'vh)) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')';
    });
    var fade = Math.min(1, Math.max(0, (p - 0.3) / 0.35)), grow = Math.min(1, Math.max(0, (p - 0.3) / 0.6));
    ps.style.setProperty('--ps-copy', fade.toFixed(3));
    ps.style.setProperty('--ps-copy-s', reduced ? '1' : (0.85 + 0.15 * grow).toFixed(4));
    ps.style.setProperty('--ps-hint', (1 - Math.min(1, pr.raw / START)).toFixed(3));
  }
  function loop() {
    raf = 0; paint();
    // a mola do ponteiro continua ate assentar; o scroll agenda o resto
    if (inView && (Math.abs(ptr.x - ptr.cx) > 0.002 || Math.abs(ptr.y - ptr.cy) > 0.002)) raf = requestAnimationFrame(loop);
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(loop); }

  readSmall(); paint();
  if (coarse.addEventListener) coarse.addEventListener('change', function () { readSmall(); schedule(); });
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', function () { measureSmall(); schedule(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measureSmall(); schedule(); });
  if (!reduced) {
    window.addEventListener('pointermove', function (e) {
      if (!spread || small || !inView) return;
      ptr.x = (e.clientX / window.innerWidth) * 2 - 1; ptr.y = (e.clientY / window.innerHeight) * 2 - 1; schedule();
    }, { passive: true });
    document.addEventListener('pointerleave', function () { ptr.x = ptr.y = 0; schedule(); });
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView) schedule(); }, { rootMargin: '20% 0px' }).observe(ps);
  } else inView = true;
})();

// ========== Contato: fumaca (Smokey, WebGL) ==========
// Shader do componente (login-form/Smokey, 21st.dev): distorcao iterada em
// cosseno gera ondas que se deformam e brilham; o ponteiro desloca a fase
// (ripple). O brilho sai do navy do site para o verde profundo da paleta, em
// vez de preto -> cor. Tempo a 0.2 (o original roda a 0.5). Meia resolucao;
// anima so com a secao em tela; sob reduced-motion desenha um quadro e para.
(function () {
  var stage = document.querySelector('.sk'), canvas = stage && stage.querySelector('.sk-field');
  if (!stage || !canvas) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;
  var SPEED = 0.2;
  var VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }';
  var FRAG = [
    'precision mediump float; uniform vec2 iResolution; uniform float iTime; uniform vec2 iMouse; uniform vec3 u_color;',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
    'void main(){',
    '  vec2 c = (2.0 * gl_FragCoord.xy - iResolution.xy) / min(iResolution.x, iResolution.y);',
    '  float t = iTime * ' + SPEED.toFixed(2) + '; vec2 rc = 2.0 * (iMouse / iResolution) - 1.0; vec2 d = c;',
    '  for (float i = 1.0; i < 8.0; i++) { d.x += 0.5 / i * cos(i * 2.0 * d.y + t + rc.x * 3.1415); d.y += 0.5 / i * cos(i * 2.0 * d.x + t + rc.y * 3.1415); }',
    '  float wave = abs(sin(d.x + d.y + t)); float glow = smoothstep(0.9, 0.2, wave);',
    '  vec3 col = mix(vec3(0.031, 0.067, 0.110), u_color, glow);',   // navy do site -> verde
    '  col += (hash(gl_FragCoord.xy) - 0.5) * 0.012;',              // grao: mata o banding
    '  gl_FragColor = vec4(col, 1.0); }'
  ].join('\n');
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
  var vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG); if (!vs || !fs) return;
  var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = { res: gl.getUniformLocation(prog, 'iResolution'), t: gl.getUniformLocation(prog, 'iTime'), m: gl.getUniformLocation(prog, 'iMouse'), c: gl.getUniformLocation(prog, 'u_color') };
  gl.uniform3f(U.c, 0x2d / 255, 0x73 / 255, 0x5a / 255);   // --brand-green-deep
  var mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5, dpr = 0.5;
  function resize() { var r = stage.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2) * 0.5; canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr)); gl.viewport(0, 0, canvas.width, canvas.height); if (reduced) draw(0); }
  // 0.03: a fase persegue o ponteiro devagar — reage, sem correr atras do cursor
  function draw(t) { mx += (tx - mx) * 0.03; my += (ty - my) * 0.03; gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform1f(U.t, t * 0.001); gl.uniform2f(U.m, mx * canvas.width, my * canvas.height); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  var running = false, raf = 0;
  function loop(t) { if (!running) return; draw(t); raf = requestAnimationFrame(loop); }
  function start() { if (running || reduced) return; running = true; raf = requestAnimationFrame(loop); }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);
  if (!reduced) {
    stage.addEventListener('pointermove', function (e) { var r = stage.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = 1 - (e.clientY - r.top) / r.height; }, { passive: true });
    stage.addEventListener('pointerleave', function () { tx = 0.5; ty = 0.5; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) start(); else stop(); }); }, { threshold: 0.05 }).observe(stage); else start();
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { if (!running) start(); } else stop(); });
  }
})();

// ========== Trilha do percurso (stepper) ==========
// O estado de cada etapa segue o scroll: a etapa que cruza o meio da tela e a
// atual, as anteriores ficam feitas (check), as seguintes a seguir. Sem
// IntersectionObserver, ou com a lista inteira em tela, a primeira e a atual.
(function () {
  var list = document.querySelector('.pc-steps[data-stepper]');
  if (!list) return;
  var steps = [].slice.call(list.querySelectorAll('.pc-step'));
  var set = function (idx) {
    steps.forEach(function (st, i) { st.dataset.state = i < idx ? 'completed' : (i === idx ? 'active' : 'inactive'); });
  };
  set(0);
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) set(steps.indexOf(e.target)); });
  }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
  steps.forEach(function (st) { io.observe(st); });
})();

// ========== Paralaxe por camadas (Osmo parallax-scrolling, porte em vanilla) ==========
// Para cada [data-parallax], o progresso da secao na tela (-1 = abaixo, 0 = no
// meio, +1 = acima) vira translateY em cada [data-parallax-layer=fator]:
// y = progresso * fator * altura da secao. Fatores maiores = fundo (move mais),
// menores = frente. Um rAF por scroll; nada alem de transform.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var sections = [].slice.call(document.querySelectorAll('[data-parallax]'));
  if (!sections.length) return;
  var items = sections.map(function (sec) {
    return { el: sec, layers: [].slice.call(sec.querySelectorAll('[data-parallax-layer]')).map(function (l) { return { el: l, f: parseFloat(l.getAttribute('data-parallax-layer')) || 0 }; }) };
  });
  // Caminho nativo: o compositor conduz a animacao (animation-timeline: view()).
  // O caminho por listener de scroll + rAF engasga no iOS — o Safari ja moveu o
  // conteudo no compositor quando o transform em JS chega, e o atraso le como
  // travamento. Aqui o JS so mede a distancia uma vez e sai; nao ha listener de
  // scroll, nao ha quadro perdido.
  // A faixa 'cover 0% -> cover 100%' e exatamente o -1..1 que a conta antiga
  // produzia: em cover 0% o topo da secao encosta na base da tela (p = -1) e em
  // cover 100% a base sai pelo topo (p = +1). Mesmo deslocamento, outro motor.
  if (window.CSS && CSS.supports && CSS.supports('animation-timeline', 'view()')) {
    var medir = function () {
      items.forEach(function (it) {
        var h = it.el.getBoundingClientRect().height;
        it.layers.forEach(function (l) { l.el.style.setProperty('--px-d', (l.f * h).toFixed(1) + 'px'); });
      });
    };
    medir();
    window.addEventListener('resize', medir);
    window.addEventListener('load', medir);
    return;
  }

  // Sem suporte: o porte original, por rAF.
  var raf = 0;
  function paint() {
    raf = 0;
    var vh = window.innerHeight;
    items.forEach(function (it) {
      var r = it.el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var center = r.top + r.height / 2;
      var p = (vh / 2 - center) / (vh / 2 + r.height / 2);   // -1..1
      it.layers.forEach(function (l) { l.el.style.transform = 'translate3d(0,' + (p * l.f * r.height).toFixed(1) + 'px,0)'; });
    });
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(paint); }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  paint();
})();

// ========== Como funciona: rolagem lateral (.hz) ==========
// A altura da secao vem da largura real da faixa: distancia vertical =
// distancia horizontal, entao o deslize acompanha o scroll na mesma medida.
// O progresso desenhado persegue o do scroll com suavizacao, num loop que so
// roda com a secao em tela. Abaixo de 900px (ou sob reduced-motion) a secao
// vira lista vertical e nada desliza.
(function () {
  var sec = document.querySelector('[data-hz]');
  if (!sec) return;
  var track = sec.querySelector('[data-hz-track]'), fill = sec.querySelector('[data-hz-fill]');
  var idx = sec.querySelector('[data-hz-i]'), cards = [].slice.call(sec.querySelectorAll('[data-hz-card]'));
  if (!track) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var raf = 0, cur = 0, inView = false, dist = 0, active = -1;
  function clamp(n) { return Math.min(1, Math.max(0, n)); }
  function isStatic() { return reduced || window.innerWidth <= 900; }
  function layout() {
    if (isStatic()) { sec.setAttribute('data-hz-static', ''); sec.style.height = ''; track.style.transform = ''; return; }
    sec.removeAttribute('data-hz-static');
    dist = Math.max(0, track.scrollWidth - window.innerWidth);
    sec.style.height = Math.round(window.innerHeight + dist * 1.05) + 'px';
  }
  function paint() {
    var r = sec.getBoundingClientRect(), vh = window.innerHeight;
    var target = clamp(-r.top / Math.max(1, r.height - vh));
    cur += (target - cur) * 0.16; if (Math.abs(target - cur) < 0.0004) cur = target;
    track.style.transform = 'translate3d(' + (-dist * cur).toFixed(1) + 'px,0,0)';
    if (fill) fill.style.transform = 'scaleX(' + cur.toFixed(4) + ')';
    var mid = window.innerWidth / 2, best = -1, bestD = Infinity;
    cards.forEach(function (c, i) {
      var b = c.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mid);
      if (d < bestD) { bestD = d; best = i; }
    });
    if (best !== active) {
      active = best;
      cards.forEach(function (c, i) { c.classList.toggle('is-on', i === best); });
      if (idx) idx.textContent = '0' + (best + 1);
    }
  }
  function loop() { if (!inView || isStatic()) { raf = 0; return; } paint(); raf = requestAnimationFrame(loop); }
  function start() { if (!raf) raf = requestAnimationFrame(loop); }
  layout();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView) start(); }, { rootMargin: '10% 0px' }).observe(sec);
  } else { inView = true; start(); }
  window.addEventListener('resize', function () { layout(); start(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); start(); });
  // Teclado: o foco num painel fora da tela leva a pagina ate o ponto em que
  // esse painel fica no centro (sem isto o foco ficava invisivel, fora do pino).
  track.addEventListener('focusin', function (e) {
    var pin = track.parentNode; pin.scrollLeft = 0;
    if (isStatic() || !dist) return;
    var pan = e.target.closest('.hz-panel, .hz-card') || e.target;
    var p = clamp((pan.offsetLeft + pan.offsetWidth / 2 - window.innerWidth / 2) / dist);
    var top = sec.getBoundingClientRect().top + window.pageYOffset;
    cur = p; window.scrollTo(0, Math.round(top + p * (sec.offsetHeight - window.innerHeight)));
    start();
  });
  start();
})();

// ========== Rodape: wordmark com hover (TextHoverEffect em vanilla) ==========
// O contorno se revela uma vez quando o rodape entra em tela (is-in). Com o
// ponteiro sobre o wordmark, a lente persegue o cursor: dois transforms por
// quadro (a lente e o texto dentro dela, em sentidos opostos) — nada repinta.
// O loop so roda enquanto ha distancia a percorrer.
(function () {
  var host = document.querySelector('[data-hover-word]');
  if (!host) return;
  var lens = host.querySelector('.pf-lens'), inner = host.querySelector('.pf-word--fill');
  var sign = document.querySelector('.pf-sign');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.2 });
    io.observe(host); if (sign) io.observe(sign);
  } else { host.classList.add('is-in'); if (sign) sign.classList.add('is-in'); }
  if (!lens || !inner || !window.matchMedia('(hover: hover)').matches) return;
  var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, half = { x: 0, y: 0 };
  function measure() { half.x = lens.offsetWidth / 2; half.y = lens.offsetHeight / 2; }
  function place() {
    var lx = cx - half.x, ly = cy - half.y;
    lens.style.transform = 'translate3d(' + lx.toFixed(1) + 'px,' + ly.toFixed(1) + 'px,0)';
    inner.style.transform = 'translate3d(' + (-lx).toFixed(1) + 'px,' + (-ly).toFixed(1) + 'px,0)';
  }
  function tick() {
    cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
    place();
    raf = (Math.abs(tx - cx) > 0.3 || Math.abs(ty - cy) > 0.3) ? requestAnimationFrame(tick) : 0;
  }
  measure();
  host.addEventListener('pointermove', function (e) {
    var r = host.getBoundingClientRect();
    tx = e.clientX - r.left; ty = e.clientY - r.top;
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
  host.addEventListener('pointerenter', function (e) {
    var r = host.getBoundingClientRect();
    cx = tx = e.clientX - r.left; cy = ty = e.clientY - r.top;
    measure(); place(); host.classList.add('is-hover');
  });
  host.addEventListener('pointerleave', function () { host.classList.remove('is-hover'); });
  window.addEventListener('resize', measure);
})();

// ========== Mesh drift das faixas claras (.band-lift) ==========
// Porte em vanilla do ShaderBackground "Mesh drift" (21st.dev Shader Builder).
// O componente original e React + WebGL; aqui fica um IIFE e o mesmo shader,
// inteiro — e a parte que nao se reescreve. Trocado: a paleta (uniform, nos
// tokens do site), o cursor (desligado: eram pointermove global e um
// getBoundingClientRect por evento de scroll, com captura — bate em layout a
// cada quadro de rolagem) e o blur de 5 taps (desligado: a meia resolucao ja
// suaviza, e cada tap e uma avaliacao inteira do campo).
// Cada .band-lift ganha o seu. Sem WebGL, fica o --ground-lift chapado do CSS.
(function () {
  // [data-mesh="off"]: a faixa fica clara, mas sem campo. Serve onde a secao
  // ja tem um efeito proprio — dois na mesma dobra competem e nenhum le.
  var bands = [].slice.call(document.querySelectorAll('.band-lift:not([data-mesh="off"])'));
  if (!bands.length) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var VERT = 'attribute vec2 a_position; void main(){ gl_Position = vec4(a_position, 0.0, 1.0); }';

  var FRAG = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform vec3 u_colors[8];',
    'uniform vec4 u_scene;',      // resolution.xy, time, contagem de cores
    'uniform vec4 u_shape;',      // scale, intensity, -, warp
    'uniform vec4 u_surface;',    // detail, contrast, brightness, saturation
    'uniform vec4 u_finish;',     // -, vignette, -, -
    'uniform vec4 u_transform;',  // seed, rotation, drift, -
    'uniform vec4 u_space;',      // offset.xy
    '#define u_resolution u_scene.xy',
    '#define u_time u_scene.z',
    '#define u_colorCount u_scene.w',
    '#define u_scale u_shape.x',
    '#define u_intensity u_shape.y',
    '#define u_warp u_shape.w',
    '#define u_detail u_surface.x',
    '#define u_contrast u_surface.y',
    '#define u_brightness u_surface.z',
    '#define u_saturation u_surface.w',
    '#define u_vignette u_finish.y',
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    '#define u_seed u_transform.x',
    '#else',
    // mantem a entrada do hash dentro do +-2^14 garantido do mediump
    '#define u_seed mod(u_transform.x, 31.0)',
    '#endif',
    '#define u_rotate u_transform.y',
    '#define u_drift u_transform.z',
    '#define u_offset u_space.xy',
    'float hash21(vec2 p) {',
    '#ifndef GL_FRAGMENT_PRECISION_HIGH',
    '  p = mod(p, 31.0);',
    '#endif',
    '  p = fract(p * vec2(234.34, 435.345));',
    '  p += dot(p, p + 34.23);',
    '  return fract(p.x * p.y);',
    '}',
    'float noise(vec2 p) {',
    '  vec2 i = floor(p); vec2 f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),',
    '             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);',
    '}',
    'float fbm(vec2 p) {',
    '  float v = 0.0; float a = 0.5;',
    '  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(17.0, 9.2); a *= 0.5; }',
    '  return v;',
    '}',
    // O campo: uma massa gaussiana por cor, cada uma derivando no seu proprio
    // periodo. E o mesh gradient.
    'vec3 shade(vec2 p, float t) {',
    '  vec3 acc = u_colors[0] * 0.15; float total = 0.15;',
    '  for (int i = 0; i < 8; i++) {',
    '    if (float(i) >= u_colorCount) break;',
    '    float fi = float(i);',
    '    vec2 c = vec2(sin(t * (0.21 + fi * 0.071) + fi * 2.4 + u_seed),',
    '                  cos(t * (0.17 + fi * 0.093) + fi * 1.7)) * (0.45 + u_intensity * 0.35);',
    '    float w = exp(-dot(p - c, p - c) * 6.0);',
    '    acc += u_colors[i] * w; total += w;',
    '  }',
    '  return acc / total;',
    '}',
    'void main() {',
    '  vec2 screenUv = gl_FragCoord.xy / u_resolution.xy;',
    // max, nao min (era min no preset): com min, uma faixa larga e baixa mapeia
    // p.x ate +-3 e cai inteira fora das massas — sobrava a cor base chapada.
    // Com max, o eixo maior vai de -0.5 a 0.5 sempre, e a faixa le como uma
    // fatia do campo, seja ela larga ou alta.
    '  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / max(u_resolution.x, u_resolution.y);',
    '  p *= u_scale;',
    '  if (abs(u_rotate) > 0.0001) { float cr = cos(u_rotate), sr = sin(u_rotate); p = mat2(cr, -sr, sr, cr) * p; }',
    '  p += u_offset;',
    '  if (u_drift > 0.0001) p += u_drift * vec2(sin(u_time * 0.31), cos(u_time * 0.23));',
    '  if (u_warp > 0.0) p += u_warp * (vec2(fbm(p * u_detail + u_seed), fbm(p * u_detail + vec2(5.2, 1.3))) - 0.5);',
    '  vec3 col = shade(p, u_time);',
    '  if (abs(u_contrast - 1.0) > 0.0001) col = (col - 0.5) * u_contrast + 0.5;',
    '  if (abs(u_saturation - 1.0) > 0.0001) { float luma = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(vec3(luma), col, u_saturation); }',
    '  if (abs(u_brightness) > 0.0001) col += u_brightness;',
    '  if (u_vignette > 0.0001) { float vd = length(screenUv - 0.5) * 1.41421356; col *= 1.0 - u_vignette * smoothstep(0.35, 1.0, vd); }',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  // Paleta: o navy de fundo, o valor da faixa, um azul de luz e o verde
  // profundo da marca. O preset original era um degrade azul-claro; aqui as
  // quatro massas moram todas dentro do registro claro do site.
  var COLORS = [
    0.071, 0.133, 0.204,   // #122234 — navy de base, a sombra do campo
    0.090, 0.161, 0.235,   // #17293c — o valor da faixa
    0.114, 0.227, 0.322,   // #1d3a52 — a luz
    // O verde e a massa que mais separava: numa faixa estreita e alta o recorte
    // caia inteiro dentro dele e a faixa ia a L 47. Puxado para perto do navy.
    0.110, 0.259, 0.227    // #1b423a — verde profundo da marca
  ];
  while (COLORS.length < 24) COLORS.push(COLORS[COLORS.length - 3]);

  var U = {
    colorCount: 4,
    scale: 1.5, intensity: 0.2, warp: 0.18,
    // contraste 1.14 do preset: (v - 0.5) * c + 0.5 esmaga valor escuro — o
    // #15273a caia para quase preto. Numa paleta que mora toda abaixo de 0.5
    // o contraste nao acrescenta nada: a profundidade vem das massas.
    detail: 1.664, contrast: 1.0, brightness: 0.0, saturation: 1.05,
    // 0.34 no preset: numa faixa de largura inteira a vinheta lia como caixa
    vignette: 0.10,
    seed: 8816.0, rotate: 0.3316, drift: 0.048,
    offsetX: -0.13, offsetY: -0.12,
    // 0.936 do preset: mudanca media de 2.47/255 por 2s na faixa da equipe.
    // O campo do /contato, no ritmo que ja esta certo, muda 0.26 — o preset
    // corria 9x mais que o resto do site. Aqui fica em ~1.25, metade do que
    // era: a deriva continua visivel e para de puxar o olho.
    timeScale: 0.45
  };

  function build(host) {
    var cv = document.createElement('canvas');
    cv.className = 'bl-mesh';
    cv.setAttribute('aria-hidden', 'true');
    var gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return null;

    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    }
    var vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    // um triangulo que cobre a tela: 3 vertices em vez de 4
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var aloc = gl.getAttribLocation(prog, 'a_position');
    gl.enableVertexAttribArray(aloc);
    gl.vertexAttribPointer(aloc, 2, gl.FLOAT, false, 0, 0);

    var L = {
      colors: gl.getUniformLocation(prog, 'u_colors'),
      scene: gl.getUniformLocation(prog, 'u_scene'),
      shape: gl.getUniformLocation(prog, 'u_shape'),
      surface: gl.getUniformLocation(prog, 'u_surface'),
      finish: gl.getUniformLocation(prog, 'u_finish'),
      transform: gl.getUniformLocation(prog, 'u_transform'),
      space: gl.getUniformLocation(prog, 'u_space')
    };
    gl.uniform3fv(L.colors, new Float32Array(COLORS));
    gl.uniform4f(L.shape, U.scale, U.intensity, 0.0, U.warp);
    gl.uniform4f(L.surface, U.detail, U.contrast, U.brightness, U.saturation);
    gl.uniform4f(L.finish, 0.0, U.vignette, 0.0, 0.0);
    gl.uniform4f(L.transform, U.seed, U.rotate, U.drift, 0.0);
    gl.uniform4f(L.space, U.offsetX, U.offsetY, 0.0, 0.0);

    host.insertBefore(cv, host.firstChild);

    var running = false, raf = 0, t0 = 0;

    // O grao do preset saiu: era a unica alta frequencia do campo, e em meia
    // resolucao cada amostra virava um bloco de 2x2 na tela — o que pixelava.
    // Quem dita o grao e a camada de filme do site (body::after), que e fixa e
    // roda na resolucao nativa. Sobrando so baixa frequencia, a subida do
    // canvas e invisivel; ainda assim a amostragem sobe de 0.5 para 0.85 do
    // dpr, com teto de 3 Mpx, para nao haver degrau em faixa muito alta.
    function resize() {
      var r = host.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2) * 0.85;
      var w = Math.max(1, Math.round(r.width * dpr));
      var h = Math.max(1, Math.round(r.height * dpr));
      var k = Math.min(1, Math.sqrt(3000000 / Math.max(1, w * h)));
      w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k));
      if (cv.width !== w || cv.height !== h) {
        cv.width = w; cv.height = h; gl.viewport(0, 0, w, h);
      }
      draw(t0);
    }

    function draw(t) {
      if (!cv.width) return;
      gl.uniform4f(L.scene, cv.width, cv.height, t * 0.001 * U.timeScale, U.colorCount);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function loop(t) { if (!running) return; t0 = t; draw(t); raf = requestAnimationFrame(loop); }
    function start() { if (running || reduced) return; running = true; raf = requestAnimationFrame(loop); }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

    resize();
    return { host: host, resize: resize, start: start, stop: stop };
  }

  var fields = bands.map(build).filter(Boolean);
  if (!fields.length) return;

  function find(target) {
    for (var i = 0; i < fields.length; i++) if (fields[i].host === target) return fields[i];
    return null;
  }
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(function (es) {
      es.forEach(function (e) { var f = find(e.target); if (f) f.resize(); });
    });
    fields.forEach(function (f) { ro.observe(f.host); });
  } else {
    window.addEventListener('resize', function () { fields.forEach(function (f) { f.resize(); }); });
  }

  if (reduced) return;
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var f = find(e.target); if (!f) return; if (e.isIntersecting) f.start(); else f.stop(); });
    }, { threshold: 0.02 });
    fields.forEach(function (f) { io.observe(f.host); });
  } else { fields.forEach(function (f) { f.start(); }); }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') fields.forEach(function (f) { f.stop(); });
  });
})();

// ========== Mapa do corpo: abrir uma condicao no celular ==========
// No celular a lista fica ao lado da figura, com ~220px de largura: o corpo de
// uma condicao (descricao, referencias, data) cresce ~600px e empurra tudo para
// baixo. Quem abria ficava com o texto abaixo da dobra e tinha que rolar para
// ler, rolar de volta para fechar, e de novo na proxima.
// Duas medidas: o <details name> fecha a condicao anterior (accordion nativo,
// sem JS), e aqui o resumo sobe para o topo util quando o corpo nao couber.
// Captura porque o evento toggle nao borbulha.
(function () {
  var list = document.querySelector('.bm-list');
  if (!list) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.addEventListener('toggle', function (e) {
    var d = e.target;
    if (!d || !d.matches || !d.matches('.bm-cond-item') || !d.open) return;
    if (window.innerWidth > 768) return;
    var body = d.querySelector('.bm-cond-body');
    if (!body) return;
    // ja cabe: nao mexe na rolagem de quem nao pediu
    if (body.getBoundingClientRect().bottom <= window.innerHeight - 16) return;
    var top = d.querySelector('summary').getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({ top: top, behavior: reduced ? 'auto' : 'smooth' });
  }, true);
})();

// ========== Barra de filtros dos artigos (token bar) ==========
// Porte em vanilla do filter-token-bar (21st.dev). Eram duas fileiras de chips
// atras de um botao: 137px de altura, um valor por campo e sem negacao. Cada
// filtro vira um token de tres segmentos — campo · operador · valor — e a lista
// abre com busca e teclado.
// O que o React fazia e aqui nao precisa: useState vira um array, o portal vira
// um filho do body em position: fixed, e a animacao de entrada e uma classe.
// Os campos, operadores e opcoes vem do JSON na pagina — editar la, nao aqui.
(function () {
  var barra = document.querySelector('[data-ftb]');
  var dados = document.querySelector('[data-ftb-campos]');
  var cartoes = [].slice.call(document.querySelectorAll('.paper-card'));
  if (!barra || !dados || !cartoes.length) return;

  var CAMPOS;
  try { CAMPOS = JSON.parse(dados.textContent); } catch (e) { return; }

  var vazio = document.querySelector('.papers-empty');
  var conta = document.querySelector('[data-ftb-conta]');
  var btnAdd = barra.querySelector('[data-ftb-add]');
  var rotuloAdd = barra.querySelector('[data-ftb-add-rotulo]');
  var reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var filtros = [];      // { id, campo, op, valores[] }
  var pop = null;        // { el, ancora, fechar }
  var seq = 0;

  function campoDe(id) { return CAMPOS[id]; }
  function opDe(campo, v) {
    var lista = campo ? campo.operadores : [];
    for (var i = 0; i < lista.length; i++) if (lista[i].v === v) return lista[i];
    return null;
  }
  function rotuloOpcao(campo, v) {
    for (var i = 0; i < campo.opcoes.length; i++) if (campo.opcoes[i][0] === v) return campo.opcoes[i][1];
    return v;
  }
  function resumo(campo, valores) {
    if (!valores.length) return { texto: 'escolher', vazio: true };
    if (valores.length === 1) return { texto: rotuloOpcao(campo, valores[0]), vazio: false };
    if (valores.length === 2) return { texto: valores.map(function (v) { return rotuloOpcao(campo, v); }).join(', '), vazio: false };
    return { texto: rotuloOpcao(campo, valores[0]) + ' +' + (valores.length - 1), vazio: false };
  }

  // ---- aplicar ----
  // Filtro sem valor nao restringe: o token recem-criado nao esconde tudo.
  function aplica() {
    var visiveis = 0;
    cartoes.forEach(function (c) {
      var passa = filtros.every(function (f) {
        if (!f.valores.length) return true;
        var atual = c.dataset[f.campo === 'type' ? 'type' : f.campo];
        var dentro = f.valores.indexOf(atual) !== -1;
        return (f.op === 'nao' || f.op === 'nenhuma') ? !dentro : dentro;
      });
      c.hidden = !passa;
      if (passa) visiveis++;
    });
    if (vazio) vazio.hidden = visiveis > 0;
    if (conta) {
      conta.textContent = filtros.length
        ? (visiveis === cartoes.length ? 'Mostrando os ' + cartoes.length + ' artigos'
           : visiveis + ' de ' + cartoes.length + ' artigos')
        : '';
    }
    if (rotuloAdd) rotuloAdd.textContent = filtros.length ? 'Filtro' : 'Filtrar artigos';
  }

  // ---- popover ----
  function fechaPop(devolveFoco) {
    if (!pop) return;
    var a = pop.ancora;
    pop.el.remove();
    document.removeEventListener('pointerdown', pop.fora, true);
    document.removeEventListener('keydown', pop.tecla, true);
    window.removeEventListener('resize', pop.posiciona);
    window.removeEventListener('scroll', pop.posiciona, true);
    pop = null;
    if (a) { a.setAttribute('aria-expanded', 'false'); if (devolveFoco) a.focus(); }
  }

  function abrePop(ancora, opcoes, cfg) {
    fechaPop(false);
    var el = document.createElement('div');
    el.className = 'ftb-pop';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', cfg.rotulo);

    var busca = null;
    if (opcoes.length > 6) {
      var wrap = document.createElement('div');
      wrap.className = 'ftb-busca';
      busca = document.createElement('input');
      busca.type = 'text'; busca.autocomplete = 'off'; busca.spellcheck = false;
      busca.placeholder = 'Buscar…';
      busca.setAttribute('aria-label', cfg.rotulo);
      wrap.appendChild(busca); el.appendChild(wrap);
    }

    var ul = document.createElement('ul');
    ul.className = 'ftb-lista';
    ul.setAttribute('role', 'listbox');
    if (cfg.multi) ul.setAttribute('aria-multiselectable', 'true');
    ul.setAttribute('aria-label', cfg.rotulo);
    el.appendChild(ul);
    document.body.appendChild(el);

    var cursor = 0, visiveis = [];
    function desenha() {
      var q = busca ? busca.value.trim().toLowerCase() : '';
      ul.textContent = '';
      visiveis = opcoes.filter(function (o) { return !q || o.rotulo.toLowerCase().indexOf(q) !== -1; });
      if (!visiveis.length) {
        var p = document.createElement('li');
        p.className = 'ftb-vazio'; p.textContent = 'Nada encontrado';
        ul.appendChild(p); return;
      }
      if (cursor > visiveis.length - 1) cursor = visiveis.length - 1;
      visiveis.forEach(function (o, i) {
        var li = document.createElement('li');
        li.className = 'ftb-opt' + (i === cursor ? ' is-cursor' : '');
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', o.marcada ? 'true' : 'false');
        if (cfg.multi) {
          var box = document.createElement('span');
          box.className = 'ftb-box'; box.setAttribute('aria-hidden', 'true');
          box.innerHTML = '<svg width="10" height="10" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.2l2.2 2.3L9.5 3.7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
          li.appendChild(box);
        }
        var t = document.createElement('span');
        t.textContent = o.rotulo; li.appendChild(t);
        // Sem caixa de marcacao (escolha unica), a opcao ativa so mudava de cor.
        // Um tique a direita diz qual esta valendo.
        if (!cfg.multi && o.marcada) {
          var tick = document.createElement('span');
          tick.className = 'ftb-tick'; tick.setAttribute('aria-hidden', 'true');
          tick.innerHTML = '<svg width="11" height="11" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.2l2.2 2.3L9.5 3.7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
          li.appendChild(tick);
        }
        li.addEventListener('mouseenter', function () { cursor = i; marcaCursor(); });
        li.addEventListener('click', function () { cfg.escolher(o.valor); });
        ul.appendChild(li);
      });
    }
    function marcaCursor() {
      [].slice.call(ul.children).forEach(function (li, i) { li.classList.toggle('is-cursor', i === cursor); });
      var alvo = ul.children[cursor];
      if (alvo && alvo.scrollIntoView) alvo.scrollIntoView({ block: 'nearest' });
    }

    function posiciona() {
      var r = ancora.getBoundingClientRect();
      var w = el.offsetWidth, h = el.offsetHeight, folga = 6;
      var left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
      var top = r.bottom + folga;
      if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - folga - h);
      el.style.left = Math.round(left) + 'px';
      el.style.top = Math.round(top) + 'px';
    }
    function fora(e) {
      if (!el.contains(e.target) && !ancora.contains(e.target)) fechaPop(false);
    }
    function tecla(e) {
      if (e.key === 'Escape') { e.stopPropagation(); fechaPop(true); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); cursor = Math.min(cursor + 1, visiveis.length - 1); marcaCursor(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); cursor = Math.max(cursor - 1, 0); marcaCursor(); }
      else if (e.key === 'Home') { e.preventDefault(); cursor = 0; marcaCursor(); }
      else if (e.key === 'End') { e.preventDefault(); cursor = visiveis.length - 1; marcaCursor(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (visiveis[cursor]) cfg.escolher(visiveis[cursor].valor); }
    }

    desenha(); posiciona();
    if (!reduzido) requestAnimationFrame(function () { el.classList.add('is-in'); });
    else el.classList.add('is-in');
    if (busca) { busca.addEventListener('input', function () { cursor = 0; desenha(); }); busca.focus(); }
    else { el.tabIndex = -1; el.focus(); }
    document.addEventListener('pointerdown', fora, true);
    document.addEventListener('keydown', tecla, true);
    window.addEventListener('resize', posiciona);
    window.addEventListener('scroll', posiciona, true);
    ancora.setAttribute('aria-expanded', 'true');
    pop = { el: el, ancora: ancora, fora: fora, tecla: tecla, posiciona: posiciona, redesenha: desenha };
  }

  // ---- teclado da barra: um tabstop, setas andam ----
  function itens() { return [].slice.call(barra.querySelectorAll('button')); }
  function focaItem(i) {
    var l = itens(); if (!l.length) return;
    var k = Math.max(0, Math.min(i, l.length - 1));
    l.forEach(function (b, n) { b.tabIndex = n === k ? 0 : -1; });
    l[k].focus();
  }
  barra.addEventListener('keydown', function (e) {
    if (pop) return;
    var l = itens(), i = l.indexOf(document.activeElement);
    if (i < 0) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); focaItem(i >= l.length - 1 ? 0 : i + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); focaItem(i <= 0 ? l.length - 1 : i - 1); }
    else if (e.key === 'Home') { e.preventDefault(); focaItem(0); }
    else if (e.key === 'End') { e.preventDefault(); focaItem(l.length - 1); }
    else if (e.key === 'Backspace' || e.key === 'Delete') {
      var tok = document.activeElement.closest('.ftb-token');
      if (tok) { e.preventDefault(); remove(tok.dataset.id, i); }
    }
  });

  // ---- acoes ----
  function adiciona(campoId) {
    var campo = campoDe(campoId); if (!campo) return;
    var f = { id: 'f' + (++seq), campo: campoId, op: campo.operadores[0].v, valores: [] };
    filtros.push(f);
    desenhaBarra();
    aplica();
    var alvo = barra.querySelector('[data-id="' + f.id + '"] .ftb-seg--valor');
    if (alvo) abreValor(f, alvo);
  }
  function remove(id, idx) {
    filtros = filtros.filter(function (f) { return f.id !== id; });
    fechaPop(false); desenhaBarra(); aplica();
    requestAnimationFrame(function () { focaItem(Math.max(0, (idx || 1) - 1)); });
  }
  function limpa() { filtros = []; fechaPop(false); desenhaBarra(); aplica(); requestAnimationFrame(function () { focaItem(0); }); }

  function abreValor(f, ancora) {
    var campo = campoDe(f.campo);
    var op = opDe(campo, f.op);
    var multi = !!(op && op.multi);
    abrePop(ancora, campo.opcoes.map(function (o) {
      return { valor: o[0], rotulo: o[1], marcada: f.valores.indexOf(o[0]) !== -1 };
    }), {
      rotulo: campo.rotulo, multi: multi,
      escolher: function (v) {
        if (!multi) { f.valores = [v]; }
        else {
          var k = f.valores.indexOf(v);
          if (k === -1) f.valores.push(v); else f.valores.splice(k, 1);
        }
        desenhaBarra(); aplica();
        if (!multi) { fechaPop(false); focaSeg(f.id, 'valor'); }
        else {
          // a lista continua aberta: marcar varios e um gesto so
          var novo = barra.querySelector('[data-id="' + f.id + '"] .ftb-seg--valor');
          if (pop && novo) { pop.ancora = novo; novo.setAttribute('aria-expanded', 'true'); }
          if (pop) { atualizaMarcas(f, campo); }
        }
      }
    });
  }
  function atualizaMarcas(f, campo) {
    if (!pop) return;
    [].slice.call(pop.el.querySelectorAll('.ftb-opt')).forEach(function (li, i) {
      var rot = li.lastChild.textContent;
      var par = campo.opcoes.filter(function (o) { return o[1] === rot; })[0];
      if (par) li.setAttribute('aria-selected', f.valores.indexOf(par[0]) !== -1 ? 'true' : 'false');
    });
  }
  function focaSeg(id, papel) {
    var el = barra.querySelector('[data-id="' + id + '"] .ftb-seg--' + papel);
    if (el) el.focus();
  }

  // ---- desenho ----
  function seg(classe, texto, rotuloAria) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ftb-seg ' + classe;
    b.textContent = texto;
    b.tabIndex = -1;
    b.setAttribute('aria-haspopup', 'listbox');
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-label', rotuloAria);
    return b;
  }
  function desenhaBarra() {
    [].slice.call(barra.querySelectorAll('.ftb-token, .ftb-limpar')).forEach(function (n) { n.remove(); });
    filtros.forEach(function (f) {
      var campo = campoDe(f.campo);
      var op = opDe(campo, f.op);
      var r = resumo(campo, f.valores);
      var tok = document.createElement('div');
      tok.className = 'ftb-token'; tok.dataset.id = f.id;

      var sCampo = seg('ftb-seg--campo', campo.rotulo, 'Campo: ' + campo.rotulo + '. Trocar campo.');
      sCampo.addEventListener('click', function () {
        abrePop(sCampo, Object.keys(CAMPOS).map(function (k) {
          return { valor: k, rotulo: CAMPOS[k].rotulo, marcada: k === f.campo };
        }), { rotulo: 'Campo', multi: false, escolher: function (v) {
          f.campo = v; f.op = CAMPOS[v].operadores[0].v; f.valores = [];
          fechaPop(false); desenhaBarra(); aplica();
          var alvo = barra.querySelector('[data-id="' + f.id + '"] .ftb-seg--valor');
          if (alvo) abreValor(f, alvo);
        } });
      });

      var sOp = seg('ftb-seg--op', op ? op.r : f.op, 'Operador: ' + (op ? op.r : f.op) + '. Trocar operador.');
      sOp.addEventListener('click', function () {
        abrePop(sOp, campo.operadores.map(function (o) {
          return { valor: o.v, rotulo: o.r, marcada: o.v === f.op };
        }), { rotulo: 'Operador', multi: false, escolher: function (v) {
          var novo = opDe(campo, v);
          f.op = v;
          // de multi para simples: sobra o primeiro valor
          if (!(novo && novo.multi)) f.valores = f.valores.slice(0, 1);
          fechaPop(false); desenhaBarra(); aplica(); focaSeg(f.id, 'op');
        } });
      });

      var sVal = seg('ftb-seg--valor' + (r.vazio ? ' ftb-seg--vazio' : ''), r.texto,
        'Valor: ' + (r.vazio ? 'nenhum' : r.texto) + '. Escolher valor.');
      sVal.addEventListener('click', function () { abreValor(f, sVal); });

      var x = document.createElement('button');
      x.type = 'button'; x.className = 'ftb-x'; x.tabIndex = -1;
      x.setAttribute('aria-label', 'Remover filtro de ' + campo.rotulo);
      x.innerHTML = '<svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
      x.addEventListener('click', function () { remove(f.id, itens().indexOf(x)); });

      tok.appendChild(sCampo); tok.appendChild(sOp); tok.appendChild(sVal); tok.appendChild(x);
      barra.insertBefore(tok, btnAdd);
    });

    if (filtros.length > 1) {
      var lim = document.createElement('button');
      lim.type = 'button'; lim.className = 'ftb-limpar'; lim.textContent = 'Limpar'; lim.tabIndex = -1;
      lim.addEventListener('click', limpa);
      barra.appendChild(lim);
    }
    var l = itens();
    if (l.length && !l.some(function (b) { return b.tabIndex === 0; })) l[0].tabIndex = 0;
  }

  btnAdd.tabIndex = 0;
  btnAdd.addEventListener('click', function () {
    abrePop(btnAdd, Object.keys(CAMPOS).map(function (k) {
      return { valor: k, rotulo: CAMPOS[k].rotulo, marcada: false };
    }), { rotulo: 'Campo', multi: false, escolher: function (v) { fechaPop(false); adiciona(v); } });
  });

  desenhaBarra();
  aplica();
})();

// ========== Mapa do corpo no celular: carrossel ==========
// A figura sai abaixo de 900px (a 92px os marcadores nao sao alvo tocavel) e as
// seis areas viram um carrossel de scroll-snap nativo — sem JS de arrasto, sem
// biblioteca. Aqui fica so a costura: a pastilha leva ao slide, o deslize
// atualiza a pastilha, o contador e a regua. No desktop nada disto roda.
(function () {
  var painel = document.querySelector('.bm-panel');
  var pe = document.querySelector('.bm-carrossel-pe');
  if (!painel || !pe) return;
  var slides = [].slice.call(painel.querySelectorAll('.bm-cat'));
  var abas = [].slice.call(document.querySelectorAll('.bm-tab'));
  var regua = pe.querySelector('[data-bm-regua]');
  var num = pe.querySelector('[data-bm-n]');
  if (!slides.length) return;

  function movel() { return window.matchMedia('(max-width: 900px)').matches; }

  function atual() {
    // o slide cujo centro esta mais perto do centro do painel
    var c = painel.scrollLeft + painel.clientWidth / 2, melhor = 0, dm = Infinity;
    slides.forEach(function (s, i) {
      var d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - c);
      if (d < dm) { dm = d; melhor = i; }
    });
    return melhor;
  }

  var ultimo = -1;
  function pinta() {
    if (!movel()) return;
    var i = atual();
    if (i === ultimo) return;
    ultimo = i;
    if (regua) regua.style.setProperty('--i', i);
    if (num) num.textContent = i + 1;
    var cat = slides[i].getAttribute('data-cat');
    abas.forEach(function (t) {
      var on = t.getAttribute('data-cat') === cat;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  var raf = 0;
  painel.addEventListener('scroll', function () {
    if (raf) return;
    raf = requestAnimationFrame(function () { raf = 0; pinta(); });
  }, { passive: true });

  // A pastilha vira atalho para o slide. No desktop o clique continua fazendo
  // o cross-fade de sempre — por isso a guarda, e nao um preventDefault.
  abas.forEach(function (t) {
    t.addEventListener('click', function () {
      if (!movel()) return;
      var cat = t.getAttribute('data-cat');
      for (var i = 0; i < slides.length; i++) {
        if (slides[i].getAttribute('data-cat') === cat) {
          painel.scrollTo({ left: slides[i].offsetLeft - (painel.clientWidth - slides[i].offsetWidth) / 2,
                            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
          break;
        }
      }
    });
  });

  window.addEventListener('resize', function () { ultimo = -1; pinta(); });
  pinta();
})();

// ========== Spotlight dos cartoes da equipe (GlowCard, porte vanilla) ==========
// O ponteiro e a fonte de luz; cada cartao recebe a posicao dele relativa a si.
// rAF so quando o ponteiro mexe; listener so na secao. Em toque nao existe
// ponteiro para seguir, entao nada e ligado.
(function () {
  var grid = document.querySelector('.team-grid');
  if (!grid || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var area = grid.closest('section') || grid;
  var cards = [].slice.call(grid.querySelectorAll('.team-card'));
  var x = 0, y = 0, raf = 0;
  function paint() {
    raf = 0;
    for (var i = 0; i < cards.length; i++) {
      var r = cards[i].getBoundingClientRect();
      cards[i].style.setProperty('--mx', (x - r.left).toFixed(1) + 'px');
      cards[i].style.setProperty('--my', (y - r.top).toFixed(1) + 'px');
    }
  }
  area.addEventListener('pointermove', function (e) {
    x = e.clientX; y = e.clientY;
    if (!raf) raf = requestAnimationFrame(paint);
  }, { passive: true });
  area.addEventListener('pointerenter', function () { grid.classList.add('is-lit'); });
  area.addEventListener('pointerleave', function () { grid.classList.remove('is-lit'); });
})();

// ========== Animacoes CSS: pausa fora da tela ==========
// A lei 1 (nada anima fora de tela) valia para os loops em JS; as animacoes
// CSS infinitas (aneis do receptor em /sobre, fluxo do mapa do corpo em
// /servicos, brilhos do heroi) seguiam rodando com a secao fora — e as de
// traco SVG recalculam estilo a cada quadro. Secao fora (com folga de 10%)
// recebe .anim-off e o CSS congela o que ha dentro; ao voltar, continua de
// onde parou. A paralaxe por timeline de rolagem fica de fora (ver CSS).
(function () {
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.target.classList.toggle('anim-off', !e.isIntersecting); });
  }, { rootMargin: '10% 0px' });
  [].forEach.call(document.querySelectorAll('section, footer'), function (el) { io.observe(el); });
})();

// ========== Manifesto: onda de voz (SiriWave "wave", porte em vanilla) ==========
// Origem: componente SiriWave (21st.dev, React), shader "wave" do siriWaveCore —
// GLSL copiado inteiro. Mudancas: (1) a paleta vira uniform — u_mix 0 e o
// espectro original, 1 tinge a luz com u_tint (verde da marca); (2) a luz soma
// sobre u_bg (o navy da secao) em vez de preto; (3) canvas largo, nao quadrado
// (o shader ja usa o aspecto). 0.75 da resolucao: e linha fina, meia borra.
// Anima so com a secao em tela; reduced-motion desenha um quadro e para.
(function () {
  var stage = document.querySelector('[data-mw]'), canvas = stage && stage.querySelector('.mf-wave');
  if (!stage || !canvas) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;   // sem WebGL: fica o fundo da secao, que e o mesmo u_bg
  var PALETTES = {   // [u_mix, tint r,g,b]
    iris: [0, 1, 1, 1],
    axis: [1, 0.42, 0.86, 0.66],
    meio: [0.6, 0.42, 0.86, 0.66]
  };
  var pal = PALETTES[stage.dataset.palette] || PALETTES.axis;
  var VERT = 'attribute vec2 aPos; void main(){ gl_Position=vec4(aPos,0.0,1.0); }';
  var FRAG = [
    'precision highp float;',
    'uniform vec2 iResolution; uniform float iTime; uniform vec3 u_bg; uniform vec3 u_tint; uniform float u_mix;',
    'const float PI = 3.14159265359;',
    'const float AMPLITUDE = 0.32; const float FREQ = 1.1; const float ABER_FREQ = 1.0; const float SPEED = 2.4;',
    'const float WAVE_SCALE = 0.6; const float ABERRATION = 2.6; const float THICKNESS = 3.0; const float INTENSITY = 2.;',
    'const float FALLOFF = 1.7; const float EDGE_MASK = 0.4; const float EDGE_INSET = 0.0; const float BAND_FILL = 30000.0;',
    'const float BAND_THICK = 0.08; const float SOFTNESS = 2.5; const float LOW_AMP = 6.0; const float LOW_INT = 1.5;',
    'const float MID_ABER = 0.8; const float MID_ABAMP = 0.05; const float MID_BAND = 20.0; const float MID_SOFT = 0.4;',
    'const float HIGH_ABER = 0.5; const float HIGH_ABAMP = 0.06; const float RESOLVED = 1.0; const float UNRES_SCALE = 0.14;',
    'vec3 spectral4(int s){ float x = float(s); return clamp(vec3(abs(x-3.0)-1.0, 2.0-abs(x-2.0), 2.0-abs(x-4.0)), 0.0, 1.0); }',
    'void main(){',
    '  vec2 fragCoord = gl_FragCoord.xy; vec2 R = iResolution.xy; float aspect = R.x / R.y;',
    '  vec2 p = (fragCoord + 0.5) * 2.0 / R - 1.0; p.x *= aspect; float yScreen = p.y; p /= max(WAVE_SCALE, 0.1);',
    '  float t = iTime;',
    '  float low  = clamp(0.45 + 0.45*sin(t*0.8)*sin(t*0.37+1.0), 0.0, 1.0);',
    '  float mid  = clamp(0.40 + 0.40*sin(t*1.7+2.0)*sin(t*0.53), 0.0, 1.0);',
    '  float high = clamp(0.30 + 0.30*sin(t*2.9+4.0)*sin(t*0.71+2.0), 0.0, 1.0);',
    '  float res = clamp(RESOLVED, 0.0, 1.0); float drift = mod(t, 20.0*PI) * SPEED;',
    '  float xN = p.x / max(aspect, 1.0); float env = cos(PI*0.5 * min(abs(0.9*xN), 1.0)); env *= env;',
    '  float A1 = AMPLITUDE + 0.01*low*LOW_AMP; float A2 = A1 + mid*MID_ABAMP + high*HIGH_ABAMP;',
    '  float AB = (ABERRATION + mid*MID_ABER + high*HIGH_ABER)*res;',
    '  float th = mix(0.1, 0.01*THICKNESS, res); float inten = mix(0.1, 0.01*(INTENSITY + low*LOW_INT), res);',
    '  float soft = 0.01*res*max(0.0, SOFTNESS + mid*MID_SOFT);',
    '  float dUnres = max(length(p) - mix(0.14, UNRES_SCALE, res), 0.0);',
    '  float yMain = A1 * env * res * sin(p.x*FREQ + drift);',
    '  float bandFillTh = max(BAND_THICK, 1e-4); float bandAmt = 1e-4 * BAND_FILL * inten;',
    '  vec3 num = vec3(0.0), den = vec3(0.0);',
    '  for(int s = 0; s < 4; s++){',
    '    vec3 hue = mix(vec3(1.0), spectral4(s), res); den += hue;',
    '    float ab = mix(-AB, AB, float(s)/3.0);',
    '    float yL = A2 * env * res * sin(p.x*ABER_FREQ + drift + ab);',
    '    float d = mix(dUnres, abs(p.y - yL), res);',
    '    float lor = mix(1.0/(1.0 + (0.02*d)*(0.02*d)), 1.0, res);',
    '    float line = inten / (sqrt(d*d + soft*soft) + th);',
    '    float lo = min(yMain, yL), hi = max(yMain, yL);',
    '    float dBand = max(0.0, max(p.y - hi, lo - p.y)); float band = bandAmt / (dBand + bandFillTh);',
    '    num += hue * lor * (line + band);',
    '  }',
    '  vec3 col = num / den;',
    '  float dM = mix(dUnres, abs(p.y - yMain), res);',
    '  float lorM = mix(1.0/(1.0 + (0.02*dM)*(0.02*dM)), 1.0, res);',
    '  float boost = (1.0 - res) * (14.0*low + 4.0);',
    '  col += 0.5 * inten * (lorM + boost) / (sqrt(dM*dM + soft*soft) + th);',
    '  col = mix(col, dot(col, vec3(0.3333)) * u_tint * 1.6, u_mix);',   // paleta da casa
    '  col = pow(max(col, 0.0), vec3(1.5));',
    '  float emT = clamp((abs(yScreen) - 1.0 + EDGE_INSET) / (-max(EDGE_MASK, 1e-4)), 0.0, 1.0);',
    '  float em = emT*emT*(3.0 - 2.0*emT); float gauss = exp(-pow(xN*FALLOFF, 2.0));',
    '  col *= mix(1.0, em*gauss, res); col *= res;',
    '  gl_FragColor = vec4(u_bg + col, 1.0);',
    '}'
  ].join('\n');
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; }
  var vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG); if (!vs || !fs) return;
  var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'aPos'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = { res: gl.getUniformLocation(prog, 'iResolution'), t: gl.getUniformLocation(prog, 'iTime') };
  gl.uniform3f(gl.getUniformLocation(prog, 'u_bg'), 0x08 / 255, 0x11 / 255, 0x1c / 255);   // --ground-deepest
  gl.uniform3f(gl.getUniformLocation(prog, 'u_tint'), pal[1], pal[2], pal[3]);
  gl.uniform1f(gl.getUniformLocation(prog, 'u_mix'), pal[0]);
  function resize() { var r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2) * 0.75; canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr)); gl.viewport(0, 0, canvas.width, canvas.height); if (reduced) draw(4000); }
  function draw(t) { gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform1f(U.t, t * 0.001); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  var running = false, raf = 0;
  function loop(t) { if (!running) return; draw(t); raf = requestAnimationFrame(loop); }
  function start() { if (running || reduced) return; running = true; raf = requestAnimationFrame(loop); }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas); else window.addEventListener('resize', resize);
  if (!reduced) {
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) start(); else stop(); }); }, { threshold: 0.05 }).observe(canvas); else start();
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { if (!running) start(); } else stop(); });
  }
})();

// ========== A Axis em números: anel de cartões (Warp Carousel, porte em vanilla) ==========
// Origem: Warp Carousel, Louis Studios (studios.lou15.com, via 21st.dev), React +
// WebGL2. Geometria do anel (poseAt), curva de giro (spin/spinN), pintura dos
// cartões em canvas 2D, brilho por cartão (glowShape) e o shader com a lente das
// bordas vêm do original quase linha a linha. Mudanças: (1) os dados saem das <li>
// do HTML — o texto nunca sai do DOM, e sem WebGL2 a lista é o que se vê;
// (2) numeral na Spectral, rótulos na Hanken; (3) paletas da casa (data-palette);
// (4) só os detalhes usados (ring, wave, slider) e sem o fallback canvas 2D;
// (5) reduced-motion: sem autoplay, desenha um quadro, troca por cross-fade.
// Anima só com a seção em tela e a aba visível.
(function () {
  var root = document.querySelector('[data-wc]');
  if (!root) return;
  var canvas = root.querySelector('.wc-canvas'), live = root.querySelector('.wc-live');
  var items = [].slice.call(root.querySelectorAll('.wc-list li'));
  if (!canvas || !items.length || !window.WebGL2RenderingContext) return;
  // celular: o anel encolhe o cartão e o texto pintado sai pequeno e borrado — lá a lista HTML é o carrossel
  if (window.matchMedia('(max-width: 700px)').matches) return;

  var PALETTES = {
    verde: [
      { mesh: ['#04140f', '#06231c', '#0b3a2c', '#145a43', '#0b3a2c', '#1f7a5a', '#2d9a70', '#5fc89b', '#a8f0d0', '#1f7a5a', '#0b3a2c', '#06231c'], numeral: ['#e6fff4', '#8fe0bd'], accent: '#a8f0d0', glow: '#3fa57c' },
      { mesh: ['#08111c', '#0a1a2a', '#0f2a3a', '#12404a', '#0f2a3a', '#1b5a55', '#2d735a', '#3fa57c', '#9fe3c4', '#2d735a', '#12404a', '#08111c'], numeral: ['#f4fffa', '#5fc89b'], accent: '#5fc89b', glow: '#2d9a70' },
      { mesh: ['#041a2a', '#062236', '#0a3350', '#0f4f6e', '#0a3350', '#1a7394', '#3fa5b8', '#7fd6d6', '#c8f5ec', '#1a7394', '#0a3350', '#041a2a'], numeral: ['#e9fbff', '#9fe3e6'], accent: '#9fe3e6', glow: '#3fa5b8' },
      { mesh: ['#071812', '#0b2a20', '#123d2e', '#1c5240', '#123d2e', '#2d735a', '#5fc89b', '#c9f2dc', '#f3fff8', '#2d735a', '#123d2e', '#071812'], numeral: ['#ffffff', '#b8ecd3'], accent: '#c9f2dc', glow: '#5fc89b' }
    ],
    noite: [
      { mesh: ['#06101b', '#08111c', '#0c1a2a', '#0f2236', '#0c1a2a', '#12304a', '#1a4a5a', '#2d735a', '#5fc89b', '#12304a', '#0c1a2a', '#06101b'], numeral: ['#e6fff4', '#5fc89b'], accent: '#5fc89b', glow: '#2d735a' },
      { mesh: ['#06101b', '#0a1522', '#0f1c2b', '#15273a', '#0f1c2b', '#1a3550', '#24506e', '#2d735a', '#3fa57c', '#1a3550', '#0f1c2b', '#06101b'], numeral: ['#f4fffa', '#9fe3c4'], accent: '#9fe3c4', glow: '#24506e' },
      { mesh: ['#06101b', '#08111c', '#0d1d30', '#112a45', '#0d1d30', '#173a5e', '#22567e', '#3f86a8', '#8fd0e0', '#173a5e', '#0d1d30', '#06101b'], numeral: ['#eef9ff', '#8fd0e0'], accent: '#8fd0e0', glow: '#22567e' },
      { mesh: ['#06101b', '#0a1522', '#0f1f2c', '#142c38', '#0f1f2c', '#1c4040', '#2d735a', '#5fc89b', '#c9f2dc', '#1c4040', '#0f1f2c', '#06101b'], numeral: ['#ffffff', '#c9f2dc'], accent: '#c9f2dc', glow: '#2d735a' }
    ],
    mineral: [
      { mesh: ['#0b1410', '#13241c', '#1c3a2c', '#2d735a', '#1c3a2c', '#3fa57c', '#8fd9b4', '#e8c98a', '#c98a2e', '#3fa57c', '#1c3a2c', '#0b1410'], numeral: ['#fff8ea', '#e8c98a'], accent: '#e8c98a', glow: '#c98a2e' },
      { mesh: ['#120d06', '#21170a', '#3a2610', '#6b4418', '#3a2610', '#a8691f', '#c98a2e', '#e8c98a', '#fff1d6', '#a8691f', '#3a2610', '#120d06'], numeral: ['#fffaf0', '#e8b86a'], accent: '#ffd89a', glow: '#c98a2e' },
      { mesh: ['#08111c', '#0f1c2b', '#15273a', '#1b5a55', '#15273a', '#2d735a', '#5fc89b', '#c9f2dc', '#e8c98a', '#2d735a', '#15273a', '#08111c'], numeral: ['#f4fffa', '#5fc89b'], accent: '#5fc89b', glow: '#3fa57c' },
      { mesh: ['#0d0a06', '#1c150b', '#2e2312', '#4a3a1c', '#2e2312', '#6b5a2a', '#a8893f', '#e8c98a', '#fff6e0', '#6b5a2a', '#2e2312', '#0d0a06'], numeral: ['#ffffff', '#e8c98a'], accent: '#e8c98a', glow: '#a8893f' }
    ]
  };
  var pal = PALETTES[root.dataset.palette] || PALETTES.verde;
  var src = items.map(function (li, i) {
    var p = pal[i % pal.length];
    return {
      title: li.dataset.title.replace(/\|/g, '\n'), value: li.dataset.value, unit: li.dataset.unit || '',
      footer: li.dataset.footer || '', detail: li.dataset.detail || 'none',
      labels: (li.dataset.labels || '').split('|').filter(Boolean),
      mesh: p.mesh, numeral: p.numeral, accent: p.accent, glow: p.glow, text: li.textContent.replace(/\s+/g, ' ').trim()
    };
  });
  var list = []; while (list.length < 4) list = list.concat(src);
  var N = list.length, REAL = src.length;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cs = getComputedStyle(document.documentElement);
  var NUM_FONT = cs.getPropertyValue('--font-display').trim() || 'Georgia, serif';
  var TXT_FONT = cs.getPropertyValue('--font-body').trim() || 'system-ui, sans-serif';
  var STEP = 1, GAP = 4.2;   // um cartão por giro: são poucos, e cada número merece a frente

  /* ---- geometria (original) ---- */
  var CW = 256, CH = 320, CR = 10, FOCAL = 734.103;
  var G = { qA: 0.46401, XLA: 165.774, zA: 35.354, psiA: 1.44638, a1: 1.31454, a2: 1.10948, qB: 0.74999, XB: 204.525, ZB: 355.405, bB: 0.69311, bE: 0.04614, vC: 203.134, aC: 229.260, kB: 0.01087, bP: 0.99129, qPR: 1.01828, bPL: 1.00920, qPL: 1.07139 };
  function poseAt(q0) {
    var q = q0;
    if (Math.abs(q) < 1) q -= G.kB * Math.pow(Math.sin(Math.PI * q), 2);
    var s = q < 0 ? -1 : 1, a = Math.abs(q), half = CW / 2;
    if (a <= G.qA) {
      var t = a / G.qA, xl = -half + (G.XLA + half) * Math.pow(t, G.a1), zl = G.zA * Math.pow(t, 4), ps = G.psiA * Math.pow(t, G.a2);
      return [s * (xl + half * Math.cos(ps)), zl + half * Math.sin(ps), s * ps];
    }
    var dXL = ((G.XLA + half) * G.a1) / G.qA, dZL = (G.zA * 4) / G.qA, dps = (G.psiA * G.a2) / G.qA, Hx, Hz;
    if (a <= G.qB) {
      var L = G.qB - G.qA, u = (a - G.qA) / L;
      var hx = G.XLA + CW * Math.cos(G.psiA), hz = G.zA + CW * Math.sin(G.psiA);
      var dhx = dXL - CW * Math.sin(G.psiA) * dps, dhz = dZL + CW * Math.cos(G.psiA) * dps;
      var h00 = 2 * u * u * u - 3 * u * u + 1, h10 = u * u * u - 2 * u * u + u, h01 = -2 * u * u * u + 3 * u * u, h11 = u * u * u - u * u;
      Hx = h00 * hx + h10 * L * dhx * G.bB + h01 * G.XB + h11 * L * G.vC * G.bE;
      Hz = h00 * hz + h10 * L * dhz * G.bB + h01 * G.ZB;
    } else { var d = a - G.qB; Hx = G.XB + G.vC * d + G.aC * d * d; Hz = G.ZB; }
    var qP = s < 0 ? G.qPL : G.qPR, bP = s < 0 ? G.bPL : G.bP, LP = qP - G.qA, tp = Math.min(1, (a - G.qA) / LP);
    var psi = (2 * tp * tp * tp - 3 * tp * tp + 1) * G.psiA + (tp * tp * tp - 2 * tp * tp + tp) * LP * dps * bP + (-2 * tp * tp * tp + 3 * tp * tp) * Math.PI;
    return [s * (Hx - half * Math.cos(psi)), Hz - half * Math.sin(psi), s * psi];
  }

  /* ---- curva de giro (original) ---- */
  var TK = [0, 3, 6, 8, 10, 11, 12, 13, 14, 16, 18, 21, 25, 30, 36, 45, 55, 70, 88, 110];
  var TB = [0, 0.02175, 0.12069, 0.22549, 0.35493, 0.43254, 0.51436, 0.5952, 0.6751, 0.83199, 0.9709, 1.12669, 1.27958, 1.40975, 1.53561, 1.68385, 1.79183, 1.89191, 1.95233, 2];
  var DRIFT = 0.06511, STEP_FRAMES = 110;
  var SLOPES = (function () {
    var n = TK.length, h = [], dl = [], d = [], k;
    for (k = 0; k < n - 1; k++) { h.push(TK[k + 1] - TK[k]); dl.push((TB[k + 1] - TB[k]) / h[k]); }
    for (k = 0; k < n; k++) d.push(0);
    for (k = 1; k < n - 1; k++) {
      if (dl[k - 1] * dl[k] <= 0) d[k] = 0;
      else { var w1 = 2 * h[k] + h[k - 1], w2 = h[k] + 2 * h[k - 1]; d[k] = (w1 + w2) / (w1 / dl[k - 1] + w2 / dl[k]); }
    }
    d[0] = d[n - 1] = (dl[0] + dl[n - 2]) / 2;
    return d;
  })();
  function spin(f) {
    if (f <= 0) return 0; if (f >= STEP_FRAMES) return 1;
    var i = 0; while (i < TK.length - 2 && f > TK[i + 1]) i++;
    var h = TK[i + 1] - TK[i], t = (f - TK[i]) / h;
    var h00 = 2 * t * t * t - 3 * t * t + 1, h10 = t * t * t - 2 * t * t + t, h01 = -2 * t * t * t + 3 * t * t, h11 = t * t * t - t * t;
    return (h00 * TB[i] + h10 * h * SLOPES[i] + h01 * TB[i + 1] + h11 * h * SLOPES[i + 1]) / 2;
  }
  function spinN(f, n) {
    if (n <= STEP_FRAMES + 0.5) return spin((f * STEP_FRAMES) / Math.max(1, n));
    if (f <= 80) return spin(f);
    return spin(80 + ((f - 80) * (STEP_FRAMES - 80)) / (n - 80));
  }

  /* ---- cor ---- */
  function parseColor(c) {
    var s = (c || '').trim(), m = /^#([0-9a-f]{3,8})$/i.exec(s);
    if (m) { var h = m[1]; if (h.length <= 4) h = h.split('').map(function (x) { return x + x; }).join(''); var n = parseInt(h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    m = /^rgba?\(([^)]+)\)$/i.exec(s);
    if (m) { var p = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat); return [p[0] || 0, p[1] || 0, p[2] || 0]; }
    return [21, 39, 58];
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  /* ---- pintura do cartão (original: malha B-spline 6x7 + texto + detalhe) ---- */
  function bspline(t, o) { var it = 1 - t; o[0] = it * it * it / 6; o[1] = (3 * t * t * t - 6 * t * t + 4) / 6; o[2] = (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6; o[3] = t * t * t / 6; }
  function meshGrid(mesh) {
    var cols = mesh.map(parseColor), out = [];
    for (var j = 0; j < 7; j++) for (var i = 0; i < 6; i++) out.push(cols[Math.min(cols.length - 1, Math.round(((j * 6 + i) / 41) * (cols.length - 1)))]);
    return out;
  }
  function paintMesh(ctx, w, h, mesh) {
    var grid = meshGrid(mesh), img = ctx.createImageData(w, h), d = img.data;
    var wx = new Float32Array(w * 4), ix = new Int32Array(w * 4), tmp = [0, 0, 0, 0], x, y, k;
    for (x = 0; x < w; x++) { var u = ((x + 0.5) / w) * 5, i0 = Math.floor(u); bspline(u - i0, tmp); for (k = 0; k < 4; k++) { wx[x * 4 + k] = tmp[k]; ix[x * 4 + k] = Math.min(5, Math.max(0, i0 - 1 + k)); } }
    var row = new Float32Array(18), seed = 1234567;
    for (y = 0; y < h; y++) {
      var v = ((y + 0.5) / h) * 6, j0 = Math.floor(v); bspline(v - j0, tmp); row.fill(0);
      for (k = 0; k < 4; k++) { var jj = Math.min(6, Math.max(0, j0 - 1 + k)), wy = tmp[k]; for (var i = 0; i < 6; i++) { var c = grid[jj * 6 + i]; row[i * 3] += c[0] * wy; row[i * 3 + 1] += c[1] * wy; row[i * 3 + 2] += c[2] * wy; } }
      for (x = 0; x < w; x++) {
        var r = 0, g = 0, b = 0;
        for (k = 0; k < 4; k++) { var wg = wx[x * 4 + k], i3 = ix[x * 4 + k] * 3; r += row[i3] * wg; g += row[i3 + 1] * wg; b += row[i3 + 2] * wg; }
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        var nz = (seed / 0x7fffffff - 0.5) * 1.6, o = (y * w + x) * 4;
        d[o] = r + nz; d[o + 1] = g + nz; d[o + 2] = b + nz; d[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  function fontStr(wt, px, fam) { return wt + ' ' + px + 'px ' + fam; }
  function sizeForCap(ctx, wt, fam, cap, sample) { ctx.font = fontStr(wt, 100, fam); var a = ctx.measureText(sample || '0').actualBoundingBoxAscent || 71; return (cap / a) * 100; }
  function paintCard(cv, card) {
    var w = cv.width, h = cv.height, ctx = cv.getContext('2d'), k = w / CW, white = [255, 255, 255], accent = parseColor(card.accent);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h);
    paintMesh(ctx, w, h, card.mesh);
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.textBaseline = 'alphabetic';
    var small = sizeForCap(ctx, 400, TXT_FONT, 7.4, 'H');
    ctx.font = fontStr(400, small, TXT_FONT); ctx.fillStyle = rgba(white, 0.9);
    card.title.split('\n').slice(0, 2).forEach(function (ln, i) { ctx.fillText(ln, 17, 37 + i * 14); });
    if (card.footer) { ctx.fillStyle = rgba(white, 0.82); ctx.fillText(card.footer, 17, 295); }
    var big = sizeForCap(ctx, 400, NUM_FONT, 54), unitPx = big * 0.36;
    ctx.font = fontStr(400, big, NUM_FONT); var vw = ctx.measureText(card.value).width;
    ctx.font = fontStr(400, unitPx, NUM_FONT); var uw = card.unit ? ctx.measureText(card.unit).width + 4 : 0;
    var centre = card.detail === 'wave' ? 112 : 127, x0 = centre - (vw + uw) / 2;
    var n0 = parseColor(card.numeral[0]), n1 = parseColor(card.numeral[1]);
    var grad = ctx.createLinearGradient(x0, 0, x0 + vw, 0); grad.addColorStop(0, rgba(n0, 1)); grad.addColorStop(1, rgba(n1, 1));
    if (card.detail === 'ring') {
      for (var i = 0; i < 132; i++) {
        var a = (i / 132) * Math.PI * 2 - Math.PI / 2, sl = 0.5 + 0.5 * Math.sin(i * 12.9898) * Math.sin(i * 4.1414 + 1.3), top = 0.5 + 0.5 * Math.cos(a + Math.PI / 2);
        var len = 4 + 4.5 * Math.abs(sl) + 2 * top, r1 = 68;
        ctx.strokeStyle = rgba(accent, 0.22 + 0.5 * top * top); ctx.lineWidth = 1 + 0.7 * top;
        ctx.beginPath(); ctx.moveTo(126 + Math.cos(a) * r1, 156 + Math.sin(a) * r1); ctx.lineTo(126 + Math.cos(a) * (r1 + len), 156 + Math.sin(a) * (r1 + len)); ctx.stroke();
      }
    } else if (card.detail === 'slider') {
      var pct = Math.max(0, Math.min(100, parseFloat(card.value) || 0)) / 100, xa = 24, xb = 232, y = 197.5, kx = xa + 4 + (xb - xa - 8) * pct * 0.86;
      var lg = ctx.createLinearGradient(xa, 0, xb, 0);
      lg.addColorStop(0, rgba(accent, 0.15)); lg.addColorStop(Math.max(0.01, (kx - xa) / (xb - xa)), rgba(accent, 0.85)); lg.addColorStop(1, rgba(accent, 0.35));
      ctx.fillStyle = lg; ctx.fillRect(xa, y - 0.6, xb - xa, 1.2);
      ctx.save(); ctx.shadowColor = rgba(accent, 0.95); ctx.shadowBlur = 9 * k; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(kx, y, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.font = fontStr(400, sizeForCap(ctx, 400, TXT_FONT, 5.2, 'H'), TXT_FONT); ctx.fillStyle = rgba(white, 0.6);
      if (card.labels[0]) ctx.fillText(card.labels[0], 14, 208);
      if (card.labels[1]) { ctx.textAlign = 'right'; ctx.fillText(card.labels[1], 230, 208); ctx.textAlign = 'left'; }
    } else if (card.detail === 'wave') {
      ctx.fillStyle = 'rgba(0, 10, 8, 0.32)'; ctx.beginPath(); ctx.arc(27, 157, 18, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = rgba(white, 0.75); ctx.lineWidth = 0.9;
      var plus = function (px, py, r) { ctx.beginPath(); ctx.moveTo(px - r, py); ctx.lineTo(px + r, py); ctx.moveTo(px, py - r); ctx.lineTo(px, py + r); ctx.stroke(); };
      plus(27, 157, 3); plus(199, 157, 3);
      for (var j = 0; j < 56; j++) {
        var hh = 1.5 + 6.5 * Math.abs(Math.sin(j * 1.7 + 0.4) * Math.cos(j * 0.53)), mark = j === 23;
        ctx.fillStyle = mark ? rgba(accent, 0.95) : rgba(white, 0.3);
        ctx.fillRect(43 + j * 3, 204 - (mark ? 8 : hh), mark ? 1.4 : 0.9, mark ? 16 : hh * 2);
      }
    }
    ctx.save(); ctx.shadowColor = rgba(n1, 0.35); ctx.shadowBlur = 10 * k;
    ctx.font = fontStr(400, big, NUM_FONT); ctx.fillStyle = grad; ctx.fillText(card.value, x0, 186);
    if (card.unit) { ctx.font = fontStr(400, unitPx, NUM_FONT); ctx.fillStyle = rgba(n1, 1); ctx.fillText(card.unit, x0 + vw + 4, 186 - 54 + unitPx * 0.72); }
    ctx.restore();
  }

  /* ---- brilho que o cartão projeta acima e abaixo (original) ---- */
  function glowShape(pose) {
    var px = pose[0], pz = pose[1], ps = pose[2], c = Math.cos(ps), sn = Math.sin(ps);
    if (c <= 0.02) return [0, 1, 0];
    var A = px, B = FOCAL + pz, tNear = B - 0.5 * CW * Math.abs(sn), m = 0, mx = 0, mxx = 0;
    for (var u = -360; u <= 360; u += 3) {
      var hw = Math.exp(-Math.pow(Math.abs(u - 9) / 138, 4)); if (hw < 0.003) continue;
      var k = u / 1.8 / FOCAL, den = sn * k - c; if (Math.abs(den) < 1e-4) continue;
      var s = (A - B * k) / den, t = B + s * sn; if (t < 4) continue;
      if (k * t * sn - t * c >= 0) continue;
      var dsdk = (B * c - A * sn) / (den * den), soft = Math.min(Math.abs(dsdk / FOCAL) * 2.2, 40) + 0.5;
      var cov = Math.max(0, Math.min(1, (CW * 0.5 - Math.abs(s)) / soft + 0.5)); if (cov <= 0) continue;
      var near = Math.min(1, FOCAL / t), rel = Math.exp(-Math.pow(Math.max(t - tNear, 0) / 36, 1.5));
      var w = cov * near * near * rel * c * hw; m += w; mx += w * u; mxx += w * u * u;
    }
    if (m < 0.5) return [0, 1, 0];
    var mu = mx / m, sd = Math.sqrt(Math.max(1, mxx / m - mu * mu)), r = Math.max(6, sd / 0.581);
    return [mu, r, (m * 3) / (1.813 * r)];
  }

  /* ---- shader (original) ---- */
  var VERT = '#version 300 es\nin vec2 aPos;\nvoid main(){ gl_Position = vec4(aPos, 0.0, 1.0); }';
  var FRAG = ['#version 300 es',
    'precision highp float; precision highp sampler2DArray;',
    'uniform sampler2DArray uTex; uniform vec2 uRes; uniform float uUnit; uniform vec4 uPose[8]; uniform vec3 uGlowCol[8]; uniform vec3 uGlowShape[8]; uniform vec3 uBg; uniform float uWarp; uniform float uMix;',
    'out vec4 outColor;',
    'const float F = ' + FOCAL.toFixed(2) + '; const float CW = ' + CW.toFixed(1) + '; const float CH = ' + CH.toFixed(1) + '; const float CR = ' + CR.toFixed(1) + ';',
    'float lensH(float a){',
    '  if (a <= 232.0) return a;',
    '  float k[9] = float[9](232.0, 238.0, 245.0, 253.0, 262.0, 275.0, 295.0, 325.0, 360.0);',
    '  float d[9] = float[9](1.1759, 1.0671, 1.0156, 1.0965, 0.6487, 0.2700, -0.1991, -0.4782, -0.0318);',
    '  float s = 232.0;',
    '  for (int i = 0; i < 8; i++){ if (a <= k[i]) break; float x = min(a, k[i+1]); float t = (x - k[i]) / (k[i+1] - k[i]); s += (x - k[i]) * mix(1.0, mix(d[i], d[i+1], t * 0.5), uWarp); }',
    '  if (a > 360.0) s += (a - 360.0) * mix(1.0, d[8], uWarp);',
    '  return s; }',
    'float lensS(float a){ float t = clamp((a - 262.0) / 93.0, 0.0, 2.0); return 1.0 + uWarp * (0.42 * pow(t, 1.5) + 0.045 * smoothstep(320.0, 360.0, a)); }',
    'float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r; }',
    'vec4 shadeCard(vec4 pose, vec2 ps, float fx, float fy, out float depth){',
    '  depth = 1e9; if (pose.w < 0.0) return vec4(0.0);',
    '  float k = ps.x / F; float c = cos(pose.z), sn = sin(pose.z); float den = sn * k - c;',
    '  if (abs(den) < 1e-5) return vec4(0.0);',
    '  float A = pose.x, B = F + pose.y; float s = (A - B * k) / den; float t = B + s * sn;',
    '  if (t < 4.0) return vec4(0.0);',
    '  float y = t * ps.y / F; float dsdk = (B * c - A * sn) / (den * den);',
    '  float fs = min(abs(dsdk / F) * fx, 48.0); float fyc = min(t / F * fy, 48.0);',
    '  vec2 p = vec2(s, y); float d = sdRound(p, vec2(CW, CH) * 0.5, CR);',
    '  vec2 q = abs(p) - vec2(CW, CH) * 0.5 + CR; vec2 n = q.x > q.y ? vec2(1.0, 0.0) : vec2(0.0, 1.0);',
    '  if (q.x > 0.0 && q.y > 0.0) n = normalize(q);',
    '  float fp = length(vec2(fs * n.x, fyc * n.y)) + 1e-4;',
    '  if (d > fp) return vec4(0.0);',
    '  float cov = clamp(0.5 - d / fp, 0.0, 1.0); if (cov <= 0.0) return vec4(0.0);',
    '  vec2 uv = vec2(s / CW + 0.5, 0.5 - y / CH);',
    '  vec4 tex = textureGrad(uTex, vec3(uv, pose.w), vec2(fs / CW, 0.0), vec2(0.0, fyc / CH));',
    '  depth = t; return vec4(tex.rgb, 1.0) * cov; }',
    'vec4 scene(vec2 ps, float fx, float fy, int base){',
    '  vec4 col[4]; float dep[4];',
    '  for (int i = 0; i < 4; i++) col[i] = shadeCard(uPose[base + i], ps, fx, fy, dep[i]);',
    '  for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) if (j < 3 - i && dep[j] > dep[j+1]) { float td = dep[j]; dep[j] = dep[j+1]; dep[j+1] = td; vec4 tc = col[j]; col[j] = col[j+1]; col[j+1] = tc; }',
    '  vec4 acc = vec4(0.0); for (int i = 0; i < 4; i++) acc += (1.0 - acc.a) * col[i]; return acc; }',
    'vec4 glowAt(vec2 pu, float halfH, int base){',
    '  vec4 sum = vec4(0.0); float gH = min(halfH, 288.0);',
    '  float dy = min(abs((gH - 11.0) - pu.y), abs(pu.y + (gH - 12.0))); if (dy > 40.0) return sum;',
    '  for (int i = 0; i < 4; i++){ vec3 sh = uGlowShape[base + i]; if (sh.z <= 0.0) continue;',
    '    float E = exp(-pow(abs(pu.x - sh.x) / sh.y, 4.0)); if (E < 0.002) continue;',
    '    float v = exp(-pow(dy / (18.5 * (0.45 + 0.55 * sqrt(E))), 3.0)); float w = sh.z * E * v;',
    '    sum += vec4(uGlowCol[base + i] * w, w); }',
    '  return sum; }',
    'vec3 stage(vec2 pu, float halfH, int base){',
    '  vec4 g = glowAt(pu, halfH, base); if (g.a <= 0.0) return uBg;',
    '  float I = clamp(g.a, 0.0, 1.0); vec3 drop = uBg - g.rgb / g.a;',
    '  return uBg - drop * pow(vec3(I), vec3(0.8, 1.6, 1.0)); }',
    'vec3 render(vec2 pu, float halfH, int base){',
    '  float au = min(abs(pu.x), 360.0); float px = 1.0 / uUnit; vec3 bg = stage(pu, halfH, base);',
    '  if (au < 236.0 || uWarp <= 0.0) { vec4 c = scene(pu, px, px, base); return c.rgb + (1.0 - c.a) * bg; }',
    '  float e = 0.064 * uWarp * smoothstep(275.0, 360.0, au); float S0 = lensS(au); float sg = pu.x < 0.0 ? -1.0 : 1.0;',
    '  float blur = 1.0 + 30.0 * pow(smoothstep(240.0, 340.0, au), 1.5) * uWarp;',
    '  float fyb = 1.0 + 15.0 * smoothstep(280.0, 352.0, au) * uWarp;',
    '  float gain = 1.0 + 0.17 * smoothstep(285.0, 350.0, au) * uWarp;',
    '  vec3 acc;',
    '  for (int ch = 0; ch < 3; ch++){',
    '    float off = uWarp * (ch == 0 ? -20.92 : (ch == 1 ? 0.0 : 11.91));',
    '    float h = lensH(au) + off * smoothstep(289.8, 344.9, au);',
    '    float h0 = lensH(au - 0.5) + off * smoothstep(289.8, 344.9, au - 0.5);',
    '    float h1 = lensH(au + 0.5) + off * smoothstep(289.8, 344.9, au + 0.5);',
    '    float fx = px * max(abs(h1 - h0), 0.02) * blur;',
    '    float S = S0 * (ch == 0 ? 1.0 + e : (ch == 1 ? 1.0 : 1.0 - e));',
    '    vec4 c = scene(vec2(sg * h, pu.y / S), fx, px / S * fyb, base);',
    '    c.rgb = min(c.rgb * gain, vec3(c.a));',
    '    acc[ch] = (c.rgb + (1.0 - c.a) * bg)[ch]; }',
    '  return acc; }',
    'void main(){',
    '  vec2 pu = (gl_FragCoord.xy - 0.5 * uRes) / uUnit; float halfH = 0.5 * uRes.y / uUnit;',
    '  vec3 col = render(pu, halfH, 0);',
    '  if (uMix > 0.0) col = mix(col, render(pu, halfH, 4), uMix);',
    '  outColor = vec4(col, 1.0); }'
  ].join('\n');

  var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'low-power' });
  if (!gl) return;   // sem WebGL2: fica a lista em HTML
  function sh(type, s) { var o = gl.createShader(type); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return null; } return o; }
  var vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG); if (!vs || !fs) return;
  var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.bindAttribLocation(prog, 0, 'aPos'); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return; }
  gl.useProgram(prog);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  var tex = gl.createTexture(), U = {};
  ['uTex', 'uRes', 'uUnit', 'uPose', 'uGlowCol', 'uGlowShape', 'uBg', 'uWarp', 'uMix'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
  var aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  var bg = parseColor(getComputedStyle(root).backgroundColor);
  var glowCols = list.map(function (c) { return parseColor(c.glow); });
  root.classList.add('is-gl');   // a lista vira só leitura de tela; o canvas aparece

  var texW = 0, W = 0, H = 0, unit = 1;
  function paintAll(w) {
    var h = Math.round((w * CH) / CW);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, w, h, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    list.forEach(function (card, i) { var cv = document.createElement('canvas'); cv.width = w; cv.height = h; paintCard(cv, card); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, cv); });
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    texW = w;
  }
  function resize() {
    var r = root.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(2, Math.round(r.width * dpr)); H = Math.max(2, Math.round(r.height * dpr));
    canvas.width = W; canvas.height = H;
    unit = unitOf(W, H);
    var want = Math.min(1024, Math.max(256, Math.round(CW * unit * 1.25)));
    if (want !== texW) paintAll(want);
  }

  // celular: o palco de 720 unidades passa da tela; os cartões de lado vazam pela borda (que tem degradê)
  // e o da frente fica legível. shortcut: 520 medido a olho em 375px, recalibrar se o texto mudar de tamanho.
  function unitOf(w, h) { return Math.min(w / (w < h * 1.3 ? 520 : 720), h / 440); }
  function mod(a, n) { return ((a % n) + n) % n; }
  function poseSet(P) {
    var ids = [];
    for (var c = 0; c < N; c++) ids.push({ c: c, q: mod(c - P + N / 2, N) - N / 2 });
    ids.sort(function (a, b) { return Math.abs(a.q) - Math.abs(b.q); });
    return ids.slice(0, 4).map(function (o) { return Math.abs(o.q) > 2.05 ? { pose: [0, 0, 0], layer: -1 } : { pose: poseAt(o.q), layer: o.c }; });
  }
  var poseArr = new Float32Array(32), glowArr = new Float32Array(24), shapeArr = new Float32Array(24);
  function fill(set, off) {
    set.forEach(function (s, i) {
      var j = off + i, gc = s.layer >= 0 ? glowCols[s.layer] : [255, 255, 255], gs = s.layer >= 0 ? glowShape(s.pose) : [0, 1, 0];
      poseArr[j * 4] = s.pose[0]; poseArr[j * 4 + 1] = s.pose[1]; poseArr[j * 4 + 2] = s.pose[2]; poseArr[j * 4 + 3] = s.layer;
      glowArr[j * 3] = gc[0] / 255; glowArr[j * 3 + 1] = gc[1] / 255; glowArr[j * 3 + 2] = gc[2] / 255;
      shapeArr[j * 3] = gs[0]; shapeArr[j * 3 + 1] = gs[1]; shapeArr[j * 3 + 2] = gs[2];
    });
  }

  /* ---- estado: um índice, um modo ---- */
  var idx = 0;
  var L = { P: DRIFT, from: 0, to: 0, t0: 0, n: STEP_FRAMES, v: 0, mode: 'rest', nextAuto: Infinity, fadeFrom: 0, fadeT0: 0, dragX: 0, dragP: 0, downX: 0, moved: false, lastT: 0 };
  function now() { return performance.now() / 1000; }
  function announce() { if (live) live.textContent = src[mod(idx, REAL)].text; }
  function go(next, fromAuto) {
    var delta = next - idx; if (!delta) return;
    idx = next; announce();
    var t = now();
    if (reduced) { L.fadeFrom = L.P; L.P = Math.round(L.P - DRIFT) + delta + DRIFT; L.mode = 'fade'; L.fadeT0 = t; }
    else { L.from = L.P; L.to = Math.round(L.P - DRIFT) + delta + DRIFT; L.t0 = t; L.n = fromAuto ? GAP * 30 : STEP_FRAMES; L.mode = 'spin'; }
    if (!fromAuto) L.nextAuto = t + GAP * 1.6;   // quem mexeu ganha tempo de ler
    kick();
  }
  function progress(t) {
    if (L.mode === 'spin') { var f = (t - L.t0) * 30; L.P = L.from + (L.to - L.from) * spinN(f, L.n); if (f >= L.n) L.mode = 'rest'; }
    else if (L.mode === 'spring') {
      var dt = Math.min(0.034, Math.max(0, t - L.lastT)); L.lastT = t;
      for (var i = 0; i < 4; i++) { var acc = -60 * (L.P - L.to) - 13 * L.v; L.v += (acc * dt) / 4; L.P += (L.v * dt) / 4; }
      if (Math.abs(L.P - L.to) < 4e-4 && Math.abs(L.v) < 3e-3) { L.P = L.to; L.v = 0; L.mode = 'rest'; }
    } else if (L.mode === 'fade') {
      var m = Math.min(1, (t - L.fadeT0) / 0.45); if (m >= 1) L.mode = 'rest';
      return { P: L.P, Pb: L.fadeFrom, mix: 1 - m * m * (3 - 2 * m) };
    }
    return { P: L.P, Pb: 0, mix: 0 };
  }
  function draw(t) {
    var pr = progress(t);
    gl.viewport(0, 0, W, H);
    fill(poseSet(pr.P), 0); if (pr.mix > 0) fill(poseSet(pr.Pb), 4);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.uniform1i(U.uTex, 0);
    gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uUnit, unit);
    gl.uniform4fv(U.uPose, poseArr); gl.uniform3fv(U.uGlowCol, glowArr); gl.uniform3fv(U.uGlowShape, shapeArr);
    gl.uniform3f(U.uBg, bg[0] / 255, bg[1] / 255, bg[2] / 255); gl.uniform1f(U.uWarp, 1); gl.uniform1f(U.uMix, pr.mix);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  var raf = 0, visible = false, hiddenAt = 0;
  function loop() {
    raf = 0; if (!visible) return;
    var t = now();
    if (!reduced && L.mode !== 'drag' && L.mode !== 'spring' && t >= L.nextAuto) { L.nextAuto = Math.max(L.nextAuto + GAP, t + GAP * 0.5); go(idx + STEP, true); }
    draw(t);
    if (L.mode !== 'rest' || !reduced) raf = requestAnimationFrame(loop);   // rAF só enquanto há o que mover
  }
  function kick() { if (!raf && visible) raf = requestAnimationFrame(loop); }
  function setVisible(v) {
    if (v === visible) return;
    var t = now();
    if (!v) hiddenAt = t; else if (hiddenAt) { var dt = t - hiddenAt; L.t0 += dt; L.fadeT0 += dt; L.nextAuto += dt; L.lastT = t; }
    visible = v; if (v) kick();
  }

  /* ---- toque, arrasto, teclado (original) ---- */
  root.addEventListener('pointerdown', function (e) {
    if (e.button > 0) return;
    if (root.setPointerCapture) root.setPointerCapture(e.pointerId);
    L.mode = 'drag'; L.dragX = L.downX = e.clientX; L.dragP = L.P; L.v = 0; L.moved = false; L.lastT = now(); kick();
  });
  root.addEventListener('pointermove', function (e) {
    if (L.mode !== 'drag') return;
    var r = root.getBoundingClientRect(), uc = unitOf(r.width, r.height), t = now();
    var P = L.dragP - (e.clientX - L.dragX) / (uc * 300), dt = Math.max(1 / 240, t - L.lastT);
    L.v = 0.6 * L.v + 0.4 * ((P - L.P) / dt); L.P = P; L.lastT = t;
    if (Math.abs(e.clientX - L.downX) > 5) L.moved = true;
    draw(t);
  });
  function up(e) {
    if (L.mode !== 'drag') return;
    var t = now(); L.nextAuto = t + GAP * 1.6;
    if (!L.moved) {
      L.mode = 'rest';
      var r = root.getBoundingClientRect(), u = (e.clientX - r.left - r.width / 2) / unitOf(r.width, r.height);
      if (u > 168) go(idx + 1); else if (u < -168) go(idx - 1);
      return;
    }
    if (t - L.lastT > 0.08) L.v = 0;
    var target = Math.round(L.P - DRIFT + L.v * 0.16) + DRIFT, from = Math.round(L.dragP - DRIFT);
    L.to = target; L.mode = 'spring'; L.lastT = t;
    var next = idx + (Math.round(target - DRIFT) - from);
    if (next !== idx) { idx = next; announce(); }
    kick();
  }
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  root.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); go(idx + (e.key === 'ArrowRight' ? 1 : -1));
  });

  resize(); announce();
  L.nextAuto = now() + GAP;
  draw(now());
  if ('ResizeObserver' in window) new ResizeObserver(function () { resize(); draw(now()); }).observe(root);
  var inView = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { inView = es[0].isIntersecting; setVisible(inView && document.visibilityState === 'visible'); }, { threshold: 0.05 }).observe(root);
  else { inView = true; setVisible(true); }
  document.addEventListener('visibilitychange', function () { setVisible(inView && document.visibilityState === 'visible'); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { texW = 0; resize(); draw(now()); });   // a Spectral chega depois do primeiro quadro
})();
