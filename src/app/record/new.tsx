import Ionicons from "@expo/vector-icons/Ionicons";
import * as Crypto from "expo-crypto";
import {router, Stack, useLocalSearchParams, usePreventRemove} from "expo-router";
import {useSQLiteContext} from "expo-sqlite";
import {useRef, useState} from "react";
import {KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Chip} from "../../components/Chip";
import {PrimaryButton} from "../../components/PrimaryButton";
import {SecondaryButton} from "../../components/SecondaryButton";
import {TextField} from "../../components/TextField";
import {DISTORTIONS} from "../../features/distortions/distortions";
import {EMOTIONS} from "../../features/records/emotions";
import {IntensityPicker} from "../../features/records/IntensityPicker";
import {useRecordDetail} from "../../features/records/hooks";
import {EMPTY_DRAFT, isEmptyDraft, recordDraftSchema, type RecordDraft} from "../../features/records/recordDraft";
import {missingSteps, RECORD_STEPS} from "../../features/records/recordSteps";
import {saveRecord} from "../../features/records/repository";
import {StepProgress} from "../../features/records/StepProgress";
import type {RecordDetail} from "../../features/records/types";
import {colors} from "../../theme/colors";
import {radius, spacing} from "../../theme/spacing";

export default function NewRecordScreen() {
  // Com id na rota (record/new?id=...), o assistente continua um rascunho salvo. Sem id, começa um registro novo.
  const {id} = useLocalSearchParams<{id?: string}>();
  return id ? <ContinueRecord id={id} /> : <RecordWizard />;
}

// Carrega o rascunho do banco e só depois abre o assistente, já com as respostas dentro.
function ContinueRecord({id}: {id: string}) {
  const {data: record, error} = useRecordDetail(id);

  if (error || record === null) {
    return (
      <View style={styles.message}>
        <Text style={styles.groupLabel}>Não foi possível abrir esse rascunho.</Text>
        <SecondaryButton title="Fechar" onPress={() => router.back()} />
      </View>
    );
  }
  if (record === undefined) {
    return null;
  }
  return (
    <>
      <Stack.Screen options={{title: "Continuar registro"}} />
      <RecordWizard existing={record} />
    </>
  );
}

type SaveState = "idle" | "saved" | "failed";

function RecordWizard({existing}: {existing?: RecordDetail}) {
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();

  // useState com uma função: ela roda só na primeira vez, então o id e a data nascem uma vez só.
  // Num registro novo, o id é um UUID aleatório criado aqui mesmo, sem precisar perguntar ao banco.
  const [id] = useState(() => existing?.id ?? Crypto.randomUUID());
  const [occurredAt] = useState(() => existing?.occurredAt ?? new Date().toISOString());
  // parse também limpa os campos que não são do rascunho (id, data, status).
  const [draft, setDraft] = useState<RecordDraft>(() => (existing ? recordDraftSchema.parse(existing) : EMPTY_DRAFT));
  // Ao continuar um rascunho, abre direto no primeiro passo que falta.
  const [step, setStep] = useState(() => (existing ? (missingSteps(recordDraftSchema.parse(existing))[0] ?? 0) : 0));
  const [saveState, setSaveState] = useState<SaveState>(existing ? "saved" : "idle");
  const [closing, setClosing] = useState(false);

  // useRef guarda um valor entre renderizações sem redesenhar a tela quando ele muda.
  // Aqui, a fila de gravações: uma só começa quando a anterior termina, então nunca brigam pelo banco.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const isFirst = step === 0;
  const isLast = step === RECORD_STEPS.length - 1;
  const current = RECORD_STEPS[step];
  const empty = isEmptyDraft(draft);
  // O Zod confere o rascunho a cada mudança e diz quais passos ainda faltam para concluir.
  const missing = missingSteps(draft);

  function save(snapshot: RecordDraft, finish: boolean) {
    const task = queue.current.then(() => saveRecord(db, {id, occurredAt, draft: snapshot, finish}));
    // Se uma gravação falhar, a fila continua andando para a próxima.
    queue.current = task.catch(() => undefined);
    return task;
  }

  // Rede de segurança: a seta do cabeçalho e o botão voltar do Android também fecham esta tela.
  // Enquanto houver algo preenchido, o usePreventRemove segura a saída, o rascunho é salvo e aí a saída continua (repeat).
  const disablePrevention = usePreventRemove(!empty && !closing, ({repeat}) => {
    setClosing(true);
    save(draft, false).then(repeat, () => {
      setSaveState("failed");
      setClosing(false);
    });
  });

  // Junta só os campos que mudaram com o resto do rascunho.
  function update(changes: Partial<RecordDraft>) {
    setDraft((previous) => ({...previous, ...changes}));
  }

  // Troca de passo e guarda o rascunho sem travar a tela.
  function changeStep(next: number) {
    setStep(next);
    if (!empty) {
      save(draft, false).then(
        () => setSaveState("saved"),
        () => setSaveState("failed")
      );
    }
  }

  // Salva (se tiver algo) e fecha. Aqui dá para esperar a gravação, então a lista já abre atualizada.
  async function saveAndClose(finish: boolean) {
    setClosing(true);
    try {
      if (!empty) {
        await save(draft, finish);
      }
      // Já salvou: libera a saída sem passar pela rede de segurança.
      disablePrevention();
      router.back();
    } catch {
      setSaveState("failed");
      setClosing(false);
    }
  }

  function goBack() {
    if (isFirst) {
      saveAndClose(false);
    } else {
      changeStep(step - 1);
    }
  }

  function goNext() {
    if (isLast) {
      saveAndClose(true);
    } else {
      changeStep(step + 1);
    }
  }

  // Os botões dizem o que vai acontecer: sem nada preenchido, só fecha; faltando algo, guarda como rascunho.
  const backTitle = isFirst ? (empty ? "Cancelar" : "Salvar e sair") : "Voltar";
  const nextTitle = !isLast ? "Próximo" : empty ? "Fechar" : missing.length > 0 ? "Salvar rascunho" : "Concluir";

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      {/* key={step} recria a rolagem a cada passo, então o passo novo sempre começa do topo. */}
      <ScrollView key={step} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <StepProgress current={step} total={RECORD_STEPS.length} />

        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">
            {current.title}
          </Text>
          <Text style={styles.description}>{current.description}</Text>
        </View>

        <StepContent step={step} draft={draft} onChange={update} missing={missing} onGoToStep={changeStep} />
      </ScrollView>

      <View style={[styles.footer, {paddingBottom: insets.bottom + spacing.md}]}>
        <SaveStatus state={saveState} />
        <View style={styles.footerButtons}>
          <View style={styles.footerButton}>
            <SecondaryButton title={backTitle} onPress={goBack} disabled={closing} />
          </View>
          <View style={styles.footerButton}>
            <PrimaryButton title={nextTitle} icon={nextTitle === "Concluir" ? "checkmark" : undefined} onPress={goNext} disabled={closing} />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

// Linha discreta acima dos botões. accessibilityLiveRegion faz o leitor de tela do Android avisar quando ela muda.
function SaveStatus({state}: {state: SaveState}) {
  if (state === "idle") {
    return null;
  }
  const failed = state === "failed";
  return (
    <Text style={[styles.saveStatus, failed && styles.saveStatusFailed]} accessibilityLiveRegion="polite">
      {failed ? "Não foi possível salvar. Suas respostas continuam aqui, tente de novo." : "Rascunho salvo neste aparelho."}
    </Text>
  );
}

type StepContentProps = {
  step: number;
  draft: RecordDraft;
  onChange: (changes: Partial<RecordDraft>) => void;
  missing: number[];
  onGoToStep: (step: number) => void;
};

function StepContent({step, draft, onChange, missing, onGoToStep}: StepContentProps) {
  const emotionName = EMOTIONS.find((emotion) => emotion.id === draft.emotionId)?.name;

  switch (step) {
    case 0:
      return (
        <TextField
          label="Descreva o que aconteceu"
          hint="Só os fatos, como uma câmera veria."
          placeholder="Ex.: Meu chefe pediu para conversar amanhã cedo."
          value={draft.situation}
          onChangeText={(situation) => onChange({situation})}
        />
      );

    case 1:
      return (
        <View style={styles.group}>
          <Text style={styles.groupLabel}>Qual emoção ficou mais forte?</Text>
          <View style={styles.chips}>
            {EMOTIONS.map((emotion) => (
              <Chip key={emotion.id} label={emotion.name} selected={draft.emotionId === emotion.id} onPress={() => onChange({emotionId: emotion.id})} />
            ))}
          </View>
          <IntensityPicker label="Com que força, de 0 a 100?" value={draft.intensityBefore} onChange={(intensityBefore) => onChange({intensityBefore})} />
        </View>
      );

    case 2:
      return (
        <TextField
          label="O pensamento, com as palavras que vieram"
          hint="Não precisa corrigir nem fazer sentido."
          placeholder="Ex.: Vou ser demitido."
          value={draft.automaticThought}
          onChangeText={(automaticThought) => onChange({automaticThought})}
        />
      );

    case 3:
      return (
        <View style={styles.group}>
          <Text style={styles.groupLabel}>Marque as que combinam com o pensamento</Text>
          <Text style={styles.groupHint}>Pode marcar mais de uma, ou nenhuma. A aba Aprender explica cada uma.</Text>
          <View style={styles.chips}>
            {DISTORTIONS.map((distortion) => {
              const selected = draft.distortionIds.includes(distortion.id);
              return (
                <Chip
                  key={distortion.id}
                  label={distortion.name}
                  selected={selected}
                  onPress={() =>
                    onChange({
                      distortionIds: selected ? draft.distortionIds.filter((id) => id !== distortion.id) : [...draft.distortionIds, distortion.id],
                    })
                  }
                />
              );
            })}
          </View>
        </View>
      );

    case 4:
      return (
        <View style={styles.group}>
          <TextField
            label="A favor do pensamento"
            hint="Só fatos, não impressões."
            value={draft.evidenceFor}
            onChangeText={(evidenceFor) => onChange({evidenceFor})}
          />
          <TextField
            label="Contra o pensamento"
            hint="O que você diria a um amigo nessa situação?"
            value={draft.evidenceAgainst}
            onChangeText={(evidenceAgainst) => onChange({evidenceAgainst})}
          />
        </View>
      );

    case 5:
      return (
        <TextField
          label="Seu pensamento alternativo"
          hint="Junte o que apareceu nas evidências. Não precisa ser positivo, só mais justo."
          placeholder="Ex.: Ele pode só querer alinhar um projeto. Se for algo difícil, eu dou conta."
          value={draft.alternativeThought}
          onChangeText={(alternativeThought) => onChange({alternativeThought})}
        />
      );

    default:
      return (
        <View style={styles.group}>
          {draft.intensityBefore !== null ? (
            <Text style={styles.groupHint}>
              No começo: {emotionName ?? "emoção"} em {draft.intensityBefore}.
            </Text>
          ) : null}
          <IntensityPicker
            label={emotionName ? `Quanto de ${emotionName.toLowerCase()} você sente agora?` : "Com que força você sente essa emoção agora?"}
            value={draft.intensityAfter}
            onChange={(intensityAfter) => onChange({intensityAfter})}
          />
          {draft.intensityBefore !== null && draft.intensityAfter !== null ? (
            <View style={styles.result}>
              <Text style={styles.resultText}>
                {emotionName ?? "Emoção"} {draft.intensityBefore} → {draft.intensityAfter}
              </Text>
            </View>
          ) : null}
          <MissingSteps missing={missing} onGoToStep={onGoToStep} />
        </View>
      );
  }
}

// No último passo: o que ainda falta para o registro ficar completo, com atalho para voltar a cada passo.
function MissingSteps({missing, onGoToStep}: {missing: number[]; onGoToStep: (step: number) => void}) {
  if (missing.length === 0) {
    return (
      <View style={styles.completeRow}>
        <Ionicons name="checkmark-circle" size={20} color={colors.secondaryDark} />
        <Text style={styles.completeText}>Tudo preenchido. Pode concluir.</Text>
      </View>
    );
  }

  return (
    <View style={styles.missing}>
      <Text style={styles.groupLabel}>Para o registro ficar completo, falta:</Text>
      <View style={styles.chips}>
        {missing.map((index) => (
          <Pressable
            key={index}
            accessibilityRole="button"
            accessibilityLabel={`Voltar ao passo ${index + 1}: ${RECORD_STEPS[index].title}`}
            hitSlop={4}
            onPress={() => onGoToStep(index)}
            style={({pressed}) => [styles.missingStep, pressed && styles.pressed]}
          >
            <Text style={styles.missingStepText}>{RECORD_STEPS[index].title}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.primaryDark} />
          </Pressable>
        ))}
      </View>
      <Text style={styles.groupHint}>Distorções e evidências são opcionais.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: spacing.lg,
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "700",
  },
  description: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 21,
  },
  group: {
    gap: spacing.md,
  },
  groupLabel: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "600",
  },
  groupHint: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  result: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.secondarySoft,
  },
  resultText: {
    color: colors.secondaryDark,
    fontSize: 15,
    fontWeight: "600",
  },
  missing: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  missingStep: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    minHeight: 40,
    paddingHorizontal: spacing.sm + spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.outline,
    backgroundColor: colors.surface,
  },
  missingStepText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.7,
  },
  completeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  completeText: {
    color: colors.secondaryDark,
    fontSize: 15,
    fontWeight: "600",
  },
  message: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    padding: spacing.lg,
  },
  saveStatus: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: "center",
  },
  saveStatusFailed: {
    color: colors.accentDark,
    fontWeight: "600",
  },
  footer: {
    gap: spacing.sm,
    paddingTop: spacing.sm + spacing.xs,
    paddingHorizontal: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  footerButtons: {
    flexDirection: "row",
    gap: spacing.md,
  },
  footerButton: {
    flex: 1,
  },
});
