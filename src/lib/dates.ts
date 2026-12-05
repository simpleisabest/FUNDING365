/**
 * 날짜 계산은 전부 한국 시간(Asia/Seoul)의 '날짜' 기준으로 한다.
 * 서버가 UTC로 돌아도 "오늘"이 하루 어긋나지 않게 하려면 날짜 비교를
 * Date 객체 산술로 하지 말고 YYYY-MM-DD 문자열의 UTC 자정으로 환산한다.
 */

const KST_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})/;

/** Asia/Seoul 기준 오늘 날짜를 YYYY-MM-DD로 반환 (로케일 표기에 의존하지 않는다) */
export function todayInKst(now: Date = new Date()): string {
  const parts = KST_DATE_FORMATTER.formatToParts(now);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${pick("year")}-${pick("month")}-${pick("day")}`;
}

/** ISO 문자열(또는 YYYY-MM-DD)을 날짜 키로 정규화. 잘못된 값은 null */
export function toDateKey(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = DATE_ONLY.exec(value.trim());
  if (!match) return null;
  const [, y, m, d] = match;
  if (!y || !m || !d) return null;
  const key = `${y}-${m}-${d}`;
  return Number.isNaN(Date.parse(`${key}T00:00:00Z`)) ? null : key;
}

function dayNumber(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1) / 86_400_000;
}

/** end - start 일수. 둘 다 날짜 키 */
export function diffDays(startKey: string, endKey: string): number {
  return dayNumber(endKey) - dayNumber(startKey);
}

export type DeadlineTone = "always" | "closed" | "urgent" | "soon" | "normal" | "upcoming";

export interface DeadlineInfo {
  tone: DeadlineTone;
  /** 'D-3', 'D-Day', '상시', '마감' 등 화면 라벨 */
  label: string;
  /** 종료일까지 남은 일수 (상시/미정이면 null) */
  daysLeft: number | null;
  /** 접수 시작 전인지 */
  notStarted: boolean;
}

/**
 * 마감 배지 계산.
 * - 종료일 없음 → 상시
 * - 시작일이 미래 → 접수 예정
 * - 종료일 경과 → 마감
 * - 남은 일수 3 이하 → urgent, 7 이하 → soon
 */
export function getDeadlineInfo(
  program: { applyStart: string | null; applyEnd: string | null },
  now: Date = new Date(),
): DeadlineInfo {
  const today = todayInKst(now);
  const startKey = toDateKey(program.applyStart);
  const endKey = toDateKey(program.applyEnd);

  if (startKey && diffDays(today, startKey) > 0) {
    return {
      tone: "upcoming",
      label: `D-${diffDays(today, startKey)}`,
      daysLeft: diffDays(today, startKey),
      notStarted: true,
    };
  }

  if (!endKey) {
    return { tone: "always", label: "상시", daysLeft: null, notStarted: false };
  }

  const daysLeft = diffDays(today, endKey);

  if (daysLeft < 0) {
    return { tone: "closed", label: "마감", daysLeft, notStarted: false };
  }

  if (daysLeft === 0) {
    return { tone: "urgent", label: "D-Day", daysLeft, notStarted: false };
  }

  return {
    tone: daysLeft <= 3 ? "urgent" : daysLeft <= 7 ? "soon" : "normal",
    label: `D-${daysLeft}`,
    daysLeft,
    notStarted: false,
  };
}

export function isOpen(
  program: { applyStart: string | null; applyEnd: string | null },
  now: Date = new Date(),
): boolean {
  const info = getDeadlineInfo(program, now);
  return info.tone !== "closed";
}

/** 2026.12.31 형태. 날짜가 없으면 '상시' */
export function formatDate(value: string | null | undefined): string {
  const key = toDateKey(value);
  if (!key) return "상시";
  return key.replaceAll("-", ".");
}

/** '12.31' 처럼 짧게 (카드용) */
export function formatShortDate(value: string | null | undefined): string {
  const key = toDateKey(value);
  if (!key) return "상시";
  return key.slice(5).replace("-", ".");
}

export function formatRange(start: string | null, end: string | null): string {
  if (!start && !end) return "상시 접수";
  if (!end) return `${formatDate(start)} ~ 상시`;
  if (!start) return `~ ${formatDate(end)}`;
  return `${formatDate(start)} ~ ${formatDate(end)}`;
}

/** N일 전/후 날짜 키 (시드는 상대 날짜로 만들어 항상 살아 있게 한다) */
export function dateKeyOffset(days: number, now: Date = new Date()): string {
  const [y, m, d] = todayInKst(now).split("-");
  const base = Date.UTC(Number(y), Number(m) - 1, Number(d));
  const shifted = new Date(base + days * 86_400_000);
  return shifted.toISOString().slice(0, 10);
}

/** '3시간 전', '2일 전' 같은 상대 시각 (postedAt용) */
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return "";
  const diff = now.getTime() - time;
  if (diff < 0) return "방금";
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return minutes <= 1 ? "방금" : `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;
  if (days < 30) return `${Math.floor(days / 7)}주 전`;
  return formatDate(iso);
}
