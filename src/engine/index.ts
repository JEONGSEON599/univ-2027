import data from '../data/departments.json';
import rules from '../data/rules.json';
import { evaluate } from './judge';
import type { Department, DeptResult, ScoreInput } from './types';

export interface University {
  id: string;
  name: string;
  departments: Department[];
}

export const UNIVERSITIES = data.universities as University[];
export const CUTOFF_SOURCES = data._meta.cutoffSources as Record<string, string>;
export const YOGANG_SOURCES = Object.fromEntries(
  UNIVERSITIES.map((u) => [u.id, (rules as Record<string, { source?: { file: string; pages: string } }>)[u.id]?.source]),
);

export function evaluateAll(s: ScoreInput, univIds: string[]): DeptResult[] {
  return UNIVERSITIES.filter((u) => univIds.includes(u.id)).flatMap((u) =>
    u.departments.map((d) => evaluate(u.id, u.name, d, s)),
  );
}

export interface UnivSummary {
  id: string;
  name: string;
  score: number;
  scaleMax: number;
  ratio: number;
  estimated: boolean;
  counts: Record<string, number>;
  /** 판정 가능한 모집단위 중 기준선 대비 여유가 가장 큰 곳 */
  best?: DeptResult;
  ineligible?: string;
}

/** 대학 간 유불리 비교: 대표 환산점수(첫 일반 모집단위 기준)와 판정 분포 */
export function summarize(results: DeptResult[]): UnivSummary[] {
  const byUniv = new Map<string, DeptResult[]>();
  for (const r of results) byUniv.set(r.univId, [...(byUniv.get(r.univId) ?? []), r]);
  return [...byUniv.entries()].map(([id, rs]) => {
    const rep = rs.find((r) => !r.dept.variant || r.dept.variant === 'ga_nat') ?? rs[0];
    const counts: Record<string, number> = {};
    for (const r of rs) counts[r.verdict] = (counts[r.verdict] ?? 0) + 1;
    const judged = rs.filter((r) => r.diff !== undefined && r.verdict !== '지원불가');
    // 기준선 척도가 대학마다 달라 만점 대비 비율로 비교
    const rel = (r: DeptResult) => (r.diff ?? 0) / (r.dept.cutoff2026?.metric === 'pctAvg' ? 100 : r.calc.scaleMax);
    const best = judged.sort((a, b) => rel(b) - rel(a))[0];
    return {
      id,
      name: rep.univName,
      score: rep.calc.score,
      scaleMax: rep.calc.scaleMax,
      ratio: rep.calc.score / rep.calc.scaleMax,
      estimated: rep.calc.estimated.length > 0,
      counts,
      best,
      ineligible: rs.every((r) => r.verdict === '지원불가') ? rs[0].calc.ineligible : undefined,
    };
  });
}

export type { DeptResult, ScoreInput };
