import { CONFIG } from '../config';
import { FORMULAS } from './formulas';
import type { Cutoff2026, Department, DeptResult, ScoreInput, Verdict } from './types';

/** 국·수·탐(2과목 평균) 백분위 평균: 어디가·한양대 공개 지표와 같은 정의 */
export function pctAvg(s: ScoreInput): number {
  const inq = (s.inq[0].pct + s.inq[1].pct) / 2;
  return Math.round(((s.kor.pct + s.math.pct + inq) / 3) * 100) / 100;
}

/**
 * 4단계 판정.
 * - 50%·70%컷이 모두 있으면: 50%컷 이상 안정 / 70%~50% 적정 / 70%컷 아래 만점의 margin% 이내 소신 / 그 아래 위험
 * - 기준선이 하나뿐이면(70%컷 또는 상위80% 평균): 기준선+margin 이상 안정 / 기준선 이상 적정 / 기준선-margin 이상 소신 / 위험
 */
export function verdictFor(
  value: number,
  cut: Cutoff2026,
  scaleMax: number,
  marginRate = CONFIG.marginRate,
): { verdict: Verdict; diff: number; diffLabel: string } {
  const margin = scaleMax * marginRate;
  const lines = [cut.cut50, cut.cut70].filter((v): v is number => v !== undefined);
  if (lines.length === 2) {
    const upper = Math.max(...lines);
    const lower = Math.min(...lines);
    const diff = value - lower;
    const verdict: Verdict =
      value >= upper ? '안정' : value >= lower ? '적정' : value >= lower - margin ? '소신' : '위험';
    return { verdict, diff, diffLabel: '70%컷 대비' };
  }
  const line = lines[0] ?? cut.avg80;
  if (line === undefined) return { verdict: '판정불가', diff: 0, diffLabel: '' };
  const diff = value - line;
  const verdict: Verdict =
    value >= line + margin ? '안정' : value >= line ? '적정' : value >= line - margin ? '소신' : '위험';
  return { verdict, diff, diffLabel: cut.avg80 !== undefined ? '상위 80% 평균 대비' : '70%컷 대비' };
}

export function evaluate(univId: string, univName: string, dept: Department, s: ScoreInput): DeptResult {
  const calc = FORMULAS[univId](s, dept);
  const warnings: string[] = [];
  if (dept.ruleChanged) warnings.push('전년 대비 반영방법·모집단위 변경: 비교 신뢰도 낮음');
  if (calc.estimated.length) warnings.push(...calc.estimated);
  const base = { univId, univName, dept, calc, warnings };

  if (calc.ineligible) return { ...base, verdict: '지원불가' };
  const cut = dept.cutoff2026;
  if (!cut) return { ...base, verdict: '판정불가', warnings: [...warnings, '전년도 입결 없음'] };

  const myMetricValue = cut.metric === 'pctAvg' ? pctAvg(s) : calc.score;
  const scaleMax = cut.metric === 'pctAvg' ? 100 : calc.scaleMax;
  if (cut.metric === 'converted' && calc.estimated.length)
    warnings.push('환산점수에 추정값이 포함되어 판정이 달라질 수 있음');
  const v = verdictFor(myMetricValue, cut, scaleMax);
  return { ...base, myMetricValue, verdict: v.verdict, diff: Math.round(v.diff * 100) / 100, diffLabel: v.diffLabel };
}
