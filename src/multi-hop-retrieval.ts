interface Chunk {
  id: string;
  content: string;
}

const documents: Chunk[] = [
  {
    id: "A",
    content: "김철수는 개발팀에 소속되어 있다.",
  },
  {
    id: "B",
    content: "개발팀은 결제 시스템을 담당한다.",
  },
  {
    id: "C",
    content: "결제 시스템은 PostgreSQL을 사용한다.",
  },
];

function vectorSearch(query: string): Chunk[] {
  const searchResults: Record<string, Chunk[]> = {
    "김철수의 소속팀은?": [documents[0]],
    "개발팀이 담당하는 시스템은?": [documents[1]],
    "결제 시스템이 사용하는 DB는?": [documents[2]],
  };

  return searchResults[query] ?? [];
}

interface SearchDecision {
  sufficient: boolean;
  nextQuery: string | null;
}

// 실제 LLM 응답이라고 가정
const decisions: SearchDecision[] = [
  {
    sufficient: false,
    nextQuery: "개발팀이 담당하는 시스템은?",
  },
  {
    sufficient: false,
    nextQuery: "결제 시스템이 사용하는 DB는?",
  },
  {
    sufficient: true,
    nextQuery: null,
  },
];

const question =
  "김철수가 소속된 팀의 담당 시스템은 어떤 DB를 사용해?";

let query = "김철수의 소속팀은?";

const collected = new Map<string, Chunk>();

const maxHops = 3;

for (let hop = 0; hop < maxHops; hop++) {
  // 1. 검색
  const results = vectorSearch(query);

  // 2. 검색 결과 누적 및 중복 제거
  for (const chunk of results) {
    collected.set(chunk.id, chunk);
  }

  // 3. LLM의 참고자료 충분성 판단 (Mock)
  const decision = decisions[hop];

  // 4. 충분한 자료가 수집되면 종료
  if (decision.sufficient) {
    break;
  }

  // 5. 다음 검색 질문이 없다면 종료
  if (!decision.nextQuery) {
    break;
  }

  // 6. 다음 검색 질문 설정
  query = decision.nextQuery;
}


const context = [...collected.values()]
  .map(chunk => chunk.content)
  .join("\n");

const prompt = `
참고자료:
${context}

질문:
${question}

참고자료를 기반으로 답변하세요.
근거가 부족하면 알 수 없다고 답변하세요.
`;

console.log(prompt);