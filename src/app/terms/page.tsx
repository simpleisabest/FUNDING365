import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "이용약관",
  description: "지원금365 이용약관",
  alternates: { canonical: "/terms" },
};

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "제1조 (목적)",
    body: [
      "이 약관은 비자이토(BIZAITO)(이하 “회사”)가 운영하는 지원금365(이하 “서비스”)의 이용 조건과 절차, 회사와 이용자의 권리·의무를 정하는 것을 목적으로 합니다.",
    ],
  },
  {
    title: "제2조 (정의)",
    body: [
      "“서비스”란 회사가 정부·지방자치단체·공공기관의 지원사업 공고 정보를 수집·정리하여 검색과 알림 형태로 제공하는 무료 정보 서비스를 말합니다.",
      "“이용자”란 회원가입 없이 서비스에 접속하여 정보를 열람하거나 알림을 신청한 자를 말합니다.",
      "“공고 원문”이란 각 기관이 게시한 지원사업 공고문 또는 그 게시 페이지를 말합니다.",
    ],
  },
  {
    title: "제3조 (서비스의 내용)",
    body: [
      "회사는 다음의 기능을 제공합니다. ① 지원사업 공고 검색·필터(지역, 대상, 분야) ② 마감 임박·신규·인기 공고 목록 ③ 공고별 공식 원문 링크 ④ 휴대폰 번호 기반의 맞춤 알림 신청 및 매칭.",
      "서비스는 무료이며, 회사는 별도의 사전 고지 후 기능을 추가·변경할 수 있습니다.",
    ],
  },
  {
    title: "제4조 (정보의 성격과 한계)",
    body: [
      "서비스는 지원사업 정보를 정리해 보여 주는 정보 제공 서비스이며, 회사는 지원금 신청을 대행하거나 심사·선정·지급에 관여하지 않습니다.",
      "서비스는 정부나 공공기관의 공식 사이트가 아닙니다. 표시된 정보는 공고 원문과 다를 수 있으며, 신청 자격·기간·서류는 반드시 공고 원문을 기준으로 확인해야 합니다.",
      "회사는 지원금의 수령, 선정, 지급 금액을 보장하지 않습니다. 마감일은 기관 사정에 따라 변경되거나 예산 소진으로 조기 마감될 수 있습니다.",
      "수집 데이터에 오류가 발견되면 회사에 알려 주시기 바랍니다. 회사는 확인 후 신속히 정정합니다.",
    ],
  },
  {
    title: "제5조 (이용자의 의무)",
    body: [
      "이용자는 서비스를 통해 알게 된 정보를 공고 원문의 이용 조건에 맞게 사용해야 합니다.",
      "이용자는 서비스의 정상 운영을 방해하는 행위(자동화된 대량 요청, 매크로, 서비스 화면 무단 복제·재판매 등)를 해서는 안 됩니다.",
      "알림 신청 시 타인의 휴대폰 번호를 무단으로 입력해서는 안 됩니다.",
    ],
  },
  {
    title: "제6조 (알림 서비스)",
    body: [
      "이용자는 지역·대상·관심 분야·휴대폰 번호와 개인정보 수집·알림 수신 동의를 입력하여 맞춤 알림을 신청할 수 있습니다.",
      "알림은 카카오톡 알림톡 또는 문자 메시지로 발송되며, 발송 수단은 연동 상황에 따라 달라질 수 있습니다.",
      "이용자는 언제든지 수신을 해지할 수 있습니다. 해지는 서비스 내 안내된 연락처로 요청하는 방식으로 처리됩니다.",
      "알림은 정보 제공 목적이며, 발송 시점과 도달 여부를 보장하지 않습니다. 통신사·플랫폼 사정으로 지연되거나 누락될 수 있습니다.",
    ],
  },
  {
    title: "제7조 (지식재산권)",
    body: [
      "공고 원문과 각 기관의 로고·자료에 대한 권리는 해당 기관에 있습니다. 서비스는 출처를 표시하고 원문으로 연결합니다.",
      "서비스의 화면 구성, 디자인 시스템, 수집·정리된 데이터베이스에 대한 권리는 회사에 있습니다.",
    ],
  },
  {
    title: "제8조 (서비스의 변경·중단)",
    body: [
      "회사는 시스템 점검, 데이터 제공 기관의 정책 변경, 천재지변 등 불가피한 사유가 있을 때 서비스의 전부 또는 일부를 일시 중단할 수 있습니다.",
      "회사는 서비스 중단 시 사전에 공지하며, 부득이한 경우 사후에 알릴 수 있습니다.",
    ],
  },
  {
    title: "제9조 (책임의 제한)",
    body: [
      "회사는 서비스에 표시된 정보의 정확성·최신성을 위해 노력하지만, 정보의 오류나 누락, 이용자가 이를 신뢰하여 입은 손해에 대해 고의 또는 중대한 과실이 없는 한 책임을 지지 않습니다.",
      "회사는 이용자와 제3자 또는 지원기관 사이에 발생한 분쟁에 개입하지 않습니다.",
      "알림 발송 지연·실패, 통신 장애 등 회사의 통제를 벗어난 사유로 발생한 손해에 대해 책임을 지지 않습니다.",
    ],
  },
  {
    title: "제10조 (준거법 및 분쟁의 해결)",
    body: [
      "이 약관은 대한민국 법률에 따라 해석됩니다.",
      "서비스 이용과 관련한 분쟁은 상호 협의로 해결하며, 협의가 이루어지지 않는 경우 관련 법령이 정한 관할 법원에 제기합니다.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="container-page max-w-3xl pt-10 pb-4 md:pt-14">
      <h1 className="text-[28px] font-extrabold tracking-[-0.03em] md:text-[32px]">이용약관</h1>
      <p className="mt-2 text-[13px] text-muted">
        시행일 {siteConfig.effectiveDate} · 운영 {siteConfig.company.name}
      </p>

      <div className="mt-8 flex flex-col gap-8">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="text-[16px] font-bold">{section.title}</h2>
            <div className="mt-2 flex flex-col gap-2 text-[14px] leading-[1.8] text-muted">
              {section.body.map((paragraph) => (
                <p key={paragraph.slice(0, 24)}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}

        <section>
          <h2 className="text-[16px] font-bold">제11조 (문의)</h2>
          <p className="mt-2 text-[14px] leading-[1.8] text-muted">
            서비스 이용 문의는 {siteConfig.company.email} 또는 {siteConfig.company.phone} 으로
            연락해 주세요.
          </p>
        </section>
      </div>

      <div className="mt-10 rounded-xl bg-surface-2 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
        <p>
          상호 {siteConfig.company.name} · 대표 {siteConfig.company.ceo} · 사업자등록번호{" "}
          {siteConfig.company.businessNumber} · 통신판매업 {siteConfig.company.mailOrderNumber}
        </p>
        <p className="mt-1">
          <Link href="/privacy" className="underline underline-offset-2 hover:text-fg">
            개인정보처리방침 보기
          </Link>
        </p>
      </div>
    </div>
  );
}
