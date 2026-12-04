import type {SQLiteDatabase} from "expo-sqlite";
import {useCallback} from "react";
import {useDatabaseQuery} from "../../db/useDatabaseQuery";
import {getRecordDetail, listRecordSummaries} from "./repository";

// Hooks que as telas usam. Eles juntam o repositório (o que buscar) com o useDatabaseQuery (quando buscar).

export function useRecordSummaries() {
  // listRecordSummaries é definida fora do componente, então já é estável.
  return useDatabaseQuery(listRecordSummaries);
}

export function useRecordDetail(id: string) {
  // useCallback mantém a mesma função enquanto o id não muda.
  const query = useCallback((db: SQLiteDatabase) => getRecordDetail(db, id), [id]);
  return useDatabaseQuery(query);
}
