import {ActivityIndicator, StyleSheet, Text, View} from "react-native";
import {colors} from "../theme/colors";
import {spacing} from "../theme/spacing";

type LoadingScreenProps = {
  message: string;
};

// Tela simples de espera. Aparece enquanto o banco abre e as migrations rodam, quase sempre por menos de um segundo.
export function LoadingScreen({message}: LoadingScreenProps) {
  return (
    <View style={styles.container} accessible accessibilityRole="progressbar" accessibilityLabel={message}>
      <ActivityIndicator size="large" color={colors.primaryDark} />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    backgroundColor: colors.background,
  },
  message: {
    color: colors.textMuted,
    fontSize: 15,
  },
});
