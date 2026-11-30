type Route =
  | "vector"
  | "hybrid"
  | "multi-query"
  | "hyde"
  | "self-query"
  | "sql";

interface RoutingResult {
  route: Route;
  reason: string;
}

//실제 검색 기술이 구현되어 있다고 가정------------------
function vectorSearch(question: string) {
  return ["직원 복지제도 안내 문서"];
}

function hybridSearch(question: string) {
  return ["오류 코드 및 해결 방법 문서"];
}

function multiQuerySearch(question: string) {
  return ["식대 지원", "건강검진", "자녀 학자금"];
}

function hydeSearch(question: string) {
  return ["신입 직원 적응 지원 정책"];
}

function selfQuerySearch(question: string) {
  return ["2026년 인사팀 복지제도 문서"];
}

function sqlSearch(question: string) {
  return ["현재 직원 수: 150명"];
}
//실제 검색 기술이 구현되어 있다고 가정------------------

const question =
  "2026년 인사팀의 복지제도를 알려줘.";

// LLM이 분석한 결과라고 가정
const routingResult: RoutingResult = {
  route: "self-query",
  reason: "연도와 부서 조건이 존재함",
};

const searchHandlers: Record<
  Route,
  (question: string) => string[]
> = {
  vector: vectorSearch,
  hybrid: hybridSearch,
  "multi-query": multiQuerySearch,
  hyde: hydeSearch,
  "self-query": selfQuerySearch,
  sql: sqlSearch,
};

const documents =
  searchHandlers[routingResult.route](question);

console.log(documents);  //선택된 검색 함수 실행

const context = documents.join("\n");

const prompt = `
참고자료:
${context}

질문:
${question}

참고자료를 기반으로 답변하세요.
`;

console.log(prompt);

// 아래 주석 코드처럼 미리 데이터를 어떠한 라우팅으로 할지 정하고 설절하는 케이스도 존재!
// // 대표 질문과의 유사도 계산 결과 (Mock)
// const routes = [
//   { route: "vector", score: 0.72 },
//   { route: "hybrid", score: 0.41 },
//   { route: "self-query", score: 0.94 },
//   { route: "sql", score: 0.32 },
// ];

// const ranked = routes.sort(
//   (a, b) => b.score - a.score
// );

// const selected = ranked[0];

// console.log(selected.route);
// // self-query