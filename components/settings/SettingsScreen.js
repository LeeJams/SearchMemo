import React from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import ScreenHeader from "../ui/ScreenHeader";
import i18n from "../../locales/i18n";
import { useTheme } from "../../hooks/useTheme";
import { useLanguage } from "../../hooks/useLanguage";
import SearchOptionsScreen from "./SearchOptionsScreen";
import LanguageScreen from "./LanguageScreen";
import DataBackupScreen from "./DataBackupScreen";

export default function SettingsScreen({
  page, onNavigate, onClose, memos, folders, onImportData,
}) {
  const { theme, themePreference, setTheme } = useTheme();
  useLanguage();
  const goBack = () => onNavigate(null);

  if (page === "search") return <SearchOptionsScreen onClose={goBack} />;
  if (page === "language") return <LanguageScreen onClose={goBack} />;
  if (page === "backup") {
    return (
      <DataBackupScreen
        memos={memos}
        prompts={[]}
        folders={folders}
        onImportData={onImportData}
        onClose={goBack}
      />
    );
  }

  const themeOptions = [
    { key: "system", label: i18n.t("systemTheme") },
    { key: "light", label: i18n.t("lightTheme") },
    { key: "dark", label: i18n.t("darkTheme") },
  ];
  const pages = [
    { key: "search", label: i18n.t("searchOptionsTitle"), icon: "search" },
    { key: "backup", label: i18n.t("dataBackup"), icon: "database" },
    { key: "language", label: i18n.t("language"), icon: "globe" },
  ];
  const card = {
    backgroundColor: theme.backgroundSecondary,
    borderColor: theme.border,
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      <ScreenHeader title={i18n.t("settings")} onClose={onClose} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.group, styles.themeBlock, card]}>
          <Text style={[styles.label, { color: theme.text }]}>{i18n.t("themeMode")}</Text>
          <View style={styles.segmentedControl}>
            {themeOptions.map((option) => {
              const selected = themePreference === option.key;
              return (
                <Pressable
                  key={option.key}
                  onPress={() => setTheme(option.key)}
                  style={({ pressed }) => [
                    styles.themeOption,
                    { backgroundColor: selected ? theme.primary : theme.textInputBG },
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={option.label}
                >
                  <Text
                    style={[
                      styles.themeOptionText,
                      { color: selected ? theme.primaryText : theme.text },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <View style={[styles.group, card]}>
          {pages.map(({ key, label, icon }, index) => (
            <Pressable
              key={key}
              style={({ pressed }) => [
                styles.item,
                index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: theme.border },
                pressed && { backgroundColor: theme.textInputBG },
              ]}
              onPress={() => onNavigate(key)}
              accessibilityRole="button"
              accessibilityLabel={label}
            >
              <Feather name={icon} size={19} color={theme.primary} />
              <Text style={[styles.label, styles.itemText, { color: theme.text }]}>{label}</Text>
              <Feather name="chevron-right" size={19} color={theme.textSecondary} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: 16, gap: 14 },
  group: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  item: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  itemText: { flex: 1 },
  label: { fontSize: 15, fontFamily: "NotoSansKR" },
  themeBlock: { padding: 14, gap: 12 },
  segmentedControl: { flexDirection: "row", gap: 6 },
  themeOption: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
    paddingVertical: 6,
    minHeight: 44,
    borderRadius: 11,
  },
  themeOptionText: {
    fontSize: 13,
    fontFamily: "NotoSansKR",
    textAlign: "center",
  },
  pressed: { opacity: 0.7 },
});
