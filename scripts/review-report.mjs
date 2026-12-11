// data/review/*.json (Claude vs Gemini 비교 결과) + 수동 확인 항목 → REVIEW.md
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const dir = path.join(ROOT, 'data/review');
const manual = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/manual-review.json'), 'utf8'));

const show = (v) => (v === undefined ? '(없음)' : JSON.stringify(v));
const lines = [
  '# 검수 필요 목록',
  '',
  '이 문서는 `npm run review`로 다시 생성됩니다. 각 항목을 원문 PDF(`data/raw/`)와 대조하고 확인란에 체크하세요.',
  '값을 고쳐야 하면 `src/data/rules.json` 또는 `src/data/departments.json`을 수정한 뒤 `npm test`를 실행하세요.',
  '',
  '## 1. Claude ↔ Gemini 추출값 불일치',
  '',
];

let total = 0;
let mism = 0;
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const bad = r.rows.filter((x) => !x.match);
  total += r.rows.length;
  mism += bad.length;
  lines.push(`### ${r.univ} — ${r.rows.length}개 중 ${bad.length}개 불일치 (원문: \`${r.source.file}\` ${r.source.pages}쪽, 모델 ${r.model})`, '');
  if (!bad.length) {
    lines.push('모든 항목 일치.', '');
    continue;
  }
  lines.push('| 확인 | 항목 | Claude (현재 적용값) | Gemini | Gemini 근거 |', '|---|---|---|---|---|');
  for (const b of bad) {
    const top = b.key.split('.')[0];
    const ev = r.gemini?._evidence?.[top] ?? r.gemini?._evidence?.[b.key] ?? '';
    lines.push(`| ☐ | \`${b.key}\` | ${show(b.claude)} | ${show(b.gemini)} | ${String(ev).replace(/\|/g, '/').slice(0, 160)} |`);
  }
  lines.push('');
}
lines.splice(6, 0, `요약: 자동 비교 ${total}개 항목 중 ${mism}개 불일치 (일치 항목은 자동 통과).`, '');

lines.push('## 2. 추출 외 수동 확인 항목', '', '두 모델 비교로 잡을 수 없는, 해석이나 추정이 들어간 부분입니다.', '');
lines.push('| 확인 | 대학 | 항목 | 현재 처리 | 확인 방법 |', '|---|---|---|---|---|');
for (const m of manual.items) lines.push(`| ☐ | ${m.univ} | ${m.item} | ${m.current} | ${m.howToCheck} |`);
lines.push('');

fs.writeFileSync(path.join(ROOT, 'REVIEW.md'), lines.join('\n'));
console.log(`REVIEW.md 생성: 자동 비교 불일치 ${mism}/${total}, 수동 항목 ${manual.items.length}개`);
