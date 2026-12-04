import {useFocusEffect} from "expo-router";
import {useSQLiteContext, type SQLiteDatabase} from "expo-sqlite";
import {useCallback, useState} from "react";

// Roda uma consulta ao banco quando a tela aparece, e de novo toda vez que ela volta a ficar visível.
// Exemplo: você cria um registro, o modal fecha, a lista aparece de novo e já busca os dados atualizados.
// Devolve data (undefined enquanto carrega) e error (null se deu tudo certo).
// Importante: a função query precisa ser estável (definida fora do componente ou com useCallback).
// Se ela mudar a cada render, a consulta roda sem parar.
export function useDatabaseQuery<T>(query: (db: SQLiteDatabase) => Promise<T>) {
  const db = useSQLiteContext();
  const [data, setData] = useState<T>();
  const [error, setError] = useState<Error | null>(null);

  useFocusEffect(
    useCallback(() => {
      // Se a pessoa sair da tela antes da resposta chegar, a resposta é ignorada.
      let active = true;
      query(db)
        .then((result) => {
          if (active) {
            setData(result);
            setError(null);
          }
        })
        .catch((cause: unknown) => {
          if (active) {
            setError(cause instanceof Error ? cause : new Error(String(cause)));
          }
        });
      return () => {
        active = false;
      };
    }, [db, query])
  );

  return {data, error};
}
