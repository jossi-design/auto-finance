import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { reverse, schedule } from "./finance";
import { products } from "./products";
import "./mobile-polish.css";

const won = (n: number) => Math.round(n).toLocaleString("ko-KR") + "원";
const steps = ["조건 입력", "조건 탐색", "상품 비교", "상세 및 선택"];
const periods = [36, 48, 60];
const paths: Record<string, React.ReactNode> = {
  car: (
    <>
      <path d="m4 10 2-5h12l2 5M3 10h18v8H3zM5 18v2m14-2v2M6 14h2m8 0h2" />
    </>
  ),
  wallet: (
    <>
      <path d="M20 8V5H5a2 2 0 0 0 0 4h16v11H5a2 2 0 0 1-2-2V7M21 12h-6v5h6" />
      <path d="M17.5 14.5h.1" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-9v1" />
    </>
  ),
  back: <path d="m14 6-6 6 6 6" />,
};
function Icon({ name }: { name: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="21"
      height="21"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
type FieldProps = {
  label: string;
  value: string;
  onChange: (s: string) => void;
  min?: number;
  error?: string;
};
const amount = (s: string) =>
  /^\d+$/.test(s) && s.length <= 12 ? Number(s) : NaN;
function korean(n: number) {
  const groups = [
    Math.floor(n / 100000000),
    Math.floor(n / 10000) % 10000,
    n % 10000,
  ];
  return (
    groups
      .map((v, i) => (v ? v.toLocaleString("ko-KR") + ["억", "만", ""][i] : ""))
      .filter(Boolean)
      .join(" ") + " 원"
  );
}
function Field({ label, value, onChange, min = 0, error }: FieldProps) {
  const n = amount(value),
    msg =
      error ||
      (!Number.isFinite(n)
        ? "12자리 이하의 숫자를 입력해 주세요."
        : n < min
          ? "0원보다 큰 금액을 입력해 주세요."
          : "");
  return (
    <label className="field">
      {label}
      <span className={"input " + (msg ? "invalid" : "")}>
        <input
          aria-label={label}
          inputMode="numeric"
          aria-invalid={!!msg}
          value={Number.isFinite(n) ? n.toLocaleString("ko-KR") : value}
          onChange={(e) => onChange(e.target.value.replace(/,/g, ""))}
        />
        <span>원</span>
      </span>
      <small
        role={msg ? "alert" : undefined}
        className={msg ? "error" : "hint"}
      >
        {msg ||
          (n ? korean(n) : "0원") +
            (label === "보유 구매 자금"
              ? " · 구매에 사용할 내 자금"
              : label === "월 납입 예산"
                ? " · 매달 할부금에 쓸 최대 금액"
                : "")}
      </small>
    </label>
  );
}
function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
function Tag({ max, budget }: { max: number; budget: number }) {
  const diff = max - budget;
  return (
    <span className={"tag " + (diff > 0.000001 ? "over" : "")}>
      {diff > 0.000001 ? "△" : "✓"}{" "}
      {diff > 0.000001
        ? "예산 초과 " + won(diff)
        : "예산 이내 · 여유 " + won(-diff)}
    </span>
  );
}
function difference(current: number, adjacent: number, end = false) {
  const delta = Math.round(adjacent) - Math.round(current);
  if (!delta) return end ? "같아요" : "같고";
  return (
    won(Math.abs(delta)) +
    " " +
    (delta > 0 ? (end ? "늘어요" : "늘고") : end ? "줄어요" : "줄고")
  );
}
function CostBar({
  cash,
  principal,
  interest,
}: {
  cash: number;
  principal: number;
  interest: number;
}) {
  const total = cash + principal + interest;
  return (
    <div
      className="costbar"
      role="img"
      aria-label={`예상 총비용 구성: 선수금 ${won(cash)}, 금융 이용 원금 ${won(principal)}, 총이자 ${won(interest)}`}
    >
      {[cash, principal, interest].map((v, i) => (
        <i
          key={i}
          className={["cash", "loan", "interest"][i]}
          style={{ width: total ? (100 * v) / total + "%" : "0%" }}
        />
      ))}
    </div>
  );
}
function App() {
  const [page, setPage] = useState(0),
    [mode, setMode] = useState<"forward" | "reverse">("forward");
  const [p, setP] = useState("30000000"),
    [c, setC] = useState("10000000"),
    [b, setB] = useState("600000");
  const [months, setMonths] = useState(36),
    [confirmed, confirm] = useState(30000000),
    [draft, setDraft] = useState(""),
    [pending, setPending] = useState(0);
  const [sort, setSort] = useState("max"),
    [chosen, choose] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null),
    guide = useRef<HTMLDialogElement>(null);
  const [accepted, setAccepted] = useState({ cash: 10000000, budget: 600000 });
  const cash = page >= 2 ? accepted.cash : amount(c),
    budget = page >= 2 ? accepted.budget : amount(b),
    price = amount(p),
    forward = mode === "forward";
  const priceError =
    Number.isFinite(price) && price <= cash
      ? "차량 가격은 보유 구매 자금보다 커야 합니다."
      : "";
  const valid =
    Number.isFinite(cash) && budget > 0 && (!forward || price > cash);
  const principal = confirmed - cash;

  const restore = useRef(0);
  const go = (next: number) => {
    history.replaceState({ ...history.state, y: window.scrollY }, "");
    restore.current = 0;
    history.pushState(
      { page: next },
      "",
      "#" + ["input", "estimates", "compare", "detail", "complete"][next],
    );
    setPage(next);
  };
  useEffect(() => {
    history.scrollRestoration = "manual";
    history.replaceState({ page: 0 }, "", "#input");
    const back = (e: PopStateEvent) => {
      restore.current = e.state?.y ?? 0;
      setPage(e.state?.page ?? 0);
      dialog.current?.close();
      guide.current?.close();
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  React.useLayoutEffect(() => {
    window.scrollTo(0, restore.current);
  }, [page]);
  const rows = products.map((item, id) => ({
    ...item,
    id,
    s: schedule(
      Math.max(0, principal) || 0,
      item.rate,
      months,
      budget || 0,
      item.method,
    ),
  }));
  const product = rows[chosen],
    s = product.s;
  const formatMethod = (m: string) =>
    m === "principal" ? "원금균등상환" : "원리금균등상환";
  function compare(n: number, vehicle: number) {
    setMonths(n);
    confirm(vehicle);
    setAccepted({ cash, budget });
    dialog.current?.close();
    go(2);
  }
  const fields = (
    <>
      {forward && (
        <Field
          label="차량 가격"
          value={p}
          onChange={setP}
          min={1}
          error={priceError}
        />
      )}
      <Field label="보유 구매 자금" value={c} onChange={setC} />
      <Field label="월 납입 예산" value={b} onChange={setB} min={1} />
    </>
  );
  const [editing, setEditing] = useState(false);
  const [lastQuote, setLastQuote] = useState("");
  const estimates = valid
    ? periods.map((n) => {
        const vehicle = forward ? price : reverse(cash, budget, n).price;
        return {
          n,
          vehicle,
          loan: Math.max(0, vehicle - cash),
          s: schedule(Math.max(0, vehicle - cash), 5, n, budget, "principal"),
        };
      })
    : [];
  const selected = estimates.find((r) => r.n === months);
  const adjacent = estimates.find((r) => r.n === (months === 48 ? 60 : 48));
  const draftPrincipal = amount(draft) - cash;
  const draftPlan =
    page === 1 && pending > 0 && draftPrincipal > 0 && valid
      ? schedule(draftPrincipal, 5, pending, budget, "principal")
      : null;
  const quoteKey = [cash, budget, months].join("/");
  const monthly = product.method === "annuity";
  const ordered = [...rows].sort((a, b) =>
    sort === "max"
      ? a.s.max - b.s.max
      : sort === "interest"
        ? a.s.totalInterest - b.s.totalInterest
        : a.rate - b.rate,
  );
  const within = rows.filter((r) => !r.s.over).length;
  const sortedTitles = [
    "내 예산에 맞는 자동차 금융 찾기",
    "구매 조건 탐색",
    "금융상품 비교",
    product.name,
    "구매 조건을 선택했어요",
  ];
  const comparison = (
    <>
      <Row label="차량 가격" value={won(confirmed)} />
      <Row label="금융 이용 원금" value={won(principal)} />
      <Row label="월 납입 예산" value={won(budget)} />
    </>
  );
  return (
    <>
      <header>
        <div className="nav">
          {page === 0 ? (
            <span className="brand">
              <i className="logo" aria-hidden="true">
                <i />
                <i />
                <i />
              </i>{" "}
              Auto Finance
            </span>
          ) : (
            <button
              className="previous icon"
              aria-label="이전 화면"
              onClick={() => history.back()}
            >
              <Icon name="back" />
            </button>
          )}
          <span className="step">
            {page === 4 ? (
              "선택 완료"
            ) : (
              <>
                <b>{page + 1}</b> / 4
              </>
            )}
          </span>
          <button
            className="help icon"
            aria-label="이용 가이드"
            onClick={() => guide.current?.showModal()}
          >
            ?
          </button>
        </div>
        <div className="track">
          <i style={{ width: Math.min(4, page + 1) * 25 + "%" }} />
        </div>
      </header>
      <main>
        <article key={page}>
          <h1>{sortedTitles[page]}</h1>
          {page === 0 && (
            <>
              <h2>어떤 견적을 알아볼까요?</h2>
              <div className="modes">
                {(["forward", "reverse"] as const).map((v, i) => (
                  <button
                    key={v}
                    aria-pressed={mode === v}
                    className="mode"
                    onClick={() => setMode(v)}
                  >
                    <span className="tile">
                      <Icon name={i ? "wallet" : "car"} />
                    </span>
                    <span>
                      <strong>
                        {i
                          ? "예산부터 알아보고 싶어요"
                          : "구매할 차량을 정했어요"}
                      </strong>
                      <small>
                        {i
                          ? "내 예산으로 차량 가격 탐색"
                          : "차량 가격으로 금융 견적 계산"}
                      </small>
                    </span>
                    <i className="radio" />
                  </button>
                ))}
              </div>
              <section>
                <h2>구매 예산</h2>
                <p className="hint">
                  처음 표시된 금액은 예시예요. 내 예산으로 바꿔 보세요.
                </p>
                {fields}
              </section>
              {forward && (
                <div className="amountStrip">
                  <Row
                    label="할부로 구매할 금액"
                    value={valid ? won(price - cash) : "—"}
                  />
                  <small>차량 가격 − 보유 구매 자금</small>
                </div>
              )}
              <button
                className="primary"
                disabled={!valid}
                onClick={() => go(1)}
              >
                구매 조건 탐색하기
              </button>
            </>
          )}
          {page === 1 && (
            <>
              <div className="conditions">
                <div className="sectionhead">
                  <h2>현재 구매 조건</h2>
                  <button
                    className="link"
                    disabled={editing && !valid}
                    aria-expanded={editing}
                    onClick={() => setEditing(!editing)}
                  >
                    {editing ? "수정 닫기" : "조건 수정"}
                  </button>
                </div>
                {editing ? (
                  fields
                ) : (
                  <div className={forward ? "compact" : "compact reverse"}>
                    {forward && <Row label="차량 가격" value={won(price)} />}
                    <Row label="보유 구매 자금" value={won(cash)} />
                    <Row label="월 납입 예산" value={won(budget)} />
                  </div>
                )}
              </div>
              <section>
                <h2>
                  {forward
                    ? "기간별 납입 부담"
                    : "내 예산으로 알아볼 수 있는 차량 가격"}
                </h2>
                <p className="hint">
                  연 5% · 원금균등상환 기준{!forward && " · 10만 원 단위 내림"}
                </p>
                {!valid ? (
                  <p className="error">
                    조건 수정에서 입력 금액을 확인해 주세요.
                  </p>
                ) : (
                  <>
                    <div className="estimates" aria-label="비교할 할부 기간">
                      {estimates.map((r) => (
                        <button
                          className="estimate"
                          key={r.n}
                          aria-pressed={months === r.n}
                          onClick={() => setMonths(r.n)}
                        >
                          <span className="period">
                            <i className="radio" />
                            {r.n}개월
                          </span>
                          <span className="numbers">
                            <small>
                              {forward ? "첫 달 납입금" : "추정 차량 가격 상한"}
                            </small>
                            <strong>
                              {won(forward ? r.s.first : r.vehicle)}
                            </strong>
                            {forward ? (
                              <Tag max={r.s.first} budget={budget} />
                            ) : (
                              <>
                                <span>
                                  금융 원금 <b>{won(r.loan)}</b>
                                </span>
                                <span>
                                  첫 달 납입금 <b>{won(r.s.first)}</b>
                                </span>
                              </>
                            )}
                            <span className="interestLine">
                              예상 총이자 <b>{won(r.s.totalInterest)}</b>
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                    <p className="insight">
                      <Icon name="info" />
                      {adjacent && selected && (
                        <span aria-live="polite">
                          {adjacent.n}개월로 변경하면{" "}
                          {forward
                            ? "첫 달 납입금은 " +
                              difference(selected.s.first, adjacent.s.first)
                            : adjacent.vehicle - selected.vehicle ===
                                adjacent.loan - selected.loan
                              ? "차량 가격 상한과 금융 이용 원금은 각각 " +
                                difference(selected.vehicle, adjacent.vehicle)
                              : "차량 가격 상한은 " +
                                difference(selected.vehicle, adjacent.vehicle) +
                                ", 금융 이용 원금은 " +
                                difference(selected.loan, adjacent.loan)}
                          , 예상 총이자는{" "}
                          {difference(
                            selected.s.totalInterest,
                            adjacent.s.totalInterest,
                            true,
                          )}
                          .
                        </span>
                      )}
                    </p>
                  </>
                )}
              </section>
              <button
                className="primary"
                disabled={!selected}
                onClick={() => {
                  if (!selected) return;
                  if (forward) compare(months, price);
                  else {
                    setPending(months);
                    setDraft(
                      String(
                        lastQuote === quoteKey ? confirmed : selected.vehicle,
                      ),
                    );
                    dialog.current?.showModal();
                  }
                }}
              >
                {months}개월 조건으로 상품 비교
              </button>
            </>
          )}
          {page === 2 && (
            <>
              <div className="conditions summary">
                <div className="sectionhead">
                  <h2>구매 조건</h2>
                  <button
                    className="link"
                    onClick={() => {
                      setEditing(true);
                      go(1);
                    }}
                  >
                    조건 수정
                  </button>
                </div>
                {comparison}
                <div className="segments" aria-label="할부 기간">
                  {periods.map((n) => (
                    <button
                      className={months === n ? "on" : ""}
                      aria-pressed={months === n}
                      key={n}
                      onClick={() => setMonths(n)}
                    >
                      {n}개월
                    </button>
                  ))}
                </div>
              </div>
              <section>
                <div className="sectionhead listhead">
                  <h2>
                    예산 이내 <em>{within}</em>
                    <small> / 4개</small>
                  </h2>
                  <select
                    aria-label="상품 정렬"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                  >
                    <option value="max">월 최대 납입금 낮은 순</option>
                    <option value="interest">총이자 낮은 순</option>
                    <option value="rate">금리 낮은 순</option>
                  </select>
                </div>
                {!within && (
                  <p className="hint">
                    현재 조건에서 월 예산을 충족하는 상품이 없어요.
                  </p>
                )}
                {ordered.map((r) => (
                  <button
                    className="offer"
                    key={r.id}
                    onClick={() => {
                      choose(r.id);
                      go(3);
                    }}
                  >
                    <span className="offerhead">
                      <b>{r.name}</b>
                      <span aria-hidden="true">›</span>
                    </span>
                    <small>
                      {formatMethod(r.method)} · 연 {r.rate}%
                    </small>
                    <span className="payment">
                      {r.method === "principal"
                        ? "첫 달 납입금 · 이후 감소"
                        : "매월 납입금 · 기간 내 동일"}
                    </span>
                    <strong className="big">{won(r.s.first)}</strong>
                    <Tag max={r.s.max} budget={budget} />
                    <span className="lineitem interestLine">
                      총이자 <b>{won(r.s.totalInterest)}</b>
                    </span>
                    {r.method === "principal" && (
                      <span className="lineitem">
                        월 평균 납입금 <b>{won(r.s.average)}</b>
                      </span>
                    )}
                  </button>
                ))}
              </section>
            </>
          )}
          {page >= 3 && (
            <>
              <div className="productIntro">
                {page === 4 && <h2>{product.name}</h2>}
                <p className="hint">
                  {formatMethod(product.method)} · 연 {product.rate}% · {months}
                  개월
                </p>
                <p className="payment">
                  {monthly ? "매월 납입금" : "첫 달 납입금"}
                </p>
                <strong className="big">{won(s.first)}</strong>
                <p>
                  {monthly
                    ? "상환 기간 동안 매달 같은 금액을 내요."
                    : "같은 원금을 갚아 남은 원금과 이자가 매달 줄어요."}
                </p>
                {!monthly && (
                  <>
                    <Row label="월 평균 납입금" value={won(s.average)} />
                    <Row label="마지막 달 납입금" value={won(s.last)} />
                  </>
                )}
              </div>
              {page === 3 && (
                <section>
                  <h2>월별 상환금</h2>
                  <Chart
                    payments={s.rows.map((r) => r.payment)}
                    budget={budget}
                    flat={monthly}
                  />
                  <p className={"status " + (s.over ? "over" : "")}>
                    {s.over ? (
                      <>
                        △{" "}
                        {s.average <= budget + 0.000001
                          ? "월 평균 납입금은 예산 이내지만, "
                          : ""}
                        첫 달부터 {s.over}개월 동안 월 예산을 초과해요.
                        <br />
                        {monthly ? "매달" : "첫 달에는"} 월 예산보다{" "}
                        {won(s.max - budget)}이 더 필요해요.
                      </>
                    ) : (
                      "✓ 전체 상환 기간 동안 설정한 월 예산 이내예요."
                    )}
                  </p>
                </section>
              )}
              <section>
                <h2>차량 구매 비용</h2>
                <CostBar
                  cash={cash}
                  principal={principal}
                  interest={s.totalInterest}
                />
                <div className="costRows">
                  <Row label="선수금" value={won(cash)} />
                  <Row label="금융 이용 원금" value={won(principal)} />
                  <Row
                    label="차량 가격 · 선수금 + 원금"
                    value={won(confirmed)}
                  />
                  <Row label="총이자" value={won(s.totalInterest)} />
                </div>
                <div className="total">
                  <small>예상 총 차량 구매 비용 · 차량 가격 + 총이자</small>
                  <strong className="big">
                    {won(confirmed + s.totalInterest)}
                  </strong>
                </div>
              </section>
              {page === 3 && (
                <button className="primary" onClick={() => go(4)}>
                  이 조건 선택하기
                </button>
              )}
              <button className="secondary" onClick={() => go(2)}>
                상품 및 할부 기간 다시 비교하기
              </button>
            </>
          )}
        </article>
        <footer>
          모든 상품은 가상 금융상품이며 실제 대출 한도나 구매 가능 여부를
          보장하지 않습니다. 차량 가격 상한은 시뮬레이션 결과이며 취등록세,
          보험료, 유지비, 수수료는 제외됩니다.
        </footer>
      </main>
      <dialog ref={dialog} aria-labelledby="confirmTitle">
        <h2 id="confirmTitle">희망 차량 가격 확정</h2>
        <p>
          비교하고 싶은 차량 가격을 입력해 주세요. {pending}개월 예상 가격을
          참고해 원하는 금액으로 변경할 수 있어요.
        </p>
        <Field
          label="희망 차량 가격"
          value={draft}
          onChange={setDraft}
          min={1}
          error={
            amount(draft) <= cash
              ? "보유 구매 자금보다 큰 금액을 입력해 주세요."
              : ""
          }
        />
        {draftPlan && (
          <div className="draftEstimate" aria-live="polite">
            <Row label="예상 첫 달 납입금" value={won(draftPlan.first)} />
            <small>{pending}개월 · 참고 금리 연 5% · 원금균등상환</small>
            {draftPlan.over > 0 && (
              <p className="status over">
                △ 첫 달 납입금이 월 예산보다 {won(draftPlan.first - budget)}{" "}
                높아요.
              </p>
            )}
          </div>
        )}
        <button
          className="primary"
          disabled={!(amount(draft) > cash)}
          onClick={() => {
            setLastQuote(quoteKey);
            compare(pending, amount(draft));
          }}
        >
          확정하고 상품 비교하기
        </button>
        <button className="secondary" onClick={() => dialog.current?.close()}>
          취소
        </button>
      </dialog>
      <dialog ref={guide} aria-label="이용 가이드">
        <h2>이용 가이드</h2>
        {[
          "차량을 정했다면 차량 가격과 예산을 입력하세요. 예산부터 알아보려면 보유 자금과 월 예산만 입력하세요.",
          "세 기간의 납입 부담과 이자를 비교하고 원하는 기간을 선택하세요.",
          "금액이나 이자 순으로 상품을 정렬하고 궁금한 상품을 누르세요.",
          "월별 납입금과 총비용을 확인한 뒤 조건을 선택하세요.",
        ].map((v, i) => (
          <p key={v}>
            <b>
              {i + 1}. {steps[i]}
            </b>
            <br />
            {v}
          </p>
        ))}
        <button className="primary" onClick={() => guide.current?.close()}>
          닫기
        </button>
      </dialog>
    </>
  );
}
function Chart({
  payments,
  budget,
  flat,
}: {
  payments: number[];
  budget: number;
  flat: boolean;
}) {
  const [idx, setIdx] = useState(0),
    highest = Math.max(...payments, budget) * 1.15;
  const y = (v: number) => 112 - (v / highest) * 100,
    x = (i: number) => 5 + (i * 310) / (payments.length - 1);
  return (
    <>
      <div className="chartlegend">
        <span className="withinKey">● 예산 이내</span>
        <span className="over">● 예산 초과</span>
        <span>┄ 월 예산</span>
      </div>
      <svg
        className="chart"
        viewBox="0 0 320 116"
        role="img"
        aria-label={
          flat
            ? "기간 동안 일정한 납입금과 월 예산"
            : "기간에 따라 감소하는 납입금과 월 예산"
        }
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          setIdx(
            Math.max(
              0,
              Math.min(
                payments.length - 1,
                Math.round(
                  ((((e.clientX - box.left) / box.width) * 320 - 5) / 310) *
                    (payments.length - 1),
                ),
              ),
            ),
          );
        }}
      >
        {flat ? (
          <polyline
            points={payments.map((v, i) => x(i) + "," + y(v)).join(" ")}
            fill="none"
            stroke={payments[0] - budget > 0.000001 ? "#b54708" : "#315ef5"}
            strokeWidth="3"
          />
        ) : (
          payments.map((v, i) => (
            <rect
              key={i}
              x={x(i) - 2}
              y={y(v)}
              height={112 - y(v)}
              width="4"
              fill={v - budget > 0.000001 ? "#b54708" : "#718edf"}
            />
          ))
        )}
        <path
          d={"M0 " + y(budget) + " H320"}
          stroke="#586678"
          strokeDasharray="4 4"
        />
        <text x="316" y={y(budget) - 5} textAnchor="end" className="chartlabel">
          월 예산 {won(budget)}
        </text>
        <text x="3" y="110" className="chartlabel">
          0원
        </text>
        <circle cx={x(idx)} cy={y(payments[idx])} r="4" fill="#182230" />
      </svg>
      <div className="axis">
        <span>1개월</span>
        <span>{Math.round(payments.length / 2)}개월</span>
        <span>{payments.length}개월</span>
      </div>
      {!flat && (
        <p className="hint">
          마지막 달에는 첫 달보다{" "}
          {won(payments[0] - payments[payments.length - 1])} 적게 내요.
        </p>
      )}
      <div className="chartread">
        <select
          aria-label="상환월 선택"
          value={idx}
          onChange={(e) => setIdx(+e.target.value)}
        >
          {payments.map((_, i) => (
            <option value={i} key={i}>
              {i + 1}개월차
            </option>
          ))}
        </select>
        <b>{won(payments[idx])}</b>
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
