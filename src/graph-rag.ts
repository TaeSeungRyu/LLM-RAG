interface Triple {
    subject: string;
    predicate: string;
    object: string;
    sourceId: string;
}

const graph: Triple[] = [
    {
        subject: "김철수",
        predicate: "BELONGS_TO",
        object: "개발팀",
        sourceId: "A",
    },
    {
        subject: "개발팀",
        predicate: "BELONGS_TO",
        object: "플랫폼 사업부",
        sourceId: "B",
    },
    {
        subject: "플랫폼 사업부",
        predicate: "MANAGED_BY",
        object: "박영수",
        sourceId: "C",
    },
    {
        subject: "박영수",
        predicate: "RESPONSIBLE_FOR",
        object: "신규 서비스 출시",
        sourceId: "D",
    },
];

const question =
  "김철수가 소속된 사업부의 책임자는 누구인가요?";

// LLM 질문 분석 결과라고 가정
const parsedQuery = {
  entity: "김철수",
  relationships: [
    "BELONGS_TO",
    "BELONGS_TO",
    "MANAGED_BY",
  ],
};

let currentEntity = parsedQuery.entity;

const results: Triple[] = [];

for (const relationship of parsedQuery.relationships) {
  const found = graph.find(
    item =>
      item.subject === currentEntity &&
      item.predicate === relationship
  );

  if (!found) {
    break;
  }

  results.push(found);

  currentEntity = found.object;
}

console.table(results);

const context = results
  .map(
    item =>
      `${item.subject} - ${item.predicate} - ${item.object}`
  )
  .join("\n");

const prompt = `
참고자료:
${context}

질문:
${question}

참고자료를 기반으로 답변하세요.
`;

console.log(prompt);