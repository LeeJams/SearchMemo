import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "../../hooks/useTheme";
import i18n from "../../locales/i18n";

export default function FormActions({ onCancel, onSave, saving = false }) {
  const { theme } = useTheme();
  return (
    <View style={styles.footer}>
      <Pressable
        style={({ pressed }) => [
          styles.actionButton,
          styles.cancelButton,
          { backgroundColor: theme.cancelButtonBG, borderColor: theme.border },
          pressed && styles.pressed,
        ]}
        onPress={onCancel}
        disabled={saving}
        accessibilityRole="button"
        accessibilityLabel={i18n.t("cancel")}
      >
        <Text style={[styles.actionText, { color: theme.cancelButtonText }]}>
          {i18n.t("cancel")}
        </Text>
      </Pressable>
      <Pressable
        style={({ pressed }) => [
          styles.actionButton,
          styles.saveButton,
          { backgroundColor: theme.addButton },
          pressed && styles.pressed,
        ]}
        onPress={onSave}
        disabled={saving}
        accessibilityState={{ busy: saving, disabled: saving }}
        accessibilityRole="button"
        accessibilityLabel={i18n.t("save")}
      >
        {saving ? (
          <ActivityIndicator size="small" color={theme.addButtonText} />
        ) : (
          <Feather name="check" size={20} color={theme.addButtonText} />
        )}
        <Text style={[styles.actionText, { color: theme.addButtonText }]}>
          {i18n.t("save")}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
  },
  actionButton: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 16,
    gap: 6,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
  },
  saveButton: {
    flex: 1.8,
  },
  actionText: {
    flexShrink: 1,
    textAlign: "center",
    fontSize: 16,
    fontFamily: "NotoSansKR",
  },
  pressed: { opacity: 0.72 },
});
