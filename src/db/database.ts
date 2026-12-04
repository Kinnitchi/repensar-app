import type {SQLiteDatabase} from "expo-sqlite";
import {migrateDbIfNeeded} from "./migrations";
import {seedContent} from "./seeds/content";
import {seedExampleRecords} from "./seeds/exampleRecords";

// Nome do arquivo do banco. Ele fica na pasta privada do app, que outros apps não leem.
export const DATABASE_NAME = "repensar.db";

// Roda uma vez cada vez que o app abre, antes de qualquer tela aparecer (o SQLiteProvider espera ela terminar).
export async function initDatabase(db: SQLiteDatabase) {
  // PRAGMAs valem só para a conexão aberta agora, por isso rodam toda vez.
  // WAL: gravar não trava a leitura, e o banco aguenta melhor o app ser fechado no meio de uma gravação.
  // foreign_keys: o SQLite só respeita as chaves estrangeiras com isso ligado.
  await db.execAsync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");

  const previousVersion = await migrateDbIfNeeded(db);
  await seedContent(db);

  if (__DEV__) {
    // Registros de exemplo só em desenvolvimento e só quando o banco acabou de ser criado.
    if (previousVersion === 0) {
      await seedExampleRecords(db);
    }
    await logDatabaseSummary(db);
  }
}

// Mostra no terminal do Metro em que versão o banco está e quantas linhas cada tabela tem.
async function logDatabaseSummary(db: SQLiteDatabase) {
  const version = await db.getFirstAsync<{user_version: number}>("PRAGMA user_version");
  const counts = await db.getFirstAsync<{emotions: number; distortions: number; records: number; links: number}>(
    `SELECT
      (SELECT COUNT(*) FROM emotion) AS emotions,
      (SELECT COUNT(*) FROM distortion) AS distortions,
      (SELECT COUNT(*) FROM thought_record) AS records,
      (SELECT COUNT(*) FROM record_distortion) AS links`
  );
  console.log(
    `[banco] versão ${version?.user_version}: ${counts?.emotions} emoções, ${counts?.distortions} distorções, ${counts?.records} registros, ${counts?.links} ligações registro-distorção`
  );
}
