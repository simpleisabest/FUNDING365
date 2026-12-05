import { dateKeyOffset } from "@/lib/dates";
import type { Category, Program, Region, SourceId, Target } from "@/lib/types";
import { SOURCES } from "@/lib/types";

/**
 * 시드 데이터.
 *
 * 정부 API 키가 없을 때 화면과 매칭 엔진이 실제로 동작하는지 확인하기 위한
 * **화면 확인용 예시**다. 실제 공고가 아니며, 모든 카드와 상세 페이지에
 * `샘플` 배지와 안내 문구가 함께 노출된다(dataOrigin: "sample").
 *
 * - 날짜는 현재 시각 기준 상대값으로 만들어 데모가 항상 살아 있게 한다.
 * - 원문 링크는 실제 공식 포털의 첫 화면으로 보낸다. 존재하지 않는 상세 URL을
 *   만들어 붙이지 않는다.
 * - 실제 API를 연결하면 수집 데이터(origin: "live")가 이 시드를 대체한다.
 */

interface SeedSpec {
  slug: string;
  title: string;
  summary: string;
  organization: string;
  source: SourceId;
  category: Category;
  targets: Target[];
  regions: Region[];
  supportAmount?: string;
  /** 오늘 기준 접수 시작일 오프셋 */
  startDays: number;
  /** 오늘 기준 마감일 오프셋. null이면 상시 */
  endDays: number | null;
  postedHoursAgo: number;
  views: number;
  ageMin?: number;
  ageMax?: number;
  industries?: string[];
  tags?: string[];
}

const SPECS: SeedSpec[] = [
  {
    slug: "smb-stability-loan",
    title: "소상공인 경영안정자금 — 일반·특례 융자",
    summary:
      "매출 감소나 일시적인 자금 경색을 겪는 소상공인을 위한 정책자금 융자입니다. 금리와 한도, 보증 조건은 공고 원문에서 확인하세요.",
    organization: "소상공인시장진흥공단",
    source: "bizinfo",
    category: "자금·융자",
    targets: ["소상공인"],
    regions: ["전국"],
    supportAmount: "최대 7,000만원",
    startDays: -20,
    endDays: 6,
    postedHoursAgo: 70,
    views: 3240,
    industries: ["음식점", "소매", "서비스"],
    tags: ["정책자금", "운전자금"],
  },
  {
    slug: "pre-startup-package",
    title: "2026 예비창업패키지 — 사업화 자금",
    summary:
      "혁신적인 아이디어를 가진 예비창업자의 사업화를 돕는 패키지 지원입니다. 선정 시 사업화 자금과 멘토링을 함께 받을 수 있습니다.",
    organization: "창업진흥원",
    source: "kstartup",
    category: "사업화·창업",
    targets: ["예비창업자"],
    regions: ["전국"],
    supportAmount: "평균 5,000만원 내외",
    startDays: -10,
    endDays: 12,
    postedHoursAgo: 47,
    views: 5120,
    tags: ["창업지원", "사업화"],
  },
  {
    slug: "one-person-business-center",
    title: "1인 창조기업 비즈니스센터 입주기업 모집",
    summary:
      "사무공간과 네트워킹을 함께 제공하는 1인 창조기업 지원센터의 입주기업을 모집합니다. 임대 조건은 센터별로 다릅니다.",
    organization: "서울창업허브",
    source: "kstartup",
    category: "시설·공간",
    targets: ["개인", "예비창업자"],
    regions: ["서울"],
    supportAmount: "보증금·임대료 감면",
    startDays: -5,
    endDays: 2,
    postedHoursAgo: 26,
    views: 890,
    tags: ["입주공간", "1인기업"],
  },
  {
    slug: "export-online-market",
    title: "수출 초보기업 온라인 판로 개척 지원",
    summary:
      "해외 온라인 플랫폼 입점과 마케팅을 처음 시작하는 중소기업을 지원합니다. 지원 품목과 국가는 공고별로 다릅니다.",
    organization: "중소벤처기업진흥공단",
    source: "bizinfo",
    category: "수출·판로",
    targets: ["중소기업"],
    regions: ["전국"],
    supportAmount: "최대 3,000만원",
    startDays: -15,
    endDays: 21,
    postedHoursAgo: 140,
    views: 1210,
    industries: ["제조", "소비재"],
    tags: ["수출", "온라인판로"],
  },
  {
    slug: "rnd-innovation-voucher",
    title: "중소기업 R&D 혁신바우처",
    summary:
      "기술 개발에 필요한 전문 서비스를 바우처 형태로 이용할 수 있는 사업입니다. 참여 기관 목록은 원문에서 확인하세요.",
    organization: "중소벤처기업부",
    source: "bizinfo",
    category: "R&D·기술",
    targets: ["중소기업"],
    regions: ["전국"],
    supportAmount: "최대 5,000만원",
    startDays: -7,
    endDays: 9,
    postedHoursAgo: 96,
    views: 2480,
    industries: ["제조", "소프트웨어"],
    tags: ["바우처", "기술개발"],
  },
  {
    slug: "busan-digital-consulting",
    title: "지역 소상공인 디지털 전환 컨설팅",
    summary:
      "주문·결제·재고 관리 등 매장 운영 도구 도입을 전문 컨설턴트와 함께 점검합니다. 부산 지역 사업장이 대상입니다.",
    organization: "부산경제진흥원",
    source: "bizinfo",
    category: "컨설팅·멘토링",
    targets: ["소상공인"],
    regions: ["부산"],
    supportAmount: "컨설팅 비용 지원",
    startDays: -3,
    endDays: 7,
    postedHoursAgo: 20,
    views: 640,
    industries: ["음식점", "소매"],
    tags: ["디지털전환", "부산"],
  },
  {
    slug: "youth-rent-support",
    title: "청년 창업자 임차료 지원",
    summary:
      "만 39세 이하 청년 창업자의 사업장 임차료 일부를 지원합니다. 지원 기간과 상한은 공고를 확인하세요.",
    organization: "경기도경제과학진흥원",
    source: "bizinfo",
    category: "자금·융자",
    targets: ["예비창업자", "개인"],
    regions: ["경기"],
    supportAmount: "월 최대 50만원",
    startDays: -30,
    endDays: 4,
    postedHoursAgo: 220,
    views: 1980,
    ageMin: 19,
    ageMax: 39,
    tags: ["청년창업", "임차료"],
  },
  {
    slug: "smb-insurance-support",
    title: "소상공인 고용보험료 지원",
    summary:
      "두루누리 사회보험료 지원과 연계해 소상공인의 고용보험료 부담을 줄이는 사업입니다. 상시 접수 여부는 원문을 확인하세요.",
    organization: "근로복지공단",
    source: "bojo24",
    category: "세무·회계",
    targets: ["소상공인"],
    regions: ["전국"],
    supportAmount: "보험료 일부 지원",
    startDays: -40,
    endDays: null,
    postedHoursAgo: 320,
    views: 4100,
    tags: ["4대보험", "상시"],
  },
  {
    slug: "women-business-market",
    title: "여성기업 온라인 판로 지원",
    summary:
      "여성기업의 온라인 몰 입점과 상세 페이지 제작을 지원합니다. 기업 확인서 등 자격 서류가 필요합니다.",
    organization: "여성기업종합지원센터",
    source: "bizinfo",
    category: "수출·판로",
    targets: ["중소기업"],
    regions: ["전국"],
    supportAmount: "최대 1,000만원",
    startDays: -8,
    endDays: 15,
    postedHoursAgo: 180,
    views: 730,
    tags: ["여성기업", "판로"],
  },
  {
    slug: "ai-service-voucher",
    title: "AI 서비스 도입 바우처",
    summary:
      "인공지능 솔루션 도입을 희망하는 중소기업에 구축 비용 일부를 지원합니다. 공급기업과 수요기업이 함께 신청합니다.",
    organization: "정보통신산업진흥원",
    source: "bojo24",
    category: "R&D·기술",
    targets: ["중소기업"],
    regions: ["전국"],
    supportAmount: "최대 2억원",
    startDays: -12,
    endDays: 18,
    postedHoursAgo: 150,
    views: 3600,
    industries: ["소프트웨어", "제조", "유통"],
    tags: ["AI", "바우처"],
  },
  {
    slug: "daegu-store-improvement",
    title: "소상공인 점포 환경개선 지원",
    summary:
      "노후한 간판·집기·조명 등 매장 환경 개선 비용을 일부 지원합니다. 대구 지역 사업장이 대상입니다.",
    organization: "대구신용보증재단",
    source: "bizinfo",
    category: "시설·공간",
    targets: ["소상공인"],
    regions: ["대구"],
    supportAmount: "최대 2,000만원",
    startDays: -6,
    endDays: 11,
    postedHoursAgo: 110,
    views: 920,
    industries: ["음식점", "소매"],
    tags: ["시설개선", "대구"],
  },
  {
    slug: "founder-mentoring-academy",
    title: "창업자 멘토링 아카데미 12기",
    summary:
      "투자·마케팅·회계 분야 멘토와 함께하는 8주 과정입니다. 창업 3년 이내 기업과 예비창업자가 대상입니다.",
    organization: "한국창업멘토협회",
    source: "kstartup",
    category: "인력·교육",
    targets: ["예비창업자", "개인"],
    regions: ["전국"],
    supportAmount: "교육비 무료",
    startDays: -2,
    endDays: 13,
    postedHoursAgo: 40,
    views: 540,
    tags: ["교육", "멘토링"],
  },
  {
    slug: "incheon-shop-online",
    title: "소상공인 온라인 쇼핑몰 입점 지원",
    summary:
      "인천 지역 소상공인의 온라인 쇼핑몰 입점과 상세 페이지 제작을 돕습니다. 사업자등록증과 매출 증빙이 필요합니다.",
    organization: "인천테크노파크",
    source: "bizinfo",
    category: "수출·판로",
    targets: ["소상공인"],
    regions: ["인천"],
    supportAmount: "최대 500만원",
    startDays: -9,
    endDays: 3,
    postedHoursAgo: 130,
    views: 1490,
    tags: ["온라인판로", "인천"],
  },
  {
    slug: "policy-fund-facility",
    title: "중소기업 정책자금 — 시설·운전자금",
    summary:
      "설비 투자와 운전자금을 위한 장기 저리 정책자금입니다. 기업 규모와 업종에 따라 한도가 달라집니다.",
    organization: "중소벤처기업진흥공단",
    source: "bizinfo",
    category: "자금·융자",
    targets: ["중소기업"],
    regions: ["전국"],
    supportAmount: "최대 60억원",
    startDays: -25,
    endDays: null,
    postedHoursAgo: 260,
    views: 2870,
    tags: ["정책자금", "시설자금"],
  },
  {
    slug: "gwangju-social-economy",
    title: "사회적경제기업 성장 지원사업",
    summary:
      "사회적 가치를 추구하는 기업의 판로 확대와 역량 강화를 지원합니다. 광주 지역 소재 기업이 대상입니다.",
    organization: "광주사회적경제지원센터",
    source: "bizinfo",
    category: "사업화·창업",
    targets: ["개인", "중소기업"],
    regions: ["광주"],
    supportAmount: "최대 3,000만원",
    startDays: -4,
    endDays: 6,
    postedHoursAgo: 60,
    views: 310,
    tags: ["사회적경제", "광주"],
  },
  {
    slug: "jeju-tourism-consulting",
    title: "관광 사업체 경영 컨설팅",
    summary:
      "숙박·식음·체험 업종을 대상으로 매출 구조와 서비스 개선을 컨설팅합니다. 제주 지역 사업장이 대상입니다.",
    organization: "제주관광공사",
    source: "bizinfo",
    category: "컨설팅·멘토링",
    targets: ["소상공인"],
    regions: ["제주"],
    supportAmount: "컨설팅 비용 지원",
    startDays: -5,
    endDays: 8,
    postedHoursAgo: 90,
    views: 470,
    industries: ["숙박", "음식점", "관광"],
    tags: ["관광", "제주"],
  },
  {
    slug: "root-industry-rnd",
    title: "뿌리산업 기술개발 지원",
    summary:
      "주조·금형·용접 등 뿌리산업 중소기업의 공정 개선 기술개발을 지원합니다. 과제별로 수행 기간이 다릅니다.",
    organization: "한국산업기술평가관리원",
    source: "bizinfo",
    category: "R&D·기술",
    targets: ["중소기업"],
    regions: ["전국"],
    supportAmount: "과제별 최대 3억원",
    startDays: -20,
    endDays: 25,
    postedHoursAgo: 300,
    views: 880,
    industries: ["제조"],
    tags: ["뿌리산업", "기술개발"],
  },
  {
    slug: "smb-tax-help",
    title: "소상공인 세무·회계 무료 상담",
    summary:
      "부가세·종합소득세 신고와 장부 작성에 대한 무료 상담을 제공합니다. 지역별 상담소 일정은 원문에서 확인하세요.",
    organization: "소상공인시장진흥공단",
    source: "bojo24",
    category: "세무·회계",
    targets: ["소상공인", "개인"],
    regions: ["전국"],
    supportAmount: "상담 비용 무료",
    startDays: -60,
    endDays: null,
    postedHoursAgo: 400,
    views: 2230,
    tags: ["세무", "상시"],
  },
  {
    slug: "daejeon-incubator",
    title: "창업보육센터 입주기업 모집",
    summary:
      "대전 지역 창업보육센터의 입주기업을 모집합니다. 보육 프로그램과 사무공간을 함께 제공합니다.",
    organization: "대전창조경제혁신센터",
    source: "kstartup",
    category: "시설·공간",
    targets: ["예비창업자", "개인"],
    regions: ["대전"],
    supportAmount: "입주 공간 제공",
    startDays: -3,
    endDays: 5,
    postedHoursAgo: 55,
    views: 760,
    tags: ["보육센터", "대전"],
  },
  {
    slug: "smb-hiring-grant",
    title: "중소기업 인력 채용 지원금",
    summary:
      "청년·경력단절자를 채용한 중소기업에 인건비 일부를 지원합니다. 지원 기간과 요건은 고용 지원 제도를 확인하세요.",
    organization: "고용노동부",
    source: "bojo24",
    category: "인력·교육",
    targets: ["중소기업"],
    regions: ["전국"],
    supportAmount: "1인당 월 최대 80만원",
    startDays: -50,
    endDays: 30,
    postedHoursAgo: 500,
    views: 3900,
    tags: ["고용지원금", "인력"],
  },
  {
    slug: "seoul-branding-design",
    title: "소상공인 브랜딩·디자인 지원",
    summary:
      "로고·패키지·메뉴판 등 브랜딩 디자인을 전문가와 함께 개발합니다. 서울 지역 소상공인이 대상입니다.",
    organization: "서울신용보증재단",
    source: "bizinfo",
    category: "사업화·창업",
    targets: ["소상공인"],
    regions: ["서울"],
    supportAmount: "최대 800만원",
    startDays: -11,
    endDays: 1,
    postedHoursAgo: 200,
    views: 1720,
    industries: ["음식점", "소매", "뷰티"],
    tags: ["브랜딩", "서울"],
  },
  {
    slug: "smart-factory-gyeongnam",
    title: "스마트공장 구축 지원",
    summary:
      "제조 현장에 생산관리 시스템과 자동화 설비를 도입하는 중소기업을 지원합니다. 경남 지역 사업장이 우선 대상입니다.",
    organization: "경남테크노파크",
    source: "bizinfo",
    category: "R&D·기술",
    targets: ["중소기업"],
    regions: ["경남"],
    supportAmount: "최대 1억 5,000만원",
    startDays: -14,
    endDays: 16,
    postedHoursAgo: 240,
    views: 1150,
    industries: ["제조"],
    tags: ["스마트공장", "경남"],
  },
  {
    slug: "creator-content-support",
    title: "개인 창작자 콘텐츠 제작 지원",
    summary:
      "1인 미디어·웹툰·디자인 분야 개인 창작자의 콘텐츠 제작비를 지원합니다. 결과물 공개 조건이 있습니다.",
    organization: "한국콘텐츠진흥원",
    source: "kstartup",
    category: "사업화·창업",
    targets: ["개인"],
    regions: ["전국"],
    supportAmount: "최대 1,000만원",
    startDays: -7,
    endDays: 10,
    postedHoursAgo: 120,
    views: 2030,
    industries: ["콘텐츠", "미디어", "디자인"],
    tags: ["창작지원", "콘텐츠"],
  },
  {
    slug: "jeonbuk-market-management",
    title: "전통시장 점포 경영 개선",
    summary:
      "전통시장 입점 상인의 점포 운영과 고객 응대 개선을 컨설팅합니다. 전북 지역 시장 상인이 대상입니다.",
    organization: "전북경제통상진흥원",
    source: "bizinfo",
    category: "컨설팅·멘토링",
    targets: ["소상공인"],
    regions: ["전북"],
    supportAmount: "컨설팅 무료",
    startDays: -6,
    endDays: 9,
    postedHoursAgo: 100,
    views: 380,
    tags: ["전통시장", "전북"],
  },
];

function toIsoHoursAgo(hours: number, now: Date): string {
  return new Date(now.getTime() - hours * 3_600_000).toISOString();
}

/**
 * 시드 프로그램 생성. 순수 함수라 테스트에서 기준 시각을 고정할 수 있다.
 * 시각을 넘기지 않으면 모듈 로드 시점의 현재 시각을 쓴다.
 */
export function createSeedPrograms(now: Date = new Date()): Program[] {
  return SPECS.map((spec) => ({
    id: `sample-${spec.slug}`,
    title: spec.title,
    summary: spec.summary,
    organization: spec.organization,
    source: spec.source,
    sourceUrl: SOURCES[spec.source].homepage,
    category: spec.category,
    targets: spec.targets,
    regions: spec.regions,
    supportAmount: spec.supportAmount,
    applyStart: dateKeyOffset(spec.startDays, now),
    applyEnd: spec.endDays === null ? null : dateKeyOffset(spec.endDays, now),
    postedAt: toIsoHoursAgo(spec.postedHoursAgo, now),
    views: spec.views,
    ageMin: spec.ageMin,
    ageMax: spec.ageMax,
    industries: spec.industries,
    tags: spec.tags,
    dataOrigin: "sample",
    collectedAt: now.toISOString(),
  }));
}

export const SAMPLE_NOTICE =
  "지금 보시는 공고는 화면 확인용 샘플입니다. 실제 공고·마감일이 아니며, 신청 판단에 사용하지 마세요.";
