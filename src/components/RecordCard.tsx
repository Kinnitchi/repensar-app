import Ionicons from "@expo/vector-icons/Ionicons";
import {router} from "expo-router";
import {Pressable, StyleSheet, Text, View} from "react-native";
import type {RecordSummary} from "../features/records/types";
import {colors} from "../theme/colors";
import {radius, spacing} from "../theme/spacing";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

type RecordCardProps = {
  record: RecordSummary;
};

export function RecordCard({record}: RecordCardProps) {
  const isDraft = record.status === "draft";
  const date = dateFormatter.format(new Date(record.occurredAt));
  // Rascunho pode estar sem situação ou sem emoção: o cartão mostra só o que já foi preenchido.
  const situation = record.situation || "Situação ainda não preenchida";
  const emotionText = formatEmotion(record.emotion);
  const accessibilityLabel = `${isDraft ? "Rascunho" : "Registro"} de ${date}. ${asSentence(situation)} ${describeEmotion(record.emotion)}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() => router.push({pathname: "/record/[id]", params: {id: record.id}})}
      style={({pressed}) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.row}>
        <Text style={styles.date}>{date}</Text>
        {isDraft && (
          <View style={styles.draftBadge}>
            <Text style={styles.draftText}>Rascunho</Text>
          </View>
        )}
      </View>

      <Text style={[styles.situation, !record.situation && styles.situationEmpty]} numberOfLines={2}>
        {situation}
      </Text>

      <View style={styles.row}>
        {emotionText ? (
          <View style={[styles.emotion, isDraft && styles.emotionDraft]}>
            <Text style={[styles.emotionText, isDraft && styles.emotionTextDraft]}>{emotionText}</Text>
          </View>
        ) : (
          <View />
        )}
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </View>
    </Pressable>
  );
}

// "Ansiedade 85 → 40", "Vergonha 75" ou só "Medo", conforme o que já foi preenchido.
function formatEmotion(emotion: RecordSummary["emotion"]) {
  if (emotion === null) {
    return null;
  }
  if (emotion.before === null) {
    return emotion.name;
  }
  return emotion.after === null ? `${emotion.name} ${emotion.before}` : `${emotion.name} ${emotion.before} → ${emotion.after}`;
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
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.85,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  date: {
    color: colors.textMuted,
    fontSize: 13,
  },
  draftBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
    backgroundColor: colors.accentSoft,
  },
  draftText: {
    color: colors.accentDark,
    fontSize: 12,
    fontWeight: "600",
  },
  situation: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
  },
  situationEmpty: {
    color: colors.textMuted,
    fontStyle: "italic",
  },
  emotion: {
    paddingHorizontal: 10,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.secondarySoft,
  },
  emotionDraft: {
    backgroundColor: colors.background,
  },
  emotionText: {
    color: colors.secondaryDark,
    fontSize: 14,
    fontWeight: "600",
  },
  emotionTextDraft: {
    color: colors.textMuted,
  },
});
