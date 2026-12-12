"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Info, ShieldCheck, TriangleAlert } from "lucide-react";
import {
  CREDIT_CHECK_ITEMS,
  calcCardMix,
  calcLoan,
  judgeNewStart,
  summarizeCreditCheck,
} from "@/lib/credit/calc";
import { CheckRow, Choice, Meter, MoneyField, ResultPanel, SolidButton, StatLine } from "@/components/diag/ui";

const won = (value: number) => `${Math.round(value).toLocaleString("ko-KR")}원`;

function percent(value: number | null) {
  if (value === null) return "-";
  return `${Math.round(value * 100)}%`;
}

/* ───────────────────────── 1. 3분 신용 습관 체크 ───────────────────────── */

export function CreditChecklist() {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const result = useMemo(() => summarizeCreditCheck(checked), [checked]);

  return (
    <div className="grid gap-4">
      <div className="grid gap-2.5">
        {CREDIT_CHECK_ITEMS.map((item) => (
          <CheckRow
            key={item.id}
            checked={checked[item.id] === true}
            onToggle={() => setChecked((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
            label={item.label}
            hint={item.hint}
          />
        ))}
      </div>

      <ResultPanel tone={result.warnings > 0 ? "warn" : "blue"}>
        <div className="flex items-start gap-2">
          {result.warnings > 0 ? (
            <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-[#A85C00]" />
          ) : (
            <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-[#1B64DA]" />
          )}
          <div>
            <p className="text-[20px] font-black tracking-[-0.03em] text-[#0F172A]">{result.headline}</p>
            <p className="mt-1 text-[15.5px] leading-relaxed text-[#4E5968]">
              좋은 습관 {result.good}개 · 손볼 항목 {result.warnings}개를 확인했습니다.
            </p>
          </div>
        </div>

        <ol className="mt-4 grid gap-2">
          {result.actions.map((action, index) => (
            <li key={action} className="flex items-start gap-2.5 rounded-2xl bg-white px-4 py-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#0F172A] text-[12.5px] font-black text-white">
                {index + 1}
              </span>
              <span className="text-[15.5px] leading-relaxed font-semibold text-[#191F28]">{action}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 flex items-start gap-1.5 text-[13px] leading-relaxed text-[#6B7684]">
          <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          체크한 내용은 화면 안에서만 쓰고 어디에도 저장·전송하지 않습니다. 이 점수는 습관 점수이고 신용평가사의
          신용점수는 아닙니다.
        </p>
      </ResultPanel>
    </div>
  );
}

/* ───────────────────────── 2. 카드 사용 비율 ───────────────────────── */

export function CardMixSimulator() {
  const [credit, setCredit] = useState("700000");
  const [check, setCheck] = useState("300000");
  const [limit, setLimit] = useState("2000000");

  const result = useMemo(
    () =>
      calcCardMix({
        creditSpend: Number(credit || 0),
        checkSpend: Number(check || 0),
        creditLimit: Number(limit || 0),
      }),
    [credit, check, limit],
  );

  return (
    <div className="grid gap-4">
      <div className="grid gap-3.5 sm:grid-cols-2">
        <MoneyField label="한 달 신용카드 사용액" value={credit} onChange={setCredit} />
        <MoneyField label="한 달 체크카드·현금 사용액" value={check} onChange={setCheck} />
        <div className="sm:col-span-2">
          <MoneyField label="신용카드 총 한도" value={limit} onChange={setLimit} hint="모르면 비워 두어도 됩니다. 한도를 넣으면 사용률까지 계산합니다." />
        </div>
      </div>

      <ResultPanel tone="navy">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[15.5px] font-bold text-[#4E5968]">카드 이용 습관</p>
          <span
            className="rounded-full px-3.5 py-1.5 text-[14px] font-black text-white"
            style={{ background: result.verdict === "양호" ? "#1B64DA" : result.verdict === "주의" ? "#A85C00" : "#D02B39" }}
          >
            {result.verdict}
          </span>
        </div>

        <div className="mt-4 grid gap-4">
          <div>
            <StatLine label="체크카드·현금 비중" value={percent(result.checkShare)} strong />
            <div className="mt-2">
              <Meter ratio={result.checkShare} label="체크카드·현금 비중" />
            </div>
          </div>
          <div>
            <StatLine label="신용카드 한도 사용률" value={percent(result.limitUse)} strong />
            {result.limitUse !== null ? <div className="mt-2"><Meter ratio={result.limitUse} label="신용카드 한도 사용률" /></div> : null}
          </div>
        </div>

        <ul className="mt-4 grid gap-1.5">
          {result.notes.map((note) => (
            <li key={note} className="flex items-start gap-1.5 text-[14.5px] leading-relaxed text-[#4E5968]">
              <span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full bg-[#1B64DA]" />
              {note}
            </li>
          ))}
        </ul>
      </ResultPanel>
    </div>
  );
}

/* ───────────────────────── 3. 부채 상환 시뮬레이터 ───────────────────────── */

export function DebtSimulator() {
  const [principal, setPrincipal] = useState("20000000");
  const [rate, setRate] = useState("6.5");
  const [months, setMonths] = useState("60");
  const [extra, setExtra] = useState("100000");
  const [income, setIncome] = useState("3000000");

  const result = useMemo(
    () =>
      calcLoan(
        {
          principal: Number(principal || 0),
          annualRate: Number(rate || 0),
          months: Number(months || 0),
          extra: Number(extra || 0),
        },
        Number(income || 0),
      ),
    [principal, rate, months, extra, income],
  );

  return (
    <div className="grid gap-4">
      <div className="grid gap-3.5 sm:grid-cols-2">
        <MoneyField label="대출 잔액" value={principal} onChange={setPrincipal} />
        <label className="block">
          <span className="text-[15.5px] font-bold text-[#191F28]">연 이자율</span>
          <span className="mt-1.5 flex items-center gap-2 rounded-2xl border-2 border-[#E5E8EB] bg-white px-4 py-3 focus-within:border-[#1B64DA]">
            <input
              type="text"
              inputMode="decimal"
              value={rate}
              onChange={(event) => setRate(event.target.value.replace(/[^0-9.]/g, "").slice(0, 5))}
              className="w-full min-w-0 bg-transparent text-[19px] font-extrabold tracking-[-0.02em] text-[#0F172A] tabular-nums outline-none"
            />
            <span className="shrink-0 text-[15px] font-bold text-[#6B7684]">%</span>
          </span>
        </label>
        <MoneyField label="남은 상환 기간" value={months} onChange={setMonths} unit="개월" />
        <MoneyField label="매달 추가로 갚을 금액" value={extra} onChange={setExtra} hint="0원이면 추가 상환 없이 계산합니다." />
        <div className="sm:col-span-2">
          <MoneyField label="월 소득(선택)" value={income} onChange={setIncome} hint="넣으면 상환 부담률을 함께 보여 드립니다." />
        </div>
      </div>

      <ResultPanel tone="blue">
        <StatLine label="매달 갚는 돈(원리금균등)" value={won(result.monthly)} strong />
        <StatLine label="총 이자" value={won(result.totalInterest)} />
        <StatLine label="총 상환액" value={won(result.totalPayment)} />
        {result.ratio !== null ? (
          <>
            <StatLine label="월 소득 대비 상환 부담률" value={percent(result.ratio)} />
            <div className="mt-2">
              <Meter ratio={Math.min(1, result.ratio)} label="상환 부담률" />
            </div>
          </>
        ) : null}

        {Number(extra) > 0 ? (
          <div className="mt-4 rounded-2xl bg-white px-4 py-3.5">
            <p className="text-[15.5px] font-bold text-[#0F172A]">
              매달 {won(Number(extra))}을 더 갚으면
            </p>
            <p className="mt-1 text-[15px] leading-relaxed text-[#4E5968]">
              <strong className="font-black text-[#1B64DA]">{result.savedMonths}개월</strong> 빨리 끝나고, 이자를{" "}
              <strong className="font-black text-[#1B64DA]">{won(result.savedInterest)}</strong> 덜 냅니다.
            </p>
          </div>
        ) : null}

        <p className="mt-3 text-[13px] leading-relaxed text-[#6B7684]">
          이자율·기간이 바뀌는 상품으로 갈아타면 결과가 달라집니다. 여기서는 원리금균등 분할상환만 계산합니다(중도상환
          수수료·인지세 등은 반영하지 않음).
        </p>
      </ResultPanel>
    </div>
  );
}

/* ───────────────────────── 4. 새출발기금 자가진단 ───────────────────────── */

type YesNo = "yes" | "no";

export function NewStartCheck() {
  const [isSmall, setIsSmall] = useState<YesNo>("yes");
  const [inPeriod, setInPeriod] = useState<YesNo>("yes");
  const [excluded, setExcluded] = useState<YesNo>("no");
  const [otherProgram, setOtherProgram] = useState<YesNo>("no");
  const [overdue, setOverdue] = useState<"90" | "45" | "0">("90");
  const [totalDebt, setTotalDebt] = useState("300000000");
  const [securedDebt, setSecuredDebt] = useState("100000000");
  const [unsecuredDebt, setUnsecuredDebt] = useState("200000000");
  const [newDebtShare, setNewDebtShare] = useState("10");

  const result = useMemo(
    () =>
      judgeNewStart({
        isSmallBusiness: isSmall === "yes",
        bizInPeriod: inPeriod === "yes",
        excludedIndustry: excluded === "yes",
        usingOtherProgram: otherProgram === "yes",
        overdueDays: Number(overdue),
        totalDebt: Number(totalDebt || 0),
        securedDebt: Number(securedDebt || 0),
        unsecuredDebt: Number(unsecuredDebt || 0),
        newDebtShare: Number(newDebtShare || 0),
      }),
    [isSmall, inPeriod, excluded, otherProgram, overdue, totalDebt, securedDebt, unsecuredDebt, newDebtShare],
  );

  const tone = result.track === "대상 아님" ? "warn" : "blue";

  return (
    <div className="grid gap-4">
      <div className="grid gap-4">
        <Choice
          label="개인사업자 또는 법인소상공인인가요?"
          value={isSmall}
          onChange={setIsSmall}
          options={[
            { value: "yes", label: "예" },
            { value: "no", label: "아니요" },
          ]}
        />
        <Choice
          label="2020년 4월 ~ 2025년 6월 사이에 사업을 했나요?"
          value={inPeriod}
          onChange={setInPeriod}
          hint="지금 폐업·휴업 상태여도 기간 안에 사업한 이력이 있으면 됩니다."
          options={[
            { value: "yes", label: "예" },
            { value: "no", label: "아니요" },
          ]}
        />
        <Choice
          label="지금 가장 긴 연체 기간은?"
          value={overdue}
          onChange={setOverdue}
          options={[
            { value: "90", label: "90일 이상" },
            { value: "45", label: "90일 미만" },
            { value: "0", label: "연체 없음" },
          ]}
        />
        <Choice
          label="부동산 임대·매매, 법무·회계·세무 등 제외 업종인가요?"
          value={excluded}
          onChange={setExcluded}
          options={[
            { value: "no", label: "아니요" },
            { value: "yes", label: "예" },
          ]}
        />
        <Choice
          label="신용회복위원회 채무조정·개인회생·파산을 이용 중인가요?"
          value={otherProgram}
          onChange={setOtherProgram}
          options={[
            { value: "no", label: "아니요" },
            { value: "yes", label: "예" },
          ]}
        />
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <MoneyField label="총 채무액" value={totalDebt} onChange={setTotalDebt} />
        <MoneyField label="담보 채무" value={securedDebt} onChange={setSecuredDebt} />
        <MoneyField label="무담보·보증 채무" value={unsecuredDebt} onChange={setUnsecuredDebt} />
        <MoneyField
          label="최근 6개월 내 새로 생긴 채무 비율"
          value={newDebtShare}
          onChange={setNewDebtShare}
          unit="%"
          hint="기존 대출을 갚으려고 받은 대환대출은 빼고 계산합니다."
        />
      </div>

      <ResultPanel tone={tone}>
        <div className="flex items-center gap-2">
          <ShieldCheck aria-hidden className="size-5 text-[#1B64DA]" />
          <p className="text-[20px] font-black tracking-[-0.03em] text-[#0F172A]">
            {result.track === "대상 아님" ? "이 조건으로는 대상이 아닙니다" : `${result.track} 신청 대상 가능성`}
          </p>
        </div>
        <p className="mt-1 text-[15.5px] leading-relaxed text-[#4E5968]">신청 창구: {result.desk}</p>

        <ul className="mt-3 grid gap-1.5">
          {[...result.reasons, ...result.notes].map((line) => (
            <li key={line} className="flex items-start gap-1.5 text-[14.5px] leading-relaxed text-[#4E5968]">
              <span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full bg-[#0F172A]" />
              {line}
            </li>
          ))}
        </ul>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <SolidButton href="https://www.newstartfund.or.kr" tone="blue">
            새출발기금 홈페이지
          </SolidButton>
          <SolidButton href="https://www.ccrs.or.kr" tone="soft">
            신용회복위원회
          </SolidButton>
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-[#6B7684]">
          지원 여부와 감면율은 심사로 정해집니다. 신청 기간은 2026년 12월까지로 공지되어 있으니, 해당하면 서두르는 편이
          좋습니다.
        </p>
      </ResultPanel>
    </div>
  );
}
