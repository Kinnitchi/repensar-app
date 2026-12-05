import {completedRecordSchema, type RecordDraft} from "./recordDraft";

// Os 7 passos do Registro de Pensamentos (RPD). A tela Aprender e o assistente de novo registro usam esta lista.

type RecordStep = {
  title: string;
  description: string;
};

export const RECORD_STEPS: RecordStep[] = [
  {title: "Situação", description: "O que aconteceu, onde e com quem."},
  {title: "Emoções", description: "O que você sentiu e com que força, de 0 a 100."},
  {title: "Pensamento automático", description: "A frase que passou pela cabeça naquela hora."},
  {title: "Distorções", description: "Quais atalhos da mente aparecem nesse pensamento."},
  {title: "Evidências", description: "Os fatos a favor e contra o pensamento."},
  {title: "Pensamento alternativo", description: "Um jeito mais equilibrado de ver a situação."},
  {title: "Reavaliação", description: "Como a emoção ficou depois de repensar."},
];

// Em qual passo (pelo índice na lista acima) cada campo do rascunho é preenchido.
// Record<keyof RecordDraft, number> obriga a listar todos os campos: se surgir um campo novo, o TypeScript avisa aqui.
const STEP_OF_FIELD: Record<keyof RecordDraft, number> = {
  situation: 0,
  emotionId: 1,
  intensityBefore: 1,
  automaticThought: 2,
  distortionIds: 3,
  evidenceFor: 4,
  evidenceAgainst: 4,
  alternativeThought: 5,
  intensityAfter: 6,
};

// Os passos que ainda impedem o registro de ser concluído. Lista vazia = pode concluir.
// safeParse não lança erro: devolve success e, quando falha, a lista de problemas (issues), cada um com o campo (path).
export function missingSteps(draft: RecordDraft): number[] {
  const result = completedRecordSchema.safeParse(draft);
  if (result.success) {
    return [];
  }
  // path[0] é sempre um campo do rascunho, porque o schema é um objeto com esses campos.
  const steps = result.error.issues.map((issue) => STEP_OF_FIELD[issue.path[0] as keyof RecordDraft]);
  // Set tira os repetidos (emoção e intensidade são do mesmo passo) e o sort deixa na ordem do assistente.
  return [...new Set(steps)].sort((a, b) => a - b);
}
