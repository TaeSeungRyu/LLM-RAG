# LLM / RAG 복습 학습 계획

전체 학습한 내용을 복습한다. Query Decomposition은 복습 완료 후 진행한다.

## 목표 및 진행 방식

- 기술의 목적, 해결하는 문제, 입력과 출력, 적용 위치를 이해한다.
- TypeScript 샘플 코드로 핵심 알고리즘을 구현한다.
- 실제 Ollama, Vector DB, Graph DB 연동은 필수가 아니며 Mock 데이터를 허용한다.
- 유사 기술의 차이, 적용 상황, 이해도 확인을 매 회차 다룬다.
- 매 회차 마지막에 복습용 MD 파일을 생성한다.
- 회차당 20~40분 권장. 이해도에 따라 회차를 조정한다.

## 20회차 커리큘럼

| 회차 | 주제 | 실습 |
|---|---|---|
| 01 | LLM, RAG, Embedding, Vector DB | 기본 RAG 파이프라인 |
| 02 | Chunking, Overlap | 문장 및 글자 단위 분할 |
| 03 | Embedding, Cosine Similarity | 유사도 계산 |
| 04 | Vector Search, Top-K, Threshold | 검색 및 필터링 |
| 05 | Keyword Search, BM25 | 키워드 점수 계산 |
| 06 | Hybrid Search, RRF | 검색 순위 통합 |
| 07 | Reranking | 검색 결과 재정렬 |
| 08 | Multi-Query, HyDE | 검색 질문 및 대상 변환 |
| 09 | Context Window, Tokenizer, Token Budget | 토큰 기반 제한 |
| 10 | Context Budget, Context Compression | 참고자료 선택 및 압축 |
| 11 | Hit@K, MRR, Precision, Recall, F1 | 검색 평가 함수 |
| 12 | Correctness, Faithfulness, Relevance, Sufficiency | 답변 및 참고자료 평가 |
| 13 | Self-RAG, Self-Corrective RAG | 자체 평가 및 답변 재생성 |
| 14 | Corrective RAG, Query Rewriting, Candidate Merge | 재검색 및 통합 |
| 15 | Parent-Child Retrieval | parentId 기반 문맥 확장 |
| 16 | Self-Query Retrieval | Metadata 필터링 |
| 17 | Query Routing | Rule, LLM, Semantic, Classifier 비교 |
| 18 | Graph RAG, Multi-Hop Retrieval | 관계 탐색 및 다단계 검색 |
| 19 | Advanced RAG 파이프라인 | 검색 기술 조합 및 시스템 기술 간략 복습 |
| 20 | 종합 평가 및 면접 대비 | 기술 선택 및 성능 비교 |

## 기술의 대표적인 적용 위치

```mermaid
flowchart TD
 A[사전 데이터 구성] --> B[질문 분석]
 B --> C[검색]
 C --> D[검색 결과 가공]
 D --> E[Context 구성]
 E --> F[LLM 답변 생성]
 F --> G[평가 및 개선]
 G -->|필요시 재검색| C
```

| 단계 | 기술 |
|---|---|
| 사전 데이터 | Chunking, Overlap, Embedding, Parent-Child 구조, Knowledge Graph |
| 질문 분석 | Query Routing, Query Rewriting, Multi-Query, HyDE, Self-Query |
| 검색 | Vector Search, BM25, Hybrid Search, Graph Search, Multi-Hop |
| 결과 가공 | Top-K, Threshold, RRF, Reranking, Candidate Merge |
| Context | Context Budget, Compression, Token Budget |
| 생성 | Prompt, LLM Generation |
| 평가 및 개선 | Correctness, Faithfulness, Relevance, Sufficiency, Self-Corrective RAG, Corrective RAG |

기술의 위치는 대표적인 예시이며 여러 단계를 제어하거나 반복하는 기술도 있다. Self-RAG라는 특정 프레임워크와 일반적인 자체 평가 방식은 구분한다.

Caching, Batch, Parallel, Retry, Timeout, Fallback은 종합 실습에서 간략히 복습한다.

## 완료 기준

- [ ] 기술의 필요성과 해결 문제 설명
- [ ] 입력 및 출력 설명
- [ ] LLM 호출 시점 설명
- [ ] DB 저장 구조 설명
- [ ] 핵심 로직 직접 구현
- [ ] 유사 기술 비교
- [ ] 적용 상황 판단
- [ ] 검색 및 답변 품질 평가

## 진행 현황

0 / 20회차 완료. 다음: 복습 01회차 — 기본 RAG 파이프라인.
