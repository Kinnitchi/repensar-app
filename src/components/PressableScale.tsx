import {useState, type ReactNode} from "react";
import {Pressable, type PressableProps, type StyleProp, type ViewStyle} from "react-native";
import Animated, {css, useReducedMotion} from "react-native-reanimated";
import {curves, durations, pressScale} from "../theme/motion";

type PressableScaleProps = Omit<PressableProps, "style" | "children"> & {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

// Base de tudo que é tocável no app: encolhe 3% enquanto o dedo está em cima.
// O retorno aparece no toque (onPressIn), não quando o dedo sai: é isso que dá a sensação de resposta imediata.
// É uma transição CSS do Reanimated: só dois estados (solto e apertado), sem worklet, e roda fora da thread do JS.
// Com "Reduzir movimento" ligado, a escala sai e fica só uma leve mudança de opacidade.
export function PressableScale({style, children, onPressIn, onPressOut, ...rest}: PressableScaleProps) {
  const [pressed, setPressed] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <Pressable
      // Um dedo que escorrega alguns pontos durante o toque não cancela o toque.
      pressRetentionOffset={16}
      {...rest}
      onPressIn={(event) => {
        setPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        onPressOut?.(event);
      }}
    >
      <Animated.View style={[styles.base, style, pressed && (reduceMotion ? styles.pressedReduced : styles.pressed)]}>{children}</Animated.View>
    </Pressable>
  );
}

// css.create é o StyleSheet.create do Reanimated: aceita as propriedades de transição (transitionProperty etc.).
const styles = css.create({
  base: {
    transform: [{scale: 1}],
    transitionProperty: ["transform", "opacity"],
    transitionDuration: durations.press,
    transitionTimingFunction: curves.easeOut,
  },
  pressed: {
    transform: [{scale: pressScale}],
  },
  pressedReduced: {
    opacity: 0.8,
  },
});
