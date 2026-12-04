import type {SQLiteDatabase} from "expo-sqlite";
import {DISTORTIONS} from "../../features/distortions/distortions";
import {EMOTIONS} from "../../features/records/emotions";

// Emoções e distorções são conteúdo fixo do app, então entram no banco em todo aparelho, também em produção.
// O texto completo (resumo, exemplo, pergunta) continua nos arquivos de features, que as telas já leem.
// O banco guarda id e nome: o id para as chaves estrangeiras e o nome para as consultas do Insights.
// Roda toda vez que o app abre: insere o que falta e só atualiza o nome se ele mudou no código.
export async function seedContent(db: SQLiteDatabase) {
  await db.withTransactionAsync(async () => {
    for (const emotion of EMOTIONS) {
      await db.runAsync(
        "INSERT INTO emotion (id, name) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name WHERE name IS NOT excluded.name",
        emotion.id,
        emotion.name
      );
    }
    for (const distortion of DISTORTIONS) {
      await db.runAsync(
        "INSERT INTO distortion (id, name) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET name = excluded.name WHERE name IS NOT excluded.name",
        distortion.id,
        distortion.name
      );
    }
  });
}
