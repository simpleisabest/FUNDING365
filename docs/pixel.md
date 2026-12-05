# 추적 픽셀 (자체 재방문 + 외부 광고 슬롯)

개인정보를 수집하지 않는 **재방문 이벤트 픽셀**과, 값이 있을 때만 켜지는 **외부 광고 픽셀 슬롯**입니다.

## 켜는 방법

| 환경 변수 | 값 | 동작 |
| --- | --- | --- |
| `NEXT_PUBLIC_META_PIXEL_ID` | Meta 픽셀 ID(숫자 10~20자리) | `fbq` 로드 + `PageView` / `Lead` / `ViewContent` 전송 |
| `NEXT_PUBLIC_GA_ID` | GA4 측정 ID(`G-XXXXXXX`) | `gtag` 로드 + `page_view` / `generate_lead` / `select_content` 전송 |
| `NEXT_PUBLIC_PIXEL_ENDPOINT` | 수집 지점 URL(`https://…` 또는 `/api/…`) | 자사 이벤트를 이 지점으로 beacon 전송 |

값이 없거나 형식이 틀리면 아무 것도 로드하지 않고 오류도 내지 않습니다(무오류 비활성).

## 이벤트

- `page_view` — 첫 진입과 클라이언트 라우팅 이동
- `cta_click` — `[data-pixel-cta]`, 상담·문의·주문·가입 링크, `tel:`/`mailto:` 클릭
- `lead` — `<form>` 제출(`data-pixel-lead` 로 이름 지정 가능)
- `revisit` — 같은 브라우저의 두 번째 방문(서버가 `page_view` 에서 파생)

## 개인정보 · 동의 (Fail-Closed)

- 이름·전화·이메일·IP·주소는 **받지도 보내지도 않습니다.** `sanitizePixelMetadata` 가 허용 키만 남깁니다.
- 경로는 쿼리·해시를 지운 `pathname` 만 저장합니다.
- Meta Pixel 은 `fbq('consent','revoke')` 로 시작해, 동의 전에는 개인 식별 쿠키를 쓰지 않습니다.
- GA4 는 Consent Mode 기본값(`ad_storage: denied`, `analytics_storage: granted`)으로 시작합니다.
- 재방문 알림·문자 발송 대상(`messagingEligible`)은 **항상 false** 입니다. 마케팅 수신 동의 없이는 발송하지 않습니다.
- 방문자 ID(`pxv_…`)는 재방문을 세기 위한 불투명 값이며 개인 식별 정보가 아닙니다. `localStorage` 에만 있습니다.

## 동의 화면에서 켜기

가입·쿠키 배너에서 아래를 호출하면 광고 픽셀의 개인 식별 쿠키가 허용됩니다.

```js
window.__pixel.setConsent({ advertising: true }); // 광고 리타게팅 동의
window.__pixel.setConsent({ marketing: true });   // 재방문 알림 동의(발송은 별도 구현)
window.__pixel.consent();                          // 현재 동의 상태
```

## 확인

- `GET /api/pixel/event` → `{ ok, policy: "fail-closed", externalPixels, counts }`
- 브라우저 콘솔: `window.__pixel.track("lead", { surface: "hero" })`
- 테스트: 픽셀 단위 테스트가 설정 검증·PII 차단·동의 해석·API 게이트를 확인합니다.
