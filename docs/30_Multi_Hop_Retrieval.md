# LLM / RAG 학습 : Multi-Hop Retrieval

## 1. 핵심 개념

Multi-Hop Retrieval(다단계 검색)은 이전 검색에서 얻은 정보를 기반으로 다음 검색을 수행하는 기술이다. 단일 검색으로 찾기 어려운 복합적인 정보를 수집하는 데 유용하다.

## 2. 예시

| 문서 | 내용 |
|---|---|
| A | 김철수는 개발팀에 소속되어 있다. |
| B | 개발팀은 결제 시스템을 담당한다. |
| C | 결제 시스템은 PostgreSQL을 사용한다. |
| D | 인사팀은 Oracle을 사용한다. |

**원본 질문:** 김철수가 소속된 팀의 담당 시스템은 어떤 DB를 사용하는가?

| 단계 | 검색 질문 | 발견한 정보 |
|---|---|---|
| 1 Hop | 김철수의 소속팀은? | 개발팀 |
| 2 Hop | 개발팀이 담당하는 시스템은? | 결제 시스템 |
| 3 Hop | 결제 시스템이 사용하는 DB는? | PostgreSQL |

문서 A, B, C를 누적하여 Context를 구성하고 원본 질문과 함께 LLM에 전달한다.

## 3. 전체 프로세스

사전 데이터 구성은 기존 Vector RAG와 동일하게 사용할 수 있다.

```text
원본 문서 → Chunking → Embedding → Vector DB 저장
```

```mermaid
flowchart TD
    A[사용자 질문] --> B[첫 검색 질문 생성]
    B --> C[Vector Search]
    C --> D[검색 결과 누적 및 중복 제거]
    D --> E{자료가 충분한가?}
    E -->|YES| G[Context 구성]
    E -->|NO| F{추가 검색 가능한가?}
    F -->|YES| J[다음 검색 질문 생성]
    J --> C
    F -->|NO| G
    G --> H[원본 질문과 Context를 LLM에 전달]
    H --> I[최종 답변 또는 근거 부족 안내]
```

## 4. LLM을 통한 다음 검색 질문 생성

LLM에 원본 질문과 현재까지 수집한 자료를 전달한다.

```text
원본 질문: 김철수가 소속된 팀의 담당 시스템은 어떤 DB를 사용하는가?
현재 자료: 김철수는 개발팀에 소속되어 있다.

현재 자료로 답변 가능한지 판단하세요.
부족하다면 다음 검색 질문을 생성하세요.
JSON으로 반환하세요.
```

예상 응답:

```json
{
  "sufficient": false,
  "nextQuery": "개발팀이 담당하는 시스템은?"
}
```

자료가 충분하면 다음과 같이 반환한다.

```json
{
  "sufficient": true,
  "nextQuery": null
}
```

서버는 응답을 검증하고 nextQuery를 이용해 다시 검색한다.

## 5. TypeScript 실습

실제 LLM 및 Vector DB 연동 없이 하드코딩된 결과를 사용한다. 아래 코드는 단일 파일로 구성할 수 있다.

```typescript
interface Chunk {
  id: string;
  content: string;
}

interface SearchDecision {
  sufficient: boolean;
  nextQuery: string | null;
}

const documents: Chunk[] = [
  { id: "A", content: "김철수는 개발팀에 소속되어 있다." },
  { id: "B", content: "개발팀은 결제 시스템을 담당한다." },
  { id: "C", content: "결제 시스템은 PostgreSQL을 사용한다." },
];

function vectorSearch(query: string): Chunk[] {
  const results: Record<string, Chunk[]> = {
    "김철수의 소속팀은?": [documents[0]!],
    "개발팀이 담당하는 시스템은?": [documents[1]!],
    "결제 시스템이 사용하는 DB는?": [documents[2]!],
  };
  return results[query] ?? [];
}

// LLM의 판단 결과를 하드코딩한 예시
const decisions: SearchDecision[] = [
  { sufficient: false, nextQuery: "개발팀이 담당하는 시스템은?" },
  { sufficient: false, nextQuery: "결제 시스템이 사용하는 DB는?" },
  { sufficient: true, nextQuery: null },
];

const question = "김철수가 소속된 팀의 담당 시스템은 어떤 DB를 사용해?";
let query = "김철수의 소속팀은?";
const collected = new Map<string, Chunk>();
const visitedQueries = new Set<string>();
const maxHops = 3;

for (let hop = 0; hop < maxHops; hop++) {
  // 동일 질문 반복 방지
  if (visitedQueries.has(query)) break;
  visitedQueries.add(query);

  // 검색 및 결과 누적
  const previousSize = collected.size;
  for (const chunk of vectorSearch(query)) {
    collected.set(chunk.id, chunk);
  }

  // 새로운 자료가 없으면 종료 (단순화된 정책)
  if (collected.size === previousSize) break;

  // 실제 구현에서는 원본 질문과 누적 자료를 LLM에 전달
  const decision = decisions[hop];
  if (!decision || decision.sufficient || !decision.nextQuery) break;

  // 다음 검색 질문으로 변경
  query = decision.nextQuery;
}

const context = [...collected.values()]
  .map(chunk => chunk.content)
  .join("\n");

const prompt = `참고자료:\n${context}\n\n질문:\n${question}\n\n참고자료를 기반으로 답변하세요. 근거가 부족하면 알 수 없다고 답변하세요.`;

console.log(prompt);
```

예상 최종 답변: 김철수가 소속된 개발팀의 결제 시스템은 PostgreSQL을 사용한다.

실습은 검색 결과와 LLM 판단을 모의 데이터로 대체한 것이므로 실제 질문 분석이나 벡터 검색을 수행하지 않는다.

## 6. 다른 RAG 기술과 비교

| 기술 | 핵심 역할 |
|---|---|
| Multi-Query | 여러 질문을 미리 생성하여 검색 범위를 확장 |
| HyDE | 가상의 문서를 생성하여 실제 문서를 검색 |
| Parent-Child | 작은 Chunk로 검색하고 큰 Chunk를 반환 |
| Self-Query | 검색 질문과 Metadata 조건 분리 |
| Query Routing | 적절한 검색 전략 선택 |
| Graph RAG | 저장된 개체와 관계를 활용하여 검색 |
| Corrective RAG | 부족하거나 부정확한 검색 결과를 개선 |
| Multi-Hop | 이전 검색 결과를 기반으로 다음 검색 수행 |

### Multi-Query vs Multi-Hop

Multi-Query는 일반적으로 여러 질문을 미리 생성하고 독립적으로 검색한다. Multi-Hop은 이전 검색 결과에 의존하여 다음 질문을 생성하므로 일반적으로 순차적으로 진행한다.

### Graph RAG vs Multi-Hop

Graph RAG는 사전에 구성한 관계를 탐색한다. 이번 Multi-Hop 예시는 일반 Vector DB에서 검색을 반복하며 관계에 필요한 정보를 발견한다. Graph RAG에서도 Multi-Hop 탐색을 사용할 수 있으므로 두 개념은 상호 배타적이지 않다.

### Corrective RAG vs Multi-Hop

Corrective RAG는 검색 품질 개선에, Multi-Hop은 여러 단계의 정보 연결에 중점을 둔다. 두 기술을 결합할 수 있다.

## 7. 검색 종료 조건

- Context Sufficiency: 답변에 필요한 자료가 충분함
- Max Hops: 최대 검색 횟수 도달
- Duplicate Query: 동일 검색 질문 반복
- No New Information: 새로운 정보가 발견되지 않음

최대 3회는 실습용 설정이다. 새로운 정보가 없을 때 즉시 종료하는 것도 단순화된 정책이며, 실제로는 대체 질문으로 재검색할 수 있다.

## 8. 장단점

| 장점 | 단점 |
|---|---|
| 복합 질문 해결에 유리 | 반복 검색 및 LLM 호출 비용 |
| 기존 Vector DB 활용 가능 | 응답 시간 증가 가능 |
| 별도 그래프 구성 없이 구현 가능 | 이전 검색 오류가 다음 단계에 전파될 수 있음 |
| 검색 결과에 따라 유연하게 대응 | 불필요한 반복 검색 가능 |

## 9. 면접 대비

**Q. Multi-Hop Retrieval이란?**

이전 검색에서 얻은 정보를 기반으로 추가 검색을 수행하고, 여러 단계에서 수집한 근거를 통합하여 복합적인 질문에 답변하는 검색 전략이다.

**Q. Multi-Query와의 차이는?**

Multi-Query는 여러 질문을 통해 검색 범위를 확장하고, Multi-Hop은 이전 검색 결과에 의존하여 다음 검색을 수행한다.

**Q. Graph DB가 반드시 필요한가?**

아니다. 일반 Vector DB에서도 구현 가능하며, 그래프 탐색에도 Multi-Hop을 적용할 수 있다.

**핵심 암기:** 검색 결과를 기반으로 다음 검색을 수행한다.

---

다음 학습: 45일 차 — Query Decomposition(질문 분해)
