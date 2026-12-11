# 무료 배포 가이드 (GitHub + Cloudflare Workers)

이 사이트는 서버가 없는 정적 사이트입니다. 성적 계산은 모두 방문자 브라우저 안에서 이뤄집니다.
GitHub에 코드를 올리고 Cloudflare Workers에 연결하면 `git push`할 때마다 자동으로 다시 배포되고,
`https://univ-2027.<계정>.workers.dev` 주소로 무료로 공유할 수 있습니다. 비용은 0원이고 트래픽 한도도 사실상 없습니다.

---

## 0. 준비물

| 항목 | 확인 방법 |
|---|---|
| Node.js 20 이상 | `node --version` (현재 PC: v24) |
| Git | `git --version` (현재 PC: 설치됨) |
| GitHub 계정 | https://github.com/signup |
| Cloudflare 계정 | https://dash.cloudflare.com/sign-up (무료 플랜) |

## 1. 로컬에서 확인

```powershell
cd D:\aiworkspace\univ-2027
npm install
npm test
npm run build
npm run preview
```

`npm run preview`가 알려주는 주소(보통 http://localhost:4173)를 열어 화면을 확인합니다.

## 2. GitHub 저장소 만들기 (직접 하셔야 하는 단계)

1. https://github.com/new 에 접속합니다.
2. Repository name에 `univ-2027`를 입력합니다.
3. **Public**을 선택합니다. Cloudflare 무료 연동은 Private도 되지만, 오류 제보를 받으려면 Public이 편합니다.
4. "Add a README" 등 초기화 옵션은 **모두 체크 해제**하고 **Create repository**를 누릅니다.
5. 만들어진 페이지에 나오는 저장소 주소(`https://github.com/<아이디>/univ-2027.git`)를 복사합니다.

## 3. 코드 올리기

```powershell
cd D:\aiworkspace\univ-2027
git remote add origin https://github.com/<아이디>/univ-2027.git
git push -u origin main
```

처음 push할 때 GitHub 로그인 창이 뜨면 브라우저에서 로그인합니다.

> 대학 요강 원본 PDF(`data/raw/`)와 추출 텍스트(`data/text/`)는 저작물이라 `.gitignore`로 제외되어 있습니다.
> 출처 주소는 `data/sources.json`에 있습니다.

## 4. Cloudflare Workers 연결 (직접 하셔야 하는 단계)

> 2026년부터 Cloudflare는 새 정적 사이트를 Pages가 아니라 **Workers**로 만들도록 안내합니다.
> 저장소의 `wrangler.jsonc`가 "빌드 결과물 `dist/`를 정적 사이트로 올린다"는 설정이라, Workers로 만들어도 서버 코드 없이 똑같이 동작합니다.

1. https://dash.cloudflare.com 에 로그인합니다.
2. **Workers & Pages** → **Create application** → **From Git repository** → **GitHub**을 고릅니다.
3. GitHub 승인 화면에서 **Only select repositories** → `univ-2027`만 골라 **Install & Authorize**를 누릅니다.
4. 저장소 `univ-2027`을 선택하고 설정을 확인합니다.

   | 항목 | 값 |
   |---|---|
   | Project name | `univ-2027` (`wrangler.jsonc`의 `name`과 같아야 함) |
   | Build command | `npm run build` |
   | Deploy command | `npx wrangler deploy` (기본값) |
   | 환경 변수 | `NODE_VERSION` = `22` (Build variables) |

5. **Deploy**를 누릅니다. 1~2분 뒤 `https://univ-2027.<계정 서브도메인>.workers.dev` 주소가 생깁니다.
   계정 서브도메인은 처음 Workers를 쓸 때 Cloudflare가 정하라고 하며, **Settings → Domains & Routes**에서 확인할 수 있습니다.

## 5. 업데이트하는 방법 (매년, 또는 변환표 공개 시)

1. 데이터를 수정합니다.
   - 탐구 변환표준점수표가 공개되면: `src/data/conversions.json`
   - 환산식 숫자: `src/data/rules.json`
   - 입결·모집단위: `src/data/departments.json`
2. 검증합니다.
   ```powershell
   npm test
   npm run crosscheck
   npm run review
   ```
   `REVIEW.md`의 불일치 항목을 원문과 대조합니다.
3. 올립니다.
   ```powershell
   git add -A
   git commit -m "2027 연세대 변환표 반영"
   git push
   ```
   push하면 Cloudflare가 자동으로 다시 배포합니다. 배포 기록은 Cloudflare 대시보드의 **Deployments**에서 볼 수 있고,
   문제가 생기면 이전 배포를 골라 **Rollback**할 수 있습니다.

### 2028학년도로 넘어갈 때

2028 수능부터 선택과목이 없어지는 통합형으로 바뀝니다(연세대 요강 2028 예고사항 참고). 입력 폼의 선택과목 항목과
대학별 환산식(`src/engine/formulas.ts`)도 함께 바꿔야 합니다. Claude에게 "2028 요강으로 갱신해줘"라고 맡길 때
이 문서와 `REVIEW.md` 흐름을 그대로 따르면 됩니다.

## 6. (선택) 개인 도메인 연결

1. 도메인을 구매합니다(연 1~2만 원). Cloudflare Registrar에서 사면 원가에 살 수 있습니다.
2. Workers 프로젝트 → **Settings** → **Domains & Routes** → **Add** → **Custom domain**에서 도메인을 입력합니다.
3. 도메인을 Cloudflare에서 샀다면 DNS가 자동으로 설정되고, 다른 곳에서 샀다면 안내에 따라 CNAME을 추가합니다.

## 7. 공유할 때 꼭 지킬 것

- 사이트 상단의 "참고용" 면책 문구와 하단 출처 표시는 지우지 마세요.
- 사설 입시업체의 입결이나 배치표를 넣지 마세요. 대학 공식 발표와 어디가 공개 자료만 씁니다.
- 대학 로고나 상표를 쓰지 마세요.
- 성적을 서버로 보내는 기능(로그인, 저장 등)을 추가하면 개인정보 처리방침이 필요해집니다. 지금 구조는 아무것도 전송하지 않습니다.
