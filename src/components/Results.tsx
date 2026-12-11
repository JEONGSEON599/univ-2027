import { Fragment, useMemo, useState } from 'react';
import { summarize, type DeptResult } from '../engine';
import type { Verdict } from '../engine/types';

const VERDICTS: Verdict[] = ['안정', '적정', '소신', '위험', '판정불가', '지원불가'];
const fmt = (n: number | undefined, d = 2) => (n === undefined ? '-' : n.toFixed(d).replace(/\.?0+$/, ''));

function Badge({ v }: { v: Verdict }) {
  return <span className={`badge v-${v}`}>{v}</span>;
}

export function Summary({ results }: { results: DeptResult[] }) {
  const rows = useMemo(() => summarize(results), [results]);
  return (
    <section className="card">
      <h2>대학별 유불리 비교</h2>
      <p className="hint">
        대학마다 만점이 달라서 환산점수를 직접 비교할 수 없습니다. 아래 "가장 유리한 모집단위"는 각 대학 전년도 기준선 대비
        여유를 만점 대비 비율로 바꿔 비교한 결과입니다.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>대학</th>
              <th className="num">내 환산점수</th>
              <th className="num">만점 대비</th>
              <th>가장 유리한 모집단위</th>
              <th>판정 분포</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="univ">{r.name}</td>
                <td className="num">
                  {fmt(r.score)} <small>/ {r.scaleMax}</small>
                  {r.estimated && <span className="tag est" title="공식 변환표·산출식 공개 전 추정값 포함">추정</span>}
                </td>
                <td className="num">{(r.ratio * 100).toFixed(1)}%</td>
                <td>
                  {r.ineligible ? (
                    <span className="muted">지원 불가: {r.ineligible}</span>
                  ) : r.best ? (
                    <>
                      <Badge v={r.best.verdict} /> {r.best.dept.name}{' '}
                      <small className="muted">({r.best.diff! >= 0 ? '+' : ''}{fmt(r.best.diff)})</small>
                    </>
                  ) : (
                    <span className="muted">-</span>
                  )}
                </td>
                <td className="dist">
                  {VERDICTS.filter((v) => r.counts[v]).map((v) => (
                    <span key={v} className={`chip v-${v}`}>{v} {r.counts[v]}</span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function DeptTable({ results }: { results: DeptResult[] }) {
  const [group, setGroup] = useState<'전체' | '가' | '나' | '다'>('전체');
  const [only, setOnly] = useState<Verdict | '전체'>('전체');
  const [open, setOpen] = useState<string | null>(null);

  const rows = results
    .filter((r) => group === '전체' || r.dept.group === group)
    .filter((r) => only === '전체' || r.verdict === only)
    .sort((a, b) => VERDICTS.indexOf(a.verdict) - VERDICTS.indexOf(b.verdict) || (b.diff ?? 0) - (a.diff ?? 0));

  return (
    <section className="card">
      <h2>모집단위별 합격 예측</h2>
      <div className="filters">
        <div className="seg" role="group" aria-label="모집군">
          {(['전체', '가', '나', '다'] as const).map((g) => (
            <button key={g} className={group === g ? 'on' : ''} onClick={() => setGroup(g)}>
              {g === '전체' ? '전체 군' : `${g}군`}
            </button>
          ))}
        </div>
        <select value={only} onChange={(e) => setOnly(e.target.value as Verdict | '전체')} aria-label="판정 필터">
          <option value="전체">모든 판정</option>
          {VERDICTS.map((v) => <option key={v}>{v}</option>)}
        </select>
        <span className="muted">{rows.length}개 모집단위</span>
      </div>
      <div className="table-wrap">
        <table className="depts">
          <thead>
            <tr>
              <th>판정</th>
              <th>대학 · 모집단위</th>
              <th>군</th>
              <th className="num">내 점수</th>
              <th className="num">50%컷</th>
              <th className="num">70%컷</th>
              <th className="num">차이</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const key = `${r.univId}-${r.dept.name}`;
              const c = r.dept.cutoff2026;
              const pct = c?.metric === 'pctAvg';
              return (
                <Fragment key={key}>
                  <tr className="clickable" onClick={() => setOpen(open === key ? null : key)}>
                    <td><Badge v={r.verdict} /></td>
                    <td>
                      <b>{r.univName.replace('대학교', '대')}</b> {r.dept.name}
                      {r.warnings.length > 0 && <span className="tag warn" title={r.warnings.join('\n')}>⚠ {r.warnings.length}</span>}
                    </td>
                    <td>{r.dept.group}</td>
                    <td className="num">
                      {r.verdict === '지원불가' ? '-' : fmt(pct ? r.myMetricValue : r.calc.score)}
                      {pct && <small className="muted"> 백분위</small>}
                    </td>
                    <td className="num">{fmt(c?.cut50)}</td>
                    <td className="num">{c?.avg80 !== undefined ? <>{fmt(c.avg80)}<small className="muted"> 80%평균</small></> : fmt(c?.cut70)}</td>
                    <td className={`num ${r.diff !== undefined ? (r.diff >= 0 ? 'pos' : 'neg') : ''}`}>
                      {r.diff === undefined ? '-' : `${r.diff >= 0 ? '+' : ''}${fmt(r.diff)}`}
                    </td>
                  </tr>
                  {open === key && (
                    <tr className="detail">
                      <td colSpan={7}>
                        <ul>
                          <li>2027 환산점수: <b>{fmt(r.calc.score)}</b> / {r.calc.scaleMax}</li>
                          {pct && <li>비교 지표: 국·수·탐(2과목 평균) 백분위 평균 {fmt(r.myMetricValue)}</li>}
                          {r.calc.ineligible && <li className="neg">지원 불가: {r.calc.ineligible}</li>}
                          {c?.note && <li>입결 참고: {c.note}</li>}
                          {r.dept.notes?.map((n) => <li key={n}>{n}</li>)}
                          {r.calc.notes.map((n) => <li key={n}>{n}</li>)}
                          {r.warnings.map((w) => <li key={w} className="warn-text">⚠ {w}</li>)}
                        </ul>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
