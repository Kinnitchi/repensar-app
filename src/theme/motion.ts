import {cubicBezier, Easing} from "react-native-reanimated";

// Movimento do app. Valores das skills de Emil Kowalski (animate-expo):
// - nunca "ease-in" em interface: ele começa devagar, justo quando a pessoa está olhando;
// - "ease-out" forte para entrar, sair e responder ao toque;
// - interface fica abaixo de 300ms.

// A mesma curva em dois formatos, porque o Reanimated tem duas formas de animar:
// - transição CSS (transitionTimingFunction no estilo) usa cubicBezier();
// - withTiming e as animações de entrada (entering, layout) usam Easing.bezier().
export const curves = {
  easeOut: cubicBezier(0.23, 1, 0.32, 1),
};

export const easings = {
  easeOut: Easing.bezier(0.23, 1, 0.32, 1),
};

export const durations = {
  press: 120, // retorno do toque em botões e cartões
  enter: 220, // entrada da saudação ao abrir o app e do estado vazio
} as const;

// Atrasos da entrada da saudação. Escalonados e não uniformes: o título vai primeiro e anda mais,
// o resto vem logo atrás e anda menos. Termina em 300ms (80 + 220), então não segura ninguém.
export const enterDelays = {
  title: 0,
  subtitle: 50,
  cta: 80,
} as const;

// Quanto um botão ou cartão encolhe enquanto o dedo está nele. Sutil de propósito: entre 0.95 e 0.98.
export const pressScale = 0.97;
