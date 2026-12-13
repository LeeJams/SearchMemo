import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "../../hooks/useTheme";
import i18n from "../../locales/i18n";

const { isFolderNameAvailable } = require("../../utill/folderModel");

export default function FolderNameForm({ folders, editing, onSubmit, onCancel }) {
  const { theme } = useTheme();
  const [name, setName] = useState(editing?.name ?? "");
  const [error, setError] = useState("");
  const placeholder = i18n.t("folderName");

  const submit = () => {
    const value = name.trim();
    if (!value || !isFolderNameAvailable(folders, value, editing?.id)) {
      setError(i18n.t(value ? "folderNameDuplicate" : "folderNameRequired"));
      return;
    }
    setError("");
    setName("");
    onSubmit(value);
  };

  return (
    <View style={styles.container}>
      <View style={styles.form}>
        <View
          style={[
            styles.field,
            {
              backgroundColor: theme.textInputBG,
              borderColor: error ? theme.danger : theme.border,
            },
          ]}
        >
          {/* iOS can shift the native placeholder baseline when the keyboard opens. */}
          {Platform.OS === "ios" && !name && (
            <Text
              accessible={false}
              pointerEvents="none"
              numberOfLines={1}
              style={[
                styles.fieldText,
                {
                  position: "absolute",
                  left: 14,
                  right: onCancel ? 44 : 14,
                  color: theme.textSecondary,
                },
              ]}
            >
              {placeholder}
            </Text>
          )}
          <TextInput
            {...theme.inputColors}
            autoFocus={Boolean(onCancel)}
            value={name}
            onChangeText={(value) => {
              setName(value);
              setError("");
            }}
            placeholder={Platform.OS === "ios" ? undefined : placeholder}
            placeholderTextColor={theme.textSecondary}
            maxLength={60}
            returnKeyType="done"
            onSubmitEditing={submit}
            style={[styles.input, styles.fieldText, { color: theme.text }]}
            accessibilityLabel={placeholder}
          />
          {onCancel && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t("cancel")}
              onPress={onCancel}
              style={styles.cancel}
            >
              <Feather name="x" size={19} color={theme.icon} />
            </Pressable>
          )}
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.submit,
            { backgroundColor: theme.primary, opacity: pressed ? 0.72 : 1 },
          ]}
          onPress={submit}
          accessibilityRole="button"
          accessibilityLabel={i18n.t(editing ? "rename" : "newFolder")}
        >
          <Text style={[styles.submitText, { color: theme.primaryText }]}>
            {i18n.t(editing ? "rename" : "add")}
          </Text>
        </Pressable>
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={[styles.error, { color: theme.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16 },
  form: { flexDirection: "row", gap: 8 },
  field: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 46,
    paddingVertical: 0,
    paddingHorizontal: 14,
    textAlignVertical: "center",
    includeFontPadding: false,
  },
  fieldText: {
    fontSize: 15,
    fontFamily: "NotoSansKR-Regular",
  },
  cancel: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  submit: {
    minWidth: 72,
    maxWidth: "45%",
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  submitText: { textAlign: "center", fontSize: 14, fontFamily: "NotoSansKR" },
  error: { paddingTop: 6, fontSize: 13, fontFamily: "NotoSansKR-Regular" },
});
