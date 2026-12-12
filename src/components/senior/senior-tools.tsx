"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Info, Stethoscope, TriangleAlert } from "lucide-react";
import {
  BASIC_PENSION_2026,
  CARE_2026,
  assessIncome,
  calcBasicPension,
  calcFacilityCost,
  calcHospitalCareCost,
  calcVisitCost,
  summarizeCareCheck,
  CARE_CHECK_ITEMS,
  type CareGrade,
  type HospitalMode,
  type Reduction,
  type Region,
} from "@/lib/senior/calc";
import { CheckRow, Choice, MoneyField, ResultPanel, SolidButton, StatLine } from "@/components/diag/ui";

const won = (value: number) => `${Math.round(value).toLocaleString("ko-KR")}원`;

/* ───────────────────────── 1. 기초연금 자격·금액 계산기 ───────────────────────── */

export function BasicPensionCalc() {
  const [household, setHousehold] = useState<"single" | "couple">("single");
  const [bothReceive, setBothReceive] = useState(true);
  const [workIncome, setWorkIncome] = useState("0");
  const [otherIncome, setOtherIncome] = useState("400000");
  const [generalAssets, setGeneralAssets] = useState("300000000");
  const [financialAssets, setFinancialAssets] = useState("50000000");
  const [debt, setDebt] = useState("0");
  const [region, setRegion] = useState<Region>("metro");
  const [luxuryCar, setLuxuryCar] = useState("0");
  const [nationalPension, setNationalPension] = useState("0");
  const [aAmount, setAAmount] = useState("");
  const [linkedExempt, setLinkedExempt] = useState(false);

  const input = useMemo(
    () => ({
      household,
      workIncome: Number(workIncome || 0),
      otherIncome: Number(otherIncome || 0),
      generalAssets: Number(generalAssets || 0),
      financialAssets: Number(financialAssets || 0),
      debt: Number(debt || 0),
      region,
      luxuryCarValue: Number(luxuryCar || 0),
      nationalPension: Number(nationalPension || 0),
      aAmount: aAmount.trim() === "" ? null : Number(aAmount),
      bothReceive: household === "couple" ? bothReceive : false,
      linkedExempt,
    }),
    [household, workIncome, otherIncome, generalAssets, financialAssets, debt, region, luxuryCar, nationalPension, aAmount, bothReceive, linkedExempt],
  );

  const income = useMemo(() => assessIncome(input), [input]);
  const result = useMemo(() => calcBasicPension(input), [input]);

  return (
    <div className="grid gap-4">
      <div className="grid gap-4">
        <Choice
          label="가구 형태"
          value={household}
          onChange={setHousehold}
          hint={
            household === "couple"
              ? "배우자와 함께 사는 경우 선정기준액은 부부 기준(월 3,952,000원)을 씁니다."
              : "혼자 사는 경우 선정기준액은 단독 기준(월 2,470,000원)입니다."
          }
          options={[
            { value: "single", label: "단독가구" },
            { value: "couple", label: "부부가구" },
          ]}
        />

        {household === "couple" ? (
          <Choice
            label="배우자도 기초연금을 받나요?"
            value={bothReceive ? "yes" : "no"}
            onChange={(next) => setBothReceive(next === "yes")}
            hint="부부가 모두 받으면 각각 20%씩 감액됩니다(2026년 1인 279,760원)."
            options={[
              { value: "yes", label: "둘 다 받음" },
              { value: "no", label: "한 명만 받음" },
            ]}
          />
        ) : null}

        <div className="grid gap-3.5 sm:grid-cols-2">
          <MoneyField label="월 근로소득" value={workIncome} onChange={setWorkIncome} hint="116만 원을 빼고 70%만 반영합니다." />
          <MoneyField label="월 기타소득" value={otherIncome} onChange={setOtherIncome} hint="국민연금·사업·임대·이자 등" />
          <MoneyField label="일반재산" value={generalAssets} onChange={setGeneralAssets} hint="주택 시가표준액·전세보증금·토지 등" />
          <MoneyField label="금융재산" value={financialAssets} onChange={setFinancialAssets} hint="예금·보험 등 (2,000만 원까지 공제)" />
          <MoneyField label="부채" value={debt} onChange={setDebt} hint="대출·카드 미결제액 등" />
          <MoneyField label="4,000만 원 이상 승용차" value={luxuryCar} onChange={setLuxuryCar} hint="없으면 0. 차량가액 전액이 월 소득으로 환산됩니다." />
        </div>

        <Choice
          label="거주 지역"
          value={region}
          onChange={setRegion}
          hint="기본재산액 공제가 달라집니다. 대도시 1억 3,500만 · 중소도시 8,500만 · 농어촌 7,250만 원"
          options={[
            { value: "metro", label: "대도시" },
            { value: "city", label: "중소도시" },
            { value: "rural", label: "농어촌" },
          ]}
        />

        <div className="grid gap-3.5 sm:grid-cols-2">
          <MoneyField label="국민연금 월 수령액(선택)" value={nationalPension} onChange={setNationalPension} hint="부양가족연금 제외. 52만 4,550원을 넘으면 연계 감액을 계산합니다." />
          <MoneyField label="국민연금 A급여액(선택)" value={aAmount} onChange={setAAmount} hint="모르면 비워 두세요. 국민연금공단 1355에서 확인할 수 있습니다." />
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border-2 border-[#EDF0F3] px-4 py-3.5">
          <input type="checkbox" checked={linkedExempt} onChange={() => setLinkedExempt((prev) => !prev)} className="mt-0.5 size-5 accent-[#1B64DA]" />
          <span className="text-[15.5px] font-semibold leading-snug text-[#191F28]">
            국민연금을 받지 않거나, 장애·유족연금만 받거나, 기초생활수급자·장애인연금 수급자입니다
            <span className="mt-0.5 block text-[13.5px] font-normal text-[#6B7684]">이 경우 국민연금 연계 감액을 적용하지 않습니다.</span>
          </span>
        </label>
      </div>

      <ResultPanel tone={result.eligible ? "blue" : "warn"}>
        <div className="flex items-start gap-2">
          {result.eligible ? (
            <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-[#1B64DA]" />
          ) : (
            <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-[#A85C00]" />
          )}
          <div>
            <p className="text-[21px] font-black tracking-[-0.03em] text-[#0F172A]">
              {result.eligible ? "신청해 볼 수 있는 소득인정액입니다" : "선정기준액을 넘습니다"}
            </p>
            <p className="mt-1 text-[15.5px] leading-relaxed text-[#4E5968]">
              소득인정액 월 {won(result.incomeAssessed)} · 2026년 선정기준액 월 {won(result.standard)}
            </p>
          </div>
        </div>

        {result.eligible ? (
          <div className="mt-4 rounded-2xl bg-white px-4 py-3.5">
            <p className="text-[15px] font-bold text-[#4E5968]">
              {result.estimated ? "예상 기초연금액(국민연금 A급여를 몰라 범위로 표시)" : "예상 기초연금액"}
            </p>
            <p className="mt-1 text-[26px] font-black tracking-[-0.04em] text-[#1B64DA] tabular-nums">
              {result.estimated
                ? `월 ${result.perPersonLow.toLocaleString("ko-KR")} ~ ${result.perPerson.toLocaleString("ko-KR")}원`
                : `월 ${result.perPerson.toLocaleString("ko-KR")}원`}
            </p>
            {household === "couple" && bothReceive ? (
              <p className="mt-1 text-[14.5px] font-semibold text-[#4E5968]">
                부부 합계 월 {result.household.toLocaleString("ko-KR")}원
              </p>
            ) : null}
            <p className="mt-2 text-[13px] leading-relaxed text-[#6B7684]">
              매월 25일에 지급됩니다. 65세 생일이 속한 달의 1개월 전부터 신청할 수 있고, 신청한 달부터 소급됩니다.
            </p>
          </div>
        ) : null}

        <div className="mt-4 grid gap-0.5 rounded-2xl bg-white px-4 py-2">
          <StatLine label="소득평가액(근로 70% 반영)" value={won(income.earnedAssessed)} />
          <StatLine label="기타소득" value={won(income.otherIncome)} />
          <StatLine label="재산의 소득환산액" value={won(income.assetIncome + income.luxuryCar)} />
          <StatLine label="소득인정액" value={won(income.total)} strong />
        </div>

        <p className="mt-3 flex items-start gap-1.5 text-[13px] leading-relaxed text-[#6B7684]">
          <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          실제 판정은 공적자료 조사로 이뤄집니다. 재산은 시세가 아니라 시가표준액으로 잡고, 임대보증금·금융재산 공제
          범위도 조사 기준을 따릅니다.
        </p>
      </ResultPanel>
    </div>
  );
}

/* ───────────────────────── 2. 장기요양등급 자가 체크 ───────────────────────── */

export function CareGradeCheck() {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const result = useMemo(() => summarizeCareCheck(checked), [checked]);

  return (
    <div className="grid gap-4">
      <div className="grid gap-2.5">
        {CARE_CHECK_ITEMS.map((item) => (
          <CheckRow
            key={item.id}
            checked={checked[item.id] === true}
            onToggle={() => setChecked((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
            label={item.label}
            hint={item.hint}
          />
        ))}
      </div>

      <ResultPanel tone={result.tone === "apply" ? "blue" : "navy"}>
        <div className="flex items-start gap-2">
          <Stethoscope aria-hidden className="mt-0.5 size-5 shrink-0 text-[#1B64DA]" />
          <div>
            <p className="text-[21px] font-black tracking-[-0.03em] text-[#0F172A]">{result.headline}</p>
            <p className="mt-1 text-[15.5px] leading-relaxed text-[#4E5968]">{result.body}</p>
          </div>
        </div>
        <p className="mt-3 rounded-2xl bg-white px-4 py-3 text-[15.5px] leading-relaxed font-semibold text-[#191F28]">
          {result.action}
        </p>
        <p className="mt-3 flex items-start gap-1.5 text-[13px] leading-relaxed text-[#6B7684]">
          <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          장기요양등급은 공단 인정조사(52개 항목)와 등급판정위원회 심의로만 정해집니다. 이 체크는 등급을 알려 주는
          것이 아니라 신청할 상태인지 가늠하는 용도입니다.
        </p>
      </ResultPanel>
    </div>
  );
}

/* ───────────────────────── 3. 간병비 모의계산기 ───────────────────────── */

type CostMode = "facility" | "visit" | "hospital";

const GRADE_OPTIONS: { value: CareGrade; label: string }[] = [
  { value: "1", label: "1등급" },
  { value: "2", label: "2등급" },
  { value: "3", label: "3등급" },
  { value: "4", label: "4등급" },
  { value: "5", label: "5등급" },
  { value: "cog", label: "인지지원" },
];

export function CareCostCalc() {
  const [mode, setMode] = useState<CostMode>("facility");
  const [grade, setGrade] = useState<CareGrade>("3");
  const [days, setDays] = useState("30");
  const [extraMonthly, setExtraMonthly] = useState("0");
  const [visitsPerWeek, setVisitsPerWeek] = useState("5");
  const [minutes, setMinutes] = useState("180");
  const [reduction, setReduction] = useState<Reduction>("none");
  const [hospitalMode, setHospitalMode] = useState<HospitalMode>("individual");
  const [hospitalDays, setHospitalDays] = useState("30");

  const facility = useMemo(
    () => calcFacilityCost({ grade, days: Number(days || 30), extraMonthly: Number(extraMonthly || 0), reduction }),
    [grade, days, extraMonthly, reduction],
  );
  const visit = useMemo(
    () => calcVisitCost({ grade, visitsPerWeek: Number(visitsPerWeek || 0), minutes: Number(minutes || 60), reduction }),
    [grade, visitsPerWeek, minutes, reduction],
  );
  const hospital = useMemo(() => calcHospitalCareCost(hospitalMode, Number(hospitalDays || 0)), [hospitalMode, hospitalDays]);

  const reductionOptions: { value: Reduction; label: string }[] = [
    { value: "none", label: "해당 없음" },
    { value: "r40", label: "40% 감경" },
    { value: "r60", label: "60% 감경" },
    { value: "medical", label: "의료급여 1종" },
  ];

  return (
    <div className="grid gap-4">
      <Choice
        value={mode}
        onChange={setMode}
        options={[
          { value: "facility", label: "요양원 입소" },
          { value: "visit", label: "재가 방문요양" },
          { value: "hospital", label: "병원 간병" },
        ]}
      />

      {mode === "facility" ? (
        <div className="grid gap-4">
          <Choice label="장기요양등급" value={grade} onChange={setGrade} options={GRADE_OPTIONS} />
          <div className="grid gap-3.5 sm:grid-cols-2">
            <MoneyField label="월 입소 일수" value={days} onChange={setDays} unit="일" hint="30일 기준으로 계산해 보세요." />
            <MoneyField label="비급여 월액" value={extraMonthly} onChange={setExtraMonthly} hint="식사재료비·상급침실·이·미용비 등" />
          </div>
          <Choice label="본인부담 감경" value={reduction} onChange={setReduction} options={reductionOptions} />
        </div>
      ) : null}

      {mode === "visit" ? (
        <div className="grid gap-4">
          <Choice label="장기요양등급" value={grade} onChange={setGrade} options={GRADE_OPTIONS} />
          <div className="grid gap-3.5 sm:grid-cols-2">
            <MoneyField label="주당 방문 횟수" value={visitsPerWeek} onChange={setVisitsPerWeek} unit="회" hint="주 5회면 한 달 약 22회입니다." />
            <MoneyField label="방문 1회 시간" value={minutes} onChange={setMinutes} unit="분" hint="30·60·90·120·180·240분 중에서" />
          </div>
          <Choice label="본인부담 감경" value={reduction} onChange={setReduction} options={reductionOptions} />
        </div>
      ) : null}

      {mode === "hospital" ? (
        <div className="grid gap-4">
          <Choice
            label="간병 방식"
            value={hospitalMode}
            onChange={setHospitalMode}
            options={[
              { value: "individual", label: "개인간병 1:1" },
              { value: "shared", label: "공동간병" },
              { value: "integrated", label: "간호·간병통합" },
            ]}
          />
          <MoneyField label="간병 일수" value={hospitalDays} onChange={setHospitalDays} unit="일" />
        </div>
      ) : null}

      <ResultPanel tone="blue">
        {mode === "facility" ? (
          <>
            <StatLine label="급여비용(보험 적용)" value={won(facility.benefit)} />
            <StatLine label="본인부담(20%)" value={won(facility.copay)} />
            <StatLine label="비급여(전액 본인)" value={won(facility.extra)} />
            <StatLine label="월 예상 본인부담" value={won(facility.total)} strong />
            <p className="mt-3 text-[14px] leading-relaxed text-[#4E5968]">
              1년이면 약 {won(facility.total * 12)}입니다. 기초생활수급자·차상위계층은 감경을 선택해 다시 계산해 보세요.
            </p>
          </>
        ) : null}

        {mode === "visit" ? (
          <>
            <StatLine label="급여비용 합계" value={won(visit.benefit)} />
            <StatLine label="본인부담(15%)" value={won(visit.copay)} />
            <StatLine label="월 한도 초과분(전액 부담)" value={won(visit.extra)} />
            <StatLine label="월 예상 본인부담" value={won(visit.total)} strong />
            <p className="mt-3 text-[14px] leading-relaxed text-[#4E5968]">
              {CARE_2026.gradeLabel[grade]} 월 한도액은 {won(CARE_2026.limits[grade])}입니다. 한도를 넘긴 금액은 15%가 아니라
              전액 본인 부담입니다.
            </p>
          </>
        ) : null}

        {mode === "hospital" ? (
          <>
            <p className="text-[15px] font-bold text-[#4E5968]">{hospital.label} · {hospital.days}일</p>
            <StatLine label="예상 총 간병비" value={`${won(hospital.low)} ~ ${won(hospital.high)}`} strong />
            <p className="mt-2 text-[14px] leading-relaxed text-[#4E5968]">{hospital.note}</p>
            <p className="mt-3 rounded-2xl bg-white px-4 py-3 text-[14px] leading-relaxed font-semibold text-[#191F28]">
              요양병원 간병비는 아직 건강보험이 적용되지 않아 전액 본인 부담입니다. 정부는 2027년 시범 적용을 추진
              중이며, 대상·본인부담률은 아직 확정되지 않았습니다.
            </p>
          </>
        ) : null}

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <SolidButton href="https://med.bizaito.com" tone="soft">
            병원·요양시설 찾기
          </SolidButton>
          <SolidButton href="https://www.longtermcare.or.kr" tone="soft">
            장기요양 공식 계산기
          </SolidButton>
        </div>
        <p className="mt-3 flex items-start gap-1.5 text-[13px] leading-relaxed text-[#6B7684]">
          <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
          2026년 1월 1일 기준 공단 공시 수가로 계산한 모의 금액입니다. 실제 청구액은 기관의 비급여 항목과 가산에 따라
          달라집니다.
        </p>
      </ResultPanel>

      <div className="rounded-2xl border-2 border-[#EDF0F3] p-4 text-[14px] leading-relaxed text-[#4E5968]">
        <p className="font-bold text-[#191F28]">알아 두세요</p>
        <ul className="mt-1.5 grid gap-1">
          <li>· 요양원 하루 수가는 3~5등급 {won(CARE_2026.facilityDaily["3"])}원, 1등급 {won(CARE_2026.facilityDaily["1"])}원입니다.</li>
          <li>· 기초연금 기준연금액은 2026년 월 {won(BASIC_PENSION_2026.baseAmount)}이고, 부부가 함께 받으면 20% 줄어듭니다.</li>
          <li>· 간병비는 시설·병원·간병 업체마다 다르므로 상담할 때 &lsquo;비급여 포함 월 합계&rsquo;를 물어보세요.</li>
        </ul>
      </div>
    </div>
  );
}
