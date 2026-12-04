import type {RecordDraft} from "./recordDraft";

export type RecordStatus = "draft" | "completed";

// O que a lista da tela inicial mostra de cada registro.
// emotion é null quando o rascunho ainda não tem emoção escolhida.
export type RecordSummary = {
  id: string;
  occurredAt: string;
  status: RecordStatus;
  situation: string;
  emotion: {
    name: string;
    before: number | null;
    after: number | null;
  } | null;
};

// Um registro completo: as respostas do assistente mais id, data e status.
export type RecordDetail = RecordDraft & {
  id: string;
  occurredAt: string;
  status: RecordStatus;
};
