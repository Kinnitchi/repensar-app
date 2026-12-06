import Ionicons from "@expo/vector-icons/Ionicons";
import {router} from "expo-router";
import {StyleSheet, Text, View} from "react-native";
import {formatDraftDate, formatTime} from "../features/records/groupRecords";
import {IntensityMeter} from "../features/records/IntensityMeter";
import type {RecordSummary} from "../features/records/types";
import {colors} from "../theme/colors";
import {elevation} from "../theme/elevation";
import {radius, spacing} from "../theme/spacing";
import {tabularNums, typography} from "../theme/typography";
import {PressableScale} from "./PressableScale";

type RecordCardProps = {
  record: RecordSummary;
};

// Cartão de um registro na tela inicial. Sem borda sólida e sem seta: a sombra em camadas mostra que é um
// objeto tocável, e o cartão inteiro responde ao toque.
// Registro concluído abre o detalhe. Rascunho abre direto o assistente, no ponto em que parou.
export function RecordCard({record}: RecordCardProps) {
  const isDraft = record.status === "draft";
  const occurredAt = new Date(record.occurredAt);
  // Concluído fica dentro da seção do dia, então mostra só a hora. Rascunho fica na seção própria e diz o dia.
  const date = isDraft ? formatDraftDate(occurredAt) : formatTime(occurredAt);
  // Rascunho pode estar sem situação ou sem emoção: o cartão mostra só o que já foi preenchido.
  const situation = record.situation || "Situação ainda não preenchida";
  const accessibilityLabel = `${isDraft ? "Rascunho" : "Registro"}, ${date}. ${asSentence(situation)} ${describeEmotion(record.emotion)}`;

  function open() {
    if (isDraft) {
      router.push({pathname: "/record/new", params: {id: record.id}});
    } else {
      router.push({pathname: "/record/[id]", params: {id: record.id}});
    }
  }

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={isDraft ? "Continua o registro de onde parou" : "Abre o registro"}
      onPress={open}
      style={styles.card}
    >
      {isDraft ? (
        <View style={styles.draftTop}>
          <View style={styles.draftDot} />
          <Text style={styles.draftLabel}>Rascunho</Text>
          <Text style={styles.date}>· {date}</Text>
        </View>
      ) : (
        <Text style={styles.date}>{date}</Text>
      )}

      <Text style={[styles.situation, !record.situation && styles.situationEmpty]} numberOfLines={2}>
        {situation}
      </Text>

      {isDraft ? <DraftFooter emotion={record.emotion} /> : <CompletedFooter emotion={record.emotion} />}
    </PressableScale>
  );
}

// Concluído: o medidor de antes e depois. Se faltar algum número (dado antigo), mostra só o nome da emoção.
function CompletedFooter({emotion}: {emotion: RecordSummary["emotion"]}) {
  if (emotion === null) {
    return null;
  }
  if (emotion.before === null || emotion.after === null) {
    return <Text style={styles.emotionName}>{emotion.name}</Text>;
  }
  return (
    <View style={styles.meter}>
      <IntensityMeter emotion={emotion.name} before={emotion.before} after={emotion.after} />
    </View>
  );
}

// Rascunho: o que já tem de emoção e o convite para continuar.
function DraftFooter({emotion}: {emotion: RecordSummary["emotion"]}) {
  return (
    <View style={styles.draftFooter}>
      {emotion !== null && (
        <Text style={styles.emotionName}>
          {emotion.name}
          {emotion.before !== null && <Text style={styles.emotionValue}> {emotion.before}</Text>}
        </Text>
      )}
      <View style={styles.continue}>
        <Text style={styles.continueText}>Continuar</Text>
        <Ionicons name="arrow-forward" size={14} color={colors.primaryDark} />
      </View>
    </View>
  );
}

// Põe ponto final só se o texto ainda não terminar com pontuação, para o leitor de tela não ler "..".
function asSentence(text: string) {
  return /[.!?…]$/.test(text) ? text : `${text}.`;
}

// A mesma informação em frase, para o leitor de tela.
function describeEmotion(emotion: RecordSummary["emotion"]) {
  if (emotion === null) {
    return "Emoção ainda não escolhida.";
  }
  if (emotion.before === null) {
    return `${emotion.name}.`;
  }
  return emotion.after === null ? `${emotion.name} em ${emotion.before}.` : `${emotion.name} foi de ${emotion.before} para ${emotion.after}.`;
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    boxShadow: elevation.card,
  },
  date: {
    ...typography.caption,
    ...tabularNums,
    color: colors.textMuted,
  },
  draftTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  draftDot: {
    width: 6,
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
  },
  draftLabel: {
    ...typography.label,
    color: colors.accentDark,
  },
  situation: {
    ...typography.body,
    color: colors.text,
  },
  situationEmpty: {
    color: colors.textMuted,
    fontStyle: "italic",
  },
  meter: {
    marginTop: spacing.xs + 2,
  },
  emotionName: {
    ...typography.label,
    color: colors.text,
  },
  emotionValue: {
    ...typography.caption,
    ...tabularNums,
    color: colors.textMuted,
  },
  draftFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.xs,
    paddingTop: spacing.sm + spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  continue: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    marginLeft: "auto",
  },
  continueText: {
    ...typography.label,
    fontSize: 14,
    color: colors.primaryDark,
  },
});
