// Claude가 추출한 src/data/rules.json 과 Gemini(Antigravity CLI)가 같은 요강 원문에서
// 독립적으로 추출한 값을 비교해 data/review/ 에 결과를 남긴다.
//
// 사용법: node scripts/crosscheck.mjs [univId ...]
// 필요: Antigravity CLI (agy) 로그인 상태. 경로는 AGY_PATH 환경변수로 바꿀 수 있음.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const AGY = process.env.AGY_PATH ?? path.join(os.homedir(), '.gemini', 'bin', 'agy.exe');
const MODEL = process.env.GEMINI_MODEL ?? 'gemini-4-neon-high';

/** 대학별로 Gemini에게 보여줄 요강 페이지 (pdfplumber 추출본의 PDF 페이지 번호) */
const PAGES = {
  snu: [29, 30, 79, 80],
  yonsei: [23, 24, 25, 26],
  korea: [17, 18],
  sogang: [5, 34, 35],
  skku: [27, 28],
  hanyang: [16, 44, 45, 47],
};

const rules = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/rules.json'), 'utf8'));

function pagesText(univId) {
  const txt = fs.readFileSync(path.join(ROOT, 'data/text', `${univId}_2027_yogang.txt`), 'utf8');
  const parts = txt.replace(/\r\n/g, '\n').split(/\n===== PAGE (\d+) =====\n/);
  const out = [];
  for (let i = 1; i < parts.length; i += 2) {
    if (PAGES[univId].includes(Number(parts[i]))) out.push(`[PDF ${parts[i]}쪽]\n${parts[i + 1]}`);
  }
  return out.join('\n\n');
}

/** 값은 지우고 키 구조만 남긴 스키마 */
function skeleton(v) {
  if (Array.isArray(v)) return typeof v[0] === 'number' ? '[숫자 배열]' : '[문자열 배열]';
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, skeleton(x)]));
  return typeof v === 'number' ? '<숫자>' : typeof v === 'boolean' ? '<true|false>' : '<문자열>';
}

function prompt(univId) {
  const { source, name, ...rest } = rules[univId];
  return [
    `아래는 ${name} 2027학년도 정시 모집요강의 일부(텍스트 추출본)이다.`,
    '정시 일반전형 "자연계열" 모집단위의 수능 성적 환산 규칙을 읽고, 아래 JSON 스키마의 모든 키를 원문 근거로 채워라.',
    '규칙:',
    '- 출력은 JSON 하나만. 설명·코드블록 표시 없이.',
    '- 등급별 배열은 index 0 = 1등급 ... index 8 = 9등급.',
    '- 원문에 없는 값은 null. 추측 금지.',
    '- 각 최상위 키마다 근거를 "_evidence" 객체에 { 키: "원문 인용(짧게)" } 형태로 추가.',
    '',
    '스키마:',
    JSON.stringify(skeleton(rest), null, 2),
    '',
    '원문:',
    pagesText(univId),
  ].join('\n');
}

function askGemini(text) {
  const out = execFileSync(AGY, ['-p', text, '--model', MODEL, '--disable-slash-commands', '--print-timeout', '300s'], {
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
    cwd: os.tmpdir(),
  });
  const m = out.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('JSON 응답 없음:\n' + out.slice(0, 500));
  return JSON.parse(m[0]);
}

const near = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-6 : JSON.stringify(a) === JSON.stringify(b);

function diff(claude, gemini, prefix = '', out = []) {
  if (claude && typeof claude === 'object' && !Array.isArray(claude)) {
    for (const k of Object.keys(claude)) diff(claude[k], gemini?.[k], prefix ? `${prefix}.${k}` : k, out);
  } else {
    out.push({ key: prefix, claude, gemini, match: near(claude, gemini) });
  }
  return out;
}

const targets = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PAGES);
fs.mkdirSync(path.join(ROOT, 'data/review'), { recursive: true });
for (const id of targets) {
  process.stdout.write(`${id}: Gemini 추출 중... `);
  const g = askGemini(prompt(id));
  const { source, name, ...rest } = rules[id];
  const rows = diff(rest, g);
  const mismatches = rows.filter((r) => !r.match);
  fs.writeFileSync(
    path.join(ROOT, 'data/review', `${id}.json`),
    JSON.stringify({ univ: name, source, model: MODEL, checkedAt: new Date().toISOString(), gemini: g, rows }, null, 2),
  );
  console.log(`${rows.length}개 항목 중 불일치 ${mismatches.length}개`);
}
