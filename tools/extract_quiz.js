// 옛 퀴즈 HTML에서 문항을 꺼내 data/<quiz_id>.json 과 img/<quiz_id>/ 로 옮긴다.
// 사용: node tools/extract_quiz.js <옛 HTML 폴더> <과목 소문자>   예) node tools/extract_quiz.js /tmp/old phy
const fs = require('fs'), path = require('path'), vm = require('vm');
const [src, subject] = process.argv.slice(2);
const root = path.join(__dirname, '..');
const SUBJECT_NAME = { PHY: '물리학', MEC: '역학과 에너지', EMQ: '전자기와 양자' };

function literal(html, name, open, close) {
  const at = html.search(new RegExp(`const ${name}\\s*=`));
  const a = html.indexOf(open, at), b = html.indexOf('\n' + close + ';', a);
  if (at < 0 || a < 0 || b < 0) throw new Error(name + ' 없음');
  return vm.runInNewContext('(' + html.slice(a, b + 2) + ')');
}

const indexFile = path.join(root, 'data/index.json');
const index = fs.existsSync(indexFile) ? JSON.parse(fs.readFileSync(indexFile, 'utf8')) : {};
fs.mkdirSync(path.join(root, 'data'), { recursive: true });

for (const f of fs.readdirSync(src).filter(f => f.startsWith(subject + '-quiz-') && f.endsWith('.html')).sort()) {
  const html = fs.readFileSync(path.join(src, f), 'utf8');
  const m = literal(html, 'QUIZ_META', '{', '}');
  const quiz = literal(html, 'QUIZ', '[', ']');
  const part = (f.match(/_test0?(\d+)\.html$/) || [])[1];
  const id = [m.subjectCode, m.mainNo, m.subNo, m.sectionNo].join('-') + (part ? '-T' + part : '');

  const saveImage = (dataUrl, name) => {
    const [, ext, b64] = dataUrl.match(/^data:image\/(\w+);base64,(.+)$/s);
    const rel = `img/${id}/${name}.${ext}`;
    fs.mkdirSync(path.join(root, 'img', id), { recursive: true });
    fs.writeFileSync(path.join(root, rel), Buffer.from(b64, 'base64'));
    return rel;
  };
  const questions = quiz.map(q => {
    if (!(q.ans >= 1 && q.ans <= q.opts.length)) throw new Error(`${f} ${q.num}번 정답 번호 오류`);
    const o = { num: q.num, text: q.text, opts: q.opts, ans: q.ans, exp: q.exp };
    const n = String(q.num).padStart(2, '0');
    if (q.fig) o.fig = saveImage(q.fig, `q${n}`);
    if (q.sol) o.sol = saveImage(q.sol, `s${n}`);
    return o;
  });
  const meta = {
    id, subjectCode: m.subjectCode, subjectName: SUBJECT_NAME[m.subjectCode] || m.subjectName,
    mainNo: m.mainNo, mainName: m.mainName, subNo: m.subNo, subName: m.subName,
    sectionNo: m.sectionNo, sectionName: m.sectionName, total: questions.length,
  };
  const lines = questions.map(q => '    ' + JSON.stringify(q)).join(',\n');
  fs.writeFileSync(path.join(root, 'data', id + '.json'),
    `{\n  "meta": ${JSON.stringify(meta)},\n  "questions": [\n${lines}\n  ]\n}\n`);
  index[id] = { title: meta.sectionName, total: meta.total, main: `${meta.mainNo}. ${meta.mainName}`, sub: meta.subName };

  // 옛 주소는 새 응시 화면으로 넘긴다
  fs.writeFileSync(path.join(root, f), `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${meta.sectionName} · 물리 퀴즈</title>
<meta http-equiv="refresh" content="0; url=quiz.html?q=${id}">
</head>
<body><a href="quiz.html?q=${id}">퀴즈로 이동</a></body>
</html>
`);
  console.log(id, meta.sectionName, meta.total);
}
fs.writeFileSync(indexFile, '{\n' + Object.keys(index).sort().map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(index[k])}`).join(',\n') + '\n}\n');
