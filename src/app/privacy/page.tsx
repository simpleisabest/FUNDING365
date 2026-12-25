import type { Metadata } from "next";
import Link from "next/link";
import { AeoGuide } from "@/components/aeo-guide";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description:
    "지원금365가 알림 신청 때 받는 성명·휴대폰 번호와 조건 정보를 어떤 목적으로 얼마 동안 보관하고 파기하는지 정리한 개인정보처리방침입니다.",
  alternates: { canonical: "/privacy" },
};

const SECTIONS: { id?: string; title: string; body: string[] }[] = [
  {
    title: "1. 총칙",
    body: [
      "비자이토(BIZAITO)(이하 “회사”)는 지원금365(이하 “서비스”)를 운영하면서 이용자의 개인정보를 필요한 최소한으로만 수집하고, 수집 목적 범위 안에서만 이용합니다.",
      "회사는 「개인정보 보호법」 등 관련 법령을 준수하며, 본 방침을 통해 어떤 정보를 어떤 목적으로 얼마 동안 보관하는지 알려 드립니다.",
    ],
  },
  {
    id: "collect",
    title: "2. 수집하는 개인정보 항목",
    body: [
      "간편 알림 신청 시(필수): 성명, 휴대폰 번호",
      "맞춤 알림 신청 시(필수): 휴대폰 번호, 지역, 알림 대상",
      "맞춤 알림 신청 시(선택): 관심 분야, 업종·키워드, 연령대",
      "웹 푸시 알림을 켠 경우: 브라우저가 만든 푸시 구독 주소(끝점)와 암호화 키, 기기 브라우저 정보 — 알림 발송에만 사용",
      "동의 기록: 개인정보 수집·이용 동의 여부와 동의 시각, 알림 수신 동의 여부",
      "자동 생성 정보: 접속 일시, 접속한 페이지, 브라우저 정보 등 서버 접속 기록. 서비스 운영·보안 목적으로만 사용하며 알림 신청 정보와 결합하지 않습니다.",
      "회사는 주민등록번호, 여권번호, 계좌번호, 카드번호, 비밀번호를 수집하지 않습니다. 회원가입 절차가 없기 때문입니다.",
    ],
  },
  {
    title: "3. 개인정보의 수집·이용 목적",
    body: [
      "신청한 조건(지역·대상·분야·업종·연령대)과 새로 수집된 지원사업 공고를 비교하여 알림 대상 공고를 선정합니다.",
      "선정된 공고를 웹 푸시(브라우저 알림), 카카오톡 알림톡 또는 문자 메시지로 발송합니다.",
      "중복 신청을 방지하고, 오·남용(타인 번호 도용 등)을 확인합니다.",
      "위 목적 외로 이용하지 않으며, 목적이 바뀌면 사전에 동의를 다시 받습니다.",
    ],
  },
  {
    title: "4. 보유 및 이용 기간",
    body: [
      "알림 신청 정보는 신청일로부터 1년간 보관하며, 기간이 지나면 지체 없이 파기합니다.",
      "이용자가 삭제를 요청하면 요청 즉시 파기합니다. 삭제 요청은 아래 보호책임자 연락처로 하실 수 있습니다.",
      "관련 법령에서 보존을 요구하는 경우에는 해당 기간 동안 보관합니다. 현재 서비스에는 해당하는 거래 기록이 없습니다.",
    ],
  },
  {
    title: "5. 동의를 거부할 권리와 불이익",
    body: [
      "이용자는 개인정보 수집·이용 및 알림 수신 동의를 거부할 수 있습니다.",
      "다만 알림 신청에 필요한 최소 정보이므로, 동의하지 않으면 맞춤 알림 기능을 이용할 수 없습니다. 검색과 열람은 동의 없이도 자유롭게 이용할 수 있습니다.",
    ],
  },
  {
    title: "6. 개인정보의 제3자 제공",
    body: [
      "회사는 이용자의 개인정보를 제3자에게 판매하거나 제공하지 않습니다.",
      "법령에 따라 수사기관 등이 적법한 절차로 요청하는 경우에만 예외로 제공할 수 있습니다.",
    ],
  },
  {
    title: "7. 처리 위탁",
    body: [
      "서비스 운영을 위해 다음 업무를 외부에 위탁하거나 위탁할 예정입니다.",
      "· 서비스 호스팅 및 데이터 보관: Cloudflare, Inc. (Workers · KV)",
      "· 알림 발송: 카카오 알림톡·문자 발송 대행사(예: 솔라피, 알리고) — 발송 기능을 켤 때 확정되며, 위탁 시 수탁사와 위탁 업무 내용을 본 방침에 공개합니다.",
      "위탁 계약 시 개인정보 보호 의무를 계약서에 명시하고 관리·감독합니다.",
    ],
  },
  {
    title: "8. 개인정보의 파기 절차와 방법",
    body: [
      "파기 사유가 발생하면 내부 절차를 거쳐 지체 없이 파기합니다.",
      "전자적 파일은 복구할 수 없는 방법으로 삭제하고, 종이 문서가 있는 경우 분쇄합니다.",
    ],
  },
  {
    title: "9. 이용자의 권리와 행사 방법",
    body: [
      "이용자는 언제든지 자신의 개인정보에 대한 열람, 정정, 삭제, 처리 정지를 요구할 수 있습니다.",
      `요청은 ${siteConfig.company.email} 로 보내 주시면 되고, 본인 확인 후 10일 이내에 처리 결과를 알려 드립니다.`,
    ],
  },
  {
    title: "10. 쿠키·로컬 저장소",
    body: [
      "서비스는 로그인 상태를 유지하지 않으며 광고·추적 쿠키를 사용하지 않습니다.",
      "라이트/다크 모드 선택값을 브라우저 로컬 저장소(localStorage)에 저장합니다. 이 값은 서버로 전송되지 않으며, 브라우저 설정에서 언제든 삭제할 수 있습니다.",
    ],
  },
  {
    title: "11. 개인정보 보호책임자",
    body: [
      `· 성명: ${siteConfig.company.ceo}`,
      `· 직책: 대표`,
      `· 이메일: ${siteConfig.company.email}`,
      `· 전화: ${siteConfig.company.phone}`,
      "개인정보 처리와 관련한 문의, 불만, 피해 구제 요청은 위 연락처로 접수해 주세요.",
    ],
  },
  {
    title: "12. 방침의 변경",
    body: [
      "본 방침이 변경되면 시행 최소 7일 전에 서비스 화면을 통해 알립니다. 이용자에게 불리한 변경은 30일 전에 알립니다.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="container-page max-w-3xl pt-10 pb-4 md:pt-14">
      <h1 className="text-[28px] font-extrabold tracking-[-0.03em] md:text-[32px]">
        개인정보처리방침
      </h1>
      <p className="mt-2 text-[13px] text-muted">
        시행일 {siteConfig.effectiveDate} · 운영 {siteConfig.company.name}
      </p>
      <p className="mt-5 rounded-xl border border-line bg-surface-2/70 px-4 py-3 text-[13px] leading-relaxed text-muted">
        지원금365는 회원가입이 없습니다. 알림을 신청할 때 입력한 <strong className="text-fg">성명·휴대폰
        번호와 조건 정보</strong>, 웹 푸시를 켠 경우 브라우저 구독 정보만 저장하며, 알림 발송 목적
        외에는 사용하지 않습니다.
      </p>

      <div className="mt-8 flex flex-col gap-8">
        {SECTIONS.map((section) => (
          <section key={section.title} id={section.id} className="scroll-mt-24">
            <h2 className="text-[16px] font-bold">{section.title}</h2>
            <div className="mt-2 flex flex-col gap-1.5 text-[14px] leading-[1.8] text-muted">
              {section.body.map((paragraph) => (
                <p key={paragraph.slice(0, 28)}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
      </div>

      <AeoGuide
        id="privacy-faq"
        title="개인정보처리방침 자주 묻는 질문"
        lead="알림 신청 때 받는 정보와 보관 기간, 열람·삭제 요청 방법을 자주 묻는 질문으로 정리했습니다."
        faqs={[
          {
            q: "지원금365는 어떤 개인정보를 수집하나요?",
            a: "알림을 신청할 때 성명·휴대폰 번호와 지역·대상·관심 분야 같은 조건 정보를 받고, 웹 푸시를 켠 경우 브라우저 구독 정보를 저장합니다. 주민등록번호·계좌번호·카드번호는 수집하지 않습니다.",
          },
          {
            q: "알림 신청 정보는 언제 파기되나요?",
            a: "알림 신청 정보는 신청일로부터 1년간 보관하고 기간이 지나면 지체 없이 파기합니다. 이용자가 삭제를 요청하면 요청 즉시 파기하며, 요청은 보호책임자 이메일로 접수합니다.",
          },
          {
            q: "개인정보 열람·삭제는 어떻게 요청하나요?",
            a: "성명과 요청 내용을 적어 support@fund.bizaito.com 으로 보내면 본인 확인 후 10일 이내에 처리 결과를 알려 드립니다. 검색과 열람은 회원가입 없이 바로 이용할 수 있습니다.",
          },
          {
            q: "개인정보를 제3자에게 제공하거나 추적 쿠키를 쓰나요?",
            a: "개인정보를 제3자에게 판매하거나 제공하지 않으며 광고·추적 쿠키를 사용하지 않습니다. 법령에 따라 수사기관이 적법한 절차로 요청하는 경우에만 예외로 제공할 수 있습니다.",
          },
        ]}
        table={{
          caption: "수집 항목과 보관 기간 한눈에 보기",
          head: ["구분", "수집 항목", "보관 기간"],
          rows: [
            ["간편 알림 신청(필수)", "성명, 휴대폰 번호", "신청일로부터 1년"],
            ["맞춤 알림 신청(필수)", "휴대폰 번호, 지역, 알림 대상", "신청일로부터 1년"],
            ["맞춤 알림 신청(선택)", "관심 분야, 업종·키워드, 연령대", "신청일로부터 1년"],
            ["웹 푸시 알림", "브라우저 구독 주소(끝점), 암호화 키, 기기 브라우저 정보", "구독 해지 시까지"],
            ["동의 기록", "동의 여부, 동의 시각, 알림 수신 동의 여부", "신청일로부터 1년"],
          ],
        }}
        links={[
          { href: "/terms", label: "이용약관 보기" },
          { href: "/about", label: "지원금365 서비스 안내" },
          { href: "/match", label: "내 조건 맞는 지원사업 찾기" },
          { href: "/blog", label: "지원사업 가이드 블로그" },
        ]}
        howto={{
          name: "개인정보 열람·정정·삭제 요청 3단계",
          description:
            "지원금365에 저장된 알림 신청 정보의 열람·정정·삭제를 요청하는 순서입니다.",
          steps: [
            {
              name: "보호책임자에게 요청",
              text: "support@fund.bizaito.com 으로 성명과 요청 내용(열람·정정·삭제)을 적어 보냅니다.",
            },
            { name: "본인 확인", text: "요청한 사람이 본인인지 확인합니다." },
            {
              name: "처리 결과 안내",
              text: "본인 확인 후 10일 이내에 처리 결과를 알려 드립니다.",
            },
          ],
        }}
        pageUrl={`${siteConfig.url.replace(/\/$/, "")}/privacy`}
        className="mt-8"
      />

      <div className="mt-10 rounded-xl bg-surface-2 px-4 py-3 text-[12.5px] leading-relaxed text-muted">
        <p>
          상호 {siteConfig.company.name} · 대표 {siteConfig.company.ceo} · 사업자등록번호{" "}
          {siteConfig.company.businessNumber} · 통신판매업 {siteConfig.company.mailOrderNumber}
        </p>
        <p className="mt-1">
          <Link href="/terms" className="underline underline-offset-2 hover:text-fg">
            이용약관 보기
          </Link>
        </p>
      </div>
    </div>
  );
}
