import Ionicons from "@expo/vector-icons/Ionicons";
import {StyleSheet, Text, View} from "react-native";
import Animated, {FadeIn} from "react-native-reanimated";
import {colors} from "../../theme/colors";
import {elevation} from "../../theme/elevation";
import {radius, spacing} from "../../theme/spacing";
import {typography} from "../../theme/typography";
import {durations, easings} from "../../theme/motion";

// O estado vazio aparece quando a consulta ao banco termina; o fade evita que ele "estoure" na tela de repente.
const ENTER = FadeIn.duration(durations.enter).easing(easings.easeOut);

// Primeira visita, sem nenhum registro. É um momento raro, então é aqui que cabe o capricho:
// uma pilha de páginas de diário, a da frente já com o medidor de antes e depois (a assinatura do app).
// A ilustração é parada de propósito: um "respirar" em loop lento é o tipo de movimento que dá enjoo.
export function EmptyRecords() {
  return (
    <Animated.View entering={ENTER} style={styles.container}>
      <View style={styles.stack} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={[styles.page, styles.pageBack]} />
        <View style={[styles.page, styles.pageMiddle]} />
        <View style={[styles.page, styles.pageFront]}>
          <View style={[styles.line, {width: "46%"}]} />
          <View style={[styles.line, {width: "88%"}]} />
          <View style={[styles.line, {width: "70%"}]} />
          <View style={styles.track}>
            <View style={[styles.bar, styles.barBefore, {width: "78%"}]} />
            <View style={[styles.bar, styles.barAfter, {width: "36%"}]} />
          </View>
        </View>
      </View>

      <Text style={styles.title} accessibilityRole="header">
        Seu diário começa aqui
      </Text>
      <Text style={styles.text}>Quando algo mexer com você, toque em Novo registro. Dá para começar com duas linhas e terminar depois.</Text>

      <View style={styles.privacy}>
        <Ionicons name="lock-closed-outline" size={13} color={colors.textMuted} />
        <Text style={styles.privacyText}>Seus registros ficam só neste aparelho</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  stack: {
    width: 176,
    height: 132,
    marginBottom: spacing.lg,
  },
  page: {
    position: "absolute",
    top: 14,
    left: 20,
    width: 136,
    height: 104,
    borderRadius: 18,
  },
  pageBack: {
    backgroundColor: colors.primarySoft,
    transform: [{translateX: -16}, {translateY: -2}, {rotate: "-8deg"}],
  },
  pageMiddle: {
    backgroundColor: colors.secondarySoft,
    transform: [{translateX: 16}, {translateY: 4}, {rotate: "7deg"}],
  },
  pageFront: {
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingHorizontal: 14,
    paddingBottom: 14,
    backgroundColor: colors.surface,
    boxShadow: elevation.card,
  },
  line: {
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.track,
  },
  track: {
    height: 6,
    marginTop: "auto",
    overflow: "hidden",
    borderRadius: radius.full,
    backgroundColor: colors.track,
  },
  bar: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius.full,
  },
  barBefore: {
    backgroundColor: colors.meterBefore,
  },
  barAfter: {
    backgroundColor: colors.meterAfter,
  },
  title: {
    ...typography.display,
    fontSize: 23,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: colors.text,
    textAlign: "center",
  },
  text: {
    ...typography.callout,
    marginTop: spacing.sm,
    color: colors.textMuted,
    textAlign: "center",
  },
  privacy: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: spacing.lg - spacing.xs,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    boxShadow: elevation.pill,
  },
  privacyText: {
    ...typography.caption,
    fontSize: 12.5,
    color: colors.textMuted,
  },
});
