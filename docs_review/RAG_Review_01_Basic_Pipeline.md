# RAG 복습 01회차 — 기본 RAG 파이프라인

## 핵심 개념

| 개념 | 역할 |
|---|---|
| LLM | 답변 생성 |
| RAG | 외부 근거 검색 및 답변 생성 보완 |
| Embedding | 텍스트를 의미 벡터로 변환 |
| Vector DB | 벡터 및 관련 데이터 저장·검색 |
| Chunk | 검색 단위로 분할된 문서 |
| Context | 답변 생성에 제공하는 참고자료 |
| Prompt | 질문, 참고자료, 지시사항을 포함한 입력 |

## 전체 흐름

```mermaid
flowchart TD
 A[원본 문서] --> B[Chunking 및 Overlap]
 B --> C[Embedding]
 C --> D[Vector DB]
 E[사용자 질문] --> F[질문 Embedding]
 F --> G[Vector Search]
 D --> G
 G --> H[Threshold 및 Top-K]
 H --> I[원본 Chunk로 Context 구성]
 I --> J[원본 질문과 Context로 Prompt 구성]
 J --> K[LLM 답변 생성]
```

문서와 질문은 일반적으로 동일한 Embedding 모델을 사용한다. 검색에는 벡터를, 답변 생성에는 원본 Chunk를 사용한다.

## TypeScript 실습

실제 LLM 및 DB 연동 없이 가상의 3차원 벡터와 배열을 사용한다. 코사인 유사도는 실제로 계산한다.

```typescript
interface Chunk {
  id: string;
  content: string;
  embedding: number[];
}
const vectorDB: Chunk[] = [
  { id: "A", content: "직원에게 매월 식대 20만원을 지급합니다.", embedding: [0.9, 0.8, 0.1] },
  { id: "B", content: "직원의 건강검진 비용을 지원합니다.", embedding: [0.8, 0.7, 0.2] },
  { id: "C", content: "서버는 PostgreSQL을 사용합니다.", embedding: [0.1, 0.2, 0.9] },
];
const question = "회사의 복지제도를 알려줘.";
function embedding(text: string): number[] {
  return [0.9, 0.7, 0.1]; // Mock
}
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) throw new Error("벡터 차원 불일치");
  const dot = a.reduce((sum, v, i) => sum + v * b[i], 0);
  const normA = Math.hypot(...a);
  const normB = Math.hypot(...b);
  if (!normA || !normB) throw new Error("영벡터의 코사인 유사도는 정의되지 않음");
  return dot / (normA * normB);
}
const queryVector = embedding(question);
const searchResults = vectorDB.map(chunk => ({
  ...chunk,
  score: cosineSimilarity(queryVector, chunk.embedding),
})).sort((a, b) => b.score - a.score);
const threshold = 0.5;
const topK = 2;
const results = searchResults.filter(c => c.score >= threshold).slice(0, topK);
const context = results.map(c => c.content).join("\n");
const prompt = `참고자료:\n${context}\n\n질문:\n${question}\n\n참고자료를 기반으로 답변하세요. 근거가 부족하면 알 수 없다고 답변하세요.`;
console.log(searchResults, prompt);
// 실제 구현: const answer = await llm(prompt);
```

Threshold는 최소 유사도 조건이고 Top-K는 최대 반환 개수이다. 예시에서는 A, B가 선택된다. 실제 모델의 답변을 호출하거나 검증한 것은 아니다.

## 직접 실습

- Threshold를 0으로, Top-K를 3으로 변경하여 C가 포함되는지 확인한다.
- Threshold를 1로 변경하여 검색 결과가 비는지 확인한다.
- Top-K를 1로 변경하여 가장 유사한 문서만 선택되는지 확인한다.
- 실무에서는 빈 검색 결과 처리 및 모델별 점수 기준 검증이 필요하다.

## 이해도 확인

1. 문서 Embedding은 언제 생성하는가? — 사전 데이터 구성 단계.
2. LLM에 전달할 참고자료는? — 검색된 Chunk 원문.
3. Threshold를 충족하는 문서가 2개이고 Top-K가 5이면? — 2개.
4. RAG는 LLM을 재학습시키는가? — 아니다.
5. Vector DB는 필수인가? — 아니다. 배열이나 일반 DB도 가능하다.
6. 높은 유사도가 정답을 보장하는가? — 아니다.

## 핵심 정리

RAG는 질문에 필요한 외부 자료를 검색하여 원본 질문과 함께 LLM에 전달하는 방식이다. 기본 Vector Search 자체에는 생성형 LLM이 필수적이지 않다.

다음 복습: 02회차 — Chunking, Overlap.
