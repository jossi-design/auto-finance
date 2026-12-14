import type { Method } from "./finance";
export const products: { name: string; rate: number; method: Method }[] = [
  { name: "모아캐피탈", rate: 4.2, method: "principal" },
  { name: "파인오토금융", rate: 4.6, method: "annuity" },
  { name: "온유캐피탈", rate: 4.4, method: "principal" },
  { name: "루프파이낸스", rate: 4.9, method: "annuity" },
];
