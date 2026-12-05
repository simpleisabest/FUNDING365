---
name: 지원금365 (FUNDING365)
version: 1.0.0
updated: 2026-12-05
colors:
  # ── Light (기본) ─────────────────────────────
  background: "#FAF9F5"
  surface: "#FFFFFF"
  surface-container: "#F1EFE8"
  surface-container-high: "#E9E6DC"
  on-background: "#12161D"
  on-surface: "#12161D"
  on-surface-variant: "#5B6472"
  outline: "#B9B4A6"
  outline-variant: "#E3DFD4"
  primary: "#12305B"
  on-primary: "#FFFFFF"
  primary-container: "#E7EDF6"
  on-primary-container: "#12305B"
  accent: "#EB7B34"
  on-accent: "#241304"
  accent-strong: "#A8480F"
  positive: "#0B6B4F"
  on-positive: "#FFFFFF"
  warning: "#8A5300"
  error: "#B42318"
  info: "#1F5AA6"
  focus: "#2A5CC8"
  sample: "#5B6472"
  # ── Dark ────────────────────────────────────
  dark-background: "#0B1017"
  dark-surface: "#131A23"
  dark-surface-container: "#1A232E"
  dark-surface-container-high: "#222D3A"
  dark-on-background: "#F2F5F9"
  dark-on-surface-variant: "#A7B3C2"
  dark-outline-variant: "#27323F"
  dark-primary: "#9FC0F2"
  dark-on-primary: "#0A1220"
  dark-accent: "#F2955A"
  dark-on-accent: "#1A0E05"
  dark-positive: "#4AD6A8"
  dark-error: "#FF8A7A"
  dark-info: "#8FB8F0"
typography:
  display-lg:
    fontFamily: Pretendard
    fontSize: 44px
    fontWeight: "800"
    lineHeight: 54px
    letterSpacing: -0.03em
  display-sm:
    fontFamily: Pretendard
    fontSize: 32px
    fontWeight: "800"
    lineHeight: 42px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Pretendard
    fontSize: 24px
    fontWeight: "700"
    lineHeight: 34px
    letterSpacing: -0.02em
  title-lg:
    fontFamily: Pretendard
    fontSize: 18px
    fontWeight: "700"
    lineHeight: 26px
    letterSpacing: -0.01em
  body-base:
    fontFamily: Pretendard
    fontSize: 16px
    fontWeight: "400"
    lineHeight: 26px
    letterSpacing: "0"
  body-sm:
    fontFamily: Pretendard
    fontSize: 14px
    fontWeight: "400"
    lineHeight: 22px
    letterSpacing: "0"
  label-sm:
    fontFamily: Pretendard
    fontSize: 13px
    fontWeight: "600"
    lineHeight: 18px
    letterSpacing: "0"
  label-caps:
    fontFamily: Pretendard
    fontSize: 12px
    fontWeight: "700"
    lineHeight: 16px
    letterSpacing: 0.04em
  numeric:
    fontFamily: Pretendard
    fontSize: 28px
    fontWeight: "800"
    lineHeight: 32px
    letterSpacing: -0.02em
    fontFeature: "tnum"
rounded:
  xs: 0.375rem
  sm: 0.5rem
  DEFAULT: 0.75rem
  md: 0.875rem
  lg: 1rem
  xl: 1.25rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
  gutter-mobile: 20px
  gutter-desktop: 32px
  max-width: 1120px
breakpoints:
  sm: 640px
  md: 768px
  lg: 1024px
  xl: 1280px
---

# Design System: 지원금365 (FUNDING365)

**문서 성격:** 이 파일은 구현보다 먼저 고정되는 디자인 기준서다. 화면을 만들거나 고칠 때는
여기 적힌 토큰과 규칙을 먼저 확인하고, 새 색·새 간격을 즉흥적으로 만들지 않는다.
`src/app/globals.css`의 CSS 변수와 이 문서의 값은 1:1로 대응하며, `tests/design-tokens.test.ts`가
두 테마의 명암비와 토큰 일치를 검사한다.

## 1. Visual Theme & Atmosphere

지원금365는 "관공서 서류"가 아니라 **아침에 펼치는 신문**처럼 읽히는 포털이다. 바탕은
살짝 따뜻한 종이색(#FAF9F5)이고, 정보는 흰 카드 위에 검정에 가까운 잉크색으로 또렷하게
앉힌다. 화려한 그라데이션·일러스트 대신 **활자 위계와 여백**으로 신뢰를 만든다. 이 사이트를
찾는 사람은 대개 "내가 받을 수 있는 게 있나"를 3초 안에 알고 싶어 하므로, 첫 화면의 주인공은
로고도 배너도 아닌 **검색창 하나**다.

색은 두 축으로만 움직인다. 깊은 네이비(**Deep Trust Navy**)가 구조와 확신을, 브랜드
오렌지(**Funding Orange**, 비자이토 채널 색 rgb(235,123,52)와 동일)가 "지금 움직일 곳"을
맡는다. 오렌지는 면적을 아껴 CTA·마감 임박·강조 숫자에만 쓰고, 상태를 알리는 초록·빨강은
배지와 짧은 문장에만 등장한다. 다크 모드는 단순 반전이 아니라 별도의 팔레트다. 종이색 대신
밤의 잉크(#0B1017)를 깔고, 링크와 버튼은 어두운 배경에서 실제로 읽히는 밝은 하늘색으로 바꾼다.

밀도는 **"한 화면에 카드 3장"**을 기준으로 잡는다. 카드 안에는 제목·기관·지역/대상·마감까지
네 줄 이내로 넣고, 더 필요한 정보는 상세 페이지로 넘긴다. 스크롤이 길어지는 것보다 한 장을
정확히 읽고 공식 원문으로 나가는 것이 이 서비스의 목적이다.

## 2. Color Palette & Roles

### Primary Foundation

| 이름 | Light | Dark | 역할 |
|:---|:---|:---|:---|
| **Paper Warm White** | `#FAF9F5` | `#0B1017` | 페이지 바탕. 순백 대신 살짝 따뜻한 톤으로 장시간 읽기 편하게 |
| **Clean Sheet** | `#FFFFFF` | `#131A23` | 카드·모달·입력창 표면 |
| **Quiet Panel** | `#F1EFE8` | `#1A232E` | 필터 바, 보조 섹션, 표 헤더 |
| **Deeper Panel** | `#E9E6DC` | `#222D3A` | 선택된 칩, 호버 표면 |
| **Hairline** | `#E3DFD4` | `#27323F` | 1px 구분선·카드 테두리. 그림자보다 선을 먼저 쓴다 |

### Accent & Interactive

| 이름 | Light | Dark | 역할 |
|:---|:---|:---|:---|
| **Deep Trust Navy** | `#12305B` | `#9FC0F2` | 기본 버튼, 활성 탭, 링크. 신뢰의 기준색 |
| **Funding Orange** | `#EB7B34` | `#F2955A` | **면적 주의.** 알림 신청 CTA, 마감 임박 강조, 핵심 숫자에만 |
| **Burnt Orange (텍스트)** | `#A8480F` | `#F2955A` | 밝은 배경 위 오렌지 *글자*는 반드시 이 진한 값 |
| **Focus Ring Blue** | `#2A5CC8` | `#8FB8F0` | 키보드 포커스 링(2px, offset 2px) |

### Typography & Text Hierarchy

| 이름 | Light | Dark | 역할 |
|:---|:---|:---|:---|
| **Ink** | `#12161D` | `#F2F5F9` | 제목·본문 기본 |
| **Soft Ink** | `#5B6472` | `#A7B3C2` | 기관명·보조 설명·메타 정보 (4.5:1 이상 유지) |
| **Muted Line** | `#B9B4A6` | `#5C6878` | 아이콘 비활성, 구분 기호 |

### Functional States

| 이름 | Light | Dark | 역할 |
|:---|:---|:---|:---|
| **Go Green** | `#0B6B4F` | `#4AD6A8` | 신규 공고, 알림 신청 완료 |
| **Deadline Red** | `#B42318` | `#FF8A7A` | D-3 이내, 마감됨 |
| **Notice Amber** | `#8A5300` | `#F0C074` | 샘플 데이터·주의 안내 |
| **Official Blue** | `#1F5AA6` | `#8FB8F0` | 공식 원문 링크, 출처 표기 |

**규칙:** 오렌지 위의 글자는 `#241304`, 네이비 위의 글자는 흰색만 쓴다. 초록·빨강·파랑을
한 카드에 동시에 쓰지 않는다(상태는 한 번에 하나).

### Dark Mode

다크는 `class` 전략(`<html class="dark">`)이며, 최초 방문 시에는 `prefers-color-scheme`을 따르고
사용자가 토글하면 `localStorage("f365-theme")`가 우선한다. 화면이 번쩍이지 않도록 레이아웃
`<head>`의 인라인 스크립트가 페인트 전에 클래스를 확정한다. 다크에서 순검정(#000)은 쓰지 않고,
그림자 대신 **한 단계 밝은 표면 + 테두리**로 깊이를 만든다.

## 3. Typography Rules

### Hierarchy & Weights

- **서체:** Pretendard(가변, 동적 서브셋 CDN) → `-apple-system` → `Apple SD Gothic Neo` →
  `Noto Sans KR` → `Malgun Gothic` → sans-serif. 한글 자간은 기본값, 영문·숫자는 살짝 좁힌다.
- **Display (44/54, 800):** 첫 화면 한 줄. "내가 받을 수 있는 지원금, 3분 안에."
  모바일에서는 32px로 내려간다. 두 줄을 넘기지 않는다.
- **Headline (24/34, 700):** 섹션 제목. 문장형으로 쓴다("이번 주 마감 임박").
- **Title (18/26, 700):** 카드 제목. 최대 2줄, 넘치면 말줄임.
- **Body (16/26, 400):** 설명. 한 문단 2줄 이내.
- **Body-sm (14/22, 400):** 기관·지역·대상 등 메타.
- **Label (13/18, 600):** 칩, 폼 라벨, 버튼.
- **Caps (12/16, 700, +0.04em):** "마감", "신규" 같은 짧은 영문/숫자 라벨과 표 머리글.
- **숫자:** 마감일·D-day·건수는 `font-variant-numeric: tabular-nums`로 자리수를 고정한다.
  카드마다 날짜가 흔들리면 목록이 지저분해진다.

**금지:** 12px 미만 본문, 300 이하 굵기, 대문자만으로 된 긴 한글 문장, 자간 음수 -0.03em 초과.

### Spacing Principles

- 4px 기준, 실제 사용은 8의 배수(8/16/24/32/48/64).
- 제목 위 32px, 아래 12px. 카드 내부 패딩 20px(모바일) / 24px(데스크톱).
- 문단 사이 12px, 카드 그리드 gap 16px(모바일) / 20px(데스크톱).
- 섹션 사이 48px(모바일) / 64px(데스크톱). 여백이 부족하면 정보를 줄이고 여백을 지킨다.

## 4. Component Stylings

### Buttons

- **Primary:** 네이비 면(`#12305B`), 흰 글자, `rounded.DEFAULT(12px)`, 높이 48px(모바일 52px),
  좌우 패딩 20px. 호버 시 6% 밝게, 누를 때 1px 내려앉는 느낌(`translateY(1px)`), 150ms.
- **Accent:** 오렌지 면 + `#241304` 글자. **한 화면에 하나만** (알림 신청).
- **Secondary:** 흰 면 + Hairline 1px + Ink 글자. 호버 시 Quiet Panel.
- **Ghost:** 배경 없음, Soft Ink 글자, 호버 시 Deeper Panel.
- **비활성:** 40% 불투명, 커서 금지. 절대 색만 바꿔 "눌리는 것처럼" 보이게 하지 않는다.
- 모든 버튼은 최소 44×44px 터치 영역, 아이콘은 18px, 아이콘+텍스트 간격 8px.

### Cards & Program Tiles

프로그램 카드는 이 서비스의 원자 단위다.

1. 상단: 분야 칩(작게) + 우측 마감 배지(D-day 또는 "상시")
2. 제목 2줄(18/26, 700), 호버 시 제목에 밑줄이 아니라 카드 테두리가 네이비로 바뀐다
3. 기관명 + 지역·대상 (14px, Soft Ink)
4. 하단: 지원 규모(있을 때) · 출처 배지 · "공식 원문" 아이콘 링크
- 표면은 Clean Sheet, 테두리 Hairline 1px, `rounded.lg(16px)`, 기본 그림자 없음.
- 호버: `-2px` 상승 + 12px 24px의 아주 옅은 그림자 + 테두리 네이비 30%.
- 카드 전체가 상세 링크다. 내부의 "공식 원문"은 `stopPropagation`으로 별도 동작.

### Navigation

- 상단 고정(sticky) 바, 높이 64px, 반투명 바탕 + `backdrop-blur(12px)` + 아래 Hairline.
- 왼쪽 로고(워드마크 "지원금365" + 작은 "FUNDING365"), 오른쪽: 알림 받기(accent) · 테마 토글.
- 모바일에서는 로고와 두 버튼만. 메뉴를 만들지 않는다(가릴 메뉴가 없다).
- 현재 위치 표시는 밑줄이 아니라 굵기와 네이비 색으로.

### Inputs & Forms

- 높이 52px, `rounded.DEFAULT`, Clean Sheet, Hairline 1px, 라벨은 항상 위에 노출.
- 포커스: 테두리 네이비 + 3px 옅은 네이비 링. 오류: Deadline Red 테두리 + 아래 13px 문장.
- 검색창은 예외적으로 크다(높이 60px, `rounded.xl`, 왼쪽 돋보기 20px). 첫 화면의 주인공이므로
  그림자를 하나만 허용한다.
- select는 네이티브를 그대로 쓰되 화살표만 커스텀. 모바일에서 OS 피커가 뜨는 편이 낫다.

### Domain-Specific Components

- **Deadline Badge:** `D-12`(중립) / `D-3` 이하 Deadline Red / `상시` Go Green / `마감` 회색.
  모든 배지는 같은 폭 감각(56px 내외)을 유지해 목록에서 세로 정렬이 맞는다.
- **Source Badge:** 출처 기관명 + 외부 링크 아이콘. "기업마당", "K-Startup", "보조금24",
  "샘플" 4종. **샘플 배지는 숨기지 않는다** — 데이터가 실제 공고가 아님을 카드마다 밝힌다.
- **Match Meter:** 알림 신청 결과에서 "조건 일치 N건"을 숫자 + 한 줄 설명으로. 진행 바 금지,
  숫자를 크게.
- **Alert Modal:** 모바일에서는 하단 시트(라운드 상단 24px), 데스크톱은 520px 중앙 모달.
  3개 이하의 필드 묶음, 하단 고정 제출 버튼, 닫기(X)는 항상 보이고 ESC로 닫힌다.

## 5. Layout Principles

### Grid & Structure

- 최대 콘텐츠 폭 **1120px**, 좌우 거터 20px(모바일) / 32px(데스크톱).
- 카드 그리드: 1열(<640) → 2열(≥640) → 3열(≥1024). 4열은 쓰지 않는다(제목이 잘린다).
- 상세 페이지는 본문 720px + 우측 320px 보조 패널(≥1024), 모바일은 1열 스택.
- 필터 바는 가로 스크롤 칩(모바일) / 한 줄 정렬(데스크톱).

### Whitespace Strategy

- 첫 화면: 헤더 64px → 여백 40px → 검색 → 24px → 필터 → 32px → 섹션.
- 섹션 제목 위 64px, 아래 20px. 카드 사이 20px.
- 페이지 하단 푸터 위 64px. 푸터는 Quiet Panel이 아니라 바탕과 같은 색 + 위쪽 Hairline.

### Alignment & Visual Balance

- 텍스트는 전부 좌측 정렬. 중앙 정렬은 히어로의 한 문장과 빈 상태(empty state)뿐.
- 카드 안에서 숫자와 배지는 우측, 텍스트는 좌측. 시선이 왼쪽에서 오른쪽으로 흐른다.
- 아이콘과 텍스트의 기준선을 맞춘다(`items-center`, 아이콘 18px).
- 강조는 색이 아니라 **굵기 → 크기 → 색** 순서로 쓴다.

### Responsive Behavior & Touch

- Mobile-first. 기준 폭 360px에서 레이아웃이 깨지지 않아야 한다.
- 모든 터치 대상 ≥44px, 간격 ≥8px.
- 첫 화면에서 검색창과 첫 카드가 **스크롤 없이** 보이도록 히어로 높이를 제한한다.
- 가로 스크롤 칩은 `scroll-snap` + 가장자리 페이드로 스크롤 가능함을 알린다.
- `prefers-reduced-motion`이면 상승·페이드 애니메이션을 끈다.

## 6. Design System Notes for Stitch Generation

### Language to Use

"조용한 신문 같은", "관공서지만 관공서 같지 않은", "활자로 정돈된", "여백이 숨 쉬는",
"잉크 네이비와 종이색", "오렌지는 한 점만". 피해야 할 표현: "네온", "글래스모피즘",
"3D", "일러스트 캐릭터", "그라데이션 히어로".

### Color References

- 바탕: Paper Warm White `#FAF9F5` / 다크 Ink Night `#0B1017`
- 구조·링크·기본 버튼: Deep Trust Navy `#12305B` / 다크 Sky Navy `#9FC0F2`
- 유일한 강조: Funding Orange `#EB7B34` (텍스트는 `#A8480F`)
- 상태: Go Green `#0B6B4F`, Deadline Red `#B42318`, Notice Amber `#8A5300`

### Component Prompts

1. "A calm Korean government-grant search portal hero on warm paper white. One oversized search
   field with a magnifier icon and the placeholder '지원금, 지원사업을 검색하세요'. Above it a
   single 44px headline in near-black. Below, a row of quiet filter chips with hairline borders.
   One small orange button on the right of the header. No imagery, no gradient."
2. "A list of grant program cards on white surfaces with 1px warm-gray borders and 16px radius.
   Each card: a small category chip, a right-aligned 'D-12' badge, an 18px bold two-line Korean
   title, a muted line with organization and region, and a bottom row with a source badge and an
   external-link icon. Hover lifts the card 2px with a very soft shadow."
3. "A bottom-sheet alert subscription form on mobile: three grouped fields (region, target chips,
   phone number), two required consent checkboxes with short legal text, and a full-width navy
   submit button fixed at the bottom. Calm, form-like, no illustrations."

### Incremental Iteration

- 먼저 토큰(색·타입·간격)을 바꾸지 말고 **정보 순서**를 다듬는다. 이 디자인의 품질은 밀도와
  정렬에서 나온다.
- 카드에 요소를 추가하고 싶다면 다른 요소를 하나 빼야 한다. 카드의 최대 정보량은 5개다.
- 오렌지가 두 곳 이상 보이면 그 화면은 실패다. 하나만 남긴다.

## 7. 구현 규칙 (Tailwind 토큰 매핑)

| DESIGN.md | CSS 변수 | Tailwind 사용 |
|:---|:---|:---|
| Paper Warm White | `--bg` | `bg-bg` |
| Clean Sheet | `--surface` | `bg-surface` |
| Quiet Panel | `--surface-2` | `bg-surface-2` |
| Hairline | `--line` | `border-line` |
| Ink | `--fg` | `text-fg` |
| Soft Ink | `--muted` | `text-muted` |
| Deep Trust Navy | `--brand` / `--brand-fg` | `bg-brand text-brand-fg` |
| Funding Orange | `--accent` / `--accent-fg` | `bg-accent text-accent-fg` |
| Burnt Orange | `--accent-strong` | `text-accent-strong` |
| Go Green / Deadline Red / Notice Amber | `--positive` / `--danger` / `--warning` | `text-positive` 등 |

- 새 색상은 `globals.css`의 `:root`와 `.dark`에 **동시에** 추가하고 이 문서를 같은 커밋에서 갱신한다.
- 임의 값(`text-[#333]`, `p-[13px]`) 금지. 토큰으로 표현할 수 없으면 토큰을 먼저 만든다.
- 다크 모드 누락은 버그로 취급한다. 새 컴포넌트는 반드시 두 테마에서 확인한다.
