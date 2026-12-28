import { describe, expect, it } from 'vitest';
import { FORMULAS, sogangScore } from './formulas';
import { evaluate, pctAvg, verdictFor } from './judge';
import type { ScoreInput } from './types';

const sample: ScoreInput = {
  kor: { choice: '언어와 매체', std: 131, pct: 95, grade: 1 },
  math: { choice: '미적분', std: 140, pct: 97, grade: 1 },
  engGrade: 2,
  histGrade: 1,
  inq: [
    { subject: '물리학Ⅰ', std: 66, pct: 96, grade: 1 },
    { subject: '화학Ⅰ', std: 65, pct: 94, grade: 2 },
  ],
};

describe('서강대 (요강 p.35 산출 예시)', () => {
  it('국128 수135 탐변표 64.3+67.4 영2 한3 → A 504.82 / B 503.42 / 최종 504.82', () => {
    const r = sogangScore(128, 135, [64.3, 67.4], 2, 3);
    expect(r.a).toBe(504.82);
    expect(r.b).toBe(503.42);
    expect(r.best).toBe(504.82);
  });
});

describe('서울대 (요강 p.25-26)', () => {
  it('국 + 수×1.2 + 탐표점합×0.8 − 영어감점 + 과탐 조정', () => {
    // 131 + 168 + 104.8 − 0.5(영2) − 0(한1) + 0(Ⅰ+Ⅰ) = 403.3
    const r = FORMULAS.snu(sample, { name: 't', group: '나', snuType: 1 });
    expect(r.score).toBe(403.3);
    expect(r.ineligible).toBeUndefined();
  });
  it('Ⅰ+Ⅱ 서로 다른 분야면 조정점수 3점', () => {
    const s = { ...sample, inq: [sample.inq[0], { ...sample.inq[1], subject: '화학Ⅱ' }] as ScoreInput['inq'] };
    expect(FORMULAS.snu(s, { name: 't', group: '나', snuType: 1 }).score).toBe(406.3);
  });
  it('확률과 통계 응시자는 자연계열 지원 불가', () => {
    const s = { ...sample, math: { ...sample.math, choice: '확률과 통계' as const } };
    expect(FORMULAS.snu(s, { name: 't', group: '나', snuType: 2 }).ineligible).toMatch(/미적분/);
  });
  it('유형1은 물리·화학 1과목 이상 필수', () => {
    const s = {
      ...sample,
      inq: [{ ...sample.inq[0], subject: '생명과학Ⅰ' }, { ...sample.inq[1], subject: '지구과학Ⅰ' }] as ScoreInput['inq'],
    };
    expect(FORMULAS.snu(s, { name: 't', group: '나', snuType: 1 }).ineligible).toMatch(/물리학/);
    expect(FORMULAS.snu(s, { name: 't', group: '나', snuType: 2 }).ineligible).toBeUndefined();
  });
  it('같은 분야 Ⅰ+Ⅱ는 지원 불가', () => {
    const s = { ...sample, inq: [sample.inq[0], { ...sample.inq[1], subject: '물리학Ⅱ' }] as ScoreInput['inq'] };
    expect(FORMULAS.snu(s, { name: 't', group: '나', snuType: 1 }).ineligible).toMatch(/다른 분야/);
  });
});

describe('연세대 (2027 수능 성적 산출방법 2026-12-16, 유형Ⅱ)', () => {
  it('공식 예시: 국131 수128 영2 한4 물Ⅰ 백89 화Ⅱ 백95 → 자연 651.3551 / 의예 617.0733', () => {
    const s: ScoreInput = {
      kor: { choice: '언어와 매체', std: 131, pct: 97, grade: 1 },
      math: { choice: '미적분', std: 128, pct: 97, grade: 1 },
      engGrade: 2,
      histGrade: 4,
      inq: [
        { subject: '물리학Ⅰ', std: 63, pct: 89, grade: 2 },
        { subject: '화학Ⅱ', std: 68, pct: 95, grade: 1 },
      ],
    };
    const nat = FORMULAS.yonsei(s, { name: 't', group: '가' });
    expect(nat.score).toBe(651.36);
    expect(nat.estimated).toEqual([]);
    expect(FORMULAS.yonsei(s, { name: 't', group: '가', variant: 'med' }).score).toBe(617.07);
  });
  it('샘플 성적: 변환점수 96→66.25, 94→65.27 적용', () => {
    // (66.25+65.27)×1.03×1.5 = 203.1984, raw = 131 + 210 + 203.1984 + 95 = 639.1984
    expect(FORMULAS.yonsei(sample, { name: 't', group: '가' }).score).toBe(674.71);
    expect(FORMULAS.yonsei(sample, { name: 't', group: '가', variant: 'med' }).score).toBe(639.2);
  });
});

describe('고려대 (2027 정시 수능 점수 산출 엑셀 2026-12-22)', () => {
  it('공식 예시: 국139 수135 영2 한1 과탐 백83·96 → 자연 672.3791', () => {
    const s: ScoreInput = {
      ...sample,
      kor: { ...sample.kor, std: 139 },
      math: { ...sample.math, choice: '기하', std: 135 },
      inq: [{ ...sample.inq[0], pct: 83 }, { ...sample.inq[1], pct: 96 }],
    };
    const r = FORMULAS.korea(s, { name: 't', group: '가' });
    expect(r.score).toBe(672.38);
    expect(r.estimated).toEqual([]);
  });
  it('샘플 성적: 변환점수 96→66.24, 94→65.26 적용', () => {
    // (131 + 168 + 131.5×1.03) / 640 × 1000 − 3(영2) = 675.8203
    expect(FORMULAS.korea(sample, { name: 't', group: '가' }).score).toBe(675.82);
  });
  it('사탐 응시자는 가산점 없음', () => {
    const s = { ...sample, inq: [{ ...sample.inq[0], subject: '경제' }, { ...sample.inq[1], subject: '세계사' }] as ScoreInput['inq'] };
    // (131 + 168 + 131.5) / 640 × 1000 − 3 = 669.6562
    expect(FORMULAS.korea(s, { name: 't', group: '가' }).score).toBe(669.66);
  });
});

describe('서강대·한양대 군별 변환표 (2026-12-24 공지)', () => {
  it('서강대: 나군 자연 / 다군 자유전공 표가 다름', () => {
    // A형: 144.1 + 182 + (71.26+71.05)×0.6 + 99.5 + 10 = 520.986
    const na = FORMULAS.sogang(sample, { name: 't', group: '나' });
    expect(na.score).toBe(520.99);
    expect(na.estimated).toEqual([]);
    // A형: 144.1 + 182 + (68.85+68.08)×0.6 + 109.5 = 517.758
    expect(FORMULAS.sogang(sample, { name: 't', group: '다' }).score).toBe(517.76);
  });
  it('한양대: 가군 과탐 1%, 나군 3%, 간호 가산 없음, 높은 과목 1.2 / 낮은 과목 0.8', () => {
    // 131/139×250 + 140/139×400 + 탐구×250 + 98, 탐구(가) = (68.64×1.2 + 68.32×0.8)×1.01 / 138.48
    const ga = FORMULAS.hanyang(sample, { name: 't', group: '가' });
    expect(ga.score).toBe(986.33);
    expect(ga.estimated).toEqual([]);
    expect(FORMULAS.hanyang(sample, { name: 't', group: '나' }).score).toBe(981.82);
    expect(FORMULAS.hanyang(sample, { name: 't', group: '가', variant: 'nursing' }).score).toBe(983.86);
    const swapped = { ...sample, inq: [sample.inq[1], sample.inq[0]] as ScoreInput['inq'] };
    expect(FORMULAS.hanyang(swapped, { name: 't', group: '가' }).score).toBe(986.33);
  });
});

describe('성균관대 (2027 정시 수능 성적 반영방법 2026-12-28, p.10-11)', () => {
  // 가변표 96→69.00 94→67.86, 고정표 68.61/67.70, 다군 68.24 (과탐 3% 가산 후), 나군 98.88/96.82
  it.each([
    ['ga_nat', '가', 679.17], // 131×0.75 + 140×2 + 136.86×1.5 + 127.5×0.75
    ['ga_med', '가', 670.31], // 131×1.5 + 140×1.5 + 136.31 + 127.5
    ['na_45_30', '나', 967.89], // 95×3 + 97×4.5 + 98.88×1.05 + 96.82×0.45 + 99
    ['na_35_30', '나', 969.89], // 95×3 + 97×3.5 + 103.82 + 43.57 + 99×2
    ['da_45_35', '다', 676.24], // 131×1.75 + 140×2.25 + 68.24 + 127.5×0.5
    ['da_35_30', '다', 675.85], // 131×1.5 + 140×1.75 + 68.24×2.5 + 63.75
  ] as const)('%s', (variant, group, score) => {
    const r = FORMULAS.skku(sample, { name: 't', group, variant });
    expect(r.score).toBe(score);
    expect(r.estimated).toEqual([]);
  });
});

describe('판정', () => {
  it('50%·70%컷이 있을 때 4단계', () => {
    const cut = { metric: 'converted' as const, cut50: 410, cut70: 408 };
    expect(verdictFor(411, cut, 600).verdict).toBe('안정');
    expect(verdictFor(409, cut, 600).verdict).toBe('적정');
    expect(verdictFor(403, cut, 600).verdict).toBe('소신'); // 408 − 6 = 402 이상
    expect(verdictFor(401.9, cut, 600).verdict).toBe('위험');
  });
  it('기준선 하나(상위 80% 평균)일 때', () => {
    const cut = { metric: 'pctAvg' as const, avg80: 93 };
    expect(verdictFor(94.1, cut, 100).verdict).toBe('안정');
    expect(verdictFor(93.5, cut, 100).verdict).toBe('적정');
    expect(verdictFor(92.1, cut, 100).verdict).toBe('소신');
    expect(verdictFor(91.9, cut, 100).verdict).toBe('위험');
  });
  it('백분위 평균 = (국 + 수 + 탐 평균) / 3', () => {
    // (95 + 97 + (96 + 94) / 2) / 3
    expect(pctAvg(sample)).toBe(95.67);
  });
  it('입결 없는 모집단위는 판정불가, 반영방법 변경은 경고', () => {
    expect(evaluate('yonsei', '연세대', { name: '신설', group: '가' }, sample).verdict).toBe('판정불가');
    const r = evaluate('sogang', '서강대', { name: 'x', group: '나', ruleChanged: true, cutoff2026: { metric: 'converted', cut70: 500 } }, sample);
    expect(r.warnings.some((w) => w.includes('신뢰도'))).toBe(true);
  });
});
