import Ionicons from "@expo/vector-icons/Ionicons";
import type {ComponentProps} from "react";
import {StyleSheet, Text} from "react-native";
import {colors} from "../theme/colors";
import {elevation} from "../theme/elevation";
import {radius, spacing} from "../theme/spacing";
import {typography} from "../theme/typography";
import {PressableScale} from "./PressableScale";

type IconName = ComponentProps<typeof Ionicons>["name"];

type PrimaryButtonProps = {
  title: string;
  onPress: () => void;
  icon?: IconName;
  disabled?: boolean;
};

export function PrimaryButton({title, onPress, icon, disabled = false}: PrimaryButtonProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{disabled}}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, disabled && styles.disabled]}
    >
      {icon && <Ionicons name={icon} size={20} color={colors.onPrimary} />}
      <Text style={styles.title}>{title}</Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    backgroundColor: colors.primaryDark,
    boxShadow: elevation.primary,
  },
  // Apagado, mas ainda legível: a pessoa entende que o botão existe e o que falta para liberar.
  disabled: {
    opacity: 0.45,
  },
  title: {
    ...typography.button,
    color: colors.onPrimary,
  },
});
