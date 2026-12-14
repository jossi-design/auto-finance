import { test } from "node:test";
import assert from "node:assert/strict";
import { schedule, reverse } from "../src/finance.ts";
test("제시된 36개월 예시 전체 검증", () => {
  const s = schedule(20000000, 4.2, 36, 600000, "principal");
  assert.deepEqual(
    [s.first, s.average, s.last, s.totalInterest, s.over].map(Math.round),
    [625556, 591528, 557500, 1295000, 14],
  );
});
test("역산 가격을 내린 뒤 첫 달 예산과 다음 가격 구간 검증", () => {
  for (const n of [36, 48, 60]) {
    const { price, principal } = reverse(10000000, 600000, n);
    assert.equal(price % 100000, 0);
    assert.ok(schedule(principal, 5, n, 600000, "principal").first <= 600000);
    assert.ok(
      schedule(principal + 100000, 5, n, 600000, "principal").first > 600000,
    );
  }
});
test("원리금균등 월 납입액 및 원금 합계", () => {
  const s = schedule(20000000, 4.6, 48, 600000, "annuity");
  assert.ok(s.rows.every((row) => Math.abs(row.payment - s.first) < 0.000001));
  assert.equal(
    Math.round(s.rows.reduce((v, row) => v + row.capital, 0)),
    20000000,
  );
});
test("무이자, 경계 예산, 잘못된 값", () => {
  for (const method of ["principal", "annuity"] as const) {
    const s = schedule(3600000, 0, 36, 100000, method);
    assert.equal(s.totalInterest, 0);
    assert.equal(s.over, 0);
    assert.equal(s.last, 100000);
  }
  assert.throws(() => reverse(NaN, 1, 36));
  assert.throws(() => schedule(1, -1, 36, 1, "principal"));
  assert.throws(() => schedule(1, 5, 0, 1, "annuity"));
  assert.equal(reverse(0, 100000, 36, 0).price, 3600000);
});
