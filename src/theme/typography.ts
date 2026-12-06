import type {TextStyle} from "react-native";

// Nome da fonte serifada. É o mesmo nome que o useFonts registra no _layout.
// Fonte própria não leva fontWeight: o peso já vem no arquivo (600 = SemiBold).
// No Android, somar fontWeight a uma fonte própria pode fazer o sistema trocar ela pela padrão.
export const fonts = {
  display: "Fraunces_600SemiBold",
} as const;

// Escala de texto do app. Cada token diz tamanho, altura da linha e espaçamento entre letras.
// letterSpacing no React Native é em pontos: títulos grandes ficam um pouco mais juntos (negativo),
// e texto pequeno em caixa alta fica um pouco mais solto (positivo).
// A cor fica de fora de propósito: quem usa o token escolhe a cor.
export const typography = {
  display: {fontFamily: fonts.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.6}, // saudação da tela inicial
  title: {fontFamily: fonts.display, fontSize: 20, lineHeight: 24, letterSpacing: -0.3}, // títulos de seção: Hoje, Ontem
  body: {fontSize: 16, lineHeight: 22}, // texto principal dos cartões
  callout: {fontSize: 15, lineHeight: 22}, // subtítulos e textos de apoio
  button: {fontSize: 16, lineHeight: 20, fontWeight: "600"}, // texto dos botões
  label: {fontSize: 13, lineHeight: 18, fontWeight: "600"}, // nome da emoção, selo de rascunho
  caption: {fontSize: 13, lineHeight: 18, fontWeight: "500"}, // hora, contagem de registros
  eyebrow: {fontSize: 11.5, lineHeight: 16, fontWeight: "600", letterSpacing: 1, textTransform: "uppercase"}, // data acima da saudação
} satisfies Record<string, TextStyle>;

// Números com largura fixa: em "14:37" ou "70 → 30", cada dígito ocupa o mesmo espaço,
// então os números ficam alinhados e não "dançam" quando mudam.
export const tabularNums = {fontVariant: ["tabular-nums"]} satisfies TextStyle;
