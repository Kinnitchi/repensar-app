import type {SQLiteDatabase} from "expo-sqlite";
import type {RecordDetail} from "../../features/records/types";

// Os 3 registros de exemplo. Antes ficavam em mockRecords.ts e mockRecordDetails.ts; agora só existem aqui, como seed.
// Datas em UTC (ISO 8601), o mesmo formato que o app vai usar ao salvar: 15:05 UTC = 12:05 em Brasília.
const EXAMPLE_RECORDS: RecordDetail[] = [
  {
    id: "3",
    occurredAt: "2026-11-26T15:05:00.000Z",
    status: "draft",
    situation: "Errei um cálculo na apresentação, na frente da equipe toda.",
    emotionId: "shame",
    intensityBefore: 75,
    automaticThought: "Todo mundo percebeu que eu não sei o que estou fazendo.",
    distortionIds: ["mind-reading"],
    evidenceFor: "",
    evidenceAgainst: "",
    alternativeThought: "",
    intensityAfter: null,
  },
  {
    id: "1",
    occurredAt: "2026-11-25T22:30:00.000Z",
    status: "completed",
    situation: "Meu chefe pediu para conversar amanhã cedo e não disse qual era o assunto.",
    emotionId: "anxiety",
    intensityBefore: 85,
    automaticThought: "Vou ser demitido.",
    distortionIds: ["catastrophizing", "fortune-telling"],
    evidenceFor: "Ele não disse o assunto e parecia sério.",
    evidenceAgainst: "Minhas últimas entregas foram elogiadas. Ele costuma marcar conversas para alinhar projetos.",
    alternativeThought: "Ainda não sei o assunto. Pode ser sobre o projeto novo. Se for algo difícil, consigo ouvir e lidar.",
    intensityAfter: 40,
  },
  {
    id: "2",
    occurredAt: "2026-11-24T11:10:00.000Z",
    status: "completed",
    situation: "Uma amiga não respondeu minha mensagem o dia inteiro.",
    emotionId: "sadness",
    intensityBefore: 70,
    automaticThought: "Ela não liga mais para mim.",
    distortionIds: ["mind-reading", "overgeneralization"],
    evidenceFor: "Ela demorou para responder outras vezes este mês.",
    evidenceAgainst: "Ela me chamou para sair no fim de semana passado. Hoje era dia de plantão dela.",
    alternativeThought: "Ela provavelmente está ocupada. Amanhã posso perguntar como foi o plantão.",
    intensityAfter: 35,
  },
];

// Grava os registros de exemplo, para a lista e o detalhe terem o que mostrar enquanto você desenvolve.
// Só rodam em desenvolvimento e só no banco recém-criado (ver initDatabase). Em produção o app começa vazio.
export async function seedExampleRecords(db: SQLiteDatabase) {
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    for (const record of EXAMPLE_RECORDS) {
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
