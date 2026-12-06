import Ionicons from "@expo/vector-icons/Ionicons";
import {Tabs} from "expo-router/js-tabs";
import type {ComponentProps} from "react";
import {StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {HelpButton} from "../../components/HelpButton";
import {colors} from "../../theme/colors";
import {elevation} from "../../theme/elevation";
import {radius, spacing} from "../../theme/spacing";

type IconName = ComponentProps<typeof Ionicons>["name"];

type TabIconProps = {
  focused: boolean;
  active: IconName;
  inactive: IconName;
};

// Ícone da aba no jeito do Android moderno (Material 3): a aba ativa ganha uma pílula clara atrás e o ícone preenchido.
// Trocar de aba não tem animação de propósito: é feito dezenas de vezes por dia e abas são vizinhas, não telas "mais fundas".
function TabIcon({focused, active, inactive}: TabIconProps) {
  return (
    <View style={[styles.pill, focused && styles.pillActive]}>
      <Ionicons name={focused ? active : inactive} size={22} color={focused ? colors.primaryDark : colors.textMuted} />
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerRight: () => <HelpButton />,
        headerRightContainerStyle: {paddingRight: spacing.md},
        headerStyle: {backgroundColor: colors.background},
        headerTintColor: colors.text,
        headerShadowVisible: false,
        sceneStyle: {backgroundColor: colors.background},
        tabBarStyle: {
          height: 68 + insets.bottom,
          paddingTop: spacing.sm,
          borderTopWidth: 0,
          backgroundColor: colors.surface,
          boxShadow: elevation.tabBar,
        },
        tabBarIconStyle: {width: 56, height: 32},
        tabBarLabelStyle: {marginTop: spacing.xs, fontSize: 12, fontWeight: "600"},
        tabBarActiveTintColor: colors.primaryDark,
        tabBarInactiveTintColor: colors.textMuted,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Registros",
          // A tela inicial desenha o próprio cabeçalho (saudação que encolhe ao rolar).
          headerShown: false,
          tabBarIcon: ({focused}) => <TabIcon focused={focused} active="journal" inactive="journal-outline" />,
        }}
      />
      <Tabs.Screen
        name="insights"
        options={{
          title: "Insights",
          tabBarIcon: ({focused}) => <TabIcon focused={focused} active="stats-chart" inactive="stats-chart-outline" />,
        }}
      />
      <Tabs.Screen
        name="learn"
        options={{
          title: "Aprender",
          tabBarIcon: ({focused}) => <TabIcon focused={focused} active="book" inactive="book-outline" />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Ajustes",
          tabBarIcon: ({focused}) => <TabIcon focused={focused} active="settings" inactive="settings-outline" />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  pill: {
    width: 56,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
  },
  pillActive: {
    backgroundColor: colors.primarySoft,
  },
});
