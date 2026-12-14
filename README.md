# Auto Finance

**From Budget to Decision.**  
AI로 구현한 예산 중심의 신차 금융 탐색 경험

## Project Overview

개인 프로젝트 · AI-assisted Product Design & Prototyping · V0.2.1

**월평균 591,528원인 상품이 월 예산 60만 원에 맞을까요?** 원금균등상환 예시에서 첫 달은 625,556원이고 최초 14개월은 예산을 넘습니다. Auto Finance는 신차 구매자가 월별 부담과 총이자를 함께 살펴보고 구매 조건을 선택하는 모바일 웹 프로토타입입니다.

| 기간별 견적 | 금융상품 비교 | 월별 상환 부담 |
|:---:|:---:|:---:|
| ![36·48·60개월 첫 달 납입금과 총이자](docs/images/02-estimates.png) | ![36개월 기준 예산 이내 상품 2개와 전체 4개](docs/images/03-products.png) | ![모아캐피탈의 첫 14개월 예산 초과 구간](docs/images/04-detail.png) |

## Problem Definition · 문제 가설

기존 서비스를 직접 사용하며 세 가지 가설을 세웠습니다. 차량을 정하기 전에는 예산으로 탐색하기 어렵고, 기간을 바꿔 가며 견적을 보면 앞선 값을 기억해야 하며, 월평균만 보면 초기 부담을 놓치기 쉽습니다.

## Design Strategy & Key Features

- **예산에서 출발** — 차량을 정했다면 납입금을 계산하고, 미정이라면 보유 자금과 월 예산으로 차량 가격 상한을 역산합니다.
- **같은 기준으로 비교** — 36·48·60개월 견적을 한 화면에 놓고, 기간 변경에 따른 납입금과 총이자 차이를 설명합니다.
- **실제 부담 확인** — 가상 상품 4개의 월 최대 납입금과 총이자를 비교하고, 상환 그래프에서 예산을 넘는 달과 금액을 확인합니다.

<details>
<summary>입력, 예산 기반 역산, 14개월차 상세 화면 보기</summary>

| 구매 조건 입력 | 예산으로 찾은 가격 상한 | 14개월차 납입금과 총비용 |
|:---:|:---:|:---:|
| ![견적 방식 선택과 예산 입력](docs/images/01-input.png) | ![월 60만 원 기준 세 기간의 추정 차량 가격](docs/images/06-reverse.png) | ![14개월차 600,278원과 총 구매 비용 구성](docs/images/05-budget-overrun.png) |

</details>

## User Flow

```mermaid
flowchart TD
    A{차량을 정했나요?} -->|예| B[차량 가격과 예산 입력]
    A -->|아직| C[보유 자금과 월 예산 입력]
    B --> D[기간별 납입금 비교 및 선택]
    C --> E[기간별 가격 상한 비교 및 선택]
    E --> F[희망 차량 가격 수정 및 확정]
    D --> G[금융상품 비교]
    F --> G
    G --> H[월별 상환금과 총비용 확인]
    H --> I[조건 선택 완료]
    H -->|재비교| G
    I -->|재비교| G
```

## AI-assisted Workflow & Design Iterations

프로덕트 디자이너인 제가 문제 가설, 서비스 구조, UX/UI와 계산 요구사항을 정의했습니다. Codex가 이를 바탕으로 코드와 테스트를 작성하고 브라우저 검증을 수행했습니다. 저는 직접 사용하며 문제를 검수하고 다음 버전의 개선 방향을 결정했습니다.

**V0.1**에서 두 견적 경로를 구현하고, **V0.2**에서 세 기간을 한 목록으로 통합했습니다. **V0.2.1**에서는 월평균과 실제 초과 기간의 차이, 총비용 구성을 강조했습니다. [버전별 디자인 결정](docs/design-iterations.md)

## Validation & Results

금융 계산 테스트 **4/4 통과**. 동일한 390 × 844 CSS px 브라우저에서 상품 비교 화면의 최대 스크롤 거리가 **1,994px → 636px로 68.1% 감소**했습니다.

| 측정 항목 | V0.1 | V0.2 | V0.2.1 |
|---|---:|---:|---:|
| 세 견적 전체 확인 거리 · 차량 가격 기준 | 832px | 0px | 0px |
| 세 견적 전체 확인 거리 · 예산 기준 | 761px | 0px | 0px |
| 상품 비교 화면 최대 스크롤 거리 | 1,994px | 624px | 636px |

[화면별 측정 조건과 금융 계산 검증](docs/validation.md)

## Technology Stack

React / React DOM 19.2.0 · TypeScript 5.9.3 · Vite 7.2.2 · CSS · SVG · Node.js Test Runner

## Getting Started

Node.js 24.22.3과 pnpm 11.25.0에서 검증했습니다. 프로젝트 루트에서 실행합니다.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

[로컬 앱 열기](http://127.0.0.1:5174/) · 기본값으로 36개월을 선택한 뒤 모아캐피탈의 14개월차와 15개월차를 비교해 보세요.

별도 터미널에서 `pnpm test`로 금융 계산을 검증하고 `pnpm build`로 타입 검사와 배포용 빌드를 실행합니다.

## Project Structure

- [src/FinanceApp.tsx](src/FinanceApp.tsx) · 화면, 상태 전환, 그래프
- [src/finance.ts](src/finance.ts) · 상환 일정과 역산
- [src/products.ts](src/products.ts) · 가상 상품
- [src/mobile-polish.css](src/mobile-polish.css) · 모바일 스타일
- [tests/finance.test.ts](tests/finance.test.ts) · 계산 테스트
- [docs/](docs/) · 설계 기록, 검증 자료, 실제 화면

## Scope & Limitations

개인 프로토타입으로 가상 상품과 금리를 사용합니다. 대출 심사·신청이나 실제 구매 가능 여부 판단은 제공하지 않습니다. 취등록세, 보험료, 유지비, 수수료는 계산에서 제외합니다. 실제 사용자 대상 사용성 테스트와 상용 서비스 검증은 진행하지 않았습니다.
