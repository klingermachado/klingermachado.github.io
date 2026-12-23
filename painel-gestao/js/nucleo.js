const $ = (s) => document.querySelector(s),
  num = (v) => parseFloat(v) || 0;
const R = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }),
  N = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
const P = (v) => (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%',
  K = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' kg';
const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const idx = (rows, k) => Object.fromEntries(rows.map((r) => [r[k], r]));
const D = { ind: [], m: [], e: [], r: [], pg: [], pr: {}, cl: {}, ve: {}, dp: {}, fn: {} };
let tab = 'exec';
const CH = {},
  SRT = {};
const OPN = {
  S: 'Venda',
  ED: 'Devolução de cliente',
  E: 'Entrada de mercadoria (compra)',
  SP: 'Requisição de matéria-prima',
  EP: 'Entrada de produção',
  SB: 'Saída bonificada',
  EA: 'Ajuste de estoque (entrada)',
  SD: 'Devolução ao fornecedor',
  SR: 'Simples remessa',
  SA: 'Ajuste de estoque (saída)',
  EB: 'Entrada bonificada',
  'ED-EST': 'Estorno de venda (cancelamentos e força de vendas)',
  'ED-DEV': 'Devolução de cliente',
  'ED-OUT': 'Devolução de cliente (outras rotinas)',
  IND: 'Indenização',
};
const REST = /estorno/i;
const mapM = (r) => {
  const o = r.operacao,
    vl = num(r.valor),
    cu = num(r.custo),
    kg = num(r.kg),
    v = o == 'S',
    d = o == 'ED',
    b = o == 'SB',
    x = (c) => (o == c ? vl : 0);
  return {
    nt: r.nota,
    d: r.data,
    m: r.data.slice(0, 7),
    f: r.filial,
    c: r.cod_cliente,
    v: r.cod_vendedor,
    p: r.cod_produto,
    fo: r.cod_fornecedor,
    de: r.cod_depto,
    op: o,
    n: 1,
    vl,
    kg,
    q: num(r.quantidade),
    venda: v ? vl : 0,
    dev: d ? vl : 0,
    bon: b ? num(r.valor_tabela) : 0,
    desc: v ? num(r.vl_desconto) : 0,
    cu: v ? cu : 0,
    cud: d ? cu : 0,
    kgv: v ? kg : 0,
    kgd: d ? kg : 0,
    kgb: b ? kg : 0,
    ind: 0,
    av: num(r.qt_avaria),
    comp: x('E'),
    devf: x('SD'),
    bonc: x('EB'),
    req: x('SP'),
    prod: x('EP'),
    aje: x('EA'),
    ajs: x('SA'),
    rem: x('SR'),
    rot: r.rotina || '',
    est: d && REST.test(r.rotina || '') ? vl : 0,
    dvc: d && /devolucao/i.test(r.rotina || '') ? vl : 0,
    dva:
      d && /devolucao/i.test(r.rotina || '') && num(r.qt_avaria) > 0
        ? vl * Math.min(1, Math.abs(num(r.qt_avaria) / (num(r.quantidade) || 1)))
        : 0,
    dvo: d && !REST.test(r.rotina || '') && !/devolucao/i.test(r.rotina || '') ? vl : 0,
  };
};

const F = [
  'venda',
  'dev',
  'est',
  'dvc',
  'dva',
  'dvo',
  'bon',
  'desc',
  'cu',
  'cud',
  'kgv',
  'kgd',
  'kgb',
  'ind',
  'av',
  'comp',
  'devf',
  'bonc',
  'req',
  'prod',
  'aje',
  'ajs',
  'rem',
  'vl',
  'kg',
  'n',
];

const mapI = (r) =>
  Object.assign(Object.fromEntries(F.map((f) => [f, 0])), {
    nt: '',
    d: r.d,
    m: (r.d || '').slice(0, 7),
    f: r.f,
    c: r.c,
    v: r.v,
    p: '',
    fo: '',
    de: '',
    op: 'IND',
    rot: '',
    n: 1,
    vl: r.vl,
    ind: r.vl,
  });
const PD = new Set(['produto', 'fornecedor', 'departamento']),
  semInd = (r) => r.op != 'IND';
const calc = (a) => (
  (a.vnd = a.venda - a.est),
  (a.dvcl = a.dvc + a.dvo),
  (a.dvs = a.dvc - a.dva),
  (a.tr = a.dva + a.dvo + a.ind),
  (a.liq = a.venda - a.dev),
  (a.mgr = a.liq - (a.cu - a.cud)),
  (a.mgp = a.liq ? a.mgr / a.liq : 0),
  (a.kgl = a.kgv - a.kgd),
  a
);
function agg(rows, kf, fs = F) {
  const m = new Map();
  for (const r of rows) {
    const k = kf(r);
    let a = m.get(k);
    if (!a) {
      a = { k };
      for (const f of fs) a[f] = 0;
      m.set(k, a);
    }
    for (const f of fs) a[f] += r[f];
  }
  return [...m.values()];
}
const DIM = {
  produto: { k: (r) => r.p, n: (k) => D.pr[k]?.produto },
  cliente: { k: (r) => r.c, n: (k) => D.cl[k]?.cliente },
  vendedor: { k: (r) => r.v, n: (k) => D.ve[k]?.vendedor },
  departamento: { k: (r) => r.de, n: (k) => D.dp[k] },
  fornecedor: { k: (r) => r.fo, n: (k) => D.fn[k] },
  filial: { k: (r) => r.f, n: (k) => 'Filial ' + k },
  mês: { k: (r) => r.m },
  dia: { k: (r) => r.d },
};
const nm = (d, k) => (DIM[d].n ? (DIM[d].n(k) || '') + ' (' + k + ')' : String(k));
const MET = {
  liq: ['Venda líquida', R],
  kgl: ['Kg líquidos', K],
  venda: ['Venda bruta', R],
  est: ['Estornos (cancelamentos e força de vendas)', R],
  vnd: ['Venda (bruta − estornos)', R],
  dvcl: ['Devoluções de clientes', R],
  dva: ['Devoluções com avaria (troca)', R],
  dvs: ['Devoluções sem avaria', R],
  ind: ['Indenizações', R],
  tr: ['Troca (devoluções com avaria + indenizações)', R],
  bon: ['Bonificação (valor de tabela)', R],
  desc: ['Descontos', R],
  mgr: ['Margem R$', R],
  mgp: ['Margem %', P],
  comp: ['Compras', R],
  kgb: ['Kg bonificados', K],
  devf: ['Devolução a fornecedor (SD)', R],
  bonc: ['Bonificação recebida (EB)', R],
  req: ['Requisição de matéria-prima (SP)', R],
  prod: ['Entrada de produção (EP)', R],
  aje: ['Ajuste de estoque entrada (EA)', R],
  ajs: ['Ajuste de estoque saída (SA)', R],
  rem: ['Simples remessa (SR)', R],
};
function ms(map, f, t) {
  t = t.trim().toLowerCase();
  if (!t) return null;
  const s = new Set();
  for (const k in map) if (k.toLowerCase() == t || (map[k][f] || '').toLowerCase().includes(t)) s.add(k);
  return s;
}
function pred(d1, d2, sk) {
  const fi = $('#fi').value,
    ve = $('#ve').value,
    de = sk ? '' : $('#de').value,
    fo = sk ? '' : $('#fo').value,
    cs = ms(D.cl, 'cliente', $('#cl').value),
    ps = sk ? null : ms(D.pr, 'produto', $('#pr').value);
  return (r) =>
    r.d >= d1 &&
    r.d <= d2 &&
    (!fi || r.f == fi) &&
    (!ve || r.v == ve) &&
    (!de || r.de == de) &&
    (!fo || r.fo == fo) &&
    (!cs || cs.has(r.c)) &&
    (!ps || ps.has(r.p));
}
const kpis = (s, a) =>
  ($(s).innerHTML = a.map(([l, v, x]) => `<div class="k"><small>${l}</small><b>${v}</b>${x ? `<small>${x}</small>` : ''}</div>`).join(''));
function table(id, cols, rows, def = 1) {
  const st = (SRT[id] ??= { i: def, d: -1 }),
    c = cols[st.i];
  rows = [...rows].sort((a, b) => st.d * ((c.v(a) > c.v(b)) - (c.v(a) < c.v(b))));
  const el = $('#' + id),
    TD = rows;
  if (st.q) {
    const q = st.q.toLowerCase();
    rows = rows.filter((r) =>
      cols.some((c) =>
        String(c.t ? c.t(r) : c.v(r))
          .toLowerCase()
          .includes(q),
      ),
    );
  }
  el.innerHTML =
    (TD.length > 8
      ? `<input class="bs" type="search" placeholder="Procurar nesta tabela" aria-label="Procurar nesta tabela" value="${esc(st.q || '').replace(/"/g, '&quot;')}">`
      : '') +
    '<table><thead><tr>' +
    cols.map((c, i) => `<th data-i="${i}">${c.h}${st.i == i ? (st.d < 0 ? ' ▼' : ' ▲') : ''}</th>`).join('') +
    '</tr></thead><tbody>' +
    rows
      .slice(0, 150)
      .map((r) => '<tr>' + cols.map((c, i) => `<td class="${i ? 'r' : ''}">${c.f ? c.f(c.v(r)) : esc(c.v(r))}</td>`).join('') + '</tr>')
      .join('') +
    '</tbody></table>' +
    (rows.length > 150 ? `<small>Mostrando 150 de ${N(rows.length)} (o CSV baixa tudo)</small><br>` : '') +
    '<button class="lk">Baixar CSV</button>';
  el.querySelectorAll('th').forEach(
    (th) =>
      (th.onclick = () => {
        const i = +th.dataset.i;
        st.d = st.i == i ? -st.d : -1;
        st.i = i;
        table(id, cols, TD, def);
      }),
  );
  {
    const b = el.querySelector('.bs');
    if (b)
      b.oninput = () => {
        st.q = b.value;
        table(id, cols, TD, def);
        const n = el.querySelector('.bs');
        n.focus();
        n.setSelectionRange(n.value.length, n.value.length);
      };
  }
  el.querySelector('.lk').onclick = () => {
    const q = (v) => '"' + String(v).replace(/"/g, '""') + '"',
      t = [cols.map((c) => q(c.h)).join(';')].concat(rows.map((r) => cols.map((c) => q(c.t ? c.t(r) : c.v(r))).join(';'))).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + t], { type: 'text/csv' }));
    a.download = id + '.csv';
    a.click();
  };
}
function chart(id, type, labels, sets) {
  graficoAntigo(id, type, labels, sets);
}
const dcol = (d, h) => ({ h, v: (r) => nm(d, r.k) });
const mcols = (d) => [
  dcol(d, d[0].toUpperCase() + d.slice(1)),
  ...(PD.has(d)
    ? ['venda', 'est', 'vnd', 'dvcl', 'dva', 'liq', 'bon', 'desc', 'mgr', 'mgp', 'kgl']
    : ['venda', 'est', 'vnd', 'dvcl', 'dva', 'ind', 'tr', 'liq', 'bon', 'desc', 'mgr', 'mgp', 'kgl']
  ).map((m) => ({ h: MET[m][0], v: (r) => r[m], f: MET[m][1] })),
];
function res() {
  const rows = D.m.filter(pred($('#di').value, $('#df').value)),
    a = calc(agg(rows, () => 0)[0] || Object.fromEntries(F.map((f) => [f, 0]))),
    sp = $('#de').value || $('#fo').value || $('#pr').value.trim();
  kpis('#k-res', [
    ['Venda bruta', R(a.venda)],
    ['Estornos', R(a.est), P(a.venda ? a.est / a.venda : 0) + ' da venda bruta'],
    ['Venda', R(a.vnd), 'venda bruta − estornos'],
    [
      'Devoluções de clientes',
      R(a.dvcl),
      'com avaria (troca) ' + R(a.dva) + ' · sem avaria ' + R(a.dvs) + (a.dvo ? ' · outras rotinas ' + R(a.dvo) : ''),
    ],
    ['Indenizações', sp ? '—' : R(a.ind), sp ? 'não têm produto, fornecedor ou departamento' : P(a.vnd ? a.ind / a.vnd : 0) + ' da venda'],
    [
      'Troca',
      R(a.tr),
      (sp ? 'só devoluções com avaria (filtro de produto) · ' : 'devoluções com avaria + indenizações · ') +
        P(a.vnd ? a.tr / a.vnd : 0) +
        ' da venda',
    ],
    ['Venda líquida', R(a.liq), 'venda − devoluções'],
    ['Descontos', R(a.desc), P(a.venda ? a.desc / a.venda : 0) + ' da venda'],
    ['Bonificação (tabela)', R(a.bon), K(a.kgb)],
    ['Margem R$', R(a.mgr), P(a.mgp)],
    ['Kg líquidos', K(a.kgl)],
    ['Compras', R(a.comp)],
    ['Avaria (qtd)', N(a.av)],
    ['Devolução a fornecedor', R(a.devf)],
    ['Bonificação recebida', R(a.bonc)],
    ['Req. matéria-prima', R(a.req)],
    ['Entrada de produção', R(a.prod)],
    ['Ajuste estoque ent. / saída', R(a.aje) + ' / ' + R(a.ajs)],
    ['Simples remessa', R(a.rem)],
  ]);
  const dias = (new Date($('#df').value) - new Date($('#di').value)) / 864e5,
    k = dias > 62 ? 'm' : 'd',
    s = agg(rows.filter(semInd), (r) => r[k])
      .map(calc)
      .sort((x, y) => (x.k < y.k ? -1 : 1));
  chart(
    'c-res',
    'line',
    s.map((x) => x.k),
    [
      ['Venda líquida', s.map((x) => x.liq)],
      ['Margem', s.map((x) => x.mgr)],
    ],
  );
  table(
    't-op',
    [
      { h: 'Operação', v: (r) => r.k + ' · ' + (OPN[r.k] || 'não mapeada') },
      { h: 'Linhas', v: (r) => r.n, f: N },
      { h: 'Valor', v: (r) => r.vl, f: R },
      { h: 'Kg', v: (r) => r.kg, f: K },
    ],
    agg(rows, (r) => (r.op == 'ED' ? (REST.test(r.rot) ? 'ED-EST' : /devolucao/i.test(r.rot) ? 'ED-DEV' : 'ED-OUT') : r.op)),
    2,
  );
  for (const [id, d] of [
    ['t-de', 'departamento'],
    ['t-fo', 'fornecedor'],
    ['t-ve', 'vendedor'],
    ['t-cl', 'cliente'],
    ['t-pd', 'produto'],
  ])
    table(
      id,
      mcols(d),
      agg(PD.has(d) ? rows.filter(semInd) : rows, DIM[d].k)
        .map(calc)
        .filter((x) => x.venda || x.dev || x.bon || x.ind),
      5,
    );
}
function ana() {
  const d1 = $('#di').value,
    d2 = $('#df').value,
    A = $('#a1').value,
    B = $('#a2').value,
    m = $('#am').value,
    cmp = $('#ac').value,
    f = MET[m][1];
  $('#am').parentElement.hidden = !B && !cmp;
  $('#ac').parentElement.hidden = !!B;
  const ex = PD.has(A) || PD.has(B),
    rows = D.m.filter(pred(d1, d2)).filter((r) => !ex || semInd(r));
  $('#a-t').textContent = B
    ? `${A} × ${B}: ${MET[m][0]}`
    : cmp
      ? `${A}: ${MET[m][0]} no período vs. período anterior`
      : `${A}: todas as medidas`;
  if (B) {
    const x = agg(rows, (r) => DIM[A].k(r) + '\u0001' + DIM[B].k(r)).map(calc),
      tb = agg(rows, DIM[B].k)
        .map(calc)
        .sort((p, q) => q[m] - p[m])
        .slice(0, 10)
        .map((r) => r.k),
      M = new Map();
    for (const r of x) {
      const [a, b] = r.k.split('\u0001');
      if (!tb.includes(b)) continue;
      const o = M.get(a) ?? { k: a, c: {}, t: 0 };
      o.c[b] = r[m];
      o.t += r[m];
      M.set(a, o);
    }
    table(
      't-a',
      [dcol(A, A), { h: 'Total (colunas)', v: (r) => r.t, f }, ...tb.map((b) => ({ h: nm(B, b), v: (r) => r.c[b] || 0, f }))],
      [...M.values()],
      1,
    );
  } else if (cmp) {
    const days = (new Date(d2) - new Date(d1)) / 864e5 + 1,
      pf = new Date(new Date(d1) - 864e5).toISOString().slice(0, 10),
      pi = new Date(new Date(d1) - days * 864e5).toISOString().slice(0, 10),
      a = new Map(
        agg(rows, DIM[A].k)
          .map(calc)
          .map((r) => [r.k, r]),
      ),
      b = new Map(
        agg(
          D.m.filter(pred(pi, pf)).filter((r) => !ex || semInd(r)),
          DIM[A].k,
        )
          .map(calc)
          .map((r) => [r.k, r]),
      ),
      o = [];
    for (const k of new Set([...a.keys(), ...b.keys()])) {
      const x = a.get(k)?.[m] || 0,
        y = b.get(k)?.[m] || 0;
      o.push({ k, x, y, dl: x - y, dp: y ? (x - y) / Math.abs(y) : 0 });
    }
    table(
      't-a',
      [
        dcol(A, A),
        { h: 'Período atual', v: (r) => r.x, f },
        { h: 'Período anterior', v: (r) => r.y, f },
        { h: 'Diferença', v: (r) => r.dl, f },
        { h: 'Variação %', v: (r) => r.dp, f: P },
      ],
      o,
      3,
    );
  } else table('t-a', mcols(A), agg(rows, DIM[A].k).map(calc), 5);
}
const ESTD = {
  produto: (r) => r.p,
  fornecedor: (r) => D.pr[r.p]?.cod_fornecedor,
  departamento: (r) => D.pr[r.p]?.cod_departamento,
  filial: (r) => r.f,
};
function est() {
  const fi = $('#fi').value,
    de = $('#de').value,
    fo = $('#fo').value,
    ps = ms(D.pr, 'produto', $('#pr').value),
    g = $('#e1').value,
    t = Date.now();
  const rows = D.e.filter((r) => {
      const p = D.pr[r.p] || {};
      return (!fi || r.f == fi) && (!de || p.cod_departamento == de) && (!fo || p.cod_fornecedor == fo) && (!ps || ps.has(r.p));
    }),
    fs = ['qg', 'qf', 'qr', 'qb', 'qi', 'qd', 'vl', 'kg'];
  const par = rows.filter((r) => !r.ds || (t - new Date(r.ds)) / 864e5 > 90),
    s = (a, f) => a.reduce((x, r) => x + r[f], 0);
  kpis('#k-est', [
    ['Estoque gerencial (R$)', R(s(rows, 'vl')), K(s(rows, 'kg'))],
    ['Disponível (qtd)', N(s(rows, 'qd'))],
    ['Reservado (qtd)', N(s(rows, 'qr'))],
    ['Bloqueado (qtd)', N(s(rows, 'qb'))],
    ['Indenizado (qtd)', N(s(rows, 'qi'))],
    ['Parado +90 dias (R$)', R(s(par, 'vl')), P(s(rows, 'vl') ? s(par, 'vl') / s(rows, 'vl') : 0)],
  ]);
  const nme = (k) =>
    g == 'filial'
      ? 'Filial ' + k
      : g == 'produto'
        ? (D.pr[k]?.produto || '') + ' (' + k + ')'
        : g == 'fornecedor'
          ? (D.fn[k] || '') + ' (' + k + ')'
          : (D.dp[k] || '') + ' (' + k + ')';
  table(
    't-est',
    [
      { h: g[0].toUpperCase() + g.slice(1), v: (r) => nme(r.k) },
      { h: 'Gerencial', v: (r) => r.qg, f: N },
      { h: 'Disponível', v: (r) => r.qd, f: N },
      { h: 'Reservado', v: (r) => r.qr, f: N },
      { h: 'Bloqueado', v: (r) => r.qb, f: N },
      { h: 'Indenizado', v: (r) => r.qi, f: N },
      { h: 'Fiscal', v: (r) => r.qf, f: N },
      { h: 'Valor (R$)', v: (r) => r.vl, f: R },
      { h: 'Kg', v: (r) => r.kg, f: K },
    ],
    agg(rows, ESTD[g], fs),
    7,
  );
}
const WL = ['Vencido', 'Sem 1', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6', 'Sem 7', 'Sem 8+'],
  AG = [
    ['A vencer', 0, 1],
    ['1-30', 1, 31],
    ['31-60', 31, 61],
    ['61-90', 61, 91],
    ['+90', 91, 1e9],
  ];
const sm = (a, f) => a.reduce((y, z) => y + z[f], 0);
const G2 = (a, kf, nf) =>
  Object.values(
    a.reduce((m, x) => {
      const k = kf(x),
        o = (m[k] ??= { k, nome: nf(k), vl: 0, vc: 0, n: 0 });
      o.vl += x.vl;
      o.vc += x.at > 0 ? x.vl : 0;
      o.n++;
      return m;
    }, {}),
  );
const fcol = (h) => [
  { h, v: (r) => r.nome },
  { h: 'Em aberto (R$)', v: (r) => r.vl, f: R },
  { h: 'Vencido (R$)', v: (r) => r.vc, f: R },
  { h: 'Títulos', v: (r) => r.n, f: N },
];
function graf(a, i1, i2) {
  const t = Date.now(),
    w = (x) => {
      const d = Math.floor((new Date(x.dv) - t) / 864e5);
      return d < 0 ? 0 : Math.min(8, 1 + Math.floor(d / 7));
    };
  chart(i1, 'bar', WL, [
    [
      'Valor',
      WL.map((_, i) =>
        sm(
          a.filter((x) => w(x) == i),
          'vl',
        ),
      ),
    ],
  ]);
  chart(
    i2,
    'bar',
    AG.map((b) => b[0]),
    [
      [
        'Valor',
        AG.map((b) =>
          sm(
            a.filter((x) => x.at >= b[1] && x.at < b[2]),
            'vl',
          ),
        ),
      ],
    ],
  );
}
function recShare() {
  const de = $('#de').value,
    fo = $('#fo').value,
    ps = ms(D.pr, 'produto', $('#pr').value);
  if (!de && !fo && !ps) return null;
  const tot = new Map(),
    sel = new Map();
  for (const r of D.m) {
    if (r.op != 'S' || !r.nt) continue;
    const k = r.f + '|' + r.c + '|' + r.nt;
    tot.set(k, (tot.get(k) || 0) + r.vl);
    if ((!de || r.de == de) && (!fo || r.fo == fo) && (!ps || ps.has(r.p))) sel.set(k, (sel.get(k) || 0) + r.vl);
  }
  return {
    get: (x) => {
      const k = x.f + '|' + x.c + '|' + x.dup,
        t = tot.get(k);
      if (t) return (sel.get(k) || 0) / t;
      return de && !fo && !ps && x.de ? (x.de == de ? 1 : 0) : undefined;
    },
  };
}
function receber() {
  const fi = $('#fi').value,
    ve = $('#ve').value,
    cs = ms(D.cl, 'cliente', $('#cl').value),
    dt = $('#rdt').value,
    d1 = $('#di').value,
    d2 = $('#df').value,
    sh = recShare();
  let semNota = 0;
  const h90 = (x) => !x.dp || (Date.now() - new Date(x.dp)) / 864e5 <= 90;
  const r = D.r
      .filter(
        (x) => (!fi || x.f == fi) && (!ve || x.v == ve) && (!cs || cs.has(x.c)) && (dt ? x[dt] && x[dt] >= d1 && x[dt] <= d2 : h90(x)),
      )
      .map((x) => {
        if (!sh) return x;
        const q = sh.get(x);
        if (q === undefined) {
          semNota++;
          return null;
        }
        if (!q) return null;
        return q == 1 ? x : { ...x, vl: x.vl * q, vp: x.vp * q, es: x.es * q, dd: x.dd * q, mu: x.mu * q };
      })
      .filter(Boolean),
    ab = r.filter((x) => !x.dp),
    vc = ab.filter((x) => x.at > 0),
    t = sm(ab, 'vl'),
    pg = r.filter((x) => x.dp);
  $('#rec-av').innerHTML = semNota
    ? `<small style="color:var(--bad)">${N(semNota)} títulos ficaram de fora porque a nota de venda deles não está nos movimentos carregados (vendas antigas ou títulos lançados sem nota).</small>`
    : '';
  kpis('#k-rec', [
    ['A receber (aberto)', R(t), N(ab.length) + ' títulos'],
    ['Vencido', R(sm(vc, 'vl')), P(t ? sm(vc, 'vl') / t : 0) + ' do aberto'],
    ['A vencer', R(t - sm(vc, 'vl'))],
    ['Maior atraso', N(Math.max(0, ...vc.map((x) => x.at))) + ' dias'],
    [$('#rdt').value ? 'Recebido (no período)' : 'Recebido (90 dias)', R(sm(pg, 'vp')), N(pg.length) + ' títulos'],
    ['Estornos de títulos', R(sm(r, 'es'))],
    ['Descontos na baixa', R(sm(r, 'dd'))],
    ['Multas', R(sm(r, 'mu'))],
  ]);
  graf(ab, 'c-rf', 'c-ra');
  table(
    't-rdv',
    fcol('Cliente'),
    G2(
      vc,
      (x) => x.c,
      (k) => nm('cliente', k),
    ),
    2,
  );
  table(
    't-rve',
    fcol('Vendedor'),
    G2(
      ab,
      (x) => x.v,
      (k) => nm('vendedor', k),
    ),
    1,
  );
  table(
    't-rcb',
    fcol('Cobrança'),
    G2(
      ab,
      (x) => x.cb,
      (k) => 'Cobrança ' + k,
    ),
    1,
  );
  table(
    't-rde',
    fcol('Departamento'),
    G2(
      ab,
      (x) => x.de,
      (k) => nm('departamento', k),
    ),
    1,
  );
  table(
    't-rl',
    [
      { h: 'Duplicata/parcela', v: (x) => (x.dup || '') + '/' + (x.pa || '') },
      { h: 'Cliente', v: (x) => nm('cliente', x.c) },
      { h: 'Vendedor', v: (x) => nm('vendedor', x.v) },
      { h: 'Emissão', v: (x) => x.em || '' },
      { h: 'Vencimento', v: (x) => x.dv || '' },
      { h: 'Atraso (dias)', v: (x) => x.at, f: N },
      { h: 'Valor', v: (x) => x.vl, f: R },
    ],
    ab,
    5,
  );
}
function pagar() {
  const fo = $('#fo').value,
    dt = $('#pdt').value,
    d1 = $('#di').value,
    d2 = $('#df').value,
    p = D.pg.filter(
      (x) => (!fo || x.fo == fo) && (dt ? x[dt] && x[dt] >= d1 && x[dt] <= d2 : !x.dp || (Date.now() - new Date(x.dp)) / 864e5 <= 90),
    ),
    ab = p.filter((x) => !x.dp),
    vc = ab.filter((x) => x.at > 0),
    t = sm(ab, 'vl'),
    pg = p.filter((x) => x.dp && x.vp >= 0),
    cr = p.filter((x) => x.dp && x.vp < 0),
    nf = Object.fromEntries(p.map((x) => [x.fo, x.nome]));
  kpis('#k-pag', [
    ['A pagar (aberto)', R(t), N(ab.length) + ' lançamentos'],
    ['Vencido', R(sm(vc, 'vl')), P(t ? sm(vc, 'vl') / t : 0) + ' do aberto'],
    ['A vencer', R(t - sm(vc, 'vl'))],
    ['Maior atraso', N(Math.max(0, ...vc.map((x) => x.at))) + ' dias'],
    [$('#pdt').value ? 'Pago (no período)' : 'Pago (90 dias)', R(sm(pg, 'vp')), N(pg.length) + ' lançamentos'],
    [
      'Créditos lançados',
      R(-sm(cr, 'vp')),
      N(cr.length) + ' lançamentos negativos (descontos obtidos, estornos de borderô, rendimentos, recebimentos)',
    ],
    ['Descontos financeiros', R(sm(p, 'dd'))],
  ]);
  graf(ab, 'c-pf', 'c-pa');
  table(
    't-pfo',
    fcol('Fornecedor'),
    G2(
      ab,
      (x) => x.fo,
      (k) => (nf[k] || '') + ' (' + k + ')',
    ),
    1,
  );
  table(
    't-pct',
    fcol('Conta'),
    G2(
      ab,
      (x) => x.cta,
      (k) => 'Conta ' + k,
    ),
    1,
  );
  table(
    't-pl',
    [
      { h: 'Fornecedor', v: (x) => (x.nome || '') + ' (' + x.fo + ')' },
      { h: 'Conta', v: (x) => x.cta || '' },
      { h: 'Histórico', v: (x) => x.hist || '' },
      { h: 'Vencimento', v: (x) => x.dv || '' },
      { h: 'Atraso (dias)', v: (x) => x.at, f: N },
      { h: 'Valor', v: (x) => x.vl, f: R },
    ],
    ab,
    4,
  );
}
let lastE = new Map();
function ult() {
  lastE = new Map();
  for (const r of D.m) {
    if (r.op != 'E' || r.q <= 0) continue;
    let x = lastE.get(r.p);
    if (!x || r.d > x.d) {
      x = { d: r.d, vl: 0, q: 0 };
      lastE.set(r.p, x);
    }
    if (r.d == x.d) {
      x.vl += r.vl;
      x.q += r.q;
    }
  }
}
const custo = (p) => {
  const x = lastE.get(p);
  return x && x.q ? x.vl / x.q : num(D.pr[p]?.custo_ult_ent);
};
const c2 = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function frn() {
  const m = new Map();
  for (const r of D.m.filter(pred($('#di').value, $('#df').value))) {
    let a = m.get(r.p);
    if (!a) m.set(r.p, (a = { p: r.p, cs: new Set(), q: 0, tv: 0, tr: 0, es: 0, ds: 0, kg: 0 }));
    if (r.op == 'S') {
      a.q += r.q;
      a.tv += r.venda;
      a.kg += r.kgv;
      if (r.q > 0) a.cs.add(r.c);
    } else if (r.op == 'ED') {
      if (REST.test(r.rot)) {
        a.q -= Math.abs(r.q);
        a.tv -= Math.abs(r.est);
        a.kg -= Math.abs(r.kgd);
        a.es += Math.abs(r.est);
      } else {
        const sa = r.dev - r.dva;
        a.tr += r.dva;
        if (sa) {
          const f = r.dev ? sa / r.dev : 0;
          a.q -= Math.abs(r.q) * f;
          a.tv -= Math.abs(sa);
          a.kg -= Math.abs(r.kgd) * f;
          a.ds += Math.abs(sa);
        }
      }
    }
  }
  const o = [...m.values()]
    .filter((a) => a.q || a.tr || a.es || a.ds)
    .map((a) => {
      const p = D.pr[a.p] || {},
        cu = custo(a.p),
        pv = a.q ? a.tv / a.q : 0;
      return {
        cod: +a.p || a.p,
        nome: p.produto || '',
        un: p.unidade || '',
        fn: p.fornecedor || '',
        pos: a.cs.size,
        q: a.q,
        cu,
        pv,
        mk: cu ? pv / cu - 1 : 0,
        tc: a.q * cu,
        tv: a.tv,
        tr: a.tr,
        es: a.es,
        ds: a.ds,
        kg: a.kg,
      };
    });
  const tc = sm(o, 'tc'),
    tv = sm(o, 'tv'),
    tr = sm(o, 'tr');
  kpis('#k-frn', [
    ['Produtos', N(o.length)],
    ['Custo total (última entrada)', R(tc)],
    ['Venda total', R(tv), 'já descontados ' + R(sm(o, 'es')) + ' de estornos e ' + R(sm(o, 'ds')) + ' de devoluções sem avaria'],
    ['% sobre o custo', P(tc ? tv / tc - 1 : 0)],
    ['Troca (devoluções com avaria)', R(tr), P(tv ? tr / tv : 0) + ' da venda'],
    ['Venda menos troca', R(tv - tr)],
    ['% sobre o custo (c/ troca)', P(tc ? (tv - tr) / tc - 1 : 0)],
    ['Kg vendidos', K(sm(o, 'kg'))],
    ['Produtos sem custo', N(o.filter((x) => !x.cu).length)],
  ]);
  table(
    't-frn',
    [
      { h: 'Cód', v: (x) => x.cod },
      { h: 'Produto', v: (x) => x.nome },
      { h: 'UN', v: (x) => x.un },
      { h: 'Fornecedor', v: (x) => x.fn },
      { h: 'Positivação', v: (x) => x.pos, f: N },
      { h: 'Quantidade', v: (x) => x.q, f: N },
      { h: 'Custo NF', v: (x) => x.cu, f: c2 },
      { h: 'Venda (média)', v: (x) => x.pv, f: c2 },
      { h: '%', v: (x) => x.mk, f: P },
      { h: 'VL total custo', v: (x) => x.tc, f: R },
      { h: 'VL total venda', v: (x) => x.tv, f: R },
      { h: 'Estornos', v: (x) => x.es, f: R },
      { h: 'Devolução sem avaria', v: (x) => x.ds, f: R },
      { h: 'Troca (com avaria)', v: (x) => x.tr, f: R },
      { h: 'Kg', v: (x) => x.kg, f: K },
    ],
    o,
    10,
  );
}
function pl() {
  const lv = $('#p1').value,
    o =
      lv == 'produto'
        ? Object.values(D.pr).map((p) => [p.cod_produto, p.produto])
        : lv == 'departamento'
          ? Object.entries(D.dp)
          : Object.entries(D.fn);
  $('#pl').innerHTML = o.map(([k, n]) => `<option value="${esc(k + ' - ' + (n || '')).replace(/"/g, '&quot;')}">`).join('');
  $('#pi').value = '';
}
let CFGARQ = '';
const cfgKeys = () => {
  const o = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (/^(com:|meta:)/.test(k)) o[k] = localStorage.getItem(k);
    }
  } catch (e) {}
  return o;
};
function cfgApply(o, over) {
  let n = 0;
  try {
    for (const [k, v] of Object.entries(o || {}))
      if (/^(com:|meta:)/.test(k) && (over || localStorage.getItem(k) === null)) {
        localStorage.setItem(k, v);
        n++;
      }
  } catch (e) {}
  return n;
}
let mKey = '';
const pn = (v) =>
  parseFloat(
    String(v || '')
      .trim()
      .replace(/\./g, '')
      .replace(',', '.'),
  ) || 0;
function pos() {
  const lv = $('#p1').value,
    it = $('#pi').value.split(' - ')[0].trim(),
    bs = $('#pb').value;
  if (!it) {
    D.posR = null;
    kpis('#k-pos', []);
    $('#t-ps').innerHTML = $('#t-pp').innerHTML = $('#t-np').innerHTML = '<small>Escolha o nível e o item acima.</small>';
    return;
  }
  const key = { produto: (r) => r.p, departamento: (r) => r.de, fornecedor: (r) => r.fo }[lv],
    mine = new Map(),
    act = new Map(),
    E = 1e-9;
  for (const r of D.m.filter(pred($('#di').value, $('#df').value, 1))) {
    const o = r.op;
    if (o != 'S' && o != 'SB' && o != 'ED') continue;
    if (o != 'ED') {
      let g = act.get(r.c);
      if (!g) act.set(r.c, (g = { vl: 0, u: '' }));
      g.vl += r.venda;
      if (r.d > g.u) g.u = r.d;
    }
    if (key(r) != it) continue;
    let a = mine.get(r.c);
    if (!a) mine.set(r.c, (a = { c: r.c, kv: 0, kb: 0, kd: 0, q: 0, vl: 0, bon: 0, u: '' }));
    if (o == 'S') {
      a.kv += r.kg;
      a.q += r.q;
      a.vl += r.vl;
    } else if (o == 'SB') {
      a.kb += r.kg;
      a.q += r.q;
      a.bon += r.bon;
    } else {
      a.kd += Math.abs(r.kg);
      a.q -= Math.abs(r.q);
      a.vl -= Math.abs(r.vl);
    }
    if (o != 'ED' && r.d > a.u) a.u = r.d;
  }
  for (const a of mine.values()) a.kg = a.kv + a.kb - a.kd;
  const ve = $('#ve').value,
    cs = ms(D.cl, 'cliente', $('#cl').value),
    ps = [...mine.values()].filter((a) => a.kg > E),
    gr = ps.filter((a) => a.kg > 1 + E),
    pq = ps.filter((a) => a.kg <= 1 + E),
    got = new Set(ps.map((a) => a.c));
  const base = bs == 'a' ? [...act.keys()] : Object.keys(D.cl).filter((c) => (!ve || D.cl[c].cod_vendedor == ve) && (!cs || cs.has(c)));
  const np = base
    .filter((c) => !got.has(c))
    .map((c) => ({ c, kg: mine.get(c)?.kg || 0, vl: act.get(c)?.vl || 0, u: act.get(c)?.u || '', bl: D.cl[c]?.bloqueado || '' }));
  if (mKey !== lv + ':' + it) {
    mKey = lv + ':' + it;
    let g = {};
    try {
      g = JSON.parse(localStorage.getItem('meta:' + mKey) || '{}');
    } catch (e) {}
    $('#mtc').value = g.c || '';
    $('#mtk').value = g.k || '';
    $('#mtb').value = g.b || 'g';
  }
  const mc = pn($('#mtc').value),
    mk = pn($('#mtk').value),
    rc = $('#mtb').value == 't' ? ps.length : gr.length,
    rk = sm(ps, 'kg'),
    mt = [];
  const meta = (l, m, r, f) => {
    if (!m) return;
    mt.push(['Meta ' + l, f(m), 'Realizado: ' + f(r) + ' (' + P(r / m) + ')']);
    mt.push(
      r >= m
        ? ['Falta para a meta de ' + l, '<span style="color:var(--ok)">Meta batida</span>', f(r - m) + ' acima da meta']
        : ['Falta para a meta de ' + l, '<span style="color:var(--bad)">' + f(m - r) + '</span>', P(1 - r / m) + ' da meta'],
    );
  };
  meta('clientes', mc, rc, N);
  meta('kg', mk, rk, K);
  const vn = (c) => {
      const v = D.cl[c]?.cod_vendedor;
      return v ? nm('vendedor', v) : '';
    },
    cd = (c) => (D.cl[c]?.cidade || '') + (D.cl[c]?.uf ? '/' + D.cl[c].uf : ''),
    cn = (c) => nm('cliente', c);
  kpis('#k-pos', [
    ...mt,
    ['Mais de 1 kg', N(gr.length), 'clientes'],
    ['Até 1 kg', N(pq.length), 'clientes'],
    ['Não positivados', N(np.length), 'clientes'],
    ['Total positivados', N(ps.length)],
    ['Base de clientes', N(base.length)],
    ['% de positivação', P(base.length ? ps.length / base.length : 0)],
    ['Kg líquidos', K(sm(ps, 'kg'))],
    ['Kg vendidos / bonificados', K(sm(ps, 'kv')) + ' / ' + K(sm(ps, 'kb'))],
    ['Kg devolvidos / estornados', K(sm([...mine.values()], 'kd'))],
    ['Valor líquido', R(sm(ps, 'vl'))],
    ['Bonificação (tabela)', R(sm(ps, 'bon'))],
  ]);
  const pc = [
    { h: 'Cliente', v: (a) => cn(a.c) },
    { h: 'Vendedor', v: (a) => vn(a.c) },
    { h: 'Cidade', v: (a) => cd(a.c) },
    { h: 'Kg vendido', v: (a) => a.kv, f: K },
    { h: 'Kg bonificado', v: (a) => a.kb, f: K },
    { h: 'Kg devolvido / estornado', v: (a) => a.kd, f: K },
    { h: 'Kg líquido', v: (a) => a.kg, f: K },
    { h: 'Quantidade líquida', v: (a) => a.q, f: N },
    { h: 'Valor líquido', v: (a) => a.vl, f: R },
    { h: 'Bonificação (tabela)', v: (a) => a.bon, f: R },
    { h: 'Última compra', v: (a) => a.u },
  ];
  table('t-ps', pc, gr, 6);
  table('t-pp', pc, pq, 6);
  table(
    't-np',
    [
      { h: 'Cliente', v: (a) => cn(a.c) },
      { h: 'Vendedor', v: (a) => vn(a.c) },
      { h: 'Cidade', v: (a) => cd(a.c) },
      { h: 'Kg líquido do item', v: (a) => a.kg, f: K },
      { h: 'Compras no período (R$)', v: (a) => a.vl, f: R },
      { h: 'Última compra (período)', v: (a) => a.u },
      { h: 'Bloqueado', v: (a) => a.bl },
    ],
    np,
    4,
  );
  D.posR = { gr, pq, np };
}
const R2 = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  P2 = (v) => (v * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
const pv = (v) => {
  v = String(v || '')
    .trim()
    .replace('%', '');
  if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.');
  return parseFloat(v) || 0;
};
const lsG = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem(k) || 'null') || d;
    } catch (e) {
      return d;
    }
  },
  lsS = (k, v) => {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  };
const CF = ['p', 'x'],
  CM = ['flex', 'prem', 'adi', 'desc'];
let CB = null;
function com() {
  const d1 = $('#di').value,
    d2 = $('#df').value,
    fi = $('#fi').value,
    ve = $('#ve').value,
    m = new Map();
  let semRot = 0;
  const nv = (k) => {
      let a = m.get(k);
      if (!a) m.set(k, (a = { v: k, ind: 0, dp: new Map() }));
      return a;
    },
    nd = (a, de, fo) => {
      const k = de + '|' + fo;
      let g = a.dp.get(k);
      if (!g) a.dp.set(k, (g = { de, fo, vb: 0, est: 0, dvc: 0, dva: 0, dvo: 0 }));
      return g;
    };
  for (const r of D.ind) {
    if (r.d < d1 || r.d > d2 || (fi && r.f != fi) || (ve && r.v != ve)) continue;
    nv(r.v || '').ind += r.vl;
  }
  for (const r of D.m) {
    if (r.d < d1 || r.d > d2 || (fi && r.f != fi) || (ve && r.v != ve) || !(r.venda || r.dev)) continue;
    if (r.op == 'ED' && !r.rot) semRot++;
    const g = nd(nv(r.v || ''), r.de || '', r.fo || '');
    g.vb += r.venda;
    g.est += r.est;
    g.dvc += r.dvc;
    g.dva += r.dva;
    g.dvo += r.dvo;
  }
  $('#com-av').innerHTML =
    (semRot
      ? `<div class="card" style="margin:8px 0;border-color:var(--bad)"><b style="color:var(--bad)">Atenção:</b> ${N(semRot)} devoluções deste período vieram de arquivos sem a coluna de rotina.</div>`
      : '') +
    (D.ind.length
      ? ''
      : `<div class="card" style="margin:8px 0;border-color:var(--bad)"><b style="color:var(--bad)">Atenção:</b> nenhum arquivo de indenizações foi carregado no período.</div>`);
  {
    const tem = Object.keys(cfgKeys()).some((k) => k.startsWith('com:cfg:') && pv(lsG(k, {}).p) > 0);
    if (!tem || CFGARQ) {
      $('#cfgAv').hidden = false;
      $('#cfgAv').innerHTML =
        (CFGARQ ? 'Configurações lidas do arquivo ' + esc(CFGARQ) + '. ' : '') +
        (tem
          ? ''
          : '<b style="color:var(--bad)">Nenhuma % de comissão salva neste navegador.</b> As % ficam guardadas no navegador e podem se perder (limpeza do navegador, outro perfil ou outra cópia do arquivo). Preencha as % e clique em <b>Salvar configurações</b>; guarde o painel_config.json na pasta dados.');
    }
  }
  CB = { rows: [...m.values()].sort((a, b) => (+a.v || 0) - (+b.v || 0)), per: d1 + '_' + d2 };
  for (const a of CB.rows) {
    a.cfg = lsG('com:cfg:' + a.v, { p: '', x: '' });
    a.mes = lsG('com:mes:' + CB.per + ':' + a.v, { flex: '', prem: '', adi: '', desc: '' });
  }
  const vis = CB.rows.filter((a) => $('#cver').value == 't' || pv(a.cfg.p) > 0 || a.cfg.x),
    inp = (a, k, lg, ph) =>
      `<input data-v="${esc(a.v)}" data-k="${k}" class="${lg ? 'lg' : ''}" inputmode="decimal" placeholder="${ph || ''}" value="${esc((CF.includes(k) ? a.cfg : a.mes)[k])}">`;
  $('#c-com').innerHTML = vis.length
    ? vis
        .map(
          (
            a,
          ) => `<div class="card cm" data-c="${esc(a.v)}"><h2><span>${esc(a.v)} - ${esc(D.ve[a.v]?.vendedor || '(sem vendedor)')}</span><small data-o="pt"></small></h2><table>
<tr><td>Comissão (%)</td><td>${inp(a, 'p', 0, 'ex.: 3')}</td></tr>
<tr><td colspan="2">% por fornecedor ou departamento<br>${inp(a, 'x', 1, 'ex.: f12=5; d3=6')}</td></tr>
<tr><td>Venda bruta</td><td data-o="vb"></td></tr><tr><td>Estornos</td><td data-o="est"></td></tr><tr class="tt"><td>Venda</td><td data-o="venda"></td></tr>
<tr><td>Devoluções com avaria</td><td data-o="dva"></td></tr><tr class="sb"><td>Devoluções sem avaria (não entram)</td><td data-o="dvs"></td></tr><tr><td>Indenizações</td><td data-o="ind"></td></tr><tr class="tt"><td>Troca</td><td data-o="tr"></td></tr>
<tr><td>Flex</td><td>${inp(a, 'flex')}</td></tr><tr><td>% troca</td><td data-o="pt2"></td></tr>
<tr><td>Venda − troca (base)</td><td data-o="base"></td></tr><tr class="tt"><td>Comissão de venda</td><td data-o="cv"></td></tr><tbody data-o="br"></tbody>
<tr><td>Premiação</td><td>${inp(a, 'prem')}</td></tr><tr><td>Adiantamentos</td><td>${inp(a, 'adi')}</td></tr><tr><td>Descontos comerciais</td><td>${inp(a, 'desc')}</td></tr>
<tr class="tt"><td>Total</td><td data-o="tot"></td></tr><tr><td>Troca aceita</td><td data-o="ac"></td></tr><tr><td>Troca a descontar</td><td data-o="td"></td></tr>
<tr class="rc"><td>Total a receber</td><td data-o="rec"></td></tr></table></div>`,
        )
        .join('')
    : '<small>Nenhum RCA com % de comissão. Escolha "Mostrar: Todos os RCAs" e preencha a % de cada vendedor.</small>';
  $('#c-com')
    .querySelectorAll('input')
    .forEach(
      (i) =>
        (i.oninput = () => {
          const a = CB.rows.find((x) => x.v == i.dataset.v),
            k = i.dataset.k;
          if (CF.includes(k)) {
            a.cfg[k] = i.value;
            lsS('com:cfg:' + a.v, a.cfg);
          } else {
            a.mes[k] = i.value;
            lsS('com:mes:' + CB.per + ':' + a.v, a.mes);
          }
          comCalc();
        }),
    );
  comCalc();
}
function comCalc() {
  if (!CB) return;
  const lp = pv($('#clim').value),
    lim = ($('#clim').value.trim() === '' ? 3 : lp) / 100,
    ou = $('#cout').value,
    rows = CB.rows,
    red = (x) => `<span style="color:var(--bad)">${x}</span>`;
  for (const a of rows) {
    const p = pv(a.cfg.p) / 100,
      ex = new Map();
    for (const it of String(a.cfg.x || '').split(';')) {
      const [k, v] = it.split('=');
      if (!k || !k.trim() || v === undefined) continue;
      const t = k.trim().toLowerCase(),
        c = t.replace(/^[fd]\s*/, ''),
        tp = t[0] == 'f' ? 'f' : t[0] == 'd' ? 'd' : D.dp[c] !== undefined || !D.fn[c] ? 'd' : 'f';
      ex.set(tp + ':' + c, pv(v) / 100);
    }
    Object.assign(a, { vb: 0, est: 0, dvc: 0, dva: 0, dvo: 0 });
    const gr = new Map();
    for (const g of a.dp.values()) {
      a.vb += g.vb;
      a.est += g.est;
      a.dvc += g.dvc;
      a.dva += g.dva;
      a.dvo += g.dvo;
      const k = ex.has('f:' + g.fo) ? 'f:' + g.fo : ex.has('d:' + g.de) ? 'd:' + g.de : '',
        x = gr.get(k) || { v: 0, t: 0 };
      x.v += g.vb - g.est - (ou == 'e' ? g.dvo : 0);
      x.t += g.dva + (ou == 't' ? g.dvo : 0);
      gr.set(k, x);
    }
    const x0 = gr.get('') || { v: 0, t: 0 };
    x0.t += a.ind;
    gr.set('', x0);
    a.estt = a.est + (ou == 'e' ? a.dvo : 0);
    a.venda = a.vb - a.estt;
    a.tr = a.dva + (ou == 't' ? a.dvo : 0) + a.ind;
    a.flex = pn(a.mes.flex);
    a.trl = a.tr - a.flex;
    a.pt = a.venda > 0 ? a.trl / a.venda : a.trl > 0 ? 1 : 0;
    a.ac = Math.max(a.venda, 0) * lim;
    a.td = Math.max(a.trl - a.ac, 0);
    a.base = a.venda - a.tr;
    a.br = [...gr]
      .filter(([k, g]) => g.v || g.t)
      .map(([k, g]) => {
        const t = k ? ex.get(k) : p;
        const c = k.slice(2);
        return {
          n: k
            ? k[0] == 'f'
              ? 'Fornecedor ' + (D.fn[c] || '') + ' (' + c + ')'
              : 'Depto ' + (D.dp[c] || '') + ' (' + c + ')'
            : ex.size
              ? 'Restante'
              : 'Comissão',
          t,
          b: g.v - g.t,
          c: (g.v - g.t) * t,
        };
      });
    a.cv = a.br.reduce((s, b) => s + b.c, 0);
    a.pc = a.base ? a.cv / a.base : p;
    a.prem = pn(a.mes.prem);
    a.adi = pn(a.mes.adi);
    a.desc = pn(a.mes.desc);
    a.tot = a.cv + a.prem - a.adi - a.desc;
    a.rec = a.tot - a.td;
    const c = $('#c-com').querySelector(`[data-c="${CSS.escape(a.v)}"]`);
    if (!c) continue;
    c.classList.toggle('z', !(pv(a.cfg.p) > 0 || a.cfg.x));
    const o = (k, h) => {
      const e = c.querySelector(`[data-o="${k}"]`);
      if (e) e.innerHTML = h;
    };
    o('vb', R2(a.vb));
    o('est', a.estt ? '− ' + R2(a.estt) : R2(0));
    o('venda', R2(a.venda));
    o('dva', R2(a.dva));
    o('dvs', R2(a.dvc - a.dva));
    o('ind', R2(a.ind));
    o('tr', R2(a.tr));
    o('pt2', a.pt > lim + 1e-9 ? red(P2(a.pt)) : P2(a.pt));
    o('pt', a.pt > lim + 1e-9 ? red('troca ' + P2(a.pt)) : 'troca ' + P2(a.pt));
    o('base', R2(a.base));
    o('cv', R2(a.cv));
    o(
      'br',
      a.br.length > 1 || ex.size
        ? a.br.map((b) => `<tr class="sb"><td>${esc(b.n)}: ${P2(b.t)} × ${R2(b.b)}</td><td>${R2(b.c)}</td></tr>`).join('')
        : '',
    );
    o('tot', R2(a.tot));
    o('ac', R2(a.ac));
    o('td', a.td > 0.005 ? red('− ' + R2(a.td)) : R2(0));
    o('rec', a.rec < 0 ? red(R2(a.rec)) : R2(a.rec));
    if (!(pv(a.cfg.p) > 0 || a.cfg.x)) {
      o('cv', '<small style="color:var(--bad)">preencha a Comissão (%)</small>');
      o('tot', '—');
      o('rec', '—');
    }
  }
  const pg = rows.filter((a) => pv(a.cfg.p) > 0 || a.cfg.x),
    tv = sm(rows, 'venda'),
    tt = sm(rows, 'tr');
  kpis('#k-com', [
    ['Venda', R(tv), 'bruta ' + R(sm(rows, 'vb')) + ' − estornos ' + R(sm(rows, 'estt'))],
    ['Troca', R(tt), P(tv ? tt / tv : 0) + ' da venda'],
    ['Troca a descontar', R2(sm(pg, 'td')), N(pg.filter((a) => a.td > 0.005).length) + ' RCA acima de ' + P(lim)],
    ['Comissão de venda', R2(sm(pg, 'cv'))],
    ['Premiação − adiant. − descontos', R2(sm(pg, 'prem') - sm(pg, 'adi') - sm(pg, 'desc'))],
    ['Total a pagar', R2(sm(pg, 'rec')), N(pg.length) + ' RCAs com comissão'],
  ]);
  table(
    't-com',
    [
      { h: 'Código', v: (a) => (isNaN(+a.v) || a.v === '' ? a.v : +a.v) },
      { h: 'RCA', v: (a) => D.ve[a.v]?.vendedor || (a.v ? '' : '(sem vendedor)') },
      { h: 'Venda bruta', v: (a) => a.vb, f: R2 },
      { h: 'Estornos', v: (a) => a.estt, f: R2 },
      { h: 'Venda', v: (a) => a.venda, f: R2 },
      { h: 'Devoluções com avaria', v: (a) => a.dva, f: R2 },
      { h: 'Devoluções sem avaria', v: (a) => a.dvc - a.dva, f: R2 },
      { h: 'Outras devoluções', v: (a) => a.dvo, f: R2 },
      { h: 'Indenizações', v: (a) => a.ind, f: R2 },
      { h: 'Troca', v: (a) => a.tr, f: R2 },
      { h: 'Flex', v: (a) => a.flex, f: R2 },
      { h: '% troca', v: (a) => a.pt, f: (x) => (x > lim + 1e-9 ? red(P2(x)) : P2(x)) },
      { h: 'Troca aceita', v: (a) => a.ac, f: R2 },
      { h: 'Troca a descontar', v: (a) => a.td, f: (x) => (x > 0.005 ? red(R2(x)) : R2(x)) },
      { h: '% comissão', v: (a) => a.pc, f: P2 },
      { h: 'Comissão de venda', v: (a) => a.cv, f: R2 },
      { h: 'Premiação', v: (a) => a.prem, f: R2 },
      { h: 'Adiantamentos', v: (a) => a.adi, f: R2 },
      { h: 'Descontos comerciais', v: (a) => a.desc, f: R2 },
      { h: 'Total a receber', v: (a) => a.rec, f: (x) => (x < 0 ? red(R2(x)) : R2(x)) },
    ],
    rows,
    4,
  );
  depoisDaComissao();
}
const dBR = (d) => (d ? String(d).slice(0, 10).split('-').reverse().join('/') : ''),
  pc = (v) => (+v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 4 }) + '%',
  nf2 = (v) => (+v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nfCsv = async (f) => Papa.parse(await f.text(), { header: true, skipEmptyLines: true }).data;
function nf() {
  if (!D.nfF || !Object.keys(D.nfF.cab).length)
    $('#nf-r').innerHTML = '<div class="card" style="margin-top:8px"><b>Nenhum arquivo de notas encontrado.</b></div>';
}
async function nfBusca() {
  const n = $('#nfn').value.trim().replace(/\D/g, ''),
    fi = $('#nff').value.trim(),
    out = $('#nf-r');
  if (!n) {
    out.innerHTML = '<small>Digite o número da nota.</small>';
    return;
  }
  if (!D.nfF || !Object.keys(D.nfF.cab).length) return nf();
  try {
    if (!D.nfCab) {
      out.innerHTML = '<small>Carregando notas...</small>';
      D.nfCab = [];
      D.nfEnt = [];
      for (const k of Object.keys(D.nfF.cab).sort()) D.nfCab.push(...(await nfCsv(D.nfF.cab[k])));
      for (const k of Object.keys(D.nfF.en).sort()) D.nfEnt.push(...(await nfCsv(D.nfF.en[k])));
    }
    const ms = D.nfCab.filter((x) => String(+x.nota) == n && (!fi || String(x.filial) == fi));
    if (!ms.length) {
      const mm = Object.keys(D.nfF.cab).sort();
      out.innerHTML = `<div class="card" style="margin-top:8px">Nota <b>${esc(n)}</b> não encontrada${fi ? ' na filial ' + esc(fi) : ''}. Período disponível: ${mm[0].replace('_', '/')} a ${mm[mm.length - 1].replace('_', '/')}. As notas de entrada (fornecedor) não entram nesta consulta.</div>`;
      return;
    }
    if (ms.length > 1) {
      out.innerHTML =
        '<div class="card nfl" style="margin-top:8px"><b>Encontrei ' +
        ms.length +
        ' notas com esse número. Escolha:</b><br>' +
        ms
          .map(
            (x, i) =>
              `<button data-i="${i}">Filial ${esc(x.filial)} · série ${esc(x.serie)} · ${dBR(x.data_emissao)} · ${esc(nm('cliente', x.cod_cliente))}</button>`,
          )
          .join('') +
        '</div>';
      out.querySelectorAll('button').forEach((b) => (b.onclick = () => nfMostra(ms[+b.dataset.i])));
      return;
    }
    await nfMostra(ms[0]);
  } catch (e) {
    out.innerHTML =
      '<div class="card" style="margin-top:8px;color:var(--bad)">Erro ao ler os arquivos de notas: ' + esc(e.message) + '</div>';
  }
}
async function nfMostra(x) {
  const out = $('#nf-r'),
    mes = String(x.data_emissao).slice(0, 7).replace('-', '_');
  if (!D.nfIt[mes]) {
    out.innerHTML = '<small>Carregando itens da nota...</small>';
    D.nfIt[mes] = D.nfF.it[mes] ? await nfCsv(D.nfF.it[mes]) : [];
  }
  const it = D.nfIt[mes]
    .filter((r) => r.trans_venda == x.trans_venda)
    .map((r) => {
      const o = { ...r };
      for (const k in o) if (/^(quantidade|preco|perc|base|aliq|valor|red)/.test(k)) o[k] = num(o[k]);
      o.total = o.quantidade * o.preco_unit;
      o.icms_calc = (o.base_icms * o.aliq_icms) / 100;
      return o;
    });
  const en = D.nfEnt.filter(
    (e) =>
      (x.trans_venda && (e.trans_venda_orig == x.trans_venda || e.trans_venda_mov == x.trans_venda)) ||
      (x.trans_ent_estorno && e.trans_entrada == x.trans_ent_estorno) ||
      (e.nota_venda &&
        String(+e.nota_venda) == String(+x.nota) &&
        (!e.serie_venda || String(e.serie_venda).trim() == String(x.serie || '').trim()) &&
        (!e.filial || e.filial == x.filial)),
  );
  const tipo = (e) =>
    REST.test(e.rotina || '') || e.trans_entrada == x.trans_ent_estorno
      ? 'Estorno'
      : /devolucao/i.test(e.rotina || '')
        ? 'Devolução'
        : 'Entrada (' + (e.rotina || 'sem rotina') + ')';
  const est = en.filter((e) => /^Estorno/.test(tipo(e))),
    dev = en.filter((e) => /^Devolu/.test(tipo(e)));
  const sit = x.data_cancelamento
    ? ['bad', 'CANCELADA em ' + dBR(x.data_cancelamento)]
    : est.length
      ? ['bad', 'ESTORNADA: entrada nº ' + est.map((e) => +e.nota + ' em ' + dBR(e.data_entrada)).join(', ')]
      : dev.length
        ? ['wr', 'NORMAL, com devolução']
        : ['ok', 'NORMAL'];
  const hd = [
    ['Nota / série', +x.nota + ' / ' + (x.serie || '') + ' (' + (x.especie || '') + ')'],
    ['Filial', x.filial],
    ['Emissão (saída)', dBR(x.data_emissao)],
    ['Entrega', dBR(x.data_entrega)],
    ['Cancelamento', dBR(x.data_cancelamento) || '—'],
    ['Cancelamento na SEFAZ', dBR(x.data_cancel_sefaz) || '—'],
    ['Protocolo de cancelamento', x.protocolo_cancelamento || '—'],
    ['Cliente', nm('cliente', x.cod_cliente)],
    ['RCA', nm('vendedor', x.cod_vendedor)],
    ['CFOP', x.cfop],
    ['Pedido / carregamento', (x.pedido || '—') + ' / ' + (x.carregamento || '—')],
    ['Situação NF-e (código)', x.situacao_nfe || '—'],
    ['Protocolo de autorização', x.protocolo || '—'],
    ['Chave de acesso', '<span style="font-size:11px;word-break:break-all">' + esc(x.chave || '—') + '</span>'],
    ['Valor total', R2(num(x.valor_total))],
    ['Valor de tabela', R2(num(x.valor_tabela))],
    ['Descontos', R2(num(x.valor_desconto))],
    ['Frete / outras desp.', R2(num(x.valor_frete)) + ' / ' + R2(num(x.valor_outras_desp))],
  ];

  const q = (o, f) => o[f] * o.quantidade,
    rb = (o) => (o.perc_red_base > 0 && o.perc_red_base < 100 ? 100 - o.perc_red_base : 0),
    rbs = (o) => (o.perc_red_base_st > 0 && o.perc_red_base_st < 100 ? 100 - o.perc_red_base_st : 0);
  for (const o of it) {
    o.t_bicms = q(o, 'base_icms');
    o.t_icms = (o.t_bicms * o.aliq_icms) / 100;
    o.t_bst = q(o, 'base_st');
    o.t_st = q(o, 'valor_st');
    o.t_pis = q(o, 'valor_pis');
    o.t_cof = q(o, 'valor_cofins');
    o.t_ipi = q(o, 'valor_ipi');
    o.t_bibs = q(o, 'base_ibs_cbs');
    o.t_ibsuf = q(o, 'valor_ibs_uf');
    o.t_ibsmun = q(o, 'valor_ibs_mun');
    o.t_ibs = q(o, 'valor_ibs') || o.t_ibsuf + o.t_ibsmun;
    o.t_cbs = q(o, 'valor_cbs');
  }
  const T = (f) => it.reduce((a, o) => a + o[f], 0);
  const cf = [
    ['ICMS', 't_icms', 'valor_icms'],
    ['PIS', 't_pis', 'valor_pis'],
    ['COFINS', 't_cof', 'valor_cofins'],
    ['IPI', 't_ipi', 'valor_ipi'],
    ['IBS', 't_ibs', 'valor_ibs'],
    ['CBS', 't_cbs', 'valor_cbs'],
  ].map(([l, fi, fc]) => {
    const H = num(x[fc]),
      v = T(fi);
    return { l, H, v, ok: !H || Math.abs(v - H) <= Math.max(0.05, H * 0.01) };
  });
  const cols = [
    { h: 'Código', v: (o) => +o.cod_produto },
    { h: 'Produto', v: (o) => o.produto },
    { h: 'Emb.', v: (o) => o.embalagem },
    { h: 'Qtd', v: (o) => o.quantidade, f: N },
    { h: 'Preço unit.', v: (o) => o.preco_unit, f: nf2 },
    { h: 'Preço tabela', v: (o) => o.preco_tabela, f: nf2 },
    { h: 'Desc. % (− = acréscimo)', v: (o) => o.perc_desconto, f: pc },
    { h: 'Total', v: (o) => o.total, f: R2 },
    { h: 'CFOP', v: (o) => o.cfop },
    { h: 'CST ICMS', v: (o) => o.cst_icms },
    { h: 'NCM', v: (o) => o.ncm },
    { h: 'CEST', v: (o) => o.cest },
    { h: 'Cesta básica', v: (o) => (o.cesta_basica == 'S' ? 'Sim' : o.cesta_basica == 'N' ? 'Não' : o.cesta_basica || '') },
    { h: 'Base ICMS', v: (o) => o.t_bicms, f: R2 },
    { h: 'Redução da base %', v: rb, f: pc },
    { h: 'Alíq. ICMS', v: (o) => o.aliq_icms, f: pc },
    { h: 'ICMS', v: (o) => o.t_icms, f: R2 },
    { h: 'Base ST', v: (o) => o.t_bst, f: R2 },
    { h: 'Redução base ST %', v: rbs, f: pc },
    { h: 'ST', v: (o) => o.t_st, f: R2 },
    { h: 'CST PIS/COFINS', v: (o) => o.cst_pis_cofins },
    { h: 'PIS %', v: (o) => o.aliq_pis, f: pc },
    { h: 'PIS', v: (o) => o.t_pis, f: R2 },
    { h: 'COFINS %', v: (o) => o.aliq_cofins, f: pc },
    { h: 'COFINS', v: (o) => o.t_cof, f: R2 },
    { h: 'IPI %', v: (o) => o.aliq_ipi, f: pc },
    { h: 'IPI', v: (o) => o.t_ipi, f: R2 },
    { h: 'FCP %', v: (o) => o.aliq_fcp, f: pc },
    { h: 'CST IBS/CBS', v: (o) => o.cst_ibs_cbs },
    { h: 'cClassTrib', v: (o) => o.cclasstrib },
    { h: 'Base IBS/CBS', v: (o) => o.t_bibs, f: R2 },
    { h: 'Alíq. IBS', v: (o) => o.aliq_ibs, f: pc },
    { h: 'Red. alíq. IBS UF %', v: (o) => o.red_aliq_ibs_uf, f: pc },
    { h: 'Red. alíq. IBS Mun %', v: (o) => o.red_aliq_ibs_mun, f: pc },
    { h: 'IBS', v: (o) => o.t_ibs, f: R2 },
    { h: 'Alíq. CBS', v: (o) => o.aliq_cbs, f: pc },
    { h: 'Red. alíq. CBS %', v: (o) => o.red_aliq_cbs, f: pc },
    { h: 'CBS', v: (o) => o.t_cbs, f: R2 },
  ];
  out.innerHTML = `<div class="card" style="margin-top:8px"><h2 style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">Nota ${+x.nota} <span class="bdg ${sit[0]}">${esc(sit[1])}</span></h2><div class="nfh">${hd.map(([l, v]) => `<div><small>${l}</small>${/^<span/.test(String(v)) ? v : esc(v)}</div>`).join('')}</div></div>
 <div class="card" style="margin-top:8px"><h2>Notas de entrada ligadas (estornos e devoluções)</h2><div class="w" id="nf-en"></div></div>
 <div class="card" style="margin-top:8px"><h2>Impostos da nota</h2><div class="kp" id="nf-k"></div><small id="nf-cf"></small></div>
 <div class="card" style="margin-top:8px"><h2>Itens (${it.length})</h2><div class="w" id="nf-it"></div></div>`;
  if (en.length)
    table(
      'nf-en',
      [
        { h: 'Tipo', v: tipo },
        { h: 'Nota de entrada', v: (e) => +e.nota },
        { h: 'Série', v: (e) => e.serie },
        { h: 'Data de entrada', v: (e) => dBR(e.data_entrada) },
        { h: 'Emissão', v: (e) => dBR(e.data_emissao) },
        { h: 'Valor', v: (e) => num(e.valor_total), f: R2 },
        { h: 'Rotina', v: (e) => e.rotina },
        { h: 'Chave', v: (e) => e.chave },
      ],
      en,
      3,
    );
  else {
    const mm = Object.keys(D.nfF.en).sort();
    $('#nf-en').innerHTML =
      '<small>Nenhuma nota de entrada ligada a esta venda. ' +
      (mm.length
        ? `Entradas carregadas: ${N(D.nfEnt.length)} notas, de ${mm[0].replace('_', '/')} a ${mm[mm.length - 1].replace('_', '/')}.`
        : '<span style="color:var(--bad)">Nenhum arquivo notas_entradas foi encontrado.</span>') +
      '</small>';
  }
  kpis('#nf-k', [
    ['Base ICMS', R2(T('t_bicms'))],
    ['ICMS', R2(T('t_icms'))],
    ['Base ST', R2(T('t_bst'))],
    ['ST', R2(T('t_st'))],
    ['PIS', R2(T('t_pis'))],
    ['COFINS', R2(T('t_cof'))],
    ['IPI', R2(T('t_ipi'))],
    ['Base IBS/CBS', R2(T('t_bibs'))],
    ['IBS', R2(T('t_ibs')), 'UF ' + R2(T('t_ibsuf')) + ' · Mun ' + R2(T('t_ibsmun'))],
    ['CBS', R2(T('t_cbs'))],
  ]);
  const bad = cf.filter((c) => !c.ok);
  $('#nf-cf').innerHTML = !it.length
    ? '<span style="color:var(--bad)">Itens desta nota não encontrados (arquivo notas_itens do mês ausente).</span>'
    : 'Impostos somados a partir dos itens (mesmo cálculo do XML).' +
      (bad.length
        ? ' <span style="color:var(--bad)">Atenção: o total gravado no cabeçalho da nota é diferente em ' +
          bad.map((c) => c.l + ' (itens ' + R2(c.v) + ' × cabeçalho ' + R2(c.H) + ')').join(', ') +
          '. Confira com o XML.</span>'
        : '');
  table('nf-it', cols, it, 0);
}
function render() {
  const f = { res, ana, est, rec: receber, pag: pagar, frn, pos, com, nf }[tab];
  if (f) f();
  depoisDeDesenhar();
}

const TOD = ['di', 'df', 'fi', 've', 'de', 'fo', 'cl', 'pr'],
  TABF = {
    res: TOD,
    ana: TOD,
    frn: TOD,
    rec: TOD,
    pos: ['di', 'df', 'fi', 've', 'cl'],
    com: ['di', 'df', 'fi', 've'],
    est: ['fi', 'de', 'fo', 'pr'],
    pag: ['di', 'df', 'fo'],
    nf: [],
  };
function vis() {
  const a = TABF[tab] || TOD;
  $('#tf').hidden = !a.length;
  $('#tf')
    .querySelectorAll('[data-f]')
    .forEach((l) => (l.hidden = !a.includes(l.dataset.f)));
}
const opts = (el, vals, l) => {
  el.innerHTML =
    '<option value="">Todos</option>' +
    [...vals]
      .filter(Boolean)
      .sort((a, b) => a - b || (a > b) - (a < b))
      .map((v) => `<option value="${esc(v)}">${esc(l(v))}</option>`)
      .join('');
};
function init() {
  ult();
  $('#msg').hidden = true;
  $('#app').hidden = false;
  opts($('#fi'), new Set([...D.m, ...D.e, ...D.r].map((r) => r.f)), (v) => 'Filial ' + v);
  opts($('#ve'), new Set(D.m.map((r) => r.v)), (v) => D.ve[v]?.vendedor || v);
  opts($('#de'), Object.keys(D.dp), (v) => D.dp[v]);
  opts($('#fo'), Object.keys(D.fn), (v) => D.fn[v]);
  const dn = Object.keys(DIM),
    o = (l) => l.map((d) => `<option>${d}</option>`).join('');
  $('#a1').innerHTML = o(dn);
  $('#a1').value = 'cliente';
  $('#a2').innerHTML = '<option value="">— nenhuma —</option>' + o(dn);
  $('#am').innerHTML = Object.entries(MET)
    .map(([k, v]) => `<option value="${k}">${v[0]}</option>`)
    .join('');
  $('#e1').innerHTML = o(Object.keys(ESTD));
  const mx = D.m.reduce((m, r) => (r.d > m ? r.d : m), '') || new Date().toISOString().slice(0, 10);
  $('#df').value = mx;
  $('#di').value = mx.slice(0, 8) + '01';
  aoCarregar();
  pl();
  ir(tab);
}
$('#pick').onchange = (e) => {
  window.limpaDemo?.();
  window.PERIODO = '';
  load([...e.target.files]);
};
async function load(fs) {
  D.nfF = { cab: {}, it: {}, en: {} };
  D.nfCab = null;
  D.nfEnt = null;
  D.nfIt = {};
  for (const f of fs) {
    const pt = f.webkitRelativePath || f.name,
      mm = f.name.match(/^notas(_itens|_entradas)?_(\d{4}_\d{2})\.csv$/i);
    if (!mm || /historico|(^|\/)_|\/analises\//i.test(pt)) continue;
    const g = mm[1] ? (mm[1].toLowerCase() == '_itens' ? 'it' : 'en') : 'cab',
      o = D.nfF[g][mm[2]];
    if (!o || pt.length < (o.webkitRelativePath || o.name).length) D.nfF[g][mm[2]] = f;
  }
  const cfF = fs.filter((f) => /^painel_config.*\.json$/i.test(f.name)).sort((a, b) => (b.lastModified || 0) - (a.lastModified || 0))[0];
  CFGARQ = '';
  if (cfF)
    try {
      const j = JSON.parse(await cfF.text());
      CFGARQ = (cfF.webkitRelativePath || cfF.name) + ' (' + cfgApply(j.dados, 0) + ' itens restaurados)';
    } catch (e) {
      CFGARQ = 'erro ao ler ' + cfF.name;
    }
  const USE =
      /^(ultima_execucao\.txt|(movimentos|indenizacoes)_\d{4}_\d{2}\.csv|(estoque|receber|pagar)_atual\.csv|(produtos|clientes|vendedores)\.csv)$/i,
    uni = new Map();
  for (const f of fs) {
    const pt = f.webkitRelativePath || f.name;
    if (!USE.test(f.name) || /historico|(^|\/)_|\/analises\//i.test(pt)) continue;
    const o = uni.get(f.name.toLowerCase());
    if (!o || pt.length < (o.webkitRelativePath || o.name).length) uni.set(f.name.toLowerCase(), f);
  }
  fs = [...uni.values()];
  D.m = [];
  D.e = [];
  D.r = [];
  D.pg = [];
  D.ind = [];
  D.dp = {};
  D.fn = {};
  D.hoje = '';
  $('#msg').textContent = 'Lendo arquivos...';
  try {
    for (const f of fs) {
      const n = f.name.toLowerCase();
      if (n == 'ultima_execucao.txt') {
        const t = (await f.text()).trim().split(';');
        if (!t[0]) {
          $('#upd').textContent = 'Data da atualização indisponível';
          continue;
        }
        D.hoje = t[0].slice(0, 10);
        $('#upd').textContent = 'Atualizado em ' + t[0] + (t[1] == 'drive' ? '' : /erros=0/.test(t[1] || '') ? '' : ' ⚠ ' + (t[1] || ''));
        continue;
      }
      if (!n.endsWith('.csv')) continue;
      const rows = Papa.parse(await f.text(), { header: true, skipEmptyLines: true }).data;
      if (n.startsWith('movimentos_')) for (const r of rows) D.m.push(mapM(r));
      else if (n.startsWith('indenizacoes_'))
        for (const r of rows) D.ind.push({ d: r.data, f: r.filial, v: r.cod_vendedor, c: r.cod_cliente, vl: num(r.valor) });
      else if (n == 'estoque_atual.csv')
        D.e = rows.map((r) => ({
          f: r.filial,
          p: r.cod_produto,
          qg: num(r.qt_gerencial),
          qf: num(r.qt_fiscal),
          qr: num(r.qt_reservada),
          qb: num(r.qt_bloqueada),
          qi: num(r.qt_indenizada),
          qd: num(r.qt_disponivel),
          vl: num(r.valor_estoque),
          kg: num(r.kg_estoque),
          ds: r.data_ultima_saida,
        }));
      else if (n == 'receber_atual.csv')
        D.r = rows.map((r) => ({
          f: r.filial,
          c: r.cod_cliente,
          v: r.cod_vendedor,
          vl: num(r.valor),
          vp: num(r.valor_pago),
          es: num(r.valor_estorno),
          dd: num(r.valor_desconto),
          mu: num(r.valor_multa),
          dup: r.duplicata,
          pa: r.parcela,
          cb: r.cod_cobranca,
          de: r.cod_depto,
          em: r.data_emissao,
          at: num(r.dias_atraso),
          dv: r.data_vencimento,
          dp: r.data_pagamento,
        }));
      else if (n == 'pagar_atual.csv')
        D.pg = rows.map((r) => ({
          fo: r.cod_fornecedor,
          nome: r.fornecedor,
          cta: r.cod_conta,
          hist: r.historico,
          vp: num(r.valor_pago),
          dd: num(r.desconto_financeiro),
          vl: num(r.valor),
          at: num(r.dias_atraso),
          dv: r.data_vencimento,
          dp: r.data_pagamento,
        }));
      else if (n == 'produtos.csv') {
        D.pr = idx(rows, 'cod_produto');
        for (const r of rows) {
          D.dp[r.cod_departamento] = r.departamento;
          D.fn[r.cod_fornecedor] = r.fornecedor;
        }
      } else if (n == 'clientes.csv') D.cl = idx(rows, 'cod_cliente');
      else if (n == 'vendedores.csv') D.ve = idx(rows, 'cod_vendedor');
    }
    for (const r of D.ind) D.m.push(mapI(r));
    init();
  } catch (err) {
    $('#msg').hidden = false;
    $('#msg').textContent = 'Erro ao ler os arquivos: ' + err.message;
  }
}
async function driveList(id, key, path) {
  let out = [],
    tok = '';
  do {
    const q = encodeURIComponent("'" + id + "' in parents and trashed=false"),
      r = await fetch(
        'https://www.googleapis.com/drive/v3/files?q=' +
          q +
          '&fields=nextPageToken,files(id,name,mimeType,modifiedTime)&pageSize=1000&key=' +
          key +
          (tok ? '&pageToken=' + tok : ''),
      );
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && j.error.message) || 'erro ' + r.status);
    tok = j.nextPageToken || '';
    for (const f of j.files) {
      if (f.mimeType == 'application/vnd.google-apps.folder') {
        if (!/historico/i.test(f.name)) out.push(...(await driveList(f.id, key, path + f.name + '/')));
      } else out.push({ id: f.id, name: f.name, path: path + f.name, mt: f.modifiedTime });
    }
  } while (tok);
  return out;
}
$('#gd').onclick = async () => {
  const m = $('#gl').value.match(/folders\/([\w-]+)|[?&]id=([\w-]+)/),
    key = $('#gk').value.trim();
  if (!m || !key) {
    $('#msg').hidden = false;
    $('#msg').textContent = 'Informe o link da pasta e a chave de API do Google.';
    return;
  }
  try {
    localStorage.setItem('gk', key);
    localStorage.setItem('gl', $('#gl').value);
  } catch (e) {}
  $('#msg').hidden = false;
  $('#msg').textContent = 'Buscando arquivos no Google Drive...';
  try {
    const fl = await driveList(m[1] || m[2], key, '');
    load(
      fl.map((f) => ({
        name: f.name,
        webkitRelativePath: f.path,
        text: async () => {
          if (/ultima_execucao/i.test(f.name)) {
            const d = f.mt ? new Date(f.mt) : null,
              z = (n) => String(n).padStart(2, '0');
            return d
              ? `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())};drive`
              : '';
          }
          let err = '';
          const opc = false;
          for (let t = 1; t <= 4; t++) {
            $('#msg').textContent = 'Baixando ' + f.path + (t > 1 ? ' (tentativa ' + t + ' de 4)' : '') + '...';
            try {
              const r = await fetch('https://www.googleapis.com/drive/v3/files/' + f.id + '?alt=media&key=' + key);
              if (r.ok) return r.text();
              err = 'erro ' + r.status;
              if (r.status == 404) break;
            } catch (e) {
              err = e.message;
            }
            await new Promise((ok) => setTimeout(ok, [0, 2000, 5000, 10000][t]));
          }
          if (opc) return '';
          throw new Error(
            'não consegui baixar ' + f.path + ' (' + err + '). Tente de novo em alguns minutos, ou use Selecionar pasta de dados.',
          );
        },
      })),
    );
  } catch (err) {
    $('#msg').textContent = 'Erro no Google Drive: ' + err.message;
  }
};
try {
  $('#gk').value = localStorage.getItem('gk') || '';
  $('#gl').value = localStorage.getItem('gl') || $('#gl').value;
} catch (e) {}
['di', 'df', 'fi', 've', 'de', 'fo', 'cl', 'pr', 'a1', 'a2', 'am', 'ac', 'e1', 'pi', 'pb', 'rdt', 'pdt'].forEach(
  (i) => ($('#' + i).onchange = render),
);
$('#cout').onchange = () => comCalc();
$('#nfb').onclick = nfBusca;
$('#nfn').onkeydown = (e) => {
  if (e.key == 'Enter') nfBusca();
};
$('#clim').oninput = () => comCalc();
$('#cver').onchange = render;
$('#cfgS').onclick = () => {
  const o = cfgKeys(),
    b = new Blob([JSON.stringify({ salvo: new Date().toISOString(), dados: o }, null, 1)], { type: 'application/json' }),
    a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = 'painel_config.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  $('#cfgAv').hidden = false;
  $('#cfgAv').innerHTML =
    'Arquivo <b>painel_config.json</b> baixado com ' +
    N(Object.keys(o).length) +
    ' itens. Coloque-o na pasta <b>dados</b>: o painel lê esse arquivo sozinho ao abrir a pasta e recupera as % se o navegador perder.';
};
$('#cfgL').onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    const n = cfgApply(j.dados, 1);
    $('#cfgAv').hidden = false;
    $('#cfgAv').innerHTML = N(n) + ' configurações carregadas de ' + esc(f.name) + '.';
    render();
  } catch (err) {
    $('#cfgAv').hidden = false;
    $('#cfgAv').textContent = 'Arquivo inválido: ' + err.message;
  }
  e.target.value = '';
};
$('#p1').onchange = () => {
  pl();
  render();
};
let mT;
const mSave = () => {
  if (mKey)
    try {
      localStorage.setItem('meta:' + mKey, JSON.stringify({ c: $('#mtc').value, k: $('#mtk').value, b: $('#mtb').value }));
    } catch (e) {}
  clearTimeout(mT);
  mT = setTimeout(render, 300);
};
$('#mtc').oninput = $('#mtk').oninput = $('#mtb').onchange = mSave;
$('#rs').onclick = () => {
  for (const i of ['fi', 've', 'de', 'fo', 'cl', 'pr']) $('#' + i).value = '';
  render();
};
