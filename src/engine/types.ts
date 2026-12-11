// 수능 성적 입력과 환산 결과의 타입 정의

export type KorChoice = '화법과 작문' | '언어와 매체';
export type MathChoice = '확률과 통계' | '미적분' | '기하';
export type InqArea = '사탐' | '과탐';

export interface AreaScore {
  std: number; // 표준점수
  pct: number; // 백분위
  grade: number; // 등급
}

export interface InqScore extends AreaScore {
  subject: string; // 예: '물리학Ⅰ'
}

export interface ScoreInput {
  kor: AreaScore & { choice: KorChoice };
  math: AreaScore & { choice: MathChoice };
  engGrade: number;
  histGrade: number;
  inq: [InqScore, InqScore];
}

export type Verdict = '안정' | '적정' | '소신' | '위험' | '판정불가' | '지원불가';

/** 2026 입결 비교 지표 */
export type CutMetric =
  | 'converted' // 대학 환산점수
  | 'pctAvg'; // 국·수·탐(2과목 평균) 백분위 평균

export interface Cutoff2026 {
  metric: CutMetric;
  cut50?: number;
  cut70?: number;
  /** 한양대처럼 '상위 80% 평균' 하나만 공개된 경우 */
  avg80?: number;
  note?: string;
}

export interface Department {
  name: string;
  group: '가' | '나' | '다';
  /** 대학 공식 내 환산식 변형 키 (예: 연세 'med') */
  variant?: string;
  /** 서울대 수능 응시영역기준 유형 */
  snuType?: 1 | 2;
  cutoff2026?: Cutoff2026;
  /** 2026 대비 반영방법(환산식·모집단위)이 바뀌어 비교 신뢰도가 낮음 */
  ruleChanged?: boolean;
  notes?: string[];
}

export interface CalcResult {
  /** 2027 환산점수 (대학 척도) */
  score: number;
  /** 판정 여유 계산에 쓰는 만점 */
  scaleMax: number;
  /** 대학이 공식 공지 전이라 추정값이 들어간 경우 그 이유 */
  estimated: string[];
  /** 지원 자격 미충족 사유 */
  ineligible?: string;
  notes: string[];
}

export interface DeptResult {
  univId: string;
  univName: string;
  dept: Department;
  calc: CalcResult;
  /** 입결과 비교에 쓴 내 점수 (지표가 백분위면 백분위 평균) */
  myMetricValue?: number;
  verdict: Verdict;
  /** 기준선(70%컷 등) 대비 점수 차 */
  diff?: number;
  diffLabel?: string;
  warnings: string[];
}
