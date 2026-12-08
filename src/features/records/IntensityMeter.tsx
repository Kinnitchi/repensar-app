import Ionicons from "@expo/vector-icons/Ionicons";
import {StyleSheet, Text, View} from "react-native";
import {colors} from "../../theme/colors";
import {radius, spacing} from "../../theme/spacing";
import {tabularNums, typography} from "../../theme/typography";

type IntensityMeterProps = {
  emotion: string;
  before: number;
  after: number;
};

// A assinatura visual do app: quanto a emoção pesava antes do registro e quanto ficou depois.
// A barra clara vai até o "antes" e a forte até o "depois": a parte clara que sobra é o quanto baixou.
// Se a intensidade subiu, a barra forte fica coral. Não é "errado", só mostra o que aconteceu.
// Nesse caso a barra forte cobre a clara, então um corte fino marca onde estava o "antes".
// É um dado para ler, então fica parado: nada de animação aqui.
// O leitor de tela não lê o medidor: o cartão já descreve a emoção numa frase.
export function IntensityMeter({emotion, before, after}: IntensityMeterProps) {
  const trend = after < before ? "down" : after > before ? "up" : "same";

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.emotion} numberOfLines={1}>
          {emotion}
        </Text>
        <View style={styles.values}>
          <Text style={styles.before}>{before}</Text>
          <Ionicons name="arrow-forward" size={11} color={colors.textMuted} />
          <Text style={[styles.after, styles[`${trend}Text`]]}>{after}</Text>
        </View>
      </View>
      <View style={styles.track}>
        <View style={[styles.bar, styles.barBefore, {width: `${before}%`}]} />
        <View style={[styles.bar, styles[`${trend}Bar`], {width: `${after}%`}]} />
        {trend === "up" && before > 0 ? <View style={[styles.notch, {left: `${before}%`}]} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  emotion: {
    ...typography.label,
    flexShrink: 1,
    color: colors.text,
  },
  values: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  before: {
    ...typography.caption,
    ...tabularNums,
    color: colors.textMuted,
  },
  after: {
    ...typography.label,
    ...tabularNums,
  },
  downText: {
    color: colors.secondaryDark,
  },
  upText: {
    color: colors.accentDark,
  },
  sameText: {
    color: colors.text,
  },
  track: {
    height: 6,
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
  downBar: {
    backgroundColor: colors.meterAfter,
  },
  upBar: {
    backgroundColor: colors.accent,
  },
  sameBar: {
    backgroundColor: colors.outline,
  },
  notch: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 2,
    marginLeft: -1,
    backgroundColor: colors.surface,
  },
});
