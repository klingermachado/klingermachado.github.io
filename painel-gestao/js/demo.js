{
  const gerarDemo = (fim) => {
    let s = 20261222;
    const rnd = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const entre = (a, b) => a + rnd() * (b - a),
      esc = (a) => a[Math.floor(rnd() * a.length)];
    const normal = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.28318 * rnd());
    const DIA = 864e5,
      iso = (t) => new Date(t).toISOString().slice(0, 10),
      T = (d) => Date.parse(d),
      ini = Date.parse(new Date(Date.parse(fim) - 755 * DIA).toISOString().slice(0, 8) + '01'),
      ate = T(fim);
    const verao = (m) => [1.25, 1.2, 1.05, 0.95, 0.85, 0.8, 0.8, 0.88, 0.95, 1.05, 1.15, 1.3][m],
      inverno = (m) => [0.8, 0.82, 0.92, 1, 1.12, 1.2, 1.22, 1.15, 1.02, 0.95, 0.9, 0.95][m];
    const deptos = [
      [
        'Laticínios',
        0.3,
        0.2,
        () => 1,
        [
          'Queijo muçarela peça 4 kg',
          'Queijo prato peça 3 kg',
          'Requeijão balde 3,6 kg',
          'Requeijão copo 200 g',
          'Manteiga 200 g',
          'Creme de leite 1 kg',
          'Iogurte morango 1 kg',
          'Iogurte natural 170 g',
          'Queijo colonial 700 g',
          'Parmesão ralado 50 g',
        ],
      ],
      [
        'Congelados',
        0.22,
        0.27,
        inverno,
        [
          'Batata pré-frita 2 kg',
          'Pão de queijo 1 kg',
          'Lasanha bolonhesa 600 g',
          'Pizza calabresa 460 g',
          'Empanado de frango 1 kg',
          'Hambúrguer bovino 672 g',
          'Pão de alho 400 g',
          'Legumes ao vapor 300 g',
        ],
      ],
      [
        'Frios e embutidos',
        0.2,
        0.22,
        () => 1,
        [
          'Presunto cozido 3,5 kg',
          'Mortadela 3 kg',
          'Salame italiano 700 g',
          'Peito de peru 2,5 kg',
          'Bacon em cubos 1 kg',
          'Linguiça calabresa 2,5 kg',
          'Salsicha 3 kg',
        ],
      ],
      [
        'Bebidas',
        0.12,
        0.3,
        verao,
        ['Suco integral de uva 1,5 L', 'Suco de laranja 900 mL', 'Água de coco 1 L', 'Bebida láctea 1 L', 'Chá gelado 1,5 L'],
      ],
      [
        'Massas',
        0.1,
        0.29,
        inverno,
        ['Massa fresca talharim 500 g', 'Nhoque 500 g', 'Ravióli de queijo 400 g', 'Massa de pastel 500 g', 'Capeletti de frango 400 g'],
      ],
      ['Sobremesas', 0.06, 0.34, verao, ['Pudim 110 g', 'Sorvete creme 1,5 L', 'Açaí 1 L', 'Mousse de chocolate 200 g']],
    ];
    const produtos = {},
      vendedores = {},
      clientes = {},
      P = [];
    let cp = 100;
    deptos.forEach(([dn, peso, mg, saz, ps], i) =>
      ps.forEach((nome, j) => {
        const cod = String(++cp),
          un = /kg/.test(nome) ? parseFloat(nome.match(/([\d,]+) kg/)[1].replace(',', '.')) : /L$/.test(nome) ? 1 : 0.35;
        const custo = +(un * entre(9, 26) + 2).toFixed(2),
          forn = String(1 + ((i * 2 + (j % 3)) % 11));
        const o = {
          cod,
          nome,
          de: String(i + 1),
          dn,
          fo: forn,
          fn: 'Fornecedor ' + forn.padStart(2, '0'),
          kg: un,
          custo,
          preco: +(custo / (1 - mg * entre(0.8, 1.2))).toFixed(2),
          w: (peso * entre(0.4, 1.6)) / ps.length,
          saz,
          fim: 0,
        };
        P.push(o);
        produtos[cod] = { nome, de: o.de, dn, fo: forn, fn: o.fn };
      }),
    );

    [9, 17, 41 % P.length].forEach((i) => P[i] && (P[i].fim = ate - entre(100, 170) * DIA));
    ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gisele', 'Hugo'].forEach((n, i) => (vendedores[i + 1] = n));
    const forca = [1.35, 0.9, 1.15, 0.75, 1.05, 0.8, 1.25, 0.95],
      reg = ['Norte', 'Sul', 'Litoral', 'Serra', 'Planalto'],
      tipos = ['Mercado', 'Mercado', 'Supermercado', 'Padaria', 'Restaurante', 'Conveniência'];
    const mov = [],
      notas = [];
    let nota = 5000;
    for (let i = 1; i <= 230; i++) {
      const c = String(1000 + i),
        v = 1 + Math.floor(rnd() * 8),
        tp = esc(tipos),
        tam = Math.exp(normal() * 0.75) * (tp == 'Supermercado' ? 2.6 : 1) * forca[v - 1];
      clientes[c] = { nome: `${tp} ${String(i).padStart(3, '0')}`, reg: reg[(v + (rnd() < 0.3 ? 1 : 0)) % 5], v: String(v) };
      const f = v % 3 == 0 ? '2' : '1',
        passo = entre(6, 19),
        gosto = P.map((p) => p.w * Math.exp(normal() * 0.7));
      const novo = rnd() < 0.1 ? ini + entre(60, 700) * DIA : ini + entre(0, 12) * DIA,
        sai = rnd() < 0.11 ? ate - entre(28, 330) * DIA : Infinity;
      const gt = gosto.reduce((a, b) => a + b),
        atraso = rnd() < 0.13 ? entre(8, 38) : entre(-3, 3);
      for (let t = novo; t <= ate && t <= sai; t += passo * entre(0.7, 1.3) * DIA) {
        let d = t;
        const w = new Date(d).getUTCDay();
        if (w == 0 || w == 6) d += (w ? -1 : 1) * (1 + Math.floor(rnd() * 4)) * DIA;
        if (d > ate) break;
        d = Math.max(d, ini);
        const data = iso(d),
          mes = new Date(d).getUTCMonth(),
          anos = (d - ini) / (365 * DIA),
          cresc = 1 + 0.01 * anos,
          n = 3 + Math.floor(rnd() * 5),
          num = String(++nota),
          vistos = new Set();
        let tot = 0;
        for (let k = 0; k < n; k++) {
          let r = rnd() * gt,
            x = 0;
          while (r > gosto[x] && x < P.length - 1) r -= gosto[x++];
          const p = P[x];
          if (vistos.has(x) || (p.fim && d > p.fim)) continue;
          vistos.add(x);
          const infl = 1 + 0.05 * anos,
            alta = p.de == '1' && d > ate - 95 * DIA ? 1.07 : 1;
          const q = Math.max(1, Math.round(tam * p.saz(mes) * cresc * entre(5, 26) * Math.sqrt(14 / p.preco)));
          const vl = +(q * p.preco * infl * entre(0.955, 1)).toFixed(2),
            cu = +(q * p.custo * infl * alta).toFixed(2),
            kg = +(q * p.kg).toFixed(2);
          mov.push({ d: data, f, c, v: String(v), p: p.cod, t: 'S', nt: num, q, kg, vl, cu });
          tot += vl;
          if (rnd() < 0.035) {
            const y = entre(0.15, 0.8),
              dv = iso(Math.min(ate, d + entre(1, 9) * DIA));
            mov.push({
              d: dv,
              f,
              c,
              v: String(v),
              p: p.cod,
              t: 'ED',
              nt: num,
              q: Math.max(1, Math.round(q * y)),
              kg: kg * y,
              vl: +(vl * y).toFixed(2),
              cu: +(cu * y).toFixed(2),
            });
          }
        }
        if (tot) notas.push({ d, f, c, v: String(v), tot, atraso });
      }
    }
    const dias = (t) => Math.round((ate - T(iso(t))) / DIA);
    const receber = notas
      .filter((n) => n.d > ate - 400 * DIA)
      .map((n) => {
        const dv = n.d + 28 * DIA,
          ruim = rnd() < 0.007,
          pg = dv + (n.atraso + entre(-2, 3)) * DIA,
          aberto = pg > ate || ruim;
        return {
          f: n.f,
          c: n.c,
          v: n.v,
          vl: +n.tot.toFixed(2),
          dv: iso(dv),
          dp: aberto ? '' : iso(pg),
          at: aberto ? Math.max(0, dias(dv)) : 0,
        };
      });
    const pagar = [];
    const sem = {};
    mov.forEach((m) => {
      if (m.t == 'S' && T(m.d) > ate - 200 * DIA) {
        const k = Math.floor((ate - T(m.d)) / (7 * DIA)) + '|' + produtos[m.p].fo;
        sem[k] = (sem[k] || 0) + m.cu;
      }
    });
    for (const k in sem) {
      const [w, fo] = k.split('|'),
        dv = ate - (w * 7 - entre(24, 34)) * DIA,
        ab = dv > ate || rnd() < 0.02;
      pagar.push({
        fo,
        fn: 'Fornecedor ' + fo.padStart(2, '0'),
        vl: +(sem[k] * entre(0.95, 1.04)).toFixed(2),
        dv: iso(dv),
        dp: ab ? '' : iso(dv),
        at: ab ? Math.max(0, dias(dv)) : 0,
      });
    }
    for (let w = 0; w < 12; w++)
      pagar.push({
        fo: '90',
        fn: 'Folha, impostos e frete',
        vl: +entre(38e3, 62e3).toFixed(2),
        dv: iso(ate + (w * 7 + 3) * DIA),
        dp: '',
        at: 0,
      });
    const saida = {},
      ult = {};
    mov.forEach((m) => {
      if (m.t == 'S') {
        if (T(m.d) > ate - 60 * DIA) saida[m.f + m.p] = (saida[m.f + m.p] || 0) + m.q;
        if (!(ult[m.f + m.p] > m.d)) ult[m.f + m.p] = m.d;
      }
    });
    const estoque = [];
    for (const f of ['1', '2'])
      P.forEach((p) => {
        const g = (saida[f + p.cod] || 0) / 60,
          cob = rnd() < 0.14 ? entre(0, 6) : rnd() < 0.15 ? entre(46, 95) : entre(8, 42),
          q = Math.round(p.fim ? entre(120, 420) : g * cob);
        estoque.push({ f, p: p.cod, q, vl: +(q * p.custo * 1.1).toFixed(2), ds: ult[f + p.cod] || '' });
      });

    const real = {};
    mov.forEach((m) => {
      const k = m.v + '|' + m.d.slice(0, 7);
      real[k] = (real[k] || 0) + (m.t == 'S' ? m.vl : -m.vl);
    });
    const metas = {};
    for (const k in real) {
      const [v, m] = k.split('|'),
        a = real[v + '|' + (m.slice(0, 4) - 1) + m.slice(4)];
      metas[k] = Math.round((a ? a * 1.075 * entre(0.97, 1.03) : real[k] * entre(0.94, 1.08)) / 1000) * 1000;
    }
    return { demo: true, fim, mov, produtos, clientes, vendedores, estoque, receber, pagar, metas, status: '' };
  };

  const csv = (cab, rows) =>
      [
        cab.join(','),
        ...rows.map((r) =>
          r.map((v) => (/[",\n]/.test(String(v ?? '')) ? '"' + String(v).replace(/"/g, '""') + '"' : (v ?? ''))).join(','),
        ),
      ].join('\n'),
    arq = (p, f) => ({ name: p.split('/').pop(), webkitRelativePath: 'dados/' + p, text: async () => (typeof f == 'function' ? f() : f) });
  window.limpaDemo = () => {
    try {
      for (const k of JSON.parse(localStorage.getItem('demo') || '[]')) localStorage.removeItem(k);
      localStorage.removeItem('demo');
    } catch {}
  };
  const fim = new Date(Date.now() - 864e5).toISOString().slice(0, 10),
    G = gerarDemo(fim),
    fs = [],
    h = (s) => {
      let x = 7;
      for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) >>> 0;
      return (x % 1000) / 1000;
    };
  const meses = {};
  G.mov.forEach((m, i) => {
    const est = m.t == 'ED' && h(i) < 0.2;
    (meses[m.d.slice(0, 7)] ??= []).push([
      m.d,
      m.f,
      m.nt,
      m.t,
      m.c,
      m.v,
      m.p,
      G.produtos[m.p].fo,
      G.produtos[m.p].de,
      m.q,
      m.kg.toFixed(2),
      m.vl,
      m.cu,
      (m.vl * 1.04).toFixed(2),
      (m.vl * 0.02).toFixed(2),
      m.t == 'ED' && !est && h(i + 'a') < 0.7 ? m.q : 0,
      m.t == 'S' ? 'VENDA' : est ? 'ESTORNO' : 'DEVOLUCAO',
    ]);
  });
  const nk = Object.keys(meses).sort();
  for (const m of nk) {
    const pk = Object.keys(G.produtos);
    const ult = m == fim.slice(0, 7) ? fim : m + '-26';
    const S = meses[m],
      tot = {};
    S.forEach((r) => {
      if (r[3] == 'S') {
        const t = (tot[r[6]] ??= [0, 0, 0]);
        t[0] += r[9];
        t[1] += r[12];
        t[2] += +r[10];
      }
    });
    pk.forEach(
      (p) =>
        tot[p] &&
        S.push([
          m + '-03',
          '1',
          '',
          'E',
          '',
          '',
          p,
          G.produtos[p].fo,
          G.produtos[p].de,
          tot[p][0],
          tot[p][2].toFixed(2),
          tot[p][1].toFixed(2),
          tot[p][1].toFixed(2),
          0,
          0,
          0,
          'COMPRA',
        ]),
    );
    S.filter((r, i) => r[3] == 'S' && h(m + i) < 0.006).forEach((r) => {
      const x = [...r];
      x[3] = 'SB';
      x[9] = Math.ceil(r[9] * 0.1);
      x[10] = (r[10] * 0.1).toFixed(2);
      x[11] = 0;
      x[12] = (r[12] * 0.1).toFixed(2);
      x[13] = (r[13] * 0.1).toFixed(2);
      S.push(x);
    });
    fs.push(
      arq(
        `movimentos/movimentos_${m.replace('-', '_')}.csv`,
        csv(
          'data,filial,nota,operacao,cod_cliente,cod_vendedor,cod_produto,cod_fornecedor,cod_depto,quantidade,kg,valor,custo,valor_tabela,vl_desconto,qt_avaria,rotina'.split(
            ',',
          ),
          S,
        ),
      ),
    );
    const nts = {};
    S.forEach((r) => {
      if (r[3] == 'S') (nts[r[2]] ??= []).push(r);
    });
    const L = Object.values(nts);
    fs.push(
      arq(
        `indenizacoes/indenizacoes_${m.replace('-', '_')}.csv`,
        csv(
          ['data', 'filial', 'cod_cliente', 'cod_vendedor', 'valor'],
          L.filter((n, i) => h('i' + n[0][2]) < 0.05).map((n) => [
            n[0][0],
            n[0][1],
            n[0][4],
            n[0][5],
            (n.reduce((a, r) => a + r[11], 0) * 0.12).toFixed(2),
          ]),
        ),
      ),
    );
    fs.push(
      arq(`notas/notas_${m.replace('-', '_')}.csv`, () =>
        csv(
          'filial,nota,serie,especie,data_emissao,data_entrega,data_cancelamento,cod_cliente,cod_vendedor,cfop,pedido,carregamento,trans_venda,valor_total,valor_tabela,valor_desconto,valor_icms,valor_pis,valor_cofins'.split(
            ',',
          ),
          L.map((n) => {
            const v = n.reduce((a, r) => a + r[11], 0);
            return [
              n[0][1],
              n[0][2],
              '1',
              'NF',
              n[0][0],
              n[0][0],
              '',
              n[0][4],
              n[0][5],
              '5102',
              '9' + n[0][2],
              '',
              n[0][2],
              v.toFixed(2),
              (v * 1.04).toFixed(2),
              (v * 0.02).toFixed(2),
              (v * 0.12).toFixed(2),
              (v * 0.0165).toFixed(2),
              (v * 0.076).toFixed(2),
            ];
          }),
        ),
      ),
    );
    fs.push(
      arq(`notas_itens/notas_itens_${m.replace('-', '_')}.csv`, () =>
        csv(
          'trans_venda,cod_produto,produto,embalagem,unidade,operacao,quantidade,preco_unit,preco_tabela,perc_desconto,cfop,cst_icms,base_icms,aliq_icms,cst_pis_cofins,aliq_pis,valor_pis,aliq_cofins,valor_cofins'.split(
            ',',
          ),
          L.flat().map((r) => {
            const u = r[11] / r[9];
            return [
              r[2],
              r[6],
              G.produtos[r[6]].nome,
              'UN',
              'UN',
              'S',
              r[9],
              u.toFixed(4),
              (u * 1.04).toFixed(4),
              2,
              '5102',
              '00',
              u.toFixed(4),
              12,
              '01',
              1.65,
              (u * 0.0165).toFixed(5),
              7.6,
              (u * 0.076).toFixed(5),
            ];
          }),
        ),
      ),
    );
    fs.push(
      arq(`notas_entradas/notas_entradas_${m.replace('-', '_')}.csv`, () =>
        csv(
          'filial,trans_entrada,nota,serie,data_entrada,data_emissao,trans_venda_orig,nota_venda,serie_venda,valor_total,rotina'.split(','),
          S.filter((r) => r[3] == 'ED').map((r, i) => [r[1], 'E' + i, '7' + i, '1', r[0], r[0], r[2], r[2], '1', r[11], r[16]]),
        ),
      ),
    );
  }
  fs.push(
    arq(
      'estoque_atual.csv',
      csv(
        'filial,cod_produto,qt_gerencial,qt_fiscal,qt_reservada,qt_bloqueada,qt_indenizada,qt_disponivel,valor_estoque,kg_estoque,data_ultima_saida'.split(
          ',',
        ),
        G.estoque.map((r) => [r.f, r.p, r.q, r.q, 0, 0, 0, r.q, r.vl, r.q, r.ds]),
      ),
    ),
  );
  fs.push(
    arq(
      'receber_atual.csv',
      csv(
        'filial,cod_cliente,cod_vendedor,cod_depto,duplicata,parcela,cod_cobranca,data_emissao,data_vencimento,data_pagamento,valor,valor_pago,dias_atraso'.split(
          ',',
        ),
        G.receber.map((r, i) => [
          r.f,
          r.c,
          r.v,
          '',
          80000 + i,
          1,
          h(i) < 0.7 ? 'BOL' : 'DEP',
          new Date(Date.parse(r.dv) - 28 * 864e5).toISOString().slice(0, 10),
          r.dv,
          r.dp,
          r.vl,
          r.dp ? r.vl : 0,
          r.at,
        ]),
      ),
    ),
  );
  fs.push(
    arq(
      'pagar_atual.csv',
      csv(
        'cod_fornecedor,fornecedor,cod_conta,historico,data_vencimento,data_pagamento,valor,valor_pago,dias_atraso'.split(','),
        G.pagar.map((r) => [
          r.fo,
          r.fn,
          r.fo == '90' ? '5001' : '2001',
          r.fo == '90' ? 'Folha, impostos e frete' : 'Compra de mercadoria',
          r.dv,
          r.dp,
          r.vl,
          r.dp ? r.vl : 0,
          r.at,
        ]),
      ),
    ),
  );
  const cid = {
    Norte: 'Cidade Norte',
    Sul: 'Cidade Sul',
    Litoral: 'Cidade do Litoral',
    Serra: 'Cidade da Serra',
    Planalto: 'Cidade do Planalto',
  };
  fs.push(
    arq(
      'cadastros/produtos.csv',
      csv(
        'cod_produto,produto,cod_fornecedor,fornecedor,cod_departamento,departamento,unidade,custo_ult_ent'.split(','),
        Object.entries(G.produtos).map(([k, p]) => [k, p.nome, p.fo, p.fn, p.de, p.dn, 'UN', 0]),
      ),
    ),
  );
  fs.push(
    arq(
      'cadastros/clientes.csv',
      csv(
        'cod_cliente,cliente,fantasia,cidade,uf,cod_vendedor,bloqueado'.split(','),
        Object.entries(G.clientes).map(([k, c]) => [k, c.nome, c.nome, cid[c.reg], 'SC', c.v, 'N']),
      ),
    ),
  );
  fs.push(arq('cadastros/vendedores.csv', csv(['cod_vendedor', 'vendedor'], Object.entries(G.vendedores))));
  fs.push(arq('ultima_execucao.txt', fim + ' 05:30:00;erros=0'));
  const cfg = {},
    um = {};
  for (const k in G.metas) {
    const [v, m] = k.split('|');
    if (m < fim.slice(0, 7) && nk.indexOf(m) >= nk.length - 13) um[v] = (um[v] || 0) + G.metas[k] / 12;
  }
  for (const v in um) um[v] = Math.round(um[v] / 1000) * 1000;
  for (const v in G.vendedores) {
    cfg['com:cfg:' + v] = JSON.stringify({ p: v == 2 ? '3,5' : '3', x: v == 1 ? 'd6=5' : '' });
    if (um[v]) cfg['meta:venda:' + v] = JSON.stringify({ v: um[v].toLocaleString('pt-BR') });
  }
  cfg['meta:departamento:1'] = JSON.stringify({ c: '200', k: '20.000', b: 'g' });
  try {
    limpaDemo();
    localStorage.setItem('demo', JSON.stringify(Object.keys(cfg).filter((k) => localStorage.getItem(k) === null)));
  } catch {}
  fs.push(arq('painel_config.json', JSON.stringify({ dados: cfg })));
  window.PERIODO = '12';
  load(fs).then(() => {
    document.querySelector('#tit').textContent = 'Distribuidora Exemplo';
    document.querySelector('#upd').textContent = 'Empresa e dados fictícios, para demonstração';
    document.querySelector('#cfgAv').hidden = true;
  });
  document.querySelector('#pick').addEventListener('change', () => (document.querySelector('#tit').textContent = 'Painel de gestão'));
}
