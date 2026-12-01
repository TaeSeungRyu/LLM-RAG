# LLM / RAG — Graph RAG

## 1. 핵심 개념

Graph RAG는 개체(Entity)와 관계(Relationship)를 그래프로 구성하고, 이를 탐색하여 관련 근거를 수집하는 RAG 기술이다. 여러 문서에 분산된 관계를 연결하는 Multi-Hop 검색에 유용하다.

- Node: 개체 (김철수, 개발팀)
- Edge: 관계 (BELONGS_TO, MANAGED_BY)
- Property: 개체 또는 관계의 속성
- Triple: Subject → Predicate → Object
- Hop: 관계를 따라 이동하는 한 단계

## 2. 사전 데이터 구성 (Indexing)

원본 문서:

- A: 김철수는 개발팀에 소속되어 있다.
- B: 개발팀은 플랫폼 사업부에 소속되어 있다.
- C: 플랫폼 사업부의 책임자는 박영수이다.

```mermaid
flowchart TD
 A[원본 문서] --> B[Chunking]
 B --> C[LLM 개체 및 관계 추출]
 C --> D[검증 및 개체 정규화]
 D --> E[Entity 및 Relationship 저장]
```

LLM에 허용된 개체 유형과 관계 유형을 제공하고 JSON 형식으로 추출하도록 요청한다. 원본에 없는 관계를 생성하지 않도록 지시한다.

```json
[
  {"subject":"김철수","predicate":"BELONGS_TO","object":"개발팀","sourceId":"A"},
  {"subject":"개발팀","predicate":"BELONGS_TO","object":"플랫폼 사업부","sourceId":"B"},
  {"subject":"플랫폼 사업부","predicate":"MANAGED_BY","object":"박영수","sourceId":"C"}
]
```

서버에서 결과를 검증하고 동일 개체를 식별하여 저장한다. 이름이 같다고 무조건 동일 개체로 합치면 안 된다. sourceId는 서버가 원본 Chunk와 연결하여 관리한다.

### RDB 저장 예시

**Entities**

| id | name | type |
|---|---|---|
| 1 | 김철수 | Person |
| 2 | 개발팀 | Department |
| 3 | 플랫폼 사업부 | Division |
| 4 | 박영수 | Person |

**Relationships**

| subject_id | predicate | object_id | sourceId |
|---|---|---|---|
| 1 | BELONGS_TO | 2 | A |
| 2 | BELONGS_TO | 3 | B |
| 3 | MANAGED_BY | 4 | C |

Graph DB(Neo4j, Amazon Neptune 등)를 사용할 수도 있지만 필수는 아니다. RDB의 JOIN이나 재귀 쿼리로도 관계 탐색이 가능하다.

## 3. 사용자 질문 처리 (Retrieval)

질문: **김철수가 소속된 사업부의 책임자는 누구야?**

LLM에게 그래프 스키마와 질문을 전달하여 시작 개체와 탐색 경로를 분석하도록 요청한다.

```json
{
  "entity": "김철수",
  "relationships": ["BELONGS_TO", "BELONGS_TO", "MANAGED_BY"]
}
```

서버는 허용된 관계 유형인지 검증하고 실제 DB를 탐색한다.

```mermaid
flowchart LR
 A[김철수] -->|BELONGS_TO| B[개발팀]
 B -->|BELONGS_TO| C[플랫폼 사업부]
 C -->|MANAGED_BY| D[박영수]
```

3 Hop을 탐색하면서 sourceId A, B, C를 수집한다. 해당 원본 Chunk를 조회하여 Context를 구성하고 원래 질문과 함께 LLM에 전달한다.

```mermaid
flowchart TD
 A[사용자 질문] --> B[LLM 질문 분석]
 B --> C[서버에서 관계 탐색]
 C --> D[관계 및 원본 Chunk 수집]
 D --> E[Context 구성]
 E --> F[원본 질문과 Context를 LLM에 전달]
 F --> G[최종 답변]
```

최종 답변 예시: 김철수가 소속된 플랫폼 사업부의 책임자는 박영수입니다.

## 4. TypeScript 실습

실제 LLM 및 DB 연동 없이 하드코딩한 데이터로 단일 경로 탐색을 실습한다.

```typescript
interface Triple {
  subject: string;
  predicate: string;
  object: string;
  sourceId: string;
}

const graph: Triple[] = [
  { subject: "김철수", predicate: "BELONGS_TO", object: "개발팀", sourceId: "A" },
  { subject: "개발팀", predicate: "BELONGS_TO", object: "플랫폼 사업부", sourceId: "B" },
  { subject: "플랫폼 사업부", predicate: "MANAGED_BY", object: "박영수", sourceId: "C" },
];

const documents: Record<string, string> = {
  A: "김철수는 개발팀에 소속되어 있다.",
  B: "개발팀은 플랫폼 사업부에 소속되어 있다.",
  C: "플랫폼 사업부의 책임자는 박영수이다.",
};

const question = "김철수가 소속된 사업부의 책임자는 누구야?";

// LLM 질문 분석 결과 (Mock)
const parsedQuery = {
  entity: "김철수",
  relationships: ["BELONGS_TO", "BELONGS_TO", "MANAGED_BY"],
};

let currentEntity = parsedQuery.entity;
const results: Triple[] = [];

for (const relationship of parsedQuery.relationships) {
  const found = graph.find(item =>
    item.subject === currentEntity && item.predicate === relationship
  );
  if (!found) break;
  results.push(found);
  currentEntity = found.object;
}

if (results.length !== parsedQuery.relationships.length) {
  console.log("관계 탐색 불완전: 추가 검색 또는 근거 부족 처리 필요");
} else {
  const sourceIds = [...new Set(results.map(item => item.sourceId))];
  const context = sourceIds.map(id => documents[id]).join("\n");
  const prompt = `참고자료:\n${context}\n질문:\n${question}\n참고자료를 기반으로 답변하세요.`;
  console.log(prompt);
}
```

핵심: 현재 관계의 object를 다음 관계의 subject로 사용한다. 실제 서비스에서는 복수 경로, 순환 관계, 접근 권한, 최대 Hop 등을 고려해야 한다.

## 5. Neo4j Cypher 예시

```cypher
MATCH (person:Person {name: $name})
  -[:BELONGS_TO]->(team:Department)
  -[:BELONGS_TO]->(division:Division)
  -[:MANAGED_BY]->(manager:Person)
RETURN manager.name
```

$name에 김철수를 전달하면 예시 그래프에서 박영수가 반환된다. 실제 구현에서는 스키마 검증과 읽기 권한 제한이 필요하다.

## 6. Vector RAG 및 Parent-Child Retrieval 비교

| 구분 | Vector RAG | Parent-Child Retrieval | Graph RAG |
|---|---|---|---|
| 목적 | 관련 문서 검색 | 충분한 문맥 확보 | 개체 관계 탐색 |
| 검색 단위 | Chunk | 작은 Child Chunk | Entity 및 Relationship |
| 연결 기준 | 벡터 유사도 | parentId | 의미적 관계 |
| 반환 자료 | 관련 Chunk | 큰 Parent Chunk | 관련 관계 및 근거 Chunk |
| 핵심 처리 | 유사도 검색 | 상위 문서 조회 | 관계 탐색 |

Parent-Child는 작은 문서를 검색한 후 상위 문서를 가져오는 기술이다. Graph RAG는 서로 다른 문서에 존재하는 개체 사이의 관계를 연결한다. 두 기술을 결합할 수도 있다. Graph Search로 찾은 관계의 출처 Child Chunk에서 Parent Chunk를 가져오는 방식이다.

## 7. 장단점 및 주의사항

- 장점: 복합적인 관계 질문, Multi-Hop 검색, 근거 경로 추적에 유리하다.
- 단점: 그래프 구성 및 갱신 비용, 관계 추출 오류, 개체 중복, 탐색 범위 증가 문제가 있다.
- 원본 근거를 보존하고 관계 추출 결과를 검증한다.
- Vector Search와 Graph Search를 함께 사용하거나 Query Routing으로 선택할 수 있다.
- LLM이 전체 탐색 경로를 미리 결정하는 방식은 하나의 구현 예시다. 시작 개체만 추출하여 주변 그래프를 탐색하는 방식도 가능하다.
- Microsoft GraphRAG처럼 그래프 커뮤니티 및 요약을 활용하는 방식도 존재한다.

## 8. 면접 대비

**Q. Graph RAG란?**

문서에서 개체와 관계를 추출하여 지식 그래프를 구성하고, 관계를 탐색하여 관련 근거를 수집하는 RAG 기술이다.

**Q. Parent-Child Retrieval과의 차이는?**

Parent-Child는 문서 계층을 이용해 문맥을 확장하고, Graph RAG는 개체 간 관계를 탐색한다.

**Q. Graph DB가 필수인가?**

아니다. RDB 또는 일반 자료구조로도 구현할 수 있다.

**Q. 개체 4개가 일렬로 연결되어 있다면 처음부터 마지막까지 몇 Hop인가?**

3 Hop이다.

## 9. 핵심 암기

- Vector RAG: 내용의 유사성 검색
- Parent-Child: 작은 문서를 찾고 큰 문서를 반환
- Graph RAG: 개체를 찾고 관계를 따라 탐색
- 사전 구성: 문서 → 관계 추출 → 검증 → DB 저장
- 질문 처리: 질문 분석 → 관계 탐색 → 원본 근거 수집 → LLM 답변

다음 학습: 44일 차 — Multi-Hop Retrieval
