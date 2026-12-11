import type { ScoreInput } from '../engine/types';
import { SCIENCE_SUBJECTS, SOCIAL_SUBJECTS } from '../engine/subjects';

interface Props {
  value: ScoreInput;
  onChange: (v: ScoreInput) => void;
}

const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function Num({ label, value, onChange, min = 0, max = 200 }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={Number.isFinite(value) ? value : ''}
        onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))}
      />
    </label>
  );
}

function GradeSelect({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {GRADES.map((g) => (
          <option key={g} value={g}>{g}등급</option>
        ))}
      </select>
    </label>
  );
}

export function ScoreForm({ value: v, onChange }: Props) {
  const set = (patch: Partial<ScoreInput>) => onChange({ ...v, ...patch });

  return (
    <form className="score-form" onSubmit={(e) => e.preventDefault()}>
      <fieldset>
        <legend>국어</legend>
        <label className="field wide">
          <span>선택과목</span>
          <select value={v.kor.choice} onChange={(e) => set({ kor: { ...v.kor, choice: e.target.value as ScoreInput['kor']['choice'] } })}>
            <option>언어와 매체</option>
            <option>화법과 작문</option>
          </select>
        </label>
        <Num label="표준점수" value={v.kor.std} onChange={(n) => set({ kor: { ...v.kor, std: n } })} />
        <Num label="백분위" max={100} value={v.kor.pct} onChange={(n) => set({ kor: { ...v.kor, pct: n } })} />
        <GradeSelect label="등급" value={v.kor.grade} onChange={(n) => set({ kor: { ...v.kor, grade: n } })} />
      </fieldset>

      <fieldset>
        <legend>수학</legend>
        <label className="field wide">
          <span>선택과목</span>
          <select value={v.math.choice} onChange={(e) => set({ math: { ...v.math, choice: e.target.value as ScoreInput['math']['choice'] } })}>
            <option>미적분</option>
            <option>기하</option>
            <option>확률과 통계</option>
          </select>
        </label>
        <Num label="표준점수" value={v.math.std} onChange={(n) => set({ math: { ...v.math, std: n } })} />
        <Num label="백분위" max={100} value={v.math.pct} onChange={(n) => set({ math: { ...v.math, pct: n } })} />
        <GradeSelect label="등급" value={v.math.grade} onChange={(n) => set({ math: { ...v.math, grade: n } })} />
      </fieldset>

      <fieldset className="row2">
        <legend>영어 · 한국사</legend>
        <GradeSelect label="영어 등급" value={v.engGrade} onChange={(n) => set({ engGrade: n })} />
        <GradeSelect label="한국사 등급" value={v.histGrade} onChange={(n) => set({ histGrade: n })} />
      </fieldset>

      {[0, 1].map((i) => {
        const inq = v.inq[i];
        const setInq = (patch: Partial<typeof inq>) => {
          const next = [...v.inq] as ScoreInput['inq'];
          next[i] = { ...inq, ...patch };
          set({ inq: next });
        };
        return (
          <fieldset key={i}>
            <legend>탐구 {i + 1}</legend>
            <label className="field wide">
              <span>과목</span>
              <select value={inq.subject} onChange={(e) => setInq({ subject: e.target.value })}>
                <optgroup label="과학탐구">
                  {SCIENCE_SUBJECTS.map((s) => <option key={s}>{s}</option>)}
                </optgroup>
                <optgroup label="사회탐구">
                  {SOCIAL_SUBJECTS.map((s) => <option key={s}>{s}</option>)}
                </optgroup>
              </select>
            </label>
            <Num label="표준점수" max={100} value={inq.std} onChange={(n) => setInq({ std: n })} />
            <Num label="백분위" max={100} value={inq.pct} onChange={(n) => setInq({ pct: n })} />
            <GradeSelect label="등급" value={inq.grade} onChange={(n) => setInq({ grade: n })} />
          </fieldset>
        );
      })}
    </form>
  );
}

export function validate(v: ScoreInput): string[] {
  const errs: string[] = [];
  const chk = (name: string, n: number, max: number) => {
    if (!Number.isFinite(n)) errs.push(`${name}을(를) 입력하세요`);
    else if (n < 0 || n > max) errs.push(`${name}은(는) 0~${max} 사이여야 합니다`);
  };
  chk('국어 표준점수', v.kor.std, 200);
  chk('국어 백분위', v.kor.pct, 100);
  chk('수학 표준점수', v.math.std, 200);
  chk('수학 백분위', v.math.pct, 100);
  v.inq.forEach((q, i) => {
    chk(`탐구${i + 1} 표준점수`, q.std, 100);
    chk(`탐구${i + 1} 백분위`, q.pct, 100);
  });
  if (v.inq[0].subject === v.inq[1].subject) errs.push('탐구 두 과목이 같습니다');
  return errs;
}
