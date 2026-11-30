# LLM / RAG 학습 : Query Routing

## 1. 핵심 개념

Query Routing은 사용자 질문을 분석하여 적절한 검색 전략이나 데이터 소스를 선택하는 기술이다. 하나 이상의 경로를 선택할 수 있으며, 실제 검색은 선택된 검색기가 담당한다.

```mermaid
flowchart TD
 A[사용자 질문] --> B[Query Router]
 B --> C[Vector Search]
 B --> D[Hybrid Search]
 B --> E[Self-Query]
 B --> F[SQL]
 B --> G[Multi-Query / HyDE]
 C --> H[Context 구성]
 D --> H
 E --> H
 F --> H
 G --> H
 H --> I[원본 질문 + Context → LLM]
```

## 2. 검색 전략별 예시

| 질문 | 경로 예시 |
|---|---|
| 회사 복지제도는? | Vector Search |
| ERR_CONNECTION_RESET 해결 방법은? | Hybrid Search |
| 다양한 직원 지원 정책은? | Multi-Query |
| 직원의 업무 적응을 돕는 제도는? | HyDE |
| 2026년 인사팀 복지제도는? | Self-Query |
| 현재 직원은 총 몇 명인가? | SQL |

위 분류는 예시이며 실제 데이터와 검색 평가에 따라 결정한다.

## 3. Routing 판단 기술 4가지

| 기술 | 판단 방식 | 생성형 LLM 호출 | 추가 모델 학습 |
|---|---|---|---|
| Rule-Based | 조건문, 키워드, 정규표현식 | 불필요 | 불필요 |
| LLM-Based | 프롬프트로 검색 전략 분류 | 필요 | 불필요 |
| Semantic | 대표 질문의 Embedding 유사도 | 불필요 | 불필요 |
| Classifier-Based | 학습된 분류 모델 | 필수 아님 | 일반적으로 필요 |

### 3.1 Rule-Based Routing

```typescript
function routeQuery(question: string) {
  if (question.includes("오류 코드")) return "hybrid";
  if (question.includes("총 몇 명")) return "sql";
  if (/\d{4}년/.test(question)) return "self-query";
  return "vector";
}
```

빠르고 예측 가능하지만 다양한 표현에 대응하기 어렵다.

### 3.2 LLM-Based Routing

프롬프트 예시:

```text
사용자의 질문을 분석하여 다음 검색 전략 중 하나를 선택하세요.
vector: 일반 의미 검색
hybrid: 키워드와 의미 검색
multi-query: 다양한 관점의 검색
hyde: 질문과 문서의 표현 차이 완화
self-query: 명확한 Metadata 조건 검색
sql: 구조화된 데이터 집계 및 조회

JSON으로 route와 reason을 반환하세요.
질문: 2026년 인사팀의 복지제도는?
```

예상 응답:

```json
{"route":"self-query","reason":"연도와 부서 조건이 존재함"}
```

반환된 route를 허용 목록과 대조하여 검증한 뒤 검색 함수를 실행한다.

### 3.3 Semantic Routing

경로별 대표 질문을 미리 Embedding하여 저장한다. 사용자 질문을 Embedding하고 대표 질문과 코사인 유사도를 비교한다.

| Route | 대표 질문 |
|---|---|
| vector | 회사 복지제도는? |
| hybrid | 제품번호 ABC-123의 사용 방법은? |
| self-query | 2025년 개발팀 업무 규정은? |
| sql | 현재 직원은 총 몇 명인가? |

사용자 질문: 2024년 개발팀의 교육 지원 정책은?

```typescript
// 유사도 계산 결과라고 가정한 Mock 데이터
const routes = [
  { route: "vector", score: 0.72 },
  { route: "hybrid", score: 0.41 },
  { route: "self-query", score: 0.94 },
  { route: "sql", score: 0.32 },
];
const ranked = routes.sort((a, b) => b.score - a.score);
const selected = ranked[0];
console.log(selected.route); // self-query
```

경로별 여러 대표 질문의 최고 점수 또는 평균 점수 등을 사용할 수 있다. Threshold 미달 시 다른 분류 방식으로 넘길 수 있다. 점수는 가상이며, 의미적 유사성이 검색 전략의 적합성을 보장하지는 않는다.

### 3.4 Classifier-Based Routing

질문과 정답 경로를 학습 데이터로 구성한다.

```json
[
  {"question":"회사 복지제도는?","label":"vector"},
  {"question":"2026년 인사팀 복지제도는?","label":"self-query"},
  {"question":"현재 직원은 몇 명인가?","label":"sql"}
]
```

Logistic Regression, SVM, BERT, Fine-Tuning된 소형 언어 모델 등을 활용할 수 있다. Semantic Routing은 대표 벡터와 비교하지만 Classifier는 분류 기준 자체를 학습한다.

## 4. TypeScript 통합 실습

실제 LLM, Embedding, DB 연동 없이 핵심 분기 로직만 구현한다.

```typescript
type Route = "vector" | "hybrid" | "multi-query" | "hyde" | "self-query" | "sql";
const handlers: Record<Route, (q: string) => string[]> = {
  vector: q => ["직원 복지제도 안내"],
  hybrid: q => ["오류 코드 및 해결 방법"],
  "multi-query": q => ["식대", "건강검진", "자녀 학자금"],
  hyde: q => ["신입 직원 적응 지원 정책"],
  "self-query": q => ["2026년 인사팀 복지제도"],
  sql: q => ["현재 직원 수: 150명"],
};
const question = "2026년 인사팀의 복지제도를 알려줘.";
const routingResult = { route: "self-query" }; // Mock LLM 응답
function isRoute(value: string): value is Route {
  return Object.prototype.hasOwnProperty.call(handlers, value);
}
if (!isRoute(routingResult.route)) throw new Error("Invalid route");
const documents = handlers[routingResult.route](question);
const context = documents.join("\n");
const prompt = `참고자료:\n${context}\n질문:\n${question}\n참고자료를 기반으로 답변하세요.`;
console.log(prompt);
```

## 5. Routing 기술 조합

```mermaid
flowchart TD
 A[사용자 질문] --> B[Rule-Based]
 B -->|명확한 규칙 일치| E[검색 전략 실행]
 B -->|불일치| C[Semantic Routing]
 C -->|유사도 충족| E
 C -->|유사도 부족| D[LLM-Based]
 D --> E
 E --> F[실제 참고자료 수집]
```

이는 선택 가능한 설계 예시이지 필수 순서는 아니다.

여러 검색 전략도 조합 가능하다. 예를 들어 2026년 인사팀의 다양한 직원 지원 정책을 묻는다면 Self-Query로 연도와 부서 조건을 추출하고 Multi-Query로 검색 질문을 확장한다. 각 질문에 동일한 필터를 적용하고 검색 결과를 통합한다. 필요에 따라 RRF, Reranking, Top-K를 적용한다.

## 6. 장단점 및 주의사항

| 방식 | 장점 | 단점 |
|---|---|---|
| Rule-Based | 빠르고 단순함 | 표현 변화에 취약 |
| LLM-Based | 유연한 자연어 판단 | 추가 호출 비용, 오분류 가능 |
| Semantic | 생성형 LLM 호출 없이 의미 비교 | 대표 질문 품질에 의존 |
| Classifier | 학습된 기준으로 분류 | 학습 데이터 및 평가 필요 |

- Routing 정확도뿐 아니라 최종 검색 품질과 답변 품질도 평가한다.
- LLM이 반환한 경로는 반드시 검증한다.
- SQL 및 접근 권한은 서버에서 강제하고 실행 가능한 쿼리를 제한한다.
- 적합한 경로가 없을 때의 기본 경로나 추가 질문 정책을 정의한다.

## 7. 기존 RAG 기술과 비교

| 기술 | 핵심 역할 |
|---|---|
| Query Rewriting | 검색 질문 재작성 |
| Multi-Query | 여러 질문으로 검색 범위 확장 |
| HyDE | 가상의 답변으로 실제 문서 검색 |
| Parent-Child | 작은 Chunk 검색, 큰 Chunk 반환 |
| Self-Query | 검색 질문과 Metadata 필터 분리 |
| RRF | 검색 결과 순위 통합 |
| Reranking | 검색 결과 관련성 재평가 |
| Query Routing | 적절한 검색 전략 또는 데이터 소스 선택 |

Query Routing은 어떤 검색 기술을 실행할지 결정하고, Self-Query는 실행할 검색 조건을 생성한다.

## 8. 면접 대비

**Q. Query Routing이란?**

사용자 질문을 분석하여 적합한 검색 전략이나 데이터 소스를 선택하는 RAG 기술이다. 규칙, LLM, Embedding 유사도, 학습된 분류 모델 등을 활용할 수 있다.

**Q. Semantic Routing과 Classifier-Based Routing의 차이는?**

Semantic은 대표 질문의 벡터와 유사도를 비교하고, Classifier는 질문과 경로의 관계를 학습한 모델로 분류한다.

**Q. 반드시 하나의 경로만 선택해야 하는가?**

아니다. 여러 검색 전략을 선택하거나 조합할 수 있다.

**핵심 암기: Query Routing = RAG 검색 전략을 선택하는 분기 처리 기술.**

다음 학습: 43일 차 Graph RAG.
