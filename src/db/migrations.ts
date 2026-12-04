import type {SQLiteDatabase} from "expo-sqlite";

// Cada item da lista é uma versão do banco: o primeiro leva da versão 0 (banco vazio) para a 1, o segundo da 1 para a 2, e assim por diante.
// O banco guarda a versão em que está no PRAGMA user_version, então cada migration roda uma vez só em cada aparelho.
// Regra de ouro: nunca edite uma migration que já rodou. Para mudar uma tabela, acrescente uma nova no fim da lista.
const MIGRATIONS: string[] = [
  // Versão 1: tabelas iniciais.
  `
  -- Conteúdo fixo do app (preenchido pelos seeds). O texto completo continua no código.
  CREATE TABLE emotion (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL
  );

  CREATE TABLE distortion (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL
  );

  -- Um registro de pensamento. Os campos seguem o RecordDraft do assistente.
  -- Rascunho pode ter campos vazios, por isso os textos têm '' como padrão e as intensidades aceitam NULL.
  CREATE TABLE thought_record (
    id TEXT PRIMARY KEY NOT NULL,
    occurred_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'completed')),
    situation TEXT NOT NULL DEFAULT '',
    emotion_id TEXT REFERENCES emotion (id),
    intensity_before INTEGER CHECK (intensity_before BETWEEN 0 AND 100),
    automatic_thought TEXT NOT NULL DEFAULT '',
    evidence_for TEXT NOT NULL DEFAULT '',
    evidence_against TEXT NOT NULL DEFAULT '',
    alternative_thought TEXT NOT NULL DEFAULT '',
    intensity_after INTEGER CHECK (intensity_after BETWEEN 0 AND 100),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  -- Um registro pode ter várias distorções, e uma distorção aparece em vários registros (muitos para muitos).
  -- ON DELETE CASCADE: apagar o registro apaga junto as ligações dele.
  CREATE TABLE record_distortion (
    record_id TEXT NOT NULL REFERENCES thought_record (id) ON DELETE CASCADE,
    distortion_id TEXT NOT NULL REFERENCES distortion (id),
    PRIMARY KEY (record_id, distortion_id)
  );

  -- Índices: a lista da home ordena por data, e o Insights conta registros por distorção.
  CREATE INDEX idx_thought_record_occurred_at ON thought_record (occurred_at DESC);
  CREATE INDEX idx_record_distortion_distortion ON record_distortion (distortion_id);
  `,
];

// Aplica as migrations que faltam e devolve a versão em que o banco estava antes (0 = banco novo).
export async function migrateDbIfNeeded(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{user_version: number}>("PRAGMA user_version");
  const previousVersion = row?.user_version ?? 0;

  for (const [index, sql] of MIGRATIONS.entries()) {
    const version = index + 1;
    if (version <= previousVersion) {
      continue;
    }
    // Uma transação por migration: se algo falhar no meio, nada dela fica pela metade e a versão não muda.
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
      await db.execAsync(`PRAGMA user_version = ${version}`);
    });
  }

  return previousVersion;
}
