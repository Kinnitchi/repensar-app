import Ionicons from "@expo/vector-icons/Ionicons";
import {router} from "expo-router";
import {useEffect, useMemo, useState} from "react";
import {SectionList, StyleSheet, Text, View, type LayoutChangeEvent} from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  ReduceMotion,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {scheduleOnRN} from "react-native-worklets";
import {HelpButton} from "../../components/HelpButton";
import {PressableScale} from "../../components/PressableScale";
import {PrimaryButton} from "../../components/PrimaryButton";
import {RecordCard} from "../../components/RecordCard";
import {EmptyRecords} from "../../features/records/EmptyRecords";
import {groupRecords, type RecordSection} from "../../features/records/groupRecords";
import {useRecordSummaries} from "../../features/records/hooks";
import type {RecordSummary} from "../../features/records/types";
import {colors} from "../../theme/colors";
import {elevation} from "../../theme/elevation";
import {durations, easings, enterDelays} from "../../theme/motion";
import {radius, spacing} from "../../theme/spacing";
import {typography} from "../../theme/typography";

// SectionList que aceita o onScroll do Reanimated: a rolagem vira um valor no UI thread,
// e o cabeçalho reage a ela sem passar pelo React a cada quadro.
const AnimatedSectionList = Animated.createAnimatedComponent(SectionList<RecordSummary, RecordSection>);

const BAR_HEIGHT = 52; // barra do topo, abaixo da barra de status
const CONTENT_TOP = spacing.sm; // espaço entre a barra e a saudação
const WASH_HEIGHT = 240; // altura da luz lavanda do topo, além da barra de status. Termina antes do primeiro título de seção.

const todayFormatter = new Intl.DateTimeFormat("pt-BR", {weekday: "long", day: "numeric", month: "long"});

// Entrada da saudação quando o app abre: liga a tela de carregamento à tela inicial sem um corte seco.
// O título lidera (sobe 12), o subtítulo e o botão vêm logo atrás e sobem menos. Os cartões não entram:
// a lista já está lá, porque uma entrada por tela basta.
// Com "Reduzir movimento", nada se desloca: sobra só o fade, que não é movimento.
function useRiseIn(enabled: boolean, distance: number, delay: number) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(enabled ? 0 : 1);

  useEffect(() => {
    if (enabled) {
      const timing = withTiming(1, {duration: durations.enter, easing: easings.easeOut, reduceMotion: ReduceMotion.Never});
      progress.set(withDelay(delay, timing, ReduceMotion.Never));
    }
  }, [enabled, delay, progress]);

  return useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{translateY: reduceMotion ? 0 : (1 - progress.get()) * distance}],
  }));
}

// A entrada toca só uma vez por abertura do app, não toda vez que a aba volta a aparecer.
let hasPlayedEntrance = false;

export default function RecordsScreen() {
  const insets = useSafeAreaInsets();
  // Vem do banco. Fica undefined só no instante em que a consulta está rodando.
  const {data: records, error} = useRecordSummaries();
  // Rascunhos no topo, depois um grupo por dia. Só refaz os grupos quando a lista muda.
  const sections = useMemo(() => groupRecords(records ?? []), [records]);

  // Quanto a lista rolou, e onde terminam o título grande e o botão (medidos com onLayout).
  // São shared values: vivem no UI thread, então o cabeçalho anima junto com o dedo, sem re-render.
  const scrollY = useSharedValue(0);
  const titleEnd = useSharedValue(0);
  const ctaEnd = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  // A luz do topo sobe junto com a saudação, como se estivesse impressa na página.
  const washStyle = useAnimatedStyle(() => ({
    transform: [{translateY: -interpolate(scrollY.get(), [0, WASH_HEIGHT], [0, WASH_HEIGHT], Extrapolation.CLAMP)}],
  }));

  // Borda suave onde a lista encontra a barra do topo, só depois que a lista começou a rolar.
  const edgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [0, 16], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <View style={styles.screen}>
      <Animated.View pointerEvents="none" style={[styles.wash, {height: insets.top + WASH_HEIGHT}, washStyle]} />

      <TopBar scrollY={scrollY} titleEnd={titleEnd} ctaEnd={ctaEnd} topInset={insets.top} />

      <View style={styles.listArea}>
        <AnimatedSectionList
          sections={sections}
          keyExtractor={(record) => record.id}
          renderItem={({item}) => <RecordCard record={item} />}
          renderSectionHeader={({section}) => <SectionHeader section={section} />}
          renderSectionFooter={SectionFooter}
          ItemSeparatorComponent={Separator}
          ListHeaderComponent={
            <Hero
              onTitleLayout={(event) => titleEnd.set(CONTENT_TOP + event.nativeEvent.layout.y + event.nativeEvent.layout.height)}
              onCtaLayout={(event) => ctaEnd.set(CONTENT_TOP + event.nativeEvent.layout.y + event.nativeEvent.layout.height)}
            />
          }
          // Erro, lista vazia de verdade, ou nada enquanto carrega (para o "Nenhum registro ainda" não piscar).
          ListEmptyComponent={error ? <LoadError /> : records ? <EmptyRecords /> : undefined}
          stickySectionHeadersEnabled
          onScroll={onScroll}
          scrollEventThrottle={16}
          contentContainerStyle={styles.content}
        />
        <Animated.View pointerEvents="none" style={[styles.edgeFade, edgeStyle]} />
      </View>
    </View>
  );
}

type TopBarProps = {
  scrollY: SharedValue<number>;
  titleEnd: SharedValue<number>;
  ctaEnd: SharedValue<number>;
  topInset: number;
};

// Barra fixa do topo. Parada, mostra a data. Quando a saudação some sob a barra, a data dá lugar ao título "Registros";
// quando o botão "Novo registro" some, aparece um + compacto. O botão Ajuda nunca sai do lugar.
// Tudo é ligado à rolagem (o dedo controla), e só mexe em opacity e transform.
function TopBar({scrollY, titleEnd, ctaEnd, topInset}: TopBarProps) {
  const reduceMotion = useReducedMotion();
  // Quem está visível agora. Serve para o + não receber toque nem foco do leitor de tela enquanto está invisível.
  const [compact, setCompact] = useState(false);
  const [plusVisible, setPlusVisible] = useState(false);

  // Roda no UI thread a cada quadro, mas só chama o React quando a resposta muda (duas vezes por rolagem).
  useAnimatedReaction(
    () => titleEnd.get() > 0 && scrollY.get() > titleEnd.get() - spacing.sm,
    (visible, previous) => {
      if (visible !== previous) {
        scheduleOnRN(setCompact, visible);
      }
    }
  );
  useAnimatedReaction(
    () => ctaEnd.get() > 0 && scrollY.get() > ctaEnd.get() - spacing.sm,
    (visible, previous) => {
      if (visible !== previous) {
        scheduleOnRN(setPlusVisible, visible);
      }
    }
  );

  const eyebrowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [0, 32], [1, 0], Extrapolation.CLAMP),
  }));

  const titleStyle = useAnimatedStyle(() => {
    const end = titleEnd.get();
    const progress = end === 0 ? 0 : interpolate(scrollY.get(), [end - 24, end + 8], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: progress,
      transform: [{translateY: reduceMotion ? 0 : (1 - progress) * 6}],
    };
  });

  const plusStyle = useAnimatedStyle(() => {
    const end = ctaEnd.get();
    const progress = end === 0 ? 0 : interpolate(scrollY.get(), [end - 24, end + 8], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: progress,
      transform: [{scale: reduceMotion ? 1 : 0.9 + progress * 0.1}],
    };
  });

  const today = todayFormatter.format(new Date());

  return (
    <View style={[styles.bar, {paddingTop: topInset, height: topInset + BAR_HEIGHT}]}>
      <View style={styles.barLeft}>
        <Animated.Text style={[styles.eyebrow, eyebrowStyle]} numberOfLines={1}>
          {today}
        </Animated.Text>
        <Animated.Text
          style={[styles.compactTitle, titleStyle]}
          numberOfLines={1}
          accessibilityElementsHidden={!compact}
          importantForAccessibility={compact ? "auto" : "no-hide-descendants"}
        >
          Registros
        </Animated.Text>
      </View>
      <View style={styles.barActions}>
        <Animated.View
          style={plusStyle}
          pointerEvents={plusVisible ? "auto" : "none"}
          accessibilityElementsHidden={!plusVisible}
          importantForAccessibility={plusVisible ? "auto" : "no-hide-descendants"}
        >
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Novo registro"
            hitSlop={6}
            onPress={() => router.push("/record/new")}
            style={styles.plus}
          >
            <Ionicons name="add" size={22} color={colors.onPrimary} />
          </PressableScale>
        </Animated.View>
        <HelpButton />
      </View>
    </View>
  );
}

type HeroProps = {
  onTitleLayout: (event: LayoutChangeEvent) => void;
  onCtaLayout: (event: LayoutChangeEvent) => void;
};

// Saudação pelo horário + a pergunta, e o botão principal.
function Hero({onTitleLayout, onCtaLayout}: HeroProps) {
  // Decide uma vez, no primeiro render, se esta montagem toca a entrada.
  const [animate] = useState(() => !hasPlayedEntrance);
  useEffect(() => {
    hasPlayedEntrance = true;
  }, []);
  const titleStyle = useRiseIn(animate, 12, enterDelays.title);
  const subtitleStyle = useRiseIn(animate, 8, enterDelays.subtitle);
  const ctaStyle = useRiseIn(animate, 6, enterDelays.cta);

  return (
    <View style={styles.hero}>
      <Animated.Text style={[styles.greeting, titleStyle]} accessibilityRole="header" onLayout={onTitleLayout}>
        <Text style={styles.greetingAccent}>{greetingFor(new Date())}</Text>
        {"\n"}Como você está hoje?
      </Animated.Text>
      <Animated.Text style={[styles.subtitle, subtitleStyle]}>Registrar um pensamento ajuda a olhar para ele com mais calma.</Animated.Text>
      <Animated.View style={[styles.cta, ctaStyle]} onLayout={onCtaLayout}>
        <PrimaryButton title="Novo registro" icon="add" onPress={() => router.push("/record/new")} />
      </Animated.View>
    </View>
  );
}

// "Bom dia." até 11h59, "Boa tarde." até 17h59, "Boa noite." no resto.
function greetingFor(date: Date) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) {
    return "Bom dia.";
  }
  if (hour >= 12 && hour < 18) {
    return "Boa tarde.";
  }
  return "Boa noite.";
}

// Título da seção em serifa ("Hoje", "Continuar de onde parou") e a contagem à direita.
// Fica preso no topo enquanto a seção passa; a faixa de baixo esfuma os cartões que passam por trás dele.
function SectionHeader({section}: {section: RecordSection}) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle} accessibilityRole="header">
        {section.title}
      </Text>
      <Text style={styles.sectionCount}>{section.count}</Text>
      <View pointerEvents="none" style={styles.sectionFade} />
    </View>
  );
}

// Espaço depois de cada seção. Fica aqui, e não no topo do título, para o título preso no topo ficar compacto.
function SectionFooter() {
  return <View style={styles.sectionFooter} />;
}

function Separator() {
  return <View style={styles.separator} />;
}

function LoadError() {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>Não foi possível carregar seus registros</Text>
      <Text style={styles.emptyText}>Feche e abra o app de novo. Seus registros continuam guardados no aparelho.</Text>
    </View>
  );
}

const FADE = "rgba(246, 246, 250, 0)"; // a cor do fundo, transparente, para os degradês

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  wash: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundImage: `linear-gradient(180deg, rgba(156, 149, 245, 0.22) 0%, rgba(156, 149, 245, 0.07) 50%, ${FADE} 100%)`,
  },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  barLeft: {
    flex: 1,
    justifyContent: "center",
  },
  eyebrow: {
    ...typography.eyebrow,
    color: colors.textMuted,
  },
  compactTitle: {
    ...typography.title,
    position: "absolute",
    left: 0,
    right: 0,
    color: colors.text,
  },
  barActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  plus: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    backgroundColor: colors.primaryDark,
    boxShadow: elevation.primary,
  },
  listArea: {
    flex: 1,
  },
  edgeFade: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: spacing.md,
    backgroundImage: `linear-gradient(180deg, ${colors.background} 0%, ${FADE} 100%)`,
  },
  content: {
    paddingTop: CONTENT_TOP,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  // O espaço de baixo também guarda a sombra do botão, que o fundo do primeiro título cobriria.
  hero: {
    gap: spacing.sm + 2,
    paddingBottom: spacing.lg,
  },
  greeting: {
    ...typography.display,
    color: colors.text,
  },
  greetingAccent: {
    color: colors.primaryDark,
  },
  subtitle: {
    ...typography.callout,
    color: colors.textMuted,
  },
  cta: {
    marginTop: spacing.sm + 2,
  },
  // A margem negativa estica o fundo até as bordas da tela: preso no topo, ele cobre os cartões por inteiro.
  sectionHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginHorizontal: -spacing.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm + spacing.xs,
    backgroundColor: colors.background,
  },
  sectionTitle: {
    ...typography.title,
    flexShrink: 1,
    color: colors.text,
  },
  sectionCount: {
    ...typography.caption,
    color: colors.textMuted,
  },
  sectionFade: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    height: spacing.sm + spacing.xs,
    backgroundImage: `linear-gradient(180deg, ${colors.background} 0%, ${FADE} 100%)`,
  },
  sectionFooter: {
    height: spacing.lg,
  },
  separator: {
    height: spacing.sm + spacing.xs,
  },
  empty: {
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "600",
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
  },
});
