import React, { useState } from "react";
import {
  Text,
  StyleSheet,
  Pressable,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../../hooks/useTheme";
import { useLanguage } from "../../hooks/useLanguage";
import ScreenHeader from "../ui/ScreenHeader";
import i18n from "../../locales/i18n";
import { Feather } from "@expo/vector-icons";

const LanguageScreen = ({ onClose }) => {
  const { theme } = useTheme();
  const { locale, languages, changeLanguage } = useLanguage();
  const currentLanguage = locale.substring(0, 2);
  const [failed, setFailed] = useState(false);

  const handleSelectLanguage = async (code) => {
    try {
      setFailed(false);
      await changeLanguage(code);
    } catch (error) {
      console.error("Failed to save language:", error);
      setFailed(true);
    }
  };

  const renderItem = ({ item }) => (
    <Pressable
      style={({ pressed }) => [
        styles.itemContainer,
        {
          backgroundColor: pressed ? theme.textInputBG : theme.backgroundSecondary,
          borderColor: theme.border,
        },
      ]}
      onPress={() => handleSelectLanguage(item.code)}
      accessibilityRole="button"
      accessibilityState={{ selected: currentLanguage === item.code }}
      accessibilityLabel={item.name}
    >
      <Text style={[styles.itemText, { color: theme.text }]}>{item.name}</Text>
      {currentLanguage === item.code && (
        <Feather name="check" size={20} color={theme.primary} />
      )}
    </Pressable>
  );

  return (
    <SafeAreaView
      edges={["top", "bottom", "left", "right"]}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <ScreenHeader title={i18n.t("language")} onBack={onClose} />
      {failed && (
        <Text accessibilityRole="alert" style={[styles.error, { color: theme.danger }]}>
          {i18n.t("storageError")}
        </Text>
      )}
      <FlatList
        contentContainerStyle={styles.content}
        data={languages}
        renderItem={renderItem}
        keyExtractor={(item) => item.code}
        contentInsetAdjustmentBehavior="automatic"
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: { padding: 16, gap: 8 },
  error: { padding: 16, fontFamily: "NotoSansKR" },
  itemContainer: {
    minHeight: 52,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 14,
  },
  itemText: {
    flex: 1,
    fontFamily: "NotoSansKR-Regular",
    fontSize: 15,
  },
});

export default LanguageScreen;
