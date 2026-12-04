import type {SQLiteDatabase} from "expo-sqlite";
import {MOCK_RECORD_DETAILS} from "../../features/records/mockRecordDetails";

// Os 3 registros de exemplo, para as telas terem o que mostrar quando passarem a ler do banco (etapa 6).
// Só rodam em desenvolvimento e só no banco recém-criado (ver initDatabase). Em produção o app começa vazio.
export async function seedExampleRecords(db: SQLiteDatabase) {
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    for (const record of MOCK_RECORD_DETAILS) {
      // Parâmetros nomeados ($id, $situation...): o SQLite troca cada um pelo valor, sem montar texto de SQL na mão.
      await db.runAsync(
        `INSERT INTO thought_record (
          id, occurred_at, status, situation, emotion_id, intensity_before, automatic_thought,
          evidence_for, evidence_against, alternative_thought, intensity_after, created_at, updated_at
        ) VALUES (
          $id, $occurredAt, $status, $situation, $emotionId, $intensityBefore, $automaticThought,
          $evidenceFor, $evidenceAgainst, $alternativeThought, $intensityAfter, $createdAt, $updatedAt
        )`,
        {
          $id: record.id,
          $occurredAt: record.occurredAt,
          $status: record.status,
          $situation: record.situation,
          $emotionId: record.emotionId,
          $intensityBefore: record.intensityBefore,
          $automaticThought: record.automaticThought,
          $evidenceFor: record.evidenceFor,
          $evidenceAgainst: record.evidenceAgainst,
          $alternativeThought: record.alternativeThought,
          $intensityAfter: record.intensityAfter,
          $createdAt: now,
          $updatedAt: now,
        }
      );
      for (const distortionId of record.distortionIds) {
        await db.runAsync("INSERT INTO record_distortion (record_id, distortion_id) VALUES (?, ?)", record.id, distortionId);
      }
    }
  });
}
