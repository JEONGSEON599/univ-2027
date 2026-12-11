import { useEffect, useMemo, useState } from 'react';
import { ScoreForm, validate } from './components/ScoreForm';
import { DeptTable, Summary } from './components/Results';
import { CUTOFF_SOURCES, UNIVERSITIES, YOGANG_SOURCES, evaluateAll } from './engine';
import type { ScoreInput } from './engine/types';
import { CONFIG } from './config';

const STORAGE_KEY = 'univ-2027:v1';

const EMPTY: ScoreInput = {
  kor: { choice: '언어와 매체', std: NaN, pct: NaN, grade: 1 },
  math: { choice: '미적분', std: NaN, pct: NaN, grade: 1 },
  engGrade: 1,
  histGrade: 1,
  inq: [
    { subject: '물리학Ⅰ', std: NaN, pct: NaN, grade: 1 },
    { subject: '화학Ⅰ', std: NaN, pct: NaN, grade: 1 },
  ],
};

function load(): { score: ScoreInput; remember: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { score: JSON.parse(raw, (_k, v) => (v === null ? NaN : v)), remember: true };
  } catch {
    /* 저장소 사용 불가 시 무시 */
  }
  return { score: EMPTY, remember: false };
}

export default function App() {
  const initial = useMemo(load, []);
  const [score, setScore] = useState<ScoreInput>(initial.score);
  const [remember, setRemember] = useState(initial.remember);
  const [univs, setUnivs] = useState<string[]>(UNIVERSITIES.map((u) => u.id));

  useEffect(() => {
    try {
      if (remember) localStorage.setItem(STORAGE_KEY, JSON.stringify(score));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* 무시 */
    }
  }, [score, remember]);

  const errors = validate(score);
  const results = useMemo(() => (errors.length ? [] : evaluateAll(score, univs)), [score, univs, errors.length]);

  return (
    <div className="page">
      <header>
        <h1>2027 정시 자연계열 합격 예측</h1>
        <p className="sub">
          수능 성적을 입력하면 2027학년도 모집요강 환산식으로 대학별 점수를 계산하고, 2026학년도 입결과 비교합니다.
        </p>
        <div className="notice" role="note">
          <b>참고용입니다.</b> 실제 합격을 보장하지 않습니다. 대학의 탐구 변환표준점수와 일부 세부 산출식이 아직 공개되지 않아
          <span className="tag est">추정</span> 값이 포함되어 있습니다. 원서 접수 전에는 반드시 각 대학 입학처의 공식 요강과 공지를
          확인하세요. 입력한 성적은 이 브라우저 안에서만 계산되고 어디에도 전송되지 않습니다.
        </div>
      </header>

      <main className="layout">
        <aside className="card input-card">
          <h2>내 수능 성적</h2>
          <ScoreForm value={score} onChange={setScore} />
          <fieldset className="univ-pick">
            <legend>대상 대학</legend>
            {UNIVERSITIES.map((u) => (
              <label key={u.id} className="check">
                <input
                  type="checkbox"
                  checked={univs.includes(u.id)}
                  onChange={(e) => setUnivs(e.target.checked ? [...univs, u.id] : univs.filter((x) => x !== u.id))}
                />
                {u.name}
              </label>
            ))}
          </fieldset>
          <label className="check remember">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            이 브라우저에 성적 기억하기
          </label>
        </aside>

        <div className="results">
          {errors.length > 0 ? (
            <section className="card empty">
              <h2>성적을 입력하세요</h2>
              <ul>{errors.slice(0, 4).map((e) => <li key={e}>{e}</li>)}</ul>
            </section>
          ) : (
            <>
              <Summary results={results} />
              <DeptTable results={results} />
            </>
          )}
          <section className="card legend">
            <h2>판정 기준</h2>
            <ul>
              <li><span className="badge v-안정">안정</span> 2026 50%컷 이상</li>
              <li><span className="badge v-적정">적정</span> 70%컷 이상 ~ 50%컷 미만</li>
              <li><span className="badge v-소신">소신</span> 70%컷 미만이지만 그 차이가 만점의 {CONFIG.marginRate * 100}% 이내</li>
              <li><span className="badge v-위험">위험</span> 그보다 낮음</li>
              <li>기준선이 하나뿐인 대학(한양대 상위 80% 평균 등)은 기준선 ±{CONFIG.marginRate * 100}%로 나눕니다.</li>
              <li>성균관대·한양대는 대학이 공개한 국·수·탐 백분위 평균으로 비교합니다.</li>
              <li>
                표준점수 기반 환산점수는 해마다 시험 난이도에 따라 척도가 달라집니다. 올해 표준점수 최고점이 작년보다 높으면 판정이
                실제보다 유리하게, 낮으면 불리하게 나올 수 있습니다.
              </li>
            </ul>
          </section>
        </div>
      </main>

      <footer>
        <h3>데이터 출처 (기준일 {CONFIG.dataAsOf})</h3>
        <ul>
          {UNIVERSITIES.map((u) => (
            <li key={u.id}>
              <b>{u.name}</b> 환산식: 2027학년도 정시 모집요강 {YOGANG_SOURCES[u.id]?.pages}쪽 · 입결: {CUTOFF_SOURCES[u.id]}
            </li>
          ))}
        </ul>
        <p className="muted">
          이 서비스는 각 대학 및 한국대학교육협의회와 무관한 개인 프로젝트입니다. 오류 제보는 저장소 이슈로 남겨 주세요.
        </p>
      </footer>
    </div>
  );
}
