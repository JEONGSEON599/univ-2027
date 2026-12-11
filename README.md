# 2027 정시 자연계열 합격 예측

2027학년도 수능 성적을 입력하면 서울대·연세대·고려대·서강대·성균관대·한양대의 **2027 정시 모집요강 환산식**으로
대학별 점수를 계산하고, **2026학년도 입결**과 비교해 모집단위별로 안정·적정·소신·위험을 판정합니다.

> 참고용입니다. 실제 합격을 보장하지 않습니다. 원서를 접수하기 전에 반드시 대학 공식 요강과 공지를 확인하세요.

## 범위

- 정시 일반전형, 자연계열(의약학계열 포함), 모집단위별
- 입력: 국어·수학 선택과목, 표준점수, 백분위, 등급 / 영어·한국사 등급 / 탐구 2과목
- 계산은 브라우저 안에서만 합니다. 서버로 전송하지 않으며, 원하면 localStorage에만 저장합니다.

## 판정 기준

| 판정 | 조건 (50%·70%컷이 모두 있을 때) |
|---|---|
| 안정 | 2026 50%컷 이상 |
| 적정 | 70%컷 이상 ~ 50%컷 미만 |
| 소신 | 70%컷 미만, 차이가 만점의 1% 이내 (`src/config.ts`의 `marginRate`) |
| 위험 | 그보다 낮음 |

- 기준선이 하나뿐이면(한양대 상위 80% 평균 등) 기준선 ±1%로 나눕니다.
- 대학이 공개한 지표를 그대로 씁니다. 서울대·연세대·고려대·서강대는 환산점수, 성균관대·한양대는 국·수·탐 백분위 평균입니다.
- 2026 대비 반영방법이 바뀐 모집단위는 "비교 신뢰도 낮음" 경고를 붙입니다.

## 구조

```
src/
  data/rules.json         대학별 환산 규칙 숫자 (요강 원문에서 추출, Gemini 교차 검수 대상)
  data/departments.json   모집단위 · 군 · 2026 입결
  data/conversions.json   탐구 변환표준점수표 (공개되면 채움)
  engine/formulas.ts      대학별 환산식
  engine/judge.ts         4단계 판정
  engine/engine.test.ts   요강 계산 예시 기반 테스트
  components/             입력 폼 · 결과 표
scripts/
  extract_text.py         요강 PDF → 텍스트
  crosscheck.mjs          Gemini(Antigravity CLI)로 같은 원문을 다시 추출해 rules.json과 비교
  review-report.mjs       불일치 + 수동 확인 항목 → REVIEW.md
```

## 개발

```powershell
npm install
npm run dev          # http://localhost:5173
npm test             # 환산식 단위 테스트
npm run crosscheck   # Gemini 교차 검수 (Antigravity CLI 로그인 필요)
npm run review       # REVIEW.md 생성
```

배포는 [DEPLOY.md](DEPLOY.md)를 참고하세요.

## 데이터 출처

- 2027 정시 모집요강: 각 대학 발행 PDF (`data/sources.json`)
- 2026 입결: 대입정보포털 어디가(adiga.kr) 대학별 전형 결과, 서강대·한양대 입시결과 자료
