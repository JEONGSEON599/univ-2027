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

function sogang(s: ScoreInput, d: Department): CalcResult {
  const est = new Set<string>();
  const table = d.group === '다' ? 'sogang_da' : 'sogang_na';
  const c: [number, number] = [conv(table, s.inq[0], est), conv(table, s.inq[1], est)];
  const { a, b, best } = sogangScore(s.kor.std, s.math.std, c, s.engGrade, s.histGrade);
  const res = base(best, rules.sogang.scaleMax);
  res.estimated = [...est];
  res.notes.push(`A형 ${a} / B형 ${b} 중 높은 점수를 반영했습니다.`);
  return res;
}

// ───────────────────────── 성균관대 ─────────────────────────
type Area = 'kor' | 'math' | 'inq';
interface SkkuVariant {
  basis: string;
  /** 표준점수 반영 모집단위의 탐구 변환표 */
  inqTable?: string;
  kor?: number;
  math?: number;
  inq?: number;
  eng: number;
  best?: { areas: string[]; weights: number[] };
  inqCount: number;
}

/** 공지 기준: 각 연산마다 소수점 셋째 자리에서 반올림 */
function skku(s: ScoreInput, d: Department): CalcResult {
  const R = rules.skku;
  const v = (R.variants as Record<string, SkkuVariant>)[d.variant ?? 'ga_nat'];
  const est = new Set<string>();
  const inq = s.inq
    .map((i) => r2((v.inqTable ? conv(v.inqTable, i, est) : i.pct) * (isScience(i.subject) ? 1 + R.sciBonusRate : 1)))
    .sort((a, b) => b - a);
  const full = v.inqTable ? 200 : 100; // 영역별 기준 만점
  /** 영역 점수 × (반영비율 × 10 / 기준 만점) */
  const part = (a: Area, w: number) => {
    if (a !== 'inq') return r2((v.inqTable ? s[a].std : s[a].pct) * ((w * 10) / full));
    if (!v.inqTable) return r2(inq[0] * R.inqPctWeights[0] * (w / 10)) + r2(inq[1] * R.inqPctWeights[1] * (w / 10));
    return v.inqCount === 1 ? r2(inq[0] * (w / 10)) : r2(r2(inq[0] + inq[1]) * ((w * 10) / full));
  };
  let total = r2(g(v.inqTable ? R.engStd : R.engPct, s.engGrade) * ((v.eng * 10) / full));
  for (const a of ['kor', 'math', 'inq'] as Area[]) if (v[a] !== undefined) total += part(a, v[a] as number);
  if (v.best) {
    const [x, y] = v.best.areas as Area[];
    const [hi, lo] = v.best.weights;
    total += Math.max(part(x, hi) + part(y, lo), part(x, lo) + part(y, hi));
  }
  const res = base(total - g(R.histDeduct, s.histGrade), R.scaleMax);
  res.estimated = [...est];
  return res;
}

// ───────────────────────── 한양대 ─────────────────────────
function hanyang(s: ScoreInput, d: Department): CalcResult {
  const R = rules.hanyang;
  const g2 = d.group as '가' | '나'; // 자연계열은 가·나군만 선발
  const est = new Set<string>();
  const w = R.natWeights;
  const bonus = d.variant === 'nursing' ? 0 : R.sciBonusRate[g2];
  const [low, top] = s.inq
    .map((i) => conv(g2 === '가' ? 'hanyang_ga' : 'hanyang_na', i, est) * (isScience(i.subject) ? 1 + bonus : 1))
    .sort((a, b) => a - b);
  const inq = (top * R.inqTopWeight + low * R.inqLowWeight) / (R.inqMax[g2] * 2);
  const histDeduct = Math.max(0, s.histGrade - R.histFullUntilGradeNat) * R.histDeductPerGrade;
  const score =
    (s.kor.std / R.stdMax) * w.kor * 10 +
    (s.math.std / R.stdMax) * w.math * 10 +
    inq * w.inq * 10 +
    g(R.engScoreNat, s.engGrade) -
    histDeduct;
  const res = base(score, R.scaleMax);
  res.estimated = [...est];
  res.notes.push('수능 90% + 학생부종합평가 10% 중 수능만 1,000점 만점으로 계산했습니다(전형 총점 900점 기준은 ×0.9).');
  return res;
}

export const FORMULAS: Record<string, (s: ScoreInput, d: Department) => CalcResult> = {
  snu,
  yonsei,
  korea: (s) => korea(s),
  sogang,
  skku,
  hanyang,
};
