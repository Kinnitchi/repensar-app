import * as z from "zod";
import {DISTORTIONS} from "../distortions/distortions";
import {EMOTIONS} from "./emotions";

// As regras do registro, escritas uma vez só. Delas saem duas coisas:
// - o tipo TypeScript RecordDraft (com z.infer), que o editor confere enquanto você programa;
// - a checagem em tempo de execução, que confere os dados de verdade antes de salvar no banco.

const TEXT_MAX_LENGTH = 2000; // limite generoso, só para ninguém colar um texto enorme sem querer

const text = z.string().max(TEXT_MAX_LENGTH, `Use no máximo ${TEXT_MAX_LENGTH} caracteres.`);
const intensity = z.number({error: "Marque uma intensidade de 0 a 100."}).int().min(0).max(100);
const emotionId = z.string({error: "Escolha a emoção principal."}).refine((id) => EMOTIONS.some((emotion) => emotion.id === id), "Emoção desconhecida.");
const distortionId = z.string().refine((id) => DISTORTIONS.some((distortion) => distortion.id === id), "Distorção desconhecida.");

// Rascunho: qualquer campo pode estar vazio, mas o que estiver preenchido precisa fazer sentido.
export const recordDraftSchema = z.object({
  situation: text,
  emotionId: emotionId.nullable(),
  intensityBefore: intensity.nullable(),
  automaticThought: text,
  distortionIds: z.array(distortionId).refine((ids) => new Set(ids).size === ids.length, "Distorção marcada duas vezes."),
  evidenceFor: text,
  evidenceAgainst: text,
  alternativeThought: text,
  intensityAfter: intensity.nullable(),
});

// Registro concluído: as regras do rascunho mais o mínimo para o registro fazer sentido e entrar no Insights.
// Distorções e evidências continuam opcionais: ajudam, mas a pessoa pode não saber preencher.
// trim() tira os espaços das pontas, então um campo só com espaços conta como vazio.
export const completedRecordSchema = recordDraftSchema.extend({
  situation: text.trim().min(1, "Descreva a situação."),
  emotionId,
  intensityBefore: intensity,
  automaticThought: text.trim().min(1, "Escreva o pensamento automático."),
  alternativeThought: text.trim().min(1, "Escreva um pensamento alternativo."),
  intensityAfter: intensity,
});

// O tipo vem do schema: se uma regra mudar, o tipo acompanha sozinho.
export type RecordDraft = z.infer<typeof recordDraftSchema>;

export const EMPTY_DRAFT: RecordDraft = {
  situation: "",
  emotionId: null,
  intensityBefore: null,
  automaticThought: "",
  distortionIds: [],
  evidenceFor: "",
  evidenceAgainst: "",
  alternativeThought: "",
  intensityAfter: null,
};

// true quando nada foi preenchido ainda (campo só com espaços conta como vazio). Rascunho vazio não é salvo.
export function isEmptyDraft(draft: RecordDraft) {
  return Object.values(draft).every((value) => {
    if (Array.isArray(value)) {
      return value.length === 0;
    }
    if (typeof value === "string") {
      return value.trim() === "";
    }
    return value === null;
  });
}
