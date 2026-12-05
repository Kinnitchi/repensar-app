import type {SQLiteDatabase} from "expo-sqlite";
import {completedRecordSchema, recordDraftSchema, type RecordDraft} from "./recordDraft";
import type {RecordDetail, RecordStatus, RecordSummary} from "./types";

// Repositório: o único lugar do app que escreve SQL de registros.
// As telas pedem "a lista" ou "o registro X" e recebem objetos prontos, sem saber como o banco guarda.
// Se um dia o armazenamento mudar, só este arquivo muda.

// No banco as colunas usam snake_case (occurred_at); no app, camelCase (occurredAt).
// Estes tipos descrevem a linha como ela chega do SQLite, antes de converter.
type SummaryRow = {
  id: string;
  occurred_at: string;
  status: RecordStatus;
  situation: string;
  emotion_name: string | null;
  intensity_before: number | null;
  intensity_after: number | null;
};

type DetailRow = {
  id: string;
  occurred_at: string;
  status: RecordStatus;
  situation: string;
  emotion_id: string | null;
  intensity_before: number | null;
  automatic_thought: string;
  evidence_for: string;
  evidence_against: string;
  alternative_thought: string;
  intensity_after: number | null;
};

// Lista da tela inicial, do mais recente para o mais antigo.
export async function listRecordSummaries(db: SQLiteDatabase): Promise<RecordSummary[]> {
  // LEFT JOIN busca o nome da emoção na tabela emotion. "LEFT" mantém o rascunho sem emoção na lista (com o nome NULL).
  const rows = await db.getAllAsync<SummaryRow>(
    `SELECT r.id, r.occurred_at, r.status, r.situation, e.name AS emotion_name, r.intensity_before, r.intensity_after
    FROM thought_record r
    LEFT JOIN emotion e ON e.id = r.emotion_id
    ORDER BY r.occurred_at DESC`
  );

  return rows.map((row) => ({
    id: row.id,
    occurredAt: row.occurred_at,
    status: row.status,
    situation: row.situation,
    emotion: row.emotion_name === null ? null : {name: row.emotion_name, before: row.intensity_before, after: row.intensity_after},
  }));
}

// Um registro completo, ou null se o id não existir (por exemplo, se ele foi apagado).
export async function getRecordDetail(db: SQLiteDatabase, id: string): Promise<RecordDetail | null> {
  const row = await db.getFirstAsync<DetailRow>(
    `SELECT id, occurred_at, status, situation, emotion_id, intensity_before, automatic_thought,
      evidence_for, evidence_against, alternative_thought, intensity_after
    FROM thought_record
    WHERE id = ?`,
    id
  );
  if (row === null) {
    return null;
  }

  // As distorções ficam em outra tabela (muitos para muitos), então vêm numa segunda consulta.
  const distortions = await db.getAllAsync<{distortion_id: string}>("SELECT distortion_id FROM record_distortion WHERE record_id = ?", id);

  return {
    id: row.id,
    occurredAt: row.occurred_at,
    status: row.status,
    situation: row.situation,
    emotionId: row.emotion_id,
    intensityBefore: row.intensity_before,
    automaticThought: row.automatic_thought,
    distortionIds: distortions.map((distortion) => distortion.distortion_id),
    evidenceFor: row.evidence_for,
    evidenceAgainst: row.evidence_against,
    alternativeThought: row.alternative_thought,
    intensityAfter: row.intensity_after,
  };
}

type SaveRecordInput = {
  id: string;
  occurredAt: string;
  draft: RecordDraft;
  // true só quando a pessoa toca em Concluir. Os salvamentos automáticos do caminho guardam como rascunho.
  finish: boolean;
};

// Grava o registro: cria se o id ainda não existe e atualiza se já existe. Devolve o status com que ele ficou.
export async function saveRecord(db: SQLiteDatabase, {id, occurredAt, draft, finish}: SaveRecordInput): Promise<RecordStatus> {
  // parse lança erro se algo estiver fora das regras do rascunho: dado inválido nunca chega ao banco.
  const valid = recordDraftSchema.parse(draft);
  // Só vira "concluído" quando a pessoa pede e o Zod aprova o registro completo. Faltando algo, fica como rascunho.
  const status: RecordStatus = finish && completedRecordSchema.safeParse(valid).success ? "completed" : "draft";
  const now = new Date().toISOString();

  // Transação exclusiva: o registro e as distorções dele são gravados juntos, ou nada é gravado.
  // Dentro dela, toda consulta usa o txn, não o db.
  await db.withExclusiveTransactionAsync(async (txn) => {
    // "Upsert": INSERT normal e, se o id já existir (ON CONFLICT), atualiza a linha.
    // occurred_at e created_at ficam como na primeira gravação; o resto é atualizado.
    await txn.runAsync(
      `INSERT INTO thought_record (
        id, occurred_at, status, situation, emotion_id, intensity_before, automatic_thought,
        evidence_for, evidence_against, alternative_thought, intensity_after, created_at, updated_at
      ) VALUES (
        $id, $occurredAt, $status, $situation, $emotionId, $intensityBefore, $automaticThought,
        $evidenceFor, $evidenceAgainst, $alternativeThought, $intensityAfter, $now, $now
      )
      ON CONFLICT (id) DO UPDATE SET
        status = excluded.status,
        situation = excluded.situation,
        emotion_id = excluded.emotion_id,
        intensity_before = excluded.intensity_before,
        automatic_thought = excluded.automatic_thought,
        evidence_for = excluded.evidence_for,
        evidence_against = excluded.evidence_against,
        alternative_thought = excluded.alternative_thought,
        intensity_after = excluded.intensity_after,
        updated_at = excluded.updated_at`,
      {
        $id: id,
        $occurredAt: occurredAt,
        $status: status,
        $situation: valid.situation,
        $emotionId: valid.emotionId,
        $intensityBefore: valid.intensityBefore,
        $automaticThought: valid.automaticThought,
        $evidenceFor: valid.evidenceFor,
        $evidenceAgainst: valid.evidenceAgainst,
        $alternativeThought: valid.alternativeThought,
        $intensityAfter: valid.intensityAfter,
        $now: now,
      }
    );

    // Distorções: mais simples do que comparar o que mudou é apagar as ligações antigas e gravar as atuais.
    await txn.runAsync("DELETE FROM record_distortion WHERE record_id = ?", id);
    for (const distortionId of valid.distortionIds) {
      await txn.runAsync("INSERT INTO record_distortion (record_id, distortion_id) VALUES (?, ?)", id, distortionId);
    }
  });

  return status;
}
