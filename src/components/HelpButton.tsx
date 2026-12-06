import Ionicons from "@expo/vector-icons/Ionicons";
import {router} from "expo-router";
import {StyleSheet, Text} from "react-native";
import {colors} from "../theme/colors";
import {elevation} from "../theme/elevation";
import {radius, spacing} from "../theme/spacing";
import {PressableScale} from "./PressableScale";

export function HelpButton() {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel="Ajuda: contatos do CVV e do SAMU"
      // O botão tem 34 de altura; hitSlop leva a área de toque para perto de 50.
      hitSlop={8}
      onPress={() => router.push("/help")}
      style={styles.button}
    >
      <Ionicons name="help-buoy-outline" size={18} color={colors.primaryDark} />
      <Text style={styles.label}>Ajuda</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 1,
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    boxShadow: elevation.pill,
  },
  label: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: "600",
  },
});
