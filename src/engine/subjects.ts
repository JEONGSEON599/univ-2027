import conversions from '../data/conversions.json';
import type { InqScore } from './types';

export const SCIENCE_SUBJECTS = [
  '물리학Ⅰ', '화학Ⅰ', '생명과학Ⅰ', '지구과학Ⅰ',
  '물리학Ⅱ', '화학Ⅱ', '생명과학Ⅱ', '지구과학Ⅱ',
];
export const SOCIAL_SUBJECTS = [
  '생활과 윤리', '윤리와 사상', '한국지리', '세계지리', '동아시아사',
  '세계사', '경제', '정치와 법', '사회·문화',
];

export const isScience = (subject: string) => SCIENCE_SUBJECTS.includes(subject);

type ConvTable = Record<string, Record<string, number>>; // subject → 백분위 → 변환점수
const tables = conversions as unknown as Record<string, { status: string; table?: ConvTable }>;

/**
 * 대학 자체 탐구 변환점수.
 * 공식 변환표가 rules에 들어 있으면 그 값을, 없으면 응시 과목 표준점수를 추정치로 쓴다.
 */
export function inqConverted(tableId: string, inq: InqScore): { value: number; estimated: boolean } {
  const t = tables[tableId];
  const row = t?.status === 'official' ? (t.table?.[inq.subject] ?? t.table?.['*']) : undefined;
  const v = row?.[String(inq.pct)];
  if (v !== undefined) return { value: v, estimated: false };
  return { value: inq.std, estimated: true };
}
