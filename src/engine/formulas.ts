// 대학별 2027 정시 수능 환산식. 숫자 파라미터는 src/data/rules.json 에서 읽는다.
import rules from '../data/rules.json';
import type { CalcResult, Department, InqScore, ScoreInput } from './types';
import { inqConverted, isScience } from './subjects';

const g = (arr: number[], grade: number) => arr[grade - 1];
const r2 = (n: number) => Math.round(n * 100) / 100;

function base(score: number, scaleMax: number): CalcResult {
  return { score: r2(score), scaleMax, estimated: [], notes: [] };
}

/** 탐구 변환점수(대학 자체 변환표) — 공식 표 공개 전에는 추정 */
function conv(univId: string, inq: InqScore, est: Set<string>): number {
  const { value, estimated } = inqConverted(univId, inq);
  if (estimated) est.add('탐구 변환표준점수 미공개: 응시 과목 표준점수로 대신 계산');
  return value;
}

// ───────────────────────── 서울대 ─────────────────────────
function roman(subject: string): 'I' | 'II' {
  return subject.endsWith('Ⅱ') ? 'II' : 'I';
}
function field(subject: string): string {
  return subject.replace(/[ⅠⅡ]$/, '');
}

export function snuEligibility(s: ScoreInput, snuType: 1 | 2): string | undefined {
  const R = rules.snu;
  if (!R.mathAllowed.includes(s.math.choice)) return `수학 선택과목은 ${R.mathAllowed.join('·')} 중 하나여야 함`;
  if (!s.inq.every((i) => isScience(i.subject))) return '과학탐구 2과목 응시 필수';
  const [a, b] = s.inq;
  const lv = [roman(a.subject), roman(b.subject)].sort().join('+');
  if (lv === 'I+II' && field(a.subject) === field(b.subject))
    return 'Ⅰ+Ⅱ 조합은 서로 다른 분야 과목이어야 함';
  if (snuType === 1 && !s.inq.some((i) => R.type1RequiresOneOf.includes(i.subject)))
    return '물리학Ⅰ·Ⅱ, 화학Ⅰ·Ⅱ 중 1과목 이상 응시 필수 (유형1 모집단위)';
  return undefined;
}

function snu(s: ScoreInput, d: Department): CalcResult {
  const R = rules.snu;
  const inqStd = s.inq[0].std + s.inq[1].std;
  let score =
    s.kor.std * R.korWeight +
    s.math.std * R.mathWeight +
    inqStd * R.inqWeight -
    g(R.engDeduct, s.engGrade) -
    g(R.histDeduct, s.histGrade);
  const allSci = s.inq.every((i) => isScience(i.subject));
  if (allSci) {
    const key = [roman(s.inq[0].subject), roman(s.inq[1].subject)].sort().join('+') as keyof typeof R.sciAdjust;
    score += R.sciAdjust[key] ?? 0;
  }
  const res = base(score, R.scaleMax);
  res.ineligible = snuEligibility(s, d.snuType ?? 2);
  res.notes.push('1단계(수능 100%, 2배수) 점수입니다. 2단계 교과평가(20%)는 반영하지 않았습니다.');
  return res;
}

// ───────────────────────── 연세대 ─────────────────────────
function yonsei(s: ScoreInput, d: Department): CalcResult {
  const R = rules.yonsei;
  const est = new Set<string>();
  const inq = s.inq.reduce((sum, i) => sum + conv('yonsei', i, est) * (isScience(i.subject) ? 1 + R.sciBonusRate : 1), 0);
  const raw =
    s.kor.std * R.korWeight + s.math.std * R.mathWeight + inq * R.inqWeight + g(R.engScore, s.engGrade);
  const med = d.variant === 'med';
  const finalMax = med ? R.finalMaxMed : R.finalMaxNonMed;
  const score = raw * (finalMax / R.rawMax) - g(R.histDeduct, s.histGrade);
  const res = base(score, finalMax);
  res.estimated = [...est];
  res.notes.push(
    med
      ? '의예과: 수능 900점 기준 점수입니다. 학생부(50)·면접(50)은 반영하지 않았습니다.'
      : '수능 950점 기준 점수입니다. 학생부 교과(50점)는 반영하지 않았습니다.',
  );
  return res;
}

// ───────────────────────── 고려대 ─────────────────────────
function korea(s: ScoreInput): CalcResult {
  const R = rules.korea;
  const est = new Set<string>();
  const inq = s.inq.reduce((sum, i) => sum + conv('korea', i, est) * (isScience(i.subject) ? 1 + R.sciBonusRate : 1), 0);
  const sum = s.kor.std * R.korWeight + s.math.std * R.mathWeight + inq * R.inqWeight;
  const score = (sum / R.denominator) * R.scale - g(R.engDeduct, s.engGrade) - g(R.histDeduct, s.histGrade);
  const res = base(score, R.scale);
  res.estimated = [...est];
  return res;
}

// ───────────────────────── 서강대 ─────────────────────────
export function sogangScore(kor: number, math: number, inqConv: [number, number], eng: number, hist: number) {
  const R = rules.sogang;
  const calc = (w: { kor: number; math: number; inq: number }) =>
    r2(kor * w.kor + math * w.math + (inqConv[0] + inqConv[1]) * w.inq + g(R.engScore, eng) + g(R.histScore, hist));
  const a = calc(R.typeA);
  const b = calc(R.typeB);
  return { a, b, best: Math.max(a, b) };
}

function sogang(s: ScoreInput): CalcResult {
  const est = new Set<string>();
  const c: [number, number] = [conv('sogang', s.inq[0], est), conv('sogang', s.inq[1], est)];
  const { a, b, best } = sogangScore(s.kor.std, s.math.std, c, s.engGrade, s.histGrade);
  const res = base(best, rules.sogang.scaleMax);
  res.estimated = [...est];
  res.notes.push(`A형 ${a} / B형 ${b} 중 높은 점수를 반영했습니다.`);
  return res;
}

// ───────────────────────── 성균관대 (세부 산출식 미공개 → 추정) ─────────────────────────
type Area = 'kor' | 'math' | 'inq';
interface SkkuVariant {
  basis: string;
  kor?: number;
  math?: number;
  inq?: number;
  eng: number;
  best?: { areas: string[]; weights: number[] };
  inqCount: number;
}
// 영어 자체 변환점수표는 요강에 없음 → 추정표 (만점 대비 비율)
const SKKU_ENG_EST = [1, 0.97, 0.92, 0.84, 0.74, 0.62, 0.48, 0.32, 0.16];

function skku(s: ScoreInput, d: Department): CalcResult {
  const R = rules.skku;
  const v = (R.variants as Record<string, SkkuVariant>)[d.variant ?? 'ga_nat'];
  const est = new Set<string>(['성균관대 영역별 세부 산출식·영어 변환점수는 수능 후 공지 예정: 만점 대비 비율로 추정']);
  const pctBased = v.basis === '백분위';
  const inqVals = s.inq.map((i) => (pctBased ? i.pct : conv('skku', i, est)));
  const inqNorm =
    v.inqCount === 1 ? Math.max(...inqVals) / 100 : (inqVals[0] + inqVals[1]) / 200;
  const norm: Record<Area, number> = {
    kor: pctBased ? s.kor.pct / 100 : s.kor.std / 200,
    math: pctBased ? s.math.pct / 100 : s.math.std / 200,
    inq: inqNorm,
  };
  let total = g(SKKU_ENG_EST, s.engGrade) * v.eng;
  const fixed: Area[] = ['kor', 'math', 'inq'];
  for (const a of fixed) if (v[a] !== undefined) total += norm[a] * (v[a] as number);
  if (v.best) {
    const sorted = (v.best.areas as Area[]).map((a) => norm[a]).sort((x, y) => y - x);
    total += sorted[0] * v.best.weights[0] + sorted[1] * v.best.weights[1];
  }
  const score = total * 10 - g(R.histDeduct, s.histGrade);
  const res = base(score, R.scaleMax);
  res.estimated = [...est];
  res.notes.push('과탐(최대 5%)·미적분(최대 3%) 가산점은 세부 기준 미공개로 반영하지 않았습니다.');
  return res;
}

// ───────────────────────── 한양대 (세부 산출식 미공개 → 추정) ─────────────────────────
function hanyang(s: ScoreInput): CalcResult {
  const R = rules.hanyang;
  const est = new Set<string>(['한양대 세부 산출식·탐구 가산점은 수능 후 공지 예정: 만점 대비 비율로 추정']);
  const w = R.natWeights;
  const inq = (conv('hanyang', s.inq[0], est) + conv('hanyang', s.inq[1], est)) / 200;
  const histDeduct = Math.max(0, s.histGrade - R.histFullUntilGradeNat) * R.histDeductPerGrade;
  const score =
    (s.kor.std / 200) * w.kor * 10 +
    (s.math.std / 200) * w.math * 10 +
    inq * w.inq * 10 +
    g(R.engScoreNat, s.engGrade) -
    histDeduct;
  const res = base(score, R.scaleMax);
  res.estimated = [...est];
  res.notes.push('수능 90% + 학생부종합평가 10% 중 수능(1000점 환산)만 계산했습니다.');
  return res;
}

export const FORMULAS: Record<string, (s: ScoreInput, d: Department) => CalcResult> = {
  snu,
  yonsei,
  korea: (s) => korea(s),
  sogang: (s) => sogang(s),
  skku,
  hanyang: (s) => hanyang(s),
};
