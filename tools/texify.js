// 글자로 적힌 수식(½mv², V_A - V_B, 1/R₁ + 1/R₂ …)을 LaTeX($...$)로 바꾼다.
// 사용: node tools/texify.js <quiz_id ...>         data/<quiz_id>.json 을 직접 고친다
//       node tools/texify.js --list <quiz_id ...>  바뀌는 내용만 보여준다
const fs = require('fs'), path = require('path');

const SUB = '₀₁₂₃₄₅₆₇₈₉', SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const UNITS = ['N·m²/C²', 'kg·m/s²', 'kg·m/s', 'J·s', 'N·s', 'N·m', 'J/cal', 'cal/J', 'm/s²', 'm/s', 'km/h', 'N/C', 'J/C', 'Wh', 'Hz', 'μC', 'cal', 'kg', 'km', 'cm', 'mm', 'nm', 'eV', 'm', 's', 'g', 'N', 'J', 'W', 'V', 'A', 'C', 'Ω', 'K', '℃', 'h'];
const WORDS = new Set(['max', 'sin', 'cos', 'tan', 'mgh', 'Mgh', 'nRT', 'mas', 'hmv', 'mgA', 'mgx', 'min']);
const GREEK = { α: '\\alpha', β: '\\beta', γ: '\\gamma', θ: '\\theta', λ: '\\lambda', μ: '\\mu', π: '\\pi', τ: '\\tau', Φ: '\\Phi', φ: '\\phi', ω: '\\omega', Ω: '\\Omega', Δ: '\\Delta' };
const OPS = { '=': '=', '≈': '\\approx ', '∝': '\\propto ', '<': '<', '>': '>', '≤': '\\le ', '≥': '\\ge ', '≠': '\\ne ', '+': '+', '-': '-', '−': '-', '×': '\\times ', '·': '\\cdot ', ':': ':', '⇒': '\\Rightarrow ', '±': '\\pm ' };
const digits = (s, table) => [...s].map(c => c === '⁻' ? '-' : table.indexOf(c)).join('');

/* ── 낱말로 나누기 ── */
function lex(s) {
  const out = [];
  let i = 0;
  const take = re => { re.lastIndex = i; const m = re.exec(s); if (m) i = re.lastIndex; return m; };
  const unitAt = () => {      // 숫자 뒤에 한 칸 띄고 나오는 단위
    const u = UNITS.find(u => s.startsWith(' ' + u, i) && !/[A-Za-z0-9_₀-₉⁰¹²³⁴-⁹·/]/.test(s[i + 1 + u.length] || ' '));
    if (u) i += 1 + u.length;
    return u;
  };
  const add = (t, v, more) => out.push(Object.assign({ t, v }, more));
  while (i < s.length) {
    let m;
    if (take(/\s+/y)) continue;
    if ((m = take(/\d+(?:\.\d+)?/y))) {
      add('num', m[0]);
      const u = unitAt();
      if (u) out[out.length - 1].unit = u;
    }
    else if (take(/½/y)) add('atom', '\\dfrac{1}{2}');
    else if (take(/√/y)) add('sqrt');
    else if ((m = take(/sin|cos|tan/y))) add('fn', '\\' + m[0] + ' ');
    else if (take(/\(max\)/y) || take(/_max/y)) add('sub', '\\max');
    else if (take(/∞/y)) add('atom', '\\infty ');
    else if (take(/_k,max/y)) add('sub', 'k,\\,\\max');
    else if ((m = take(/_(합성|유리|진공|한계|매질|공기|물)/y))) add('sub', `\\text{${m[1]}}`);
    else if ((m = take(/_([A-Z]{1,2})/y))) add('sub', m[1] === 'P' ? 'p' : `\\mathrm{${m[1]}}`);
    else if ((m = take(/_([a-z0-9])/y))) add('sub', m[1]);
    else if ((m = take(/[₀-₉]+/y))) add('sub', digits(m[0], SUB));
    else if ((m = take(/[ₖₚₙ]/y))) add('sub', { 'ₖ': 'k', 'ₚ': 'p', 'ₙ': 'n' }[m[0]]);
    else if ((m = take(/⁻?[⁰¹²³⁴-⁹]+/y))) { add('sup', digits(m[0], SUP)); if (out.length > 1 && out[out.length - 2].t === 'num') { const u = unitAt(); if (u) out[out.length - 2].unit = u; } }
    else if ((m = take(/\^(\d)/y))) add('sup', m[1]);
    else if (take(/′/y)) add('prime');
    else if ((m = take(/[A-Za-z]/y))) add('atom', m[0]);
    else if ((m = take(/[α-ωΔΦΩ]/y))) add('atom', GREEK[m[0]] + ' ');
    else if ((m = take(/[()|/]/y))) add(m[0]);
    else if (OPS[s[i]]) { add('op', OPS[s[i]]); i++; }
    else throw new Error('모르는 기호 ' + s[i]);
  }
  return out;
}

const unitTex = u => u.replace(/²/g, '^2').replace(/·/g, '{\\cdot}').replace('μ', '\\mu ').replace('Ω', '\\Omega').replace('℃', '^\\circ C');

/* ── 식 만들기: 나눗셈은 분수로 ── */
function toTex(src) {
  const tk = lex(src);
  let p = 0;
  const peek = () => tk[p] || {};
  const scripts = base => {
    let sub = '', sup = '', prime = '';
    for (;;) {
      const t = peek().t;
      if (t === 'sub' && !sub) sub = tk[p++].v;
      else if (t === 'sup' && !sup) sup = tk[p++].v;
      else if (t === 'prime' && !prime) { p++; prime = "'"; }
      else break;
    }
    return base.trimEnd() + prime + (sub ? `_{${sub}}` : '') + (sup ? `^{${sup}}` : '') + (!prime && !sub && !sup && base.endsWith(' ') ? ' ' : '');
  };
  function factor() {
    const k = peek();
    p++;
    if (k.t === 'num') { const v = scripts(k.v); return { tex: k.unit ? `${v}\\,\\mathrm{${unitTex(k.unit)}}` : v }; }
    if (k.t === 'atom') return { tex: scripts(k.v) };
    if (k.t === 'fn') return { tex: k.v + factor().tex };
    if (k.t === 'sqrt') { const f = factor(); return { tex: `\\sqrt{${f.inner || f.tex}}` }; }
    if (k.t === '(') {
      const e = expr(')');
      if (peek().t !== ')') throw new Error('괄호');
      p++;
      const scripted = peek().t === 'sup' || peek().t === 'sub';
      if (e.pureFrac && !scripted) return { tex: e.tex, inner: e.tex };   // (1/2)at² → 괄호를 뗀다
      return { tex: scripts(/dfrac/.test(e.tex) ? `\\left(${e.tex}\\right)` : `(${e.tex})`), inner: scripted ? null : e.tex };
    }
    if (k.t === '|') {
      const e = expr('|');
      if (peek().t !== '|') throw new Error('절댓값');
      p++;
      return { tex: `|${e.tex}|` };
    }
    throw new Error('순서 ' + k.t);
  }
  function group() {      // 곱셈 기호 없이 붙은 묶음
    const list = [factor()];
    while (['num', 'atom', 'fn', 'sqrt', '('].includes(peek().t)) list.push(factor());
    return { tex: list.map(f => f.tex).join(''), inner: list.length === 1 ? list[0].inner : null };
  }
  function expr(end) {
    let tex = '', n = 0, frac = false;
    while (p < tk.length && peek().t !== end) {
      n++;
      if (peek().t === 'op') { tex += tk[p++].v; continue; }
      let g = group();
      while (peek().t === '/') {
        p++;
        const d = group();
        const flat = f => (f.inner || f.tex).replace(/\\dfrac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2');
        g = { tex: `\\dfrac{${flat(g)}}{${flat(d)}}` };
        frac = true;
      }
      tex += g.tex;
    }
    return { tex, pureFrac: frac && n === 1 };
  }
  const r = expr(null);
  if (p < tk.length) throw new Error('남음');
  return r.tex.trim();
}

/* ── 문장에서 수식 부분 찾기 ── */
const RUN = /(?:_(?:합성|유리|진공|한계|매질|공기|물)|_k,max|\d\.\d|[A-Za-z0-9½√∞₀-₉ₖₚₙ⁰¹²³⁴-⁹⁻^_′α-ωΔΦΩ()|/=≈∝<>≤≥≠+\-−×·:⇒± ℃])+/g;

function trimRun(r) {
  let a = 0, b = r.length;
  for (let again = true; again;) {
    again = false;
    const s = r.slice(a, b);
    let m;
    if ((m = s.match(/^[\s:·)=×+/⇒≈∝<>]+/))) { a += m[0].length; again = true; continue; }
    if ((m = s.match(/[\s:·(=×+\-−/⇒≈∝<>]+$/))) { b -= m[0].length; again = true; continue; }
    const open = [];
    let bad = -1;
    [...s].forEach((c, i) => {
      if (c === '(') open.push(i);
      else if (c === ')') { if (open.length) open.pop(); else if (bad < 0) bad = i; }
    });
    const cut = bad >= 0 ? bad : open.length ? open[0] : -1;
    if (cut >= 0) {
      if (cut < s.length / 2) a += cut + 1; else b = a + cut;
      again = true; continue;
    }
    if (s[0] === '(' && s.endsWith(')')) {      // 전체를 감싼 괄호는 문장 괄호다
      let d = 0, whole = true;
      [...s].forEach((c, i) => { if (c === '(') d++; if (c === ')') { d--; if (!d && i < s.length - 1) whole = false; } });
      if (whole) { a++; b--; again = true; }
    }
  }
  return [a, b];
}

const unitAlt = UNITS.map(u => u.replace(/[/.]/g, '\\$&')).join('|');
// 5 N, 1 N = 1 kg·m/s² 처럼 숫자와 단위뿐이면 글자로 두는 편이 읽기 좋다
const PLAIN = new RegExp(`^(?:[-+−]?[\\d.]+(?: (?:${unitAlt}))?|${unitAlt})(?:\\s*(?:=|×)\\s*(?:[\\d.]+ )?(?:${unitAlt}))*$`);
// 단위끼리 이은 것: (m/s) = kg·m/s, N·m/C
const UNIT_ONLY = new RegExp(`^\\(?(?:${unitAlt})\\)?(?:\\s*[·/=×]\\s*\\(?(?:${unitAlt})\\)?)+$`);
const COMPOUND = /^(?:kx|mgh|Mgh|FS|mg|mv|hf|M|AΔL)$/;
// 물리량으로 쓰인 대문자. 물체 이름(A, B)이나 단위(N, J)와 글자가 같아서 퀴즈마다 정해 둔다
const CAPS = { 'PHY-1-1-1': 'F', 'PHY-1-1-2': 'F', 'PHY-1-1-3': 'FI', 'PHY-1-2-1': 'FWESA', 'PHY-1-2-2': 'QWJ', 'PHY-1-2-3': 'PVTWQUnRAF', 'PHY-2-1-1': 'EQVW', 'PHY-2-1-2': 'WPVRI',
  'PHY-2-2-2': 'BFIL', 'PHY-2-2-3': 'V', 'PHY-3-1-1': 'L', 'PHY-3-1-2-T1': 'Tc', 'PHY-3-1-2-T2': 'Tc', 'PHY-3-1-3-T1': 'WEN', 'PHY-3-1-3-T2': 'WEN', 'PHY-3-2-1': 'E', 'PHY-3-2-3': 'c' };
const isUnit = (s, at, c) => c.length === 1 && (/^ —/.test(s.slice(at + c.length)) && at === 0 || /(?:단위는|단위인|단위|또는) $/.test(s.slice(0, at)) || /^(?: ?\((?:뉴턴|줄|볼트|와트|옴|암페어|쿨롱)|극| 단위)/.test(s.slice(at + c.length)) || /회\/$/.test(s.slice(0, at)) || (/[(]$/.test(s.slice(0, at)) && 'smNJKVWC'.includes(c) && s[at + c.length] === ')' && /(?:초|시간|질량|거리|절대 온도)\s?\($/.test(s.slice(0, at))));
const LONE = /^(?:[mvsatfhkxnrqdgyp]|v′|[α-ωΦ]|Δ)$/;   // 홀로 나온 물리량 기호 (소문자·그리스 문자)

function convert(s, log, id = '') {
  if (s.includes('$')) return s.split(/(\$[^$]*\$)/).map((p, i) => i % 2 ? p : convert(p, log, id)).join('');
  if (/^[A-Z]$/.test(s) ) return s;
  s = s.replace(/([a-z]) \(M > m\)/g, '$1 ($$M>m$$)');
  if (s.includes('$')) return convert(s, log, id);
  return s.replace(RUN, (run, at) => {
    const [a, b] = trimRun(run);
    const core = run.slice(a, b);
    const cap = /^[A-Zc]$/.test(core) && (CAPS[id] || '').includes(core);
    if (!core || (PLAIN.test(core) && !LONE.test(core) && !cap) || UNIT_ONLY.test(core) || /^형/.test(s.slice(at + b)) || isUnit(s, at + a, core) || /^1 Hz = 1$/.test(core)) return run;
    const words = core.replace(/_k,max|_(?:합성|유리|진공|한계|매질|공기|물)/g, '').match(/[A-Za-z]{3,}/g) || [];
    if (words.some(w => !WORDS.has(w) && !UNITS.includes(w))) return run;
    let tex;
    const graph = core.match(/^([A-Za-z])-([A-Za-z])$/);
    if (graph) tex = `$${graph[1]}\\text{-}${graph[2]}$`;
    else {
      const hasMath = /[=≈∝<>½√₀-₉ₖₚₙ²³_^/×+−Δ∞±]|\d[a-zλ]|[a-zλ]\d/.test(core);
      if (!hasMath && !cap && !LONE.test(core) && !COMPOUND.test(core)) { if (log && /[A-Za-zα-ω]/.test(core)) log.skip.add(/^[A-Z]$/.test(core) ? id.slice(4) + ':' + core : core); return run; }
      try { tex = `$${toTex(core)}$`; } catch (e) { if (log) log.fail.add(core + '  <- ' + e.message); return run; }
    }
    if (log) { log.map.set(core, tex); if (cap || COMPOUND.test(core) || /^[ms]$/.test(core)) log.caps.push(id.slice(4) + ' ' + s.slice(Math.max(0, at + a - 8), at + a) + '[' + core + ']' + s.slice(at + b, at + b + 5)); }
    
    return run.slice(0, a) + tex + run.slice(b);
  });
}

module.exports = { convert, toTex };
if (require.main === module) {
  const args = process.argv.slice(2), list = args[0] === '--list';
  const log = { map: new Map(), skip: new Set(), fail: new Set(), caps: [] };
  for (const id of list ? args.slice(1) : args) {
    const f = path.join(__dirname, '../data', id + '.json');
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    d.questions.forEach(q => { q.text = convert(q.text, log, id); q.opts = q.opts.map(o => convert(o, log, id)); q.exp = convert(q.exp, log, id); });
    if (!list) fs.writeFileSync(f, `{\n  "meta": ${JSON.stringify(d.meta)},\n  "questions": [\n${d.questions.map(q => '    ' + JSON.stringify(q)).join(',\n')}\n  ]\n}\n`);
  }
  if (list) {
    log.map.forEach((v, k) => console.log(k + '  =>  ' + v));
    console.log('\n== 대문자 기호\n' + log.caps.join(' ¦ ').replace(/\n/g, '⏎'));
    console.log('\n== 그대로 둔 것\n' + [...log.skip].join(' ¦ '));
  }
  console.log('바꾼 식', log.map.size, '/ 못 바꾼 식', log.fail.size);
  log.fail.forEach(x => console.log('  ', x));
}
