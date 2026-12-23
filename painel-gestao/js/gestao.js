{
  const LIM = {
    venda: [2, -2],
    margem: [-0.3, -1.5],
    risco: [5, 10],
    parado: [4, 10],
    falta: [6, 15],
    atraso: [5, 12],
    caixa: [0, -10],
    diasFalta: 3,
    diasParado: 90,
    diasExcesso: 60,
  };
  const DIA = 864e5,
    T = (d) => Date.parse(d),
    iso = (t) => new Date(t).toISOString().slice(0, 10),
    mais = (d, n) => iso(T(d) + n * DIA);
  const fmt = (v, o) => (v || 0).toLocaleString('pt-BR', o),
    n0 = (v) => fmt(v, { maximumFractionDigits: 0 }),
    n1 = (v) => fmt(v, { maximumFractionDigits: 1 }),
    rs = (v) => (v < 0 ? '−' : '') + 'R$\u00a0' + n0(Math.abs(v)),
    pct = (v) => n1(v * 100) + '%',
    sg = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + n1(Math.abs(v));
  const rc = (v) => {
    const a = Math.abs(v),
      s = v < 0 ? '−' : '';
    return (
      s +
      'R$\u00a0' +
      (a >= 1e6
        ? fmt(a / 1e6, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '\u00a0mi'
        : a >= 1e3
          ? n0(a / 1e3) + '\u00a0mil'
          : n0(a))
    );
  };
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
    mBR = (m) => MES[+m.slice(5, 7) - 1] + '/' + m.slice(2, 4),
    plural = (n, a, b) => n0(n) + ' ' + (n == 1 ? a : b),
    soma = (a, f) => a.reduce((x, r) => x + f(r), 0),
    es2 = (s) => esc(s).replace(/"/g, '&quot;');
  const AREAS = [
    ['exec', 'Painel executivo', [['exec', '']]],
    [
      'vendas',
      'Comercial',
      [
        ['ven', 'Desempenho de vendas'],
        ['res', 'Resumo'],
        ['ana', 'Análise e cruzamentos'],
        ['frn', 'Relatório fornecedor'],
      ],
    ],
    ['prods', 'Mix de produtos', [['prod', '']]],
    [
      'clis',
      'Clientes',
      [
        ['cli', 'Gestão da carteira'],
        ['pos', 'Positivação'],
      ],
    ],
    [
      'equipe',
      'Força de vendas',
      [
        ['eqp', 'Desempenho e metas'],
        ['com', 'Comissão RCA'],
      ],
    ],
    ['estq', 'Estoque', [['est', '']]],
    [
      'fina',
      'Financeiro',
      [
        ['cxa', 'Fluxo de caixa'],
        ['rec', 'Contas a receber'],
        ['pag', 'Contas a pagar'],
      ],
    ],
    ['notas', 'Notas fiscais', [['nf', '']]],
  ];
  const ANTIGAS = ['res', 'ana', 'est', 'rec', 'pag', 'frn', 'pos', 'com', 'nf'],
    CMP = [...TOD, 'pe', 'co', 'es'];
  Object.assign(TABF, { exec: CMP, ven: CMP, prod: CMP, cli: CMP, eqp: CMP, cxa: ['fi', 've', 'cl'] });
  for (const t of ANTIGAS)
    if (t == 'nf') TABF.nf = ['pe', 'di', 'df', 'fi', 've', 'cl'];
    else if (TABF[t].includes('di')) TABF[t] = ['pe', ...TABF[t]];
  let E,
    cor,
    FIM = '',
    MIN = '',
    FORA = new Set();
  const ec = [],
    tabs = {};

  const mesMenos = (d, n) => {
      const [y, m, g] = d.split('-').map(Number),
        x = new Date(Date.UTC(y, m - 1 - n, 1)),
        u = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
      return iso(Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), Math.min(g, u)));
    },
    fimMes = (m) => iso(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0));
  function preset() {
    const p = $('#pe').value,
      f = FIM;
    let a,
      b = f;
    if (p == 'mes') a = f.slice(0, 8) + '01';
    else if (p == 'mant') {
      b = mais(f.slice(0, 8) + '01', -1);
      a = b.slice(0, 8) + '01';
    } else if (p == 'ano') a = f.slice(0, 5) + '01-01';
    else if (p == '12') {
      b = mais(f.slice(0, 8) + '01', -1);
      a = mesMenos(b.slice(0, 8) + '01', 11);
    } else if (p == 'x') return;
    else a = mais(f, 1 - p);
    $('#di').value = a;
    $('#df').value = b;
  }
  function periodo() {
    const a = $('#di').value || FIM,
      b = $('#df').value || FIM;
    let c, d;
    if ($('#co').value == 'ano') {
      c = mesMenos(a, 12);
      d = mesMenos(b, 12);
    } else if (a.slice(8) == '01' && a.slice(0, 7) == b.slice(0, 7)) {
      c = mesMenos(a, 1);
      d = b == fimMes(b) ? fimMes(c) : mesMenos(b, 1);
    } else {
      d = mais(a, -1);
      c = mais(d, -(T(b) - T(a)) / DIA);
    }
    return { a, b, c, d };
  }

  function calculaEscopo() {
    const v = {},
      nt = {};
    let t = 0;
    for (const r of D.m)
      if (r.op == 'S') {
        v[r.de] = (v[r.de] || 0) + r.venda;
        (nt[r.de] ??= new Set()).add(r.nt);
        t += r.venda;
      }
    FORA = new Set(
      [...new Set([...Object.keys(D.dp), ...D.e.map((r) => D.pr[r.p]?.cod_departamento || '')])].filter(
        (k) => /imobiliz/i.test(D.dp[k] || '') || (v[k] || 0) < t * 0.001 || nt[k].size < 5,
      ),
    );
  }
  const fora = (de) => $('#es').value == 'c' && !$('#de').value && FORA.has(de || ''),
    foraMov = (r) => r.op != 'IND' && r.p && fora(r.de);

  const vz = () => ({ venda: 0, dev: 0, est: 0, cu: 0, kg: 0, q: 0, ind: 0, nt: new Set(), cl: new Set() }),
    fecha = (a) => {
      a.liq = a.venda - a.dev;
      a.lucro = a.liq - a.cu;
      a.mg = a.liq ? a.lucro / a.liq : 0;
      a.ticket = a.nt.size ? a.venda / a.nt.size : 0;
      a.pdev = a.venda ? (a.dev - a.est) / a.venda : 0;
      return a;
    };
  function agr(rows, k) {
    const m = new Map();
    for (const r of rows) {
      const c = k(r);
      let a = m.get(c);
      if (!a) m.set(c, (a = Object.assign(vz(), { k: c })));
      a.venda += r.venda;
      a.dev += r.dev;
      a.est += r.est;
      a.cu += r.cu - r.cud;
      a.kg += r.kgv - r.kgd;
      a.ind += r.ind;
      if (r.op == 'S') {
        a.q += r.q;
        a.nt.add(r.f + r.nt);
        a.cl.add(r.c);
      } else if (r.op == 'ED') a.q -= Math.abs(r.q);
    }
    for (const a of m.values()) fecha(a);
    return m;
  }
  const tot = (rows) => agr(rows, () => 0).get(0) || fecha(vz()),
    varp = (a, b) => (b ? (a / b - 1) * 100 : 0);
  const nome = {
    de: (k) => D.dp[k] || (k ? 'Depto ' + k : 'Sem departamento'),
    v: (k) => D.ve[k]?.vendedor || (k ? 'RCA ' + k : 'Sem vendedor'),
    c: (k) => (D.cl[k] ? D.cl[k].fantasia || D.cl[k].cliente : 'Cliente ' + k),
    p: (k) => D.pr[k]?.produto || 'Produto ' + k,
    fo: (k) => D.fn[k] || k,
    reg: (k) => k || 'Sem cidade',
  };
  const curto = (s) => {
    const p = String(s).trim().split(/\s+/);
    return p.slice(0, /^(d[aeo]s?|e)$/i.test(p[1] || '') ? 3 : 2).join(' ');
  };

  function carteira() {
    const m = new Map(),
      p = pred('0', '9', 1);
    for (const r of D.m)
      if (r.op == 'S' && p(r)) {
        let a = m.get(r.c);
        if (!a) m.set(r.c, (a = { c: r.c, ds: new Map() }));
        a.ds.set(r.d, (a.ds.get(r.d) || 0) + r.vl);
      }
    return [...m.values()].map((a) => {
      const ds = [...a.ds.keys()].sort(),
        n = ds.length,
        u = ds[n - 1],
        gap = (T(FIM) - T(u)) / DIA,
        rec = ds.slice(-13),
        it = rec.length > 1 ? (T(u) - T(rec[0])) / DIA / (rec.length - 1) : 0,
        ref = mais(u, -90);
      let vm = 0;
      for (const [d, v] of a.ds) if (d > ref) vm += v;
      return {
        c: a.c,
        v: D.cl[a.c]?.cod_vendedor || '',
        ini: ds[0],
        u,
        gap,
        it,
        vm: vm / 3,
        sit: gap > 180 ? 'Inativo' : n > 3 && gap > Math.max(it * 2, 21) ? 'Em risco' : 'Ativo',
      };
    });
  }
  function estoqueSit() {
    const g = {},
      a = mais(FIM, -60);
    for (const r of D.m) if ((r.op == 'S' || r.op == 'SP' || r.op == 'SB') && r.d > a) g[r.f + '|' + r.p] = (g[r.f + '|' + r.p] || 0) + r.q;
    const fi = $('#fi').value,
      de = $('#de').value,
      fo = $('#fo').value,
      ps = ms(D.pr, 'produto', $('#pr').value);
    return D.e
      .filter((r) => {
        const p = D.pr[r.p] || {};
        return (
          !fora(p.cod_departamento) &&
          (!fi || r.f == fi) &&
          (!de || p.cod_departamento == de) &&
          (!fo || p.cod_fornecedor == fo) &&
          (!ps || ps.has(r.p))
        );
      })
      .map((r) => {
        const gd = (g[r.f + '|' + r.p] || 0) / 60,
          q = Math.max(0, r.qd),
          cob = gd ? q / gd : Infinity,
          par = r.vl > 0 && (!r.ds || (T(FIM) - T(r.ds)) / DIA > LIM.diasParado);
        return {
          ...r,
          gd,
          cob,
          sit: par
            ? 'Sem giro'
            : gd && cob < LIM.diasFalta
              ? 'Ruptura iminente'
              : cob > LIM.diasExcesso && r.vl > 0
                ? 'Excesso'
                : 'Adequado',
        };
      })
      .filter((r) => r.vl > 0 || r.gd);
  }
  function financas() {
    const fi = $('#fi').value,
      ve = $('#ve').value,
      cs = ms(D.cl, 'cliente', $('#cl').value),
      ra = D.r.filter((r) => !r.dp && (!fi || r.f == fi) && (!ve || r.v == ve) && (!cs || cs.has(r.c))),
      pa = D.pg.filter((r) => !r.dp),
      H = D.hoje || FIM,
      h = T(H),
      w = Array.from({ length: 8 }, (_, i) => ({ i: iso(h + (i * 7 + (H == FIM ? 1 : 0)) * DIA), e: 0, s: 0 })),
      sem = (r) => Math.floor((T(r.dv) - T(w[0].i)) / DIA / 7);
    for (const [l, k] of [
      [ra, 'e'],
      [pa, 's'],
    ])
      for (const r of l) {
        const i = sem(r);
        if (i >= 0 && i < 8) w[i][k] += r.vl;
      }
    let ac = 0;
    w.forEach((x) => (x.ac = ac += x.e - x.s));
    const ate = mais(w[0].i, 30),
      pz = (r) => r.dv >= w[0].i && r.dv < ate,
      venc = ra.filter((r) => r.at > 0),
      tr = soma(ra, (r) => r.vl),
      tv = soma(venc, (r) => r.vl),
      pv = pa.filter((r) => r.at > 0);
    return {
      H,
      ra,
      pa,
      w,
      e30: soma(ra.filter(pz), (r) => r.vl),
      s30: soma(pa.filter(pz), (r) => r.vl),
      venc,
      tr,
      tv,
      pv: tr ? tv / tr : 0,
      tp: soma(pa, (r) => r.vl),
      pvenc: soma(pv, (r) => r.vl),
    };
  }
  const temPct = (a) => a.cfg && (pv(a.cfg.p) > 0 || a.cfg.x),
    comissoes = () => {
      com();
      return CB.rows;
    };
  const metaV = (v) => pn(lsG('meta:venda:' + v, {}).v),
    metaPer = (v, P) => {
      const m = metaV(v);
      if (!m) return 0;
      let s = 0;
      for (let x = P.a.slice(0, 7); x <= P.b.slice(0, 7); x = mesMenos(x + '-01', -1).slice(0, 7)) {
        const u = +fimMes(x).slice(8),
          i = x == P.a.slice(0, 7) ? +P.a.slice(8) : 1,
          z = x == P.b.slice(0, 7) ? +P.b.slice(8) : u;
        s += (m * (z - i + 1)) / u;
      }
      return s;
    };
  function metasPos() {
    const o = [],
      cf = cfgKeys();
    if ((T($('#df').value) - T($('#di').value)) / DIA > 31) return o;
    for (const k in cf) {
      const m = k.match(/^meta:(produto|departamento|fornecedor):(.+)$/);
      if (!m) continue;
      let g;
      try {
        g = JSON.parse(cf[k]);
      } catch {
        continue;
      }
      const mc = pn(g.c),
        mk = pn(g.k);
      if (!mc && !mk) continue;
      const ch = { produto: 'p', departamento: 'de', fornecedor: 'fo' }[m[1]],
        kg = new Map(),
        p = pred($('#di').value, $('#df').value, 1);
      for (const r of D.m)
        if (r[ch] == m[2] && (r.op == 'S' || r.op == 'SB' || r.op == 'ED') && p(r))
          kg.set(r.c, (kg.get(r.c) || 0) + (r.op == 'ED' ? -Math.abs(r.kg) : r.kg));
      const ps = [...kg.values()].filter((v) => v > 1e-9),
        n = nome[ch](m[2]);
      if (mc)
        o.push({
          n: `${n}: clientes`,
          at: (g.b == 't' ? ps.length : ps.filter((v) => v > 1 + 1e-9).length) / mc,
          t: `${n0(g.b == 't' ? ps.length : ps.filter((v) => v > 1 + 1e-9).length)} de ${n0(mc)}`,
        });
      if (mk) o.push({ n: `${n}: kg`, at: ps.reduce((a, b) => a + b, 0) / mk, t: `${n0(ps.reduce((a, b) => a + b, 0))} de ${n0(mk)}` });
    }
    return o;
  }

  const IC = { ok: '<path d="M2 7.5 5.5 11 12 3.5"/>', at: '<path d="M7 2v6M7 11v.6"/>', ru: '<path d="M3 3l8 8M11 3l-8 8"/>' },
    NST = { ok: 'Adequado', at: 'Atenção', ru: 'Crítico' },
    sinal = (s, t) =>
      `<span class="st ${s}"><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">${IC[s]}</svg>${t || NST[s]}</span>`,
    nivel = (v, [a, b], menor) => (menor ? (v <= a ? 'ok' : v <= b ? 'at' : 'ru') : v >= a ? 'ok' : v >= b ? 'at' : 'ru');
  const mini = (vs, neg) => {
    if (!vs.length) return '';
    const M = Math.max(...vs.map(Math.abs), 1),
      w = 200 / vs.length,
      tn = vs.some((v) => v < 0),
      z = tn ? 23 : 46,
      h = tn ? 22 : 44;
    return `<svg viewBox="0 0 200 46" preserveAspectRatio="none" aria-hidden="true">${vs
      .map((v, i) => {
        const a = Math.max(1.5, (Math.abs(v) / M) * h);
        return `<rect x="${(i * w + w * 0.08).toFixed(1)}" width="${(w * 0.84).toFixed(1)}" y="${(v < 0 ? z : z - a).toFixed(1)}" height="${a.toFixed(1)}" rx="1.5" fill="var(${v < 0 ? '--s2' : i == vs.length - 1 || neg ? '--s1' : '--cz'})"/>`;
      })
      .join('')}</svg>`;
  };
  const kpi = (l, v, d, sub) =>
    `<div class="bx kk"><span>${l}</span><b>${v}</b>${d == null ? `<span>${sub || ''}</span>` : !E.temB ? '<span>sem base comparativa</span>' : `<span class="dl ${Math.abs(d) < 0.05 ? '' : d > 0 ? 'ok' : 'ru'}">${d > 0 ? '▲' : d < 0 ? '▼' : ''} ${sg(d)}%</span> <span>${E.txt}</span>`}</div>`;
  const caixa = (id, cls, t, sub) =>
      `<section class="bx ${cls}"><div class="ch"><div><h3>${t}</h3><p>${sub}</p></div><button class="lk" data-tab="${id}" aria-pressed="false">Ver tabela</button></div><div class="v" id="${id}" role="img" aria-label="${es2(t)}"></div><div class="tb" id="${id}-t" hidden></div></section>`,
    secT = (id, cls, t, sub, x = '') =>
      `<section class="bx ${cls}"><div class="ch"><div><h3>${t}</h3><p>${sub}</p></div></div>${x}<div class="w" id="${id}"></div></section>`,
    cab = (t, p) => `<div class="head"><h2>${t}</h2><p>${p}</p></div>`;
  const cores = () => {
    const s = getComputedStyle(document.documentElement);
    cor = Object.fromEntries(['ink', 'mut', 'line', 'card', 's1', 's2', 'cz'].map((k) => [k, s.getPropertyValue('--' + k).trim()]));
  };
  function desenha(id, opt, colunas, linhas, clique) {
    const el = $('#' + id);
    if (!el) return;
    echarts.getInstanceByDom(el)?.dispose();
    const g = echarts.init(el, null, { renderer: 'svg' });
    ec.push(g);
    g.setOption({
      animationDuration: 350,
      textStyle: { fontFamily: 'system-ui, sans-serif', fontSize: 14, color: cor.mut },
      grid: { left: 8, right: 16, top: 36, bottom: 8, containLabel: true },
      ...opt,
      tooltip: {
        backgroundColor: cor.card,
        borderColor: cor.line,
        textStyle: { color: cor.ink, fontSize: 15 },
        confine: true,
        ...opt.tooltip,
      },
    });
    if (clique) g.on('click', clique);
    if (colunas) tabs[id] = [colunas, linhas];
  }
  const cel = () => innerWidth < 620,
    eixoV = (f = rc) => ({
      type: 'value',
      axisLabel: { formatter: f, color: cor.mut, fontSize: 13 },
      splitLine: { lineStyle: { color: cor.line } },
      splitNumber: 4,
    }),
    eixoC = (data, o = {}) => ({
      type: 'category',
      data,
      axisTick: { show: false },
      axisLine: { lineStyle: { color: cor.cz } },
      axisLabel: { color: cor.mut, fontSize: 13, hideOverlap: true, ...o },
    }),
    todos = () => ({ interval: 0, hideOverlap: false, ...(cel() ? { rotate: 38 } : {}) }),
    leg = () => ({ top: 0, left: 0, itemWidth: 14, itemHeight: 10, textStyle: { color: cor.mut, fontSize: 14 } }),
    tip = (f) => ({ trigger: 'axis', valueFormatter: f });
  function barras(id, itens, f = rc, cols, clique, corDe) {
    const it = [...itens].reverse();
    if (!it.length) {
      $('#' + id).innerHTML = '<p class="mut2">Sem dados no período.</p>';
      return;
    }
    desenha(
      id,
      {
        grid: { left: 8, right: 90, top: 4, bottom: 4, containLabel: true },
        tooltip: {
          trigger: 'item',
          formatter: (p) => `<b>${f(p.value)}</b><br>${es2(it[p.dataIndex].n)}${it[p.dataIndex].x ? '<br>' + es2(it[p.dataIndex].x) : ''}`,
        },
        xAxis: {
          type: 'value',
          show: false,
          max: (v) => (v.max > 0 ? v.max : 0),
          min: (v) => (v.min < 0 ? v.min - (Math.max(v.max, 0) - v.min) * (cel() ? 0.5 : 0.3) : 0),
        },
        yAxis: {
          ...eixoC(
            it.map((i) => i.n),
            { width: cel() ? 110 : 190, overflow: 'truncate', hideOverlap: false, interval: 0 },
          ),
          axisLine: { show: false },
        },
        series: [
          {
            type: 'bar',
            barMaxWidth: 22,
            cursor: clique ? 'pointer' : 'default',
            data: it.map((i) => ({
              value: i.v,
              itemStyle: { color: corDe ? corDe(i) : cor.s1, borderRadius: i.v < 0 ? [4, 0, 0, 4] : [0, 4, 4, 0] },
              label: { position: i.v < 0 ? 'left' : 'right' },
            })),
            label: { show: true, formatter: (p) => f(p.value), color: cor.ink, fontSize: 14 },
          },
        ],
      },
      cols || ['Item', 'Valor'],
      itens.map((i) => i.t || [i.n, f(i.v)]),
      clique && ((p) => clique(it[p.dataIndex])),
    );
  }
  const colunas = (id, ks, vs, f = rs, cf, nm2 = 'Valor') =>
    desenha(
      id,
      {
        grid: { left: 8, right: 8, top: 24, bottom: 8, containLabel: true },
        tooltip: tip(f),
        xAxis: eixoC(ks, todos()),
        yAxis: eixoV(f == rs ? rc : f),
        series: [
          {
            name: nm2,
            type: 'bar',
            barMaxWidth: 24,
            data: vs.map((v, i) => ({ value: Math.round(v * 100) / 100, itemStyle: { color: cf ? cf(i) : cor.s1 } })),
            itemStyle: { borderRadius: [4, 4, 0, 0] },
          },
        ],
      },
      ['Faixa', nm2],
      ks.map((k, i) => [k, f(vs[i])]),
    );

  window.graficoAntigo = (id, type, labels, sets) => {
    cores();
    const lab = labels.map((l) => (/^\d{4}-\d\d$/.test(l) ? mBR(l) : /^\d{4}-\d\d-\d\d$/.test(l) ? dBR(l).slice(0, 5) : l));
    desenha(id, {
      grid: { left: 8, right: 16, top: sets.length > 1 ? 36 : 20, bottom: 8, containLabel: true },
      legend: sets.length > 1 ? leg() : undefined,
      tooltip: tip(rs),
      xAxis: eixoC(lab, type == 'bar' ? todos() : {}),
      yAxis: eixoV(),
      series: sets.map((s, i) => ({
        name: s[0],
        type,
        data: s[1].map(Math.round),
        barMaxWidth: 24,
        showSymbol: s[1].length < 3,
        symbolSize: 8,
        lineStyle: { width: 2, color: [cor.s1, cor.s2][i] },
        itemStyle: { color: [cor.s1, cor.s2][i], borderRadius: type == 'bar' ? [4, 4, 0, 0] : 0 },
      })),
    });
  };
  function grafCaixa(id, f) {
    const x = f.w.map((w) => dBR(w.i).slice(0, 5));
    desenha(
      id,
      {
        legend: leg(),
        tooltip: tip(rs),
        xAxis: { ...eixoC(x), axisLine: { onZero: false, lineStyle: { color: cor.cz } } },
        yAxis: eixoV(),
        series: [
          {
            name: 'Entradas',
            type: 'bar',
            stack: 'a',
            barMaxWidth: 24,
            data: f.w.map((w) => Math.round(w.e)),
            itemStyle: { color: cor.s1, borderRadius: [4, 4, 0, 0] },
          },
          {
            name: 'Saídas',
            type: 'bar',
            stack: 'a',
            barMaxWidth: 24,
            data: f.w.map((w) => -Math.round(w.s)),
            itemStyle: { color: cor.s2, borderRadius: [0, 0, 4, 4] },
          },
          {
            name: 'Saldo acumulado',
            type: 'line',
            data: f.w.map((w) => Math.round(w.ac)),
            symbolSize: 8,
            symbol: 'circle',
            lineStyle: { width: 2, color: cor.ink },
            itemStyle: { color: cor.ink, borderColor: cor.card, borderWidth: 2 },
          },
        ],
      },
      ['Semana de', 'Entradas', 'Saídas', 'Saldo acumulado'],
      f.w.map((w, i) => [x[i], rs(w.e), rs(w.s), rs(w.ac)]),
    );
  }
  const poe = (id, v) => {
    const e = $('#' + id);
    e.value = e.value == v ? '' : v;
    render();
  };

  function serie(P, cur, cmp) {
    const n = (T(P.b) - T(P.a)) / DIA + 1,
      g = n > 100 ? 'm' : n > 35 ? 's' : 'd',
      bal = (a, b) => {
        const r = [];
        if (g == 'm') for (let m = a.slice(0, 7); m <= b.slice(0, 7); m = mesMenos(m + '-01', -1).slice(0, 7)) r.push(m);
        else for (let d = a; d <= b; d = mais(d, g == 's' ? 7 : 1)) r.push(d);
        return r;
      },
      k = (a) => (r) => (g == 'm' ? r.m : g == 's' ? mais(a, Math.floor((T(r.d) - T(a)) / DIA / 7) * 7) : r.d),
      x = bal(P.a, P.b),
      y = bal(P.c, P.d),
      A = agr(cur, k(P.a)),
      B = agr(cmp, k(P.c));
    return {
      g,
      x,
      rot: x.map((m) => (g == 'm' ? mBR(m) : dBR(m).slice(0, 5))),
      at: x.map((m) => A.get(m) || fecha(vz())),
      an: x.map((_, i) => B.get(y[i]) || fecha(vz())),
    };
  }
  function grafTempo(id, S) {
    const ac = S.g == 'd',
      acum = (l) => {
        let t = 0;
        return l.map((v) => Math.round((t += v)));
      },
      r0 = S.at.map((a) => a.liq),
      q0 = S.an.map((a) => a.liq),
      r = ac ? acum(r0) : r0.map(Math.round),
      q = ac ? acum(q0) : q0.map(Math.round),
      B = E.temB,
      L = ac ? 'Receita acumulada' : 'Receita líquida';
    desenha(
      id,
      {
        legend: leg(),
        tooltip: tip(rs),
        xAxis: { ...eixoC(S.rot), boundaryGap: !ac },
        yAxis: eixoV(),
        series: [
          {
            name: L,
            type: ac ? 'line' : 'bar',
            barMaxWidth: 24,
            data: r,
            showSymbol: r.length < 2,
            symbolSize: 8,
            lineStyle: { width: 2.5, color: cor.s1 },
            areaStyle: ac ? { color: cor.s1, opacity: 0.1 } : undefined,
            itemStyle: { color: cor.s1, borderRadius: ac ? 0 : [4, 4, 0, 0] },
          },
          ...(B
            ? [
                {
                  name: E.nomeCmp,
                  type: 'line',
                  data: q,
                  symbolSize: 8,
                  showSymbol: q.length < 2,
                  lineStyle: { width: 2, color: cor.s2 },
                  itemStyle: { color: cor.s2 },
                },
              ]
            : []),
        ],
      },
      ['Período', L, ...(B ? [E.nomeCmp] : [])],
      S.rot.map((l, i) => [l, rs(r[i]), ...(B ? [rs(q[i])] : [])]),
    );
  }
  const faixas = (es) =>
    [
      ['Até 5 dias', 0, 5],
      ['5 a 15', 5, 15],
      ['15 a 30', 15, 30],
      ['30 a 60', 30, 60],
      ['Mais de 60', 60, Infinity],
      ['Sem giro', Infinity, 0],
    ].map(([n, a, b]) => [
      n,
      soma(
        es.filter((r) => (a == Infinity ? r.cob == Infinity : r.cob >= a && r.cob < b)),
        (x) => x.vl,
      ),
    ]);
  const aging = (ra) =>
    AG.map(([n, a, b]) => [
      n,
      soma(
        ra.filter((r) => r.at >= a && r.at < b),
        (x) => x.vl,
      ),
    ]);
  function porMes() {
    const pri = new Map(),
      m = new Map(),
      p = pred('0', '9');
    for (const r of D.m)
      if (r.op == 'S' && p(r)) {
        if (!(pri.get(r.c) <= r.m)) pri.set(r.c, r.m);
        (m.get(r.m) || m.set(r.m, new Set()).get(r.m)).add(r.c);
      }
    const pm = [...m.keys()].sort()[0];
    return [...m.keys()]
      .sort()
      .slice(-12)
      .map((k) => [k, m.get(k).size, k == pm ? 0 : [...m.get(k)].filter((c) => pri.get(c) == k).length]);
  }

  const V = {
    exec() {
      const { P, cur, cmp, a, b, temB } = E,
        S = serie(P, cur, cmp),
        cs = carteira(),
        es = estoqueSit(),
        fi = financas(),
        co = comissoes().filter((r) => r.venda || r.vb),
        cp = co.filter(temPct),
        g = varp(a.liq, b.liq),
        dm = (a.mg - b.mg) * 100;
      const at = cs.filter((c) => c.sit != 'Inativo'),
        ri = at.filter((c) => c.sit == 'Em risco'),
        pr = at.length ? (ri.length / at.length) * 100 : 0,
        te = soma(es, (r) => r.vl),
        pa = es.filter((r) => r.sit == 'Sem giro'),
        fa = es.filter((r) => r.sit == 'Ruptura iminente'),
        vp = soma(pa, (r) => r.vl),
        pp = te ? (vp / te) * 100 : 0,
        pf = es.length ? (fa.length / es.length) * 100 : 0,
        sal = fi.e30 - fi.s30,
        ps = fi.s30 ? (sal / fi.s30) * 100 : 0,
        or = ['ok', 'at', 'ru'],
        pior = (x, y) => or[Math.max(or.indexOf(x), or.indexOf(y))],
        gd = soma(es, (r) => (r.qd > 0 && r.gd ? (r.gd * r.vl) / r.qd : 0)),
        ult = S.g == 'd' ? S.at.filter((x) => x.liq) : S.at;
      const dl = (d, bom = 1, un = '%') =>
          !temB || d == null
            ? '<span class="mut2">Sem base comparativa</span>'
            : `<span class="dl ${Math.abs(d) < 0.05 ? '' : d * bom > 0 ? 'ok' : 'ru'}">${d > 0 ? '▲' : d < 0 ? '▼' : ''} ${sg(d)}${un}</span> <span class="mut2">vs. ${E.curto}</span>`,
        tx = (t) => `<span class="mut2">${t}</span>`;
      const K8 = [
        ['ven', 'Receita líquida', rc(a.liq), dl(g), temB ? nivel(g, LIM.venda) : '', ult.map((x) => x.liq)],
        [
          'prod',
          'Lucro bruto',
          rc(a.lucro),
          dl(b.lucro > 0 ? varp(a.lucro, b.lucro) : null),
          temB && b.lucro > 0 ? nivel(varp(a.lucro, b.lucro), LIM.venda) : '',
          ult.map((x) => x.lucro),
        ],
        ['prod', 'Margem bruta', pct(a.mg), dl(dm, 1, ' p.p.'), temB ? nivel(dm, LIM.margem) : '', ult.map((x) => Math.max(0, x.mg * 100))],
        ['ven', 'Ticket médio por nota', rs(a.ticket), dl(varp(a.ticket, b.ticket)), '', ult.map((x) => x.ticket)],
        ['cli', 'Clientes positivados', n0(a.cl.size), dl(varp(a.cl.size, b.cl.size)), nivel(pr, LIM.risco, 1), porMes().map((x) => x[1])],
        [
          'est',
          'Cobertura de estoque',
          gd ? n0(te / gd) + ' dias' : '—',
          tx(`${rc(te)} em estoque comercial`),
          pior(nivel(pp, LIM.parado, 1), nivel(pf, LIM.falta, 1)),
          null,
        ],
        ['rec', 'Inadimplência', pct(fi.pv), tx(`${rc(fi.tv)} vencidos de ${rc(fi.tr)}`), nivel(fi.pv * 100, LIM.atraso, 1), null],
        ['cxa', 'Fluxo projetado, 30 dias', rc(sal), tx(`${rc(fi.e30)} a receber, ${rc(fi.s30)} a pagar`), nivel(ps, LIM.caixa), null],
      ];
      const cv = soma(cp, (r) => r.cv),
        pc3 = (v) => (a.liq ? (v / a.liq) * 100 : 0),
        cu = pc3(a.cu),
        cc = pc3(cv),
        re = 100 - cu - cc,
        A1 = agr(cur, (r) => r.de),
        B1 = agr(cmp, (r) => r.de),
        qm = temB
          ? [...A1.values()]
              .filter((x) => B1.has(x.k))
              .map((x) => ({ k: x.k, d: (x.mg - B1.get(x.k).mg) * 100, p: x.liq }))
              .filter((x) => x.d < -0.5 && x.p > a.liq * 0.03)
              .sort((x, y) => x.d * x.p - y.d * y.p)[0]
          : 0;
      const dv = Object.values(
          fi.venc.reduce((m, r) => {
            const o = (m[r.c] ??= { c: r.c, vl: 0, at: 0 });
            o.vl += r.vl;
            o.at = Math.max(o.at, r.at);
            return m;
          }, {}),
        ).sort((x, y) => y.vl - x.vl),
        mr = [...ri].sort((x, y) => y.vm - x.vm)[0],
        td = cp.filter((r) => r.td > 0.005).sort((x, y) => y.td - x.td),
        mv = co.map((r) => ({ v: r.v, liq: agrV.get(r.v)?.liq || 0, meta: metaPer(r.v, P) })),
        cm = mv.filter((x) => x.meta),
        abx = cm.filter((x) => x.liq < x.meta * 0.9).sort((x, y) => x.liq / x.meta - y.liq / y.meta),
        na = (s) => (s == 'ok' ? 'at' : s),
        dq = D.m
          .filter(
            (r) =>
              r.op == 'S' &&
              ((r.d >= P.a && r.d <= P.b) || (temB && r.d >= P.c && r.d <= P.d)) &&
              r.cu > r.venda * 3 &&
              r.cu - r.venda > 5000,
          )
          .sort((x, y) => y.cu - y.venda - (x.cu - x.venda));
      const O = [
        dq.length && [
          'at',
          'Qualidade de dados',
          `NF ${dq[0].nt}, ${nome.p(dq[0].p)}: custo de ${rc(dq[0].cu)} para venda de ${rc(dq[0].venda)}. Validar o cadastro de custo, pois distorce a margem no Resumo.`,
          dq[0].cu - dq[0].venda,
          'nf',
        ],
        fi.tv > 0 && [
          na(nivel(fi.pv * 100, LIM.atraso, 1)),
          'Crédito',
          `${plural(dv.length, 'cliente', 'clientes')} com títulos vencidos. Maior exposição: ${nome.c(dv[0].c)}, ${n0(dv[0].at)} dias.`,
          fi.tv,
          'rec',
        ],
        qm && ['at', 'Margem', `${nome.de(qm.k)}: margem bruta recuou ${n1(-qm.d)} p.p. vs. ${E.curto}.`, (-qm.d / 100) * qm.p, 'prod'],
        fa.length && [
          na(nivel(pf, LIM.falta, 1)),
          'Abastecimento',
          `${plural(fa.length, 'SKU', 'SKUs')} com cobertura inferior a ${LIM.diasFalta} dias. Maior giro: ${nome.p([...fa].sort((x, y) => y.gd * y.vl - x.gd * x.vl)[0].p)}.`,
          null,
          'est',
        ],
        vp > 0 && [
          na(nivel(pp, LIM.parado, 1)),
          'Capital de giro',
          `${plural(pa.length, 'SKU', 'SKUs')} sem giro há mais de ${LIM.diasParado} dias (${n1(pp)}% do estoque comercial).`,
          vp,
          'est',
        ],
        ri.length && [
          na(nivel(pr, LIM.risco, 1)),
          'Carteira',
          `${plural(ri.length, 'cliente', 'clientes')} em risco de churn. Principal: ${nome.c(mr.c)}, ${n0(mr.gap)} dias sem compra. Impacto em receita mensal.`,
          soma(ri, (c) => c.vm),
          'cli',
        ],
        td.length && [
          'at',
          'Trocas',
          `${plural(td.length, 'RCA', 'RCAs')} acima do limite de troca. Maior excedente: ${curto(nome.v(td[0].v))}.`,
          soma(td, (r) => r.td),
          'com',
        ],
        abx.length && [
          'at',
          'Metas',
          `${plural(abx.length, 'RCA', 'RCAs')} abaixo de 90% da meta. Menor atingimento: ${curto(nome.v(abx[0].v))}, ${n1((abx[0].liq / abx[0].meta) * 100)}%.`,
          soma(abx, (x) => x.meta - x.liq),
          'eqp',
        ],
        fi.pvenc > 0 && [
          'at',
          'Contas a pagar',
          `Obrigações vencidas em aberto no ERP. Não compõem o fluxo projetado; validar baixas pendentes.`,
          fi.pvenc,
          'pag',
        ],
      ]
        .filter(Boolean)
        .sort((x, y) => (y[0] == 'ru') - (x[0] == 'ru') || (y[3] || 0) - (x[3] || 0));
      const met = [
          ...metasPos().map((m) => ({ n: m.n, at: m.at, t: m.t })),
          ...cm
            .sort((x, y) => y.liq / y.meta - x.liq / x.meta)
            .map((x) => ({ n: curto(nome.v(x.v)), at: x.liq / x.meta, t: `${rc(x.liq)} de ${rc(x.meta)}` })),
        ],
        rk = mv
          .filter((x) => x.liq > 0)
          .sort((x, y) => y.liq - x.liq)
          .slice(0, 9),
        ex = [...FORA].filter((k) => fora(k)).map((k) => D.dp[k] || 'sem departamento');
      $('#novo').innerHTML =
        cab(
          'Painel executivo',
          `${dBR(P.a)} a ${dBR(P.b)}${temB ? `, comparado a ${dBR(P.c)} a ${dBR(P.d)}` : ''}. Posição financeira de ${dBR(fi.H)}.`,
        ) +
        `<div class="gr">${K8.map((k) => `<button class="q kp8" data-ir="${k[0]}"><span class="r"><span class="lb">${k[1]}</span>${k[4] ? sinal(k[4]) : ''}</span><span class="n">${k[2]}</span><span>${k[3]}</span>${k[5] ? mini(k[5]) : ''}</button>`).join('')}
    ${caixa('o-t', 'c8', 'Evolução da receita líquida', S.g == 'd' ? 'Acumulado no período.' : S.g == 's' ? 'Por semana.' : 'Por mês.')}
    <section class="bx c4"><div class="ch"><div><h3>Composição da receita líquida</h3><p>Em % da receita.</p></div></div><div class="cem">${[
      [cu, 'var(--s1)'],
      [cc, 'var(--s2)'],
      [re, '#008a17'],
    ]
      .map(([v, c]) => `<i style="flex:${Math.max(v, 0.5)};background:${c}">${v > 12 ? n1(v) + '%' : ''}</i>`)
      .join(
        '',
      )}</div><ul class="leg"><li><i style="background:var(--s1)"></i><span>CMV</span><b>${n1(cu)}%</b></li><li><i style="background:var(--s2)"></i><span>Comissão de vendas</span><b>${n1(cc)}%</b></li><li><i style="background:#008a17"></i><span>Margem após comissão</span><b>${n1(re)}%</b></li></ul><dl class="res"><div><dt>Receita bruta</dt><dd>${rc(a.venda)}</dd></div><div><dt>Estornos</dt><dd>${rc(-a.est)}</dd></div><div><dt>Devoluções</dt><dd>${rc(a.est - a.dev)}</dd></div><div><dt>Receita líquida</dt><dd><b>${rc(a.liq)}</b></dd></div><div><dt>CMV</dt><dd>${rc(-a.cu)}</dd></div><div><dt>Lucro bruto</dt><dd><b>${rc(a.lucro)}</b></dd></div><div><dt>Comissão de vendas</dt><dd>${rc(-cv)}</dd></div><div><dt>Margem após comissão</dt><dd><b>${rc(a.lucro - cv)}</b></dd></div></dl></section>
    <section class="bx"><div class="ch"><div><h3>Pontos de atenção</h3><p>Exceções ordenadas por criticidade e impacto financeiro.</p></div></div><div class="tb"><table class="ocr"><thead><tr><th>Área</th><th>Ocorrência</th><th>Impacto</th><th>Criticidade</th><th></th></tr></thead><tbody>${O.map((x) => `<tr><td><b>${x[1]}</b></td><td>${es2(x[2])}</td><td class="r">${x[3] == null ? '—' : rc(x[3])}</td><td>${sinal(x[0])}</td><td><button class="lk" data-ir="${x[4]}">Analisar</button></td></tr>`).join('') || '<tr><td colspan="5">Nenhuma exceção no período.</td></tr>'}</tbody></table></div></section>
    ${caixa('o-d', 'c6', 'Receita por departamento', 'Participação e resultado no período.')}${temB ? caixa('o-v', 'c6', 'Variação de receita por departamento', `Contribuição para o resultado vs. ${E.curto}.`) : caixa('o-v', 'c6', 'Margem bruta por departamento', 'Em % da receita líquida.')}
    <section class="bx c4"><div class="ch"><div><h3>${met.length ? 'Atingimento de metas' : 'Receita por RCA'}</h3><p>${met.length ? 'Meta mensal proporcional aos dias. Positivação aparece em períodos de até um mês.' : 'Metas não cadastradas para o período.'}</p></div></div><ul class="mt">${
      met.length
        ? met
            .slice(0, 10)
            .map(
              (m) =>
                `<li title="${es2(m.t)}"><span>${es2(m.n)}</span><i><u style="width:${Math.min(100, Math.max(0, m.at * 100)).toFixed(1)}%;${m.at < 1 ? 'background:var(--cz)' : ''}"></u></i><b>${n1(m.at * 100)}%</b></li>`,
            )
            .join('')
        : rk
            .map(
              (x) =>
                `<li><span>${es2(curto(nome.v(x.v)))}</span><i><u style="width:${((x.liq / rk[0].liq) * 100).toFixed(1)}%"></u></i><b>${rc(x.liq)}</b></li>`,
            )
            .join('')
    }</ul></section>${caixa('o-a', 'c4', 'Aging da carteira a receber', 'Saldo em aberto por faixa de atraso, em dias.')}${caixa('o-c', 'c4', 'Fluxo de caixa projetado', 'Entradas e saídas a vencer, por semana.')}</div>
    <details class="aj"><summary>Dicionário de indicadores e critérios</summary><dl><div><dt>Receita líquida</dt><dd>Faturamento bruto menos estornos e devoluções de clientes.</dd></div><div><dt>Lucro bruto e margem bruta</dt><dd>Receita líquida menos o custo da mercadoria vendida (CMV). Não inclui despesas operacionais nem tributos.</dd></div><div><dt>Clientes em risco de churn</dt><dd>Sem compra há mais que o dobro do intervalo médio do cliente, com mínimo de 21 dias.</dd></div><div><dt>Cobertura de estoque</dt><dd>Dias de operação que o estoque suporta, pelo giro dos últimos 60 dias. Crítica abaixo de ${LIM.diasFalta} dias.</dd></div><div><dt>Inadimplência</dt><dd>Títulos vencidos sobre o total em aberto. Atenção acima de ${LIM.atraso[0]}%, crítico acima de ${LIM.atraso[1]}%.</dd></div><div><dt>Fluxo projetado</dt><dd>Títulos a receber e a pagar que vencem nos próximos 30 dias. Não inclui saldo bancário, valores vencidos nem vendas futuras.</dd></div><div><dt>Comissão de vendas</dt><dd>Mesmo cálculo da tela Comissão RCA. ${cp.length} de ${co.length} RCAs com percentual cadastrado.</dd></div><div><dt>Escopo comercial</dt><dd>${ex.length ? 'Desconsidera ' + es2(ex.join(', ').toLowerCase()) + '. Selecione "Todos os departamentos" para incluir.' : 'Todos os departamentos incluídos.'}</dd></div></dl></details>`;
      grafTempo('o-t', S);
      const dd = [...A1.values()]
        .filter((x) => x.k && x.liq > 0)
        .sort((x, y) => y.liq - x.liq)
        .slice(0, 10);
      barras(
        'o-d',
        dd.map((x) => ({
          k: x.k,
          n: nome.de(x.k),
          v: x.liq,
          x: `${pct(x.liq / a.liq)} da receita, margem ${pct(x.mg)}`,
          t: [nome.de(x.k), rs(x.liq), pct(x.liq / a.liq), pct(x.mg)],
        })),
        rc,
        ['Departamento', 'Receita líquida', 'Participação', 'Margem bruta'],
        (i) => poe('de', i.k),
      );
      if (temB) {
        const l = [...new Set([...A1.keys(), ...B1.keys()])]
          .filter(Boolean)
          .map((k) => ({ k, n: nome.de(k), v: (A1.get(k)?.liq || 0) - (B1.get(k)?.liq || 0) }))
          .sort((x, y) => y.v - x.v);
        barras(
          'o-v',
          l.length > 10 ? [...l.slice(0, 5), ...l.slice(-5)] : l,
          rc,
          ['Departamento', 'Variação'],
          (i) => poe('de', i.k),
          (i) => (i.v < 0 ? cor.s2 : cor.s1),
        );
      } else
        barras(
          'o-v',
          [...dd].sort((x, y) => y.mg - x.mg).map((x) => ({ k: x.k, n: nome.de(x.k), v: x.mg * 100 })),
          (v) => n1(v) + '%',
          ['Departamento', 'Margem bruta'],
        );
      const ag = aging(fi.ra);
      colunas(
        'o-a',
        ag.map((x) => x[0]),
        ag.map((x) => x[1]),
        rs,
        (i) => (i ? cor.s2 : cor.s1),
        'Saldo',
      );
      grafCaixa('o-c', fi);
    },
    ven() {
      const { P, cur, cmp, a, b, temB } = E,
        S = serie(P, cur, cmp),
        A = agr(cur, (r) => r.de),
        B = agr(cmp, (r) => r.de),
        reg = (r) => D.cl[r.c]?.cidade || '';
      $('#novo').innerHTML =
        cab('Desempenho de vendas', `${dBR(P.a)} a ${dBR(P.b)}. Selecione uma barra para aplicar o filtro em todas as análises.`) +
        `<div class="gr">${kpi('Receita líquida', rc(a.liq), varp(a.liq, b.liq))}${kpi('Notas emitidas', n0(a.nt.size), varp(a.nt.size, b.nt.size))}${kpi('Ticket médio por nota', rs(a.ticket), varp(a.ticket, b.ticket))}${kpi('Índice de devolução', pct(a.pdev), null, `${rc(a.dev - a.est)}, sem estornos`)}${caixa('v-t', '', 'Evolução da receita líquida', S.g == 'd' ? 'Acumulado no período.' : S.g == 's' ? 'Por semana.' : 'Por mês.')}${temB ? caixa('v-m', 'c6', 'Variação de receita por departamento', `Contribuição para o resultado ${E.txt}.`) : ''}${caixa('v-d', 'c6', 'Receita por departamento', 'Dez maiores.')}${caixa('v-f', 'c6', 'Receita por fornecedor', 'Dez maiores.')}${caixa('v-r', 'c6', 'Receita por cidade', 'Dez maiores.')}${caixa('v-s', temB ? '' : 'c6', 'Receita média por dia da semana', 'Dias com faturamento.')}</div>`;
      grafTempo('v-t', S);
      if (temB) {
        const l = [...new Set([...A.keys(), ...B.keys()])]
          .filter(Boolean)
          .map((k) => ({ k, n: nome.de(k), v: (A.get(k)?.liq || 0) - (B.get(k)?.liq || 0) }))
          .sort((x, y) => y.v - x.v);
        barras(
          'v-m',
          l.length > 10 ? [...l.slice(0, 5), ...l.slice(-5)] : l,
          rc,
          ['Departamento', 'Diferença'],
          (i) => poe('de', i.k),
          (i) => (i.v < 0 ? cor.s2 : cor.s1),
        );
      }
      const top = (id, m, n, c, f) =>
        barras(
          id,
          [...m.values()]
            .filter((x) => x.k && x.liq > 0)
            .sort((x, y) => y.liq - x.liq)
            .slice(0, 10)
            .map((x) => ({ k: x.k, n: n(x.k), v: x.liq, x: pct(x.liq / a.liq) + ' do total' })),
          rc,
          [c, 'Receita líquida'],
          f,
        );
      top('v-d', A, nome.de, 'Departamento', (i) => poe('de', i.k));
      top(
        'v-f',
        agr(cur, (r) => r.fo),
        nome.fo,
        'Fornecedor',
        (i) => poe('fo', i.k),
      );
      top('v-r', agr(cur, reg), nome.reg, 'Cidade');
      const ds = new Map();
      for (const r of cur) if (r.op == 'S') ds.set(r.d, (ds.get(r.d) || 0) + r.vl);
      const w = Array.from({ length: 7 }, () => [0, 0]);
      for (const [d, v] of ds) {
        const i = new Date(d).getUTCDay();
        w[i][0] += v;
        w[i][1]++;
      }
      const ix = [1, 2, 3, 4, 5, 6, 0].filter((i) => w[i][1]),
        DS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
      colunas(
        'v-s',
        ix.map((i) => DS[i]),
        ix.map((i) => w[i][0] / w[i][1]),
        rs,
        null,
        'Média por dia',
      );
    },
    prod() {
      const { cur, cmp, a, b, temB } = E,
        sp = (r) => r.p,
        A = [...agr(cur.filter(sp), sp).values()].filter((x) => x.liq > 0).sort((x, y) => y.liq - x.liq),
        B = agr(cmp.filter(sp), sp),
        es = new Map();
      estoqueSit().forEach((r) => {
        const e = es.get(r.p) || { q: 0, g: 0 };
        e.q += Math.max(0, r.qd);
        e.g += r.gd;
        es.set(r.p, e);
      });
      let ac = 0;
      const t = soma(A, (x) => x.liq);
      A.forEach((x) => {
        x.abc = ac < t * 0.8 ? 'A' : ac < t * 0.95 ? 'B' : 'C';
        ac += x.liq;
        x.ac = ac / t;
        x.an = B.get(x.k)?.liq || 0;
        x.dm = B.has(x.k) ? (x.mg - B.get(x.k).mg) * 100 : 0;
        const e = es.get(x.k);
        x.cob = e && e.g ? e.q / e.g : 0;
      });
      const nA = A.filter((x) => x.abc == 'A').length;
      $('#novo').innerHTML =
        cab('Mix de produtos e curva ABC', `${n0(nA)} de ${n0(A.length)} SKUs concentram 80% da receita (classe A).`) +
        `<div class="gr">${kpi('Lucro bruto', rc(a.lucro), b.lucro > 0 ? varp(a.lucro, b.lucro) : null, 'sem base comparativa')}${kpi('Margem bruta', pct(a.mg), null, temB ? `${pct(b.mg)} no ${E.curto}` : '')}${kpi('SKUs com venda', n0(A.length), null, 'no período')}${kpi('Volume faturado', n0(a.kg / 1000) + ' t', varp(a.kg, b.kg))}${caixa('p-a', '', 'Concentração da receita (Pareto)', 'Participação individual e acumulada por SKU.')}${caixa('p-m', 'c6', 'Margem bruta por departamento', 'Dez maiores em receita.')}${temB ? caixa('p-q', 'c6', 'Maiores variações de receita', `Por SKU, ${E.txt}.`) : ''}${secT('p-t', '', 'Curva ABC detalhada', 'Classe A: até 80% da receita acumulada. B: até 95%. C: demais.')}</div>`;
      const top = A.slice(0, 60);
      desenha(
        'p-a',
        {
          legend: leg(),
          tooltip: tip((v) => n1(v) + '%'),
          xAxis: eixoC(
            top.map((x) => nome.p(x.k)),
            { show: false },
          ),
          yAxis: { ...eixoV((v) => v + '%'), max: 100 },
          series: [
            {
              name: 'Participação',
              type: 'bar',
              barMaxWidth: 24,
              data: top.map((x) => +((x.liq / t) * 100).toFixed(2)),
              itemStyle: { color: cor.s1, borderRadius: [4, 4, 0, 0] },
            },
            {
              name: 'Participação acumulada',
              type: 'line',
              showSymbol: false,
              data: top.map((x) => +(x.ac * 100).toFixed(2)),
              lineStyle: { width: 2, color: cor.s2 },
              itemStyle: { color: cor.s2 },
              markLine: {
                silent: true,
                symbol: 'none',
                data: [{ yAxis: 80 }],
                lineStyle: { color: cor.mut, type: [6, 4], width: 1.5 },
                label: { formatter: '80%', position: 'insideEndTop', color: cor.mut },
              },
            },
          ],
        },
        ['Produto', 'Participação', 'Acumulada'],
        top.map((x) => [nome.p(x.k), pct(x.liq / t), pct(x.ac)]),
      );
      const bd = agr(cmp, (r) => r.de);
      barras(
        'p-m',
        [...agr(cur, (r) => r.de).values()]
          .filter((x) => x.k && x.liq > a.liq * 0.002)
          .sort((x, y) => y.liq - x.liq)
          .slice(0, 10)
          .sort((x, y) => y.mg - x.mg)
          .map((x) => ({ k: x.k, n: nome.de(x.k), v: x.mg * 100, x: temB ? `antes: ${pct(bd.get(x.k)?.mg || 0)}` : '' })),
        (v) => n1(v) + '%',
        ['Departamento', 'Margem'],
        (i) => poe('de', i.k),
      );
      if (temB) {
        const df = [...new Set([...A.map((x) => x.k), ...B.keys()])]
          .map((k) => ({ n: nome.p(k), v: (A.find((x) => x.k == k)?.liq || 0) - (B.get(k)?.liq || 0) }))
          .sort((x, y) => y.v - x.v);
        barras('p-q', df.length > 10 ? [...df.slice(0, 5), ...df.slice(-5)] : df, rc, ['Produto', 'Diferença'], null, (i) =>
          i.v < 0 ? cor.s2 : cor.s1,
        );
      }
      table(
        'p-t',
        [
          { h: 'Produto', v: (x) => nm('produto', x.k) },
          { h: 'Receita líquida', v: (x) => x.liq, f: rs },
          { h: 'Classe', v: (x) => x.abc },
          ...(temB ? [{ h: 'Variação', v: (x) => varp(x.liq, x.an), f: (v) => sg(v) + '%' }] : []),
          { h: 'Lucro bruto', v: (x) => x.lucro, f: rs },
          { h: 'Margem', v: (x) => x.mg, f: pct },
          ...(temB ? [{ h: 'Variação de margem', v: (x) => x.dm, f: (v) => sg(v) + ' p.p.' }] : []),
          { h: 'Devolução', v: (x) => x.pdev, f: pct },
          { h: 'Clientes', v: (x) => x.cl.size, f: n0 },
          { h: 'Kg', v: (x) => x.kg, f: n0 },
          { h: 'Cobertura (dias)', v: (x) => x.cob, f: n0 },
        ],
        A,
        1,
      );
    },
    cli() {
      const { cur, a, b } = E,
        cs = carteira(),
        ri = cs.filter((c) => c.sit == 'Em risco').sort((x, y) => y.vm - x.vm),
        A = [...agr(cur, (r) => r.c).values()].filter((x) => x.venda || x.dev).sort((x, y) => y.liq - x.liq),
        t = soma(A, (x) => x.liq),
        sm2 = new Map(cs.map((c) => [c.c, c])),
        mb = porMes(),
        ve = $('#ve').value,
        base = Object.values(D.cl).filter((c) => !ve || c.cod_vendedor == ve).length;
      $('#novo').innerHTML =
        cab(
          'Gestão da carteira de clientes',
          ri.length
            ? `${plural(ri.length, 'cliente', 'clientes')} em risco de churn, com ${rc(soma(ri, (c) => c.vm))} de receita mensal.`
            : 'Nenhum cliente em risco de churn.',
        ) +
        `<div class="gr">${kpi('Clientes positivados', n0(a.cl.size), varp(a.cl.size, b.cl.size))}${kpi('Cobertura da carteira', pct(a.cl.size / Math.max(1, base)), null, `de ${n0(base)} cadastrados`)}${kpi('Receita média por cliente', rs(a.cl.size ? a.liq / a.cl.size : 0), varp(a.cl.size ? a.liq / a.cl.size : 0, b.cl.size ? b.liq / b.cl.size : 0))}${kpi('Concentração dos 10 maiores', pct(t ? soma(A.slice(0, 10), (x) => x.liq) / t : 0), null, 'da receita do período')}${secT('l-r', '', 'Clientes em risco de churn', 'Sem compra há mais que o dobro do intervalo médio. Ordenado por receita mensal.')}${caixa('l-m', 'c6', 'Evolução de clientes positivados', 'Novo: primeira compra desde o início da base carregada.')}${caixa('l-d', 'c6', 'Principais clientes', 'Dez maiores em receita líquida.')}${secT('l-t', '', 'Carteira completa', 'Desempenho individual no período.')}</div>`;
      table(
        'l-r',
        [
          { h: 'Cliente', v: (c) => nm('cliente', c.c) },
          { h: 'Receita mensal média', v: (c) => c.vm, f: rs },
          { h: 'Dias sem comprar', v: (c) => c.gap, f: n0 },
          { h: 'Intervalo médio (dias)', v: (c) => c.it, f: n0 },
          { h: 'Última compra', v: (c) => c.u, f: dBR },
          { h: 'Vendedor', v: (c) => nome.v(c.v) },
          { h: 'Cidade', v: (c) => D.cl[c.c]?.cidade || '' },
        ],
        ri,
        1,
      );
      desenha(
        'l-m',
        {
          legend: leg(),
          tooltip: tip(n0),
          xAxis: eixoC(mb.map((x) => mBR(x[0]))),
          yAxis: eixoV(n0),
          series: [
            {
              name: 'Recorrentes',
              type: 'bar',
              stack: 'a',
              barMaxWidth: 24,
              data: mb.map((x) => x[1] - x[2]),
              itemStyle: { color: cor.s1, borderColor: cor.card, borderWidth: 1 },
            },
            {
              name: 'Novos',
              type: 'bar',
              stack: 'a',
              barMaxWidth: 24,
              data: mb.map((x) => x[2]),
              itemStyle: { color: cor.s2, borderRadius: [4, 4, 0, 0], borderColor: cor.card, borderWidth: 1 },
            },
          ],
        },
        ['Mês', 'Total', 'Novos'],
        mb.map((x) => [mBR(x[0]), n0(x[1]), n0(x[2])]),
      );
      barras(
        'l-d',
        A.slice(0, 10).map((x) => ({ n: nome.c(x.k), v: x.liq, x: pct(x.liq / t) + ' da receita' })),
        rc,
        ['Cliente', 'Receita líquida'],
      );
      table(
        'l-t',
        [
          { h: 'Cliente', v: (x) => nm('cliente', x.k) },
          { h: 'Receita líquida', v: (x) => x.liq, f: rs },
          { h: 'Situação', v: (x) => sm2.get(x.k)?.sit || '' },
          { h: 'Lucro bruto', v: (x) => x.lucro, f: rs },
          { h: 'Margem', v: (x) => x.mg, f: pct },
          { h: 'Notas', v: (x) => x.nt.size, f: n0 },
          { h: 'Ticket médio', v: (x) => x.ticket, f: rs },
          { h: 'Devolução', v: (x) => x.pdev, f: pct },
          { h: 'Última compra', v: (x) => sm2.get(x.k)?.u || '', f: dBR },
          { h: 'Cidade', v: (x) => D.cl[x.k]?.cidade || '' },
          { h: 'Vendedor', v: (x) => nome.v(D.cl[x.k]?.cod_vendedor) },
        ],
        A,
        1,
      );
    },
    eqp() {
      const { P, cur, cmp, a, temB } = E,
        B = agr(cmp, (r) => r.v),
        A = [...agr(cur, (r) => r.v).values()].filter((x) => x.venda || x.dev).sort((x, y) => y.liq - x.liq);
      A.forEach((x) => {
        x.meta = metaPer(x.k, P);
        x.at = x.meta ? x.liq / x.meta : 0;
        x.an = B.get(x.k)?.liq || 0;
      });
      const cm = A.filter((x) => x.meta),
        bt = cm.filter((x) => x.liq >= x.meta).length;
      $('#novo').innerHTML =
        cab(
          'Desempenho da força de vendas',
          cm.length
            ? `${bt} de ${n0(cm.length)} RCAs atingiram a meta. Meta mensal proporcional aos dias do período.`
            : 'Metas não cadastradas. Informe a meta mensal por RCA na tabela abaixo.',
        ) +
        `<div class="gr">${kpi('Receita líquida da equipe', rc(a.liq), varp(a.liq, E.b.liq))}${kpi('Atingimento da meta', cm.length ? pct(soma(cm, (c) => c.liq) / soma(cm, (c) => c.meta)) : '—', null, cm.length ? `de ${rc(soma(cm, (c) => c.meta))}` : 'nenhuma cadastrada')}${kpi('RCAs com venda', n0(A.filter((x) => x.venda).length), null, 'no período')}${kpi('Clientes por RCA', n0(soma(A, (x) => x.cl.size) / Math.max(1, A.filter((x) => x.venda).length)), null, 'em média')}${cm.length ? caixa('e-m', 'c6', 'Atingimento da meta por RCA', 'Referência em 100%.') : ''}${caixa('e-v', 'c6', 'Receita líquida por RCA', 'Selecione para filtrar.')}${caixa('e-g', cm.length ? '' : 'c6', 'Margem bruta por RCA', 'Em % da receita líquida.')}<section class="bx"><div class="ch"><div><h3>Metas e resultados</h3><p>As metas são gravadas com as configurações de comissão e incluídas em Salvar configurações.</p></div><button class="lk" data-ir="com">Ver comissão</button></div><div class="tb"><table><thead><tr>${['Vendedor', 'Meta mensal (R$)', 'Receita líquida', 'Atingimento', ...(temB ? ['Variação'] : []), 'Margem', 'Clientes', 'Notas', 'Devolução'].map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${A.map((x) => `<tr><td>${es2(nome.v(x.k))} (${es2(x.k)})</td><td class="r"><input class="mi" inputmode="decimal" aria-label="Meta mensal de ${es2(nome.v(x.k))}" data-meta="${es2(x.k)}" value="${es2(lsG('meta:venda:' + x.k, {}).v || '')}" placeholder="ex.: 150.000"></td><td class="r">${rs(x.liq)}</td><td class="r">${x.meta ? pct(x.at) : '—'}</td>${temB ? `<td class="r">${sg(varp(x.liq, x.an))}%</td>` : ''}<td class="r">${pct(x.mg)}</td><td class="r">${n0(x.cl.size)}</td><td class="r">${n0(x.nt.size)}</td><td class="r">${pct(x.pdev)}</td></tr>`).join('')}</tbody></table></div></section></div>`;
      $('#novo')
        .querySelectorAll('[data-meta]')
        .forEach(
          (i) =>
            (i.onchange = () => {
              const k = 'meta:venda:' + i.dataset.meta;
              if (pn(i.value)) lsS(k, { v: i.value });
              else
                try {
                  localStorage.removeItem(k);
                } catch {}
              render();
            }),
        );
      if (cm.length) {
        const it = [...cm].sort((x, y) => x.at - y.at);
        desenha(
          'e-m',
          {
            grid: { left: 8, right: 60, top: 26, bottom: 4, containLabel: true },
            tooltip: {
              trigger: 'item',
              formatter: (p) =>
                p.componentType == 'markLine'
                  ? ''
                  : `<b>${n1(p.value)}% da meta</b><br>${es2(nome.v(it[p.dataIndex].k))}<br>${rs(it[p.dataIndex].liq)} de ${rs(it[p.dataIndex].meta)}`,
            },
            xAxis: { type: 'value', show: false, min: 0, max: (v) => Math.max(115, v.max) },
            yAxis: {
              ...eixoC(
                it.map((c) => curto(nome.v(c.k))),
                { interval: 0 },
              ),
              axisLine: { show: false },
            },
            series: [
              {
                type: 'bar',
                barMaxWidth: 22,
                data: it.map((c) => +(c.at * 100).toFixed(1)),
                itemStyle: { color: (p) => (it[p.dataIndex].at >= 1 ? cor.s1 : cor.cz), borderRadius: [0, 4, 4, 0] },
                label: { show: true, position: 'right', formatter: (p) => n1(p.value) + '%', color: cor.ink, fontSize: 14 },
                markLine: {
                  symbol: 'none',
                  silent: true,
                  data: [{ xAxis: 100 }],
                  lineStyle: { color: cor.mut, type: [6, 4], width: 1.5 },
                  label: { formatter: 'Meta 100%', color: cor.mut, fontSize: 13 },
                },
              },
            ],
          },
          ['Vendedor', 'Vendas', 'Meta', '% da meta'],
          cm.map((c) => [nome.v(c.k), rs(c.liq), rs(c.meta), pct(c.at)]),
          (p) => poe('ve', it[p.dataIndex].k),
        );
      }
      const l = A.filter((x) => x.liq > 0);
      barras(
        'e-v',
        l.map((x) => ({ k: x.k, n: curto(nome.v(x.k)), v: x.liq })),
        rc,
        ['RCA', 'Receita líquida'],
        (i) => poe('ve', i.k),
      );
      barras(
        'e-g',
        [...l].sort((x, y) => y.mg - x.mg).map((x) => ({ k: x.k, n: curto(nome.v(x.k)), v: x.mg * 100 })),
        (v) => n1(v) + '%',
        ['Vendedor', 'Margem'],
        (i) => poe('ve', i.k),
      );
    },
    cxa() {
      const f = financas(),
        s = f.e30 - f.s30;
      $('#novo').innerHTML =
        cab(
          'Fluxo de caixa projetado',
          `Posição de ${dBR(f.H)}. Considera títulos a vencer. Não inclui saldo bancário, valores vencidos nem vendas futuras. Contas a pagar consolidadas da empresa.`,
        ) +
        `<div class="gr">${kpi('Carteira a receber', rc(f.tr), null, plural(f.ra.length, 'título em aberto', 'títulos em aberto'))}${kpi('Inadimplência', pct(f.pv), null, rc(f.tv) + ' vencidos')}${kpi('Contas a pagar', rc(f.tp), null, f.pvenc ? `${rc(f.pvenc)} vencidos` : 'sem vencidos')}${kpi('Saldo projetado em 30 dias', rc(s), null, 'entradas menos saídas')}${caixa('f-c', '', 'Entradas e saídas por semana', 'A linha indica o saldo acumulado.')}${caixa('f-a', 'c6', 'Aging da carteira a receber', 'Saldo em aberto por faixa de atraso, em dias.')}${caixa('f-d', 'c6', 'Maiores devedores', 'Dez maiores saldos vencidos.')}</div>`;
      grafCaixa('f-c', f);
      const ag = aging(f.ra);
      colunas(
        'f-a',
        ag.map((a) => a[0]),
        ag.map((a) => a[1]),
        rs,
        (i) => (i ? cor.s2 : cor.s1),
      );
      const m = {};
      f.venc.forEach((r) => (m[r.c] = (m[r.c] || 0) + r.vl));
      barras(
        'f-d',
        Object.entries(m)
          .sort((x, y) => y[1] - x[1])
          .slice(0, 10)
          .map(([k, v]) => ({ n: nome.c(k), v })),
        rc,
        ['Cliente', 'Vencido'],
      );
    },
  };

  const X = {
    ana() {
      const d = $('#a1').value,
        b2 = $('#a2').value,
        m = b2 || $('#ac').value ? $('#am').value : 'liq',
        ex = PD.has(d),
        l = agg(
          D.m.filter(pred($('#di').value, $('#df').value)).filter((r) => !ex || semInd(r)),
          DIM[d].k,
        )
          .map(calc)
          .filter((x) => x[m]),
        tm = d == 'mês' || d == 'dia';
      tm ? l.sort((x, y) => (x.k < y.k ? -1 : 1)) : l.sort((x, y) => y[m] - x[m]);
      $('#x-ana').innerHTML =
        `<div class="gr">${caixa('xa-g', '', `${MET[m][0]} por ${d}`, tm ? 'No período selecionado.' : 'Doze maiores. Detalhamento completo na tabela.')}</div>`;
      if (tm)
        colunas(
          'xa-g',
          l.map((x) => (d == 'mês' ? mBR(x.k) : dBR(x.k).slice(0, 5))),
          l.map((x) => x[m]),
          (v) => MET[m][1](v),
        );
      else
        barras(
          'xa-g',
          l.slice(0, 12).map((x) => ({ n: DIM[d].n?.(x.k) || x.k || '(vazio)', v: x[m] })),
          (v) => MET[m][1](v),
          [d, MET[m][0]],
        );
    },
    frn() {
      const rows = D.m.filter(pred($('#di').value, $('#df').value)).filter(semInd),
        l = agg(rows, (r) => r.fo)
          .map(calc)
          .filter((x) => x.venda)
          .sort((x, y) => y.vnd - x.vnd)
          .slice(0, 10);
      $('#x-frn').innerHTML =
        `<div class="gr">${caixa('xf-v', 'c6', 'Venda por fornecedor', 'Dez maiores, líquido de estornos.')}${caixa('xf-t', 'c6', 'Troca por fornecedor', 'Devolução com avaria em % da venda.')}</div>`;
      barras(
        'xf-v',
        l.map((x) => ({ k: x.k, n: nome.fo(x.k), v: x.vnd })),
        rc,
        ['Fornecedor', 'Venda'],
        (i) => poe('fo', i.k),
      );
      barras(
        'xf-t',
        [...l].map((x) => ({ k: x.k, n: nome.fo(x.k), v: x.vnd ? (x.dva / x.vnd) * 100 : 0, x: rs(x.dva) })).sort((x, y) => y.v - x.v),
        (v) => n1(v) + '%',
        ['Fornecedor', '% de troca'],
        (i) => poe('fo', i.k),
      );
    },
    pos() {
      const p = D.posR;
      if (!p || !$('#pi').value) {
        $('#x-pos').innerHTML = '';
        return;
      }
      const m = new Map(),
        v = (c) => D.cl[c]?.cod_vendedor || '',
        up = (l, k) =>
          l.forEach((a) => {
            const o = m.get(v(a.c)) || m.set(v(a.c), { gr: 0, pq: 0, np: 0 }).get(v(a.c));
            o[k]++;
          });
      up(p.gr, 'gr');
      up(p.pq, 'pq');
      up(p.np, 'np');
      const l = [...m].sort((x, y) => x[1].gr + x[1].pq + x[1].np - (y[1].gr + y[1].pq + y[1].np)),
        s = (n, k, c) => ({
          name: n,
          type: 'bar',
          stack: 'a',
          barMaxWidth: 22,
          data: l.map((x) => x[1][k]),
          itemStyle: { color: c, borderColor: cor.card, borderWidth: 1 },
        });
      $('#x-pos').innerHTML =
        `<div class="gr">${caixa('xp-g', '', 'Positivação por vendedor', 'Clientes positivados no item e clientes da base sem positivação.')}</div>`;
      $('#xp-g').style.height = Math.max(260, l.length * 32 + 50) + 'px';
      desenha(
        'xp-g',
        {
          legend: leg(),
          tooltip: tip(n0),
          xAxis: eixoV(n0),
          yAxis: {
            ...eixoC(
              l.map((x) => curto(nome.v(x[0]))),
              { interval: 0 },
            ),
          },
          series: [s('Mais de 1 kg', 'gr', cor.s1), s('Até 1 kg', 'pq', cor.s2), s('Não positivado', 'np', cor.cz)],
        },
        ['Vendedor', 'Mais de 1 kg', 'Até 1 kg', 'Não positivado', '% positivado'],
        [...l].reverse().map(([k, o]) => [nome.v(k), n0(o.gr), n0(o.pq), n0(o.np), pct((o.gr + o.pq) / (o.gr + o.pq + o.np))]),
      );
    },
    com() {
      const l = CB.rows.filter(temPct),
        lim = $('#clim').value.trim() === '' ? 3 : pv($('#clim').value);
      if (!l.length) {
        $('#x-com').innerHTML = '';
        return;
      }
      $('#x-com').innerHTML =
        `<div class="gr">${caixa('xc-r', 'c6', 'Total a receber por vendedor', 'Após premiação, adiantamentos, descontos e troca.')}${caixa('xc-t', 'c6', 'Índice de troca por vendedor', `Em % da venda. Destaque para valores acima do limite de ${n1(lim)}%.`)}</div>`;
      barras(
        'xc-r',
        [...l].sort((x, y) => y.rec - x.rec).map((r) => ({ n: curto(nome.v(r.v)), v: r.rec, x: `${pct(r.pc)} sobre ${rs(r.base)}` })),
        rs,
        ['Vendedor', 'Total a receber'],
        null,
        (i) => (i.v < 0 ? cor.s2 : cor.s1),
      );
      barras(
        'xc-t',
        [...l].sort((x, y) => y.pt - x.pt).map((r) => ({ n: curto(nome.v(r.v)), v: r.pt * 100, x: `${rs(r.trl)} de troca` })),
        (v) => n1(v) + '%',
        ['Vendedor', '% de troca'],
        null,
        (i) => (i.v > lim + 1e-7 ? cor.s2 : cor.s1),
      );
    },
    est() {
      const es = estoqueSit(),
        te = soma(es, (r) => r.vl),
        fa = es.filter((r) => r.sit == 'Ruptura iminente'),
        gd = soma(es, (r) => (r.qd > 0 && r.gd ? (r.gd * r.vl) / r.qd : 0)),
        fx = faixas(es),
        pes = { 'Ruptura iminente': 3, 'Sem giro': 2, Excesso: 1, Adequado: 0 },
        cl = { 'Ruptura iminente': 'ru', 'Sem giro': 'at', Excesso: 'at', Adequado: 'ok' };
      $('#x-est').innerHTML =
        cab(
          'Posição e cobertura de estoque',
          `${gd ? `Cobertura média de ${n0(te / gd)} dias, pelo giro dos últimos 60 dias. ` : ''}${plural(fa.length, 'SKU', 'SKUs')} com ruptura iminente (menos de ${LIM.diasFalta} dias).`,
        ) +
        `<div class="gr">${caixa('xe-f', 'c6', 'Estoque por faixa de cobertura', 'Valor de custo, por dias de cobertura.')}${caixa('xe-d', 'c6', 'Capital em estoque por departamento', 'Valor de custo.')}${secT('xe-t', '', 'Exceções de estoque', 'Ruptura iminente, itens sem giro e excesso de cobertura.')}</div>`;
      colunas(
        'xe-f',
        fx.map((x) => x[0]),
        fx.map((x) => x[1]),
        rs,
        (i) => (i == 0 || i > 3 ? cor.s2 : cor.s1),
      );
      const m = {};
      es.forEach((r) => {
        const k = D.pr[r.p]?.cod_departamento;
        m[k] = (m[k] || 0) + r.vl;
      });
      barras(
        'xe-d',
        Object.entries(m)
          .sort((x, y) => y[1] - x[1])
          .slice(0, 10)
          .map(([k, v]) => ({ k, n: nome.de(k), v })),
        rc,
        ['Departamento', 'Valor'],
        (i) => poe('de', i.k),
      );
      table(
        'xe-t',
        [
          { h: 'Produto', v: (r) => nm('produto', r.p) },
          {
            h: 'Situação',
            v: (r) => pes[r.sit],
            f: (v) => {
              const k = Object.keys(pes).find((k) => pes[k] == v);
              return sinal(cl[k], k);
            },
            t: (r) => r.sit,
          },
          { h: 'Filial', v: (r) => r.f },
          { h: 'Disponível', v: (r) => r.qd, f: n0 },
          {
            h: 'Cobertura (dias)',
            v: (r) => (r.cob == Infinity ? 99999 : r.cob),
            f: (v) => (v == 99999 ? 'sem venda' : n0(v)),
            t: (r) => (r.cob == Infinity ? 'sem venda' : Math.round(r.cob)),
          },
          { h: 'Giro diário', v: (r) => r.gd, f: n1 },
          { h: 'Valor', v: (r) => r.vl, f: rs },
          { h: 'Última venda', v: (r) => r.ds || '', f: dBR },
          { h: 'Fornecedor', v: (r) => D.pr[r.p]?.fornecedor || '' },
        ],
        es.filter((r) => r.sit != 'Adequado'),
        1,
      );
    },
    rec() {
      const f = $('#k-rec');
    },
    pag() {},
    nf() {
      const p = pred($('#di').value, $('#df').value, 1),
        nt = new Map();
      for (const r of D.m)
        if (r.op == 'S' && p(r)) {
          const k = r.f + '|' + r.nt;
          let n = nt.get(k);
          if (!n) nt.set(k, (n = { nt: r.nt, f: r.f, d: r.d, c: r.c, v: r.v, vl: 0 }));
          n.vl += r.vl;
        }
      const l = [...nt.values()];
      $('#x-nf').innerHTML =
        `<div class="gr">${secT('xn-t', '', 'Notas emitidas no período', 'Selecione uma nota para consultar itens e tributação.')}</div>`;
      table(
        'xn-t',
        [
          { h: 'Nota', v: (n) => n.nt },
          { h: 'Data', v: (n) => n.d, f: dBR },
          { h: 'Filial', v: (n) => n.f },
          { h: 'Cliente', v: (n) => nm('cliente', n.c) },
          { h: 'Vendedor', v: (n) => nome.v(n.v) },
          { h: 'Valor', v: (n) => n.vl, f: R2 },
        ],
        l,
        1,
      );
    },
  };

  let agrV = new Map();
  window.depoisDeDesenhar = () => {
    if (!FIM) return;
    cores();
    for (let i = ec.length; i--;)
      if (ec[i].isDisposed() || !ec[i].getDom().isConnected) {
        if (!ec[i].isDisposed()) ec[i].dispose();
        ec.splice(i, 1);
      }
    const P = periodo(),
      antigo = ANTIGAS.includes(tab);
    $('#novo').hidden = antigo;
    if (V[tab]) {
      const p1 = pred(P.a, P.b),
        p2 = pred(P.c, P.d),
        cur = [],
        cmp = [];
      for (const r of D.m) {
        if (foraMov(r)) continue;
        if (p1(r)) cur.push(r);
        if (p2(r)) cmp.push(r);
      }
      const an = $('#co').value == 'ano',
        b = tot(cmp);
      E = {
        P,
        cur,
        cmp,
        a: tot(cur),
        b,
        temB: b.liq > 0 && P.c >= MIN,
        txt: an ? 'vs. ano anterior' : 'vs. período anterior',
        nomeCmp: an ? 'Ano anterior' : 'Período anterior',
        curto: an ? 'ano anterior' : 'período anterior',
      };
      agrV = agr(cur, (r) => r.v);
      V[tab]();
    } else X[tab]?.();
  };
  window.depoisDaComissao = () => {
    if (tab == 'com' && FIM) {
      cores();
      X.com();
    }
  };
  window.aoCarregar = () => {
    $('#gdd').open = false;
    FIM = D.m.reduce((m, r) => (r.op == 'S' && r.d > m ? r.d : m), '') || iso(Date.now());
    MIN = D.m.reduce((m, r) => (r.d < m ? r.d : m), '9');
    $('#co').value = MIN <= mesMenos(FIM.slice(0, 8) + '01', 12) ? 'ano' : 'ant';
    $('#co').options[0].disabled = MIN > mesMenos(FIM.slice(0, 8) + '01', 12);
    $('#pe').value = window.PERIODO || 'mes';
    calculaEscopo();
    $('#esl').hidden = false;
    preset();
  };
  window.ir = (t) => {
    tab = t;
    const ar = AREAS.find((a) => a[2].some((s) => s[0] == t));
    $('#areas').innerHTML = AREAS.map(
      (a) => `<button data-ir="${a[2][0][0]}" class="${a == ar ? 'on' : ''}" ${a == ar ? 'aria-current="page"' : ''}>${a[1]}</button>`,
    ).join('');
    $('#subs').innerHTML =
      ar[2].length > 1 ? ar[2].map((s) => `<button data-ir="${s[0]}" class="${s[0] == t ? 'on' : ''}">${s[1]}</button>`).join('') : '';
    const on = $('#areas .on'),
      nv = $('#areas');
    nv.scrollLeft = on.offsetLeft - nv.clientWidth / 2 + on.clientWidth / 2;
    for (const s of ANTIGAS) $('#s-' + s).hidden = s != t;
    vis();
    if ($('#app').hidden) return;
    render();
  };
  document.addEventListener('click', (e) => {
    const v = e.target.closest('[data-ir]'),
      t = e.target.closest('[data-tab]'),
      n = e.target.closest('#xn-t tbody tr');
    if (v) {
      ir(v.dataset.ir);
      scrollTo(0, 0);
    }
    if (n) {
      $('#nfn').value = n.cells[0].textContent;
      $('#nff').value = n.cells[2].textContent;
      nfBusca();
      $('#s-nf').scrollIntoView({ block: 'start' });
    }
    if (t && tabs[t.dataset.tab]) {
      const id = t.dataset.tab,
        tb = $('#' + id + '-t'),
        ab = tb.hidden,
        [c, l] = tabs[id];
      tb.hidden = !ab;
      $('#' + id).hidden = ab;
      t.textContent = ab ? 'Ver gráfico' : 'Ver tabela';
      t.setAttribute('aria-pressed', ab);
      tb.innerHTML = `<table><thead><tr>${c.map((x) => `<th>${es2(x)}</th>`).join('')}</tr></thead><tbody>${l.map((r) => `<tr>${r.map((x, i) => `<td class="${i ? 'r' : ''}">${es2(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    }
  });
  $('#pe').onchange = () => {
    preset();
    render();
  };
  $('#ftg').onclick = () => {
    const a = $('#tf').classList.toggle('ab');
    $('#ftg').setAttribute('aria-expanded', a);
    $('#ftg').textContent = a ? 'Ocultar filtros' : 'Mais filtros';
  };
  $('#co').onchange = $('#es').onchange = () => render();
  for (const i of ['di', 'df']) $('#' + i).addEventListener('change', () => ($('#pe').value = 'x'));
  let rz,
    lw = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth == lw) return;
    lw = innerWidth;
    clearTimeout(rz);
    rz = setTimeout(() => ec.forEach((g) => !g.isDisposed() && g.getDom().isConnected && g.resize()), 150);
  });
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => FIM && render());
  new MutationObserver(() => FIM && render()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  ir('exec');
}
