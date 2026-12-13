import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "../../hooks/useTheme";
import i18n from "../../locales/i18n";

export default function ScreenHeader({ title, onBack, onClose, numberOfLines = 2 }) {
  const { theme } = useTheme();
  const button = (
    <Pressable
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      onPress={onBack || onClose}
      accessibilityRole="button"
      accessibilityLabel={i18n.t(onBack ? "back" : "close")}
    >
      <Feather name={onBack ? "chevron-left" : "x"} size={23} color={theme.text} />
    </Pressable>
  );
  return (
    <View style={[styles.header, { borderBottomColor: theme.border }]}>
      {onBack ? button : <View style={styles.button} />}
      <Text
        accessibilityRole="header"
        numberOfLines={numberOfLines}
        style={[styles.title, { color: theme.text }]}
      >
        {title}
      </Text>
      {onBack ? <View style={styles.button} /> : button}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  button: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    flex: 1,
    paddingVertical: 6,
    textAlign: "center",
    fontSize: 17,
    fontFamily: "NotoSansKR",
  },
  pressed: { opacity: 0.65 },
});
