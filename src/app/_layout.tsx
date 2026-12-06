import {Fraunces_600SemiBold, useFonts} from "@expo-google-fonts/fraunces";
import {Stack} from "expo-router";
import {SQLiteProvider} from "expo-sqlite";
import {StatusBar} from "expo-status-bar";
import {Suspense} from "react";
import {HelpButton} from "../components/HelpButton";
import {LoadingScreen} from "../components/LoadingScreen";
import {DATABASE_NAME, initDatabase} from "../db/database";
import {colors} from "../theme/colors";

export default function RootLayout() {
  // Carrega a Fraunces antes de mostrar as telas, para o título não nascer numa fonte e "pular" para outra.
  // Se o carregamento falhar, o app segue com a fonte do sistema em vez de ficar preso no carregamento.
  const [fontsLoaded, fontError] = useFonts({Fraunces_600SemiBold});

  if (!fontsLoaded && !fontError) {
    return <LoadingScreen message="Preparando seus dados" />;
  }

  return (
    // O SQLiteProvider abre o banco e roda o initDatabase (migrations e seeds) antes de mostrar qualquer tela.
    // Com useSuspense, enquanto isso não termina, o React mostra o fallback do Suspense.
    // Depois, qualquer tela pega o banco com useSQLiteContext().
    <Suspense fallback={<LoadingScreen message="Preparando seus dados" />}>
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={initDatabase} useSuspense>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerRight: () => <HelpButton />,
            headerStyle: {backgroundColor: colors.background},
            headerTintColor: colors.text,
            headerShadowVisible: false,
            contentStyle: {backgroundColor: colors.background},
          }}
        >
          <Stack.Screen name="(tabs)" options={{headerShown: false}} />
          <Stack.Screen name="onboarding" options={{title: "Boas-vindas"}} />
          <Stack.Screen name="record/[id]" options={{title: "Registro"}} />
          <Stack.Screen name="distortion/[id]" options={{title: "Distorção"}} />

          <Stack.Screen name="record/new" options={{title: "Novo registro", presentation: "modal", animation: "slide_from_bottom"}} />
          <Stack.Screen name="help" options={{title: "Ajuda", presentation: "modal", animation: "slide_from_bottom", headerRight: () => null}} />
        </Stack>
      </SQLiteProvider>
    </Suspense>
  );
}
