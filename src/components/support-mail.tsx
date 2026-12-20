/**
 * 푸터 문의 이메일 한 줄 — 2026-12-20 대표님 지시(`[#132980]`·`[#132995]`).
 *  · 중복되는 `Support:`/`이메일:` 글자를 빼고, 앞쪽에 단색 선 편지 SVG 아이콘만 붙여
 *    `[편지 아이콘] support@{도메인}` 한 줄로 통일한다.
 *  · 정렬: display:inline-flex · align-items:center · gap:5px, SVG width/height:1em + flex-shrink:0.
 */
export function SupportMail({ email, className = "" }: { email: string; className?: string }) {
  return (
    <span className={className} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ width: "1em", height: "1em", flexShrink: 0 }}
      >
        <rect x="3" y="5" width="18" height="14" rx="2.6" />
        <path d="M3.6 7.6 12 13.1l8.4-5.5" />
      </svg>
      <a href={`mailto:${email}`} style={{ color: "inherit" }}>
        {email}
      </a>
    </span>
  );
}
