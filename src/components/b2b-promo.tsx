/**
 * 운영사 안내 박스 1장 — 2026-12-20 대표님 최종 확정(`[#132649]`~`[#132693]`·`[#133112]`).
 *
 * NEORA-PARTNER에 확정 배포된 `b2b-promo` 4줄 포스터 운영사 안내 박스를 대표님 직할 사이트
 * 푸터 법적 고지 바로 위에 그대로 복제한 컴포넌트다. (회원 사이트 0건)
 *  · 4줄 좌우 꽉 차는 포스터 락업: 24시간 / 365일 / 100% / 무인 자동화 ("사업" 단어 0건)
 *  · 오토액션 4색 팔레트 + container-type: inline-size + 줄별 cqw
 *  · 소제목 정확히 2줄(<br/>), 본문 3문단, 좌우 2버튼(390px 각각 1줄 고정)
 */
export function B2bPromo() {
  return (
    <section aria-labelledby="b2b-inquiry-title" className="b2b-promo">
      <div className="b2b-poster">
        <span className="b2b-poster-line b2b-poster-1">24시간</span>
        <span className="b2b-poster-line b2b-poster-2">365일</span>
        <span className="b2b-poster-line b2b-poster-3">100%</span>
        <span className="b2b-poster-line b2b-poster-4">
          <span className="b2b-word-muin">무인</span> <span className="b2b-word-auto">자동화</span>
        </span>
      </div>
      <h2 id="b2b-inquiry-title" className="b2b-promo-title">
        영업하지 마세요.
        <br />
        블로그가 영업합니다.
      </h2>
      <p className="b2b-promo-p">
        매장 일도 바쁜데 홍보 글쓰기, 블로그 관리, 고객 상담 접수까지 매일 직접 챙기시느라 지치셨죠?
      </p>
      <p className="b2b-promo-p">
        오토액션은 업종에 맞춘 전용 홈페이지와 자동 블로그, 상담 접수 시스템을 한 번에 세팅해 두는 자동화
        플랫폼입니다. 대표님이 주무시는 시간에도 멈추지 않고 글을 쌓아 올려, 손님이 먼저 검색해서 찾아오는
        흐름을 꾸준히 만들어 갑니다.
      </p>
      <p className="b2b-promo-p b2b-promo-strong">
        긴 설명 대신 실제 업종별 시연 화면부터 직접 눌러 보고 판단하세요.
      </p>
      <div className="b2b-promo-btns">
        <a
          href="https://autoaction.site/autoaction"
          target="_blank"
          rel="noopener noreferrer"
          className="b2b-btn-demo"
        >
          오토액션 시연 보기
        </a>
        <a
          href="https://neora.ceoportal.net"
          target="_blank"
          rel="noopener noreferrer"
          className="b2b-btn-ghost"
        >
          니오라 실제 운영 화면
        </a>
      </div>
    </section>
  );
}
