export type Method = "principal" | "annuity";
function check(value: number, name: string) {
  if (!Number.isFinite(value) || value < 0) throw new RangeError(name);
}
function terms(rate: number, months: number) {
  check(rate, "금리");
  if (!Number.isSafeInteger(months) || months < 1 || months > 1200)
    throw new RangeError("기간");
}
export function schedule(
  principal: number,
  rate: number,
  months: number,
  budget: number,
  method: Method,
) {
  terms(rate, months);
  check(principal, "원금");
  check(budget, "월 예산");
  const r = rate / 1200;
  const fixed = r
    ? (principal * r) / -Math.expm1(-months * Math.log1p(r))
    : principal / months;
  let balance = principal;
  const rows = Array.from({ length: months }, (_, index) => {
    const interest = balance * r;
    const capital =
      index === months - 1
        ? balance
        : method === "principal"
          ? principal / months
          : fixed - interest;
    balance -= capital;
    return { month: index + 1, interest, capital, payment: capital + interest };
  });
  const totalInterest = rows.reduce((sum, row) => sum + row.interest, 0);
  const max = Math.max(...rows.map((row) => row.payment));
  const over = rows.filter((row) => row.payment - budget > 0.000001).length;
  return {
    rows,
    first: rows[0].payment,
    last: rows[months - 1].payment,
    average: (principal + totalInterest) / months,
    max,
    totalInterest,
    over,
  };
}
export function reverse(
  cash: number,
  budget: number,
  months: number,
  rate = 5,
) {
  terms(rate, months);
  check(cash, "구매 자금");
  check(budget, "월 예산");
  const capacity = budget / (1 / months + rate / 1200);
  const price = Math.floor((cash + capacity) / 100000) * 100000;
  return { price, principal: Math.max(0, price - cash) };
}
