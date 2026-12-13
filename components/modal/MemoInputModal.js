import React, { useEffect, useMemo, useReducer, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import {
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";
import { colorOptions } from "../../utill/option";
import { useLanguage } from "../../hooks/useLanguage";
import { useTheme } from "../../hooks/useTheme";
import FormActions from "../ui/FormActions";
import i18n from "../../locales/i18n";

const {
  DEFAULT_MEMO_COLOR,
  MEMO_MAX_LENGTH,
  PROMPTS_FOLDER_ID,
} = require("../../utill/memoModel");
const {
  createMemoColorPaletteState,
  memoColorPaletteReducer,
} = require("../../utill/memoEditorModel");

export default function MemoInputModal({
  visible,
  memo,
  folders,
  includePromptsFolder,
  initialFolderId,
  onClose,
  onSave,
}) {
  const { theme } = useTheme();
  const { locale } = useLanguage();
  const [text, setText] = useState("");
  const [colorPalette, dispatchColorPalette] = useReducer(
    memoColorPaletteReducer,
    createMemoColorPaletteState(DEFAULT_MEMO_COLOR)
  );
  const [folderId, setFolderId] = useState(null);
  const [warning, setWarning] = useState(false);
  const color = colorPalette.selectedColor;

  useEffect(() => {
    if (!visible) return;
    setText(memo?.text || "");
    dispatchColorPalette({
      type: "reset",
      color: memo?.color || DEFAULT_MEMO_COLOR,
    });
    setFolderId(memo?.folderId ?? initialFolderId ?? null);
    setWarning(false);
  }, [visible, memo, initialFolderId]);

  const folderOptions = useMemo(() => {
    const options = [{ id: null, label: i18n.t("memos") }];
    if (includePromptsFolder || folderId === PROMPTS_FOLDER_ID) {
      options.push({ id: PROMPTS_FOLDER_ID, label: i18n.t("prompts") });
    }
    return [
      ...options,
      ...folders.map((folder) => ({ id: folder.id, label: folder.name })),
    ];
  }, [folders, folderId, includePromptsFolder, locale]);

  const save = () => {
    if (!text.trim()) {
      setWarning(true);
      return;
    }
    onSave({
      ...(memo || {}),
      text,
      color,
      folderId,
    });
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={
        colorPalette.visible ? () => dispatchColorPalette({ type: "close" }) : onClose
      }
    >
      <SafeAreaProvider>
        <SafeAreaView
          edges={["top", "bottom", "left", "right"]}
          style={[styles.container, { backgroundColor: theme.background }]}
        >
          <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <View style={styles.header}>
              <Text
                accessibilityRole="header"
                style={[styles.headerTitle, { color: theme.text }]}
                numberOfLines={1}
              >
                {i18n.t(memo ? "modify" : "writeMemo")}
              </Text>
              <Text
                accessibilityLiveRegion={warning ? "polite" : "none"}
                style={[
                  styles.counter,
                  { color: warning ? theme.danger : theme.textSecondary },
                ]}
              >
                {warning
                  ? i18n.t("warning")
                  : `${text.length.toLocaleString()} / ${MEMO_MAX_LENGTH.toLocaleString()}`}
              </Text>
            </View>

            <View style={styles.folderToolbar}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.folderOptions}
                style={styles.optionsScroll}
              >
                {folderOptions.map((option) => {
                  const selected = folderId === option.id;
                  return (
                    <Pressable
                      key={option.id || "unfiled"}
                      style={[
                        styles.folderChip,
                        {
                          backgroundColor: selected
                            ? theme.primary
                            : theme.backgroundSecondary,
                          borderColor: selected
                            ? theme.primary
                            : theme.border,
                        },
                      ]}
                      onPress={() => {
                        setFolderId(option.id);
                        dispatchColorPalette({ type: "close" });
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={option.label}
                    >
                      <Feather
                        name="folder"
                        size={15}
                        color={selected ? theme.primaryText : theme.icon}
                      />
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.folderText,
                          {
                            color: selected
                              ? theme.primaryText
                              : theme.text,
                          },
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <Pressable
                style={({ pressed }) => [
                  styles.paletteButton,
                  {
                    backgroundColor: theme.textInputBG,
                    borderColor: colorPalette.visible
                      ? theme.primary
                      : theme.border,
                  },
                  pressed && styles.pressed,
                ]}
                onPress={() =>
                  dispatchColorPalette({ type: "toggle" })
                }
                accessibilityRole="button"
                accessibilityState={{ expanded: colorPalette.visible }}
                accessibilityLabel={i18n.t("memoColor")}
              >
                <View
                  style={[
                    styles.currentColor,
                    {
                      backgroundColor: color,
                      borderColor: theme.border,
                    },
                  ]}
                />
                <Feather
                  name={colorPalette.visible ? "chevron-up" : "chevron-down"}
                  size={15}
                  color={theme.icon}
                />
              </Pressable>
            </View>

            <View style={styles.editor}>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: theme.backgroundSecondary,
                    color: theme.text,
                    borderColor: warning ? theme.danger : theme.border,
                  },
                ]}
                placeholder={i18n.t("memoPlaceholder")}
                placeholderTextColor={theme.textSecondary}
                onChangeText={(value) => {
                  setText(value);
                  if (value.trim()) setWarning(false);
                }}
                value={text}
                autoCapitalize="sentences"
                autoCorrect
                autoFocus
                multiline
                scrollEnabled
                maxLength={MEMO_MAX_LENGTH}
                textAlignVertical="top"
                accessibilityLabel={i18n.t("memoPlaceholder")}
              />
              {colorPalette.visible && (
                <View style={StyleSheet.absoluteFill}>
                  <Pressable
                    accessible={false}
                    style={StyleSheet.absoluteFill}
                    onPress={() => dispatchColorPalette({ type: "close" })}
                  />
                  <View
                    style={[
                      styles.palettePopover,
                      {
                        backgroundColor: theme.backgroundSecondary,
                        borderColor: theme.border,
                      },
                    ]}
                  >
                    <View style={styles.paletteHeader}>
                      <Text style={[styles.paletteTitle, { color: theme.text }]}>
                        {i18n.t("memoColor")}
                      </Text>
                      <Pressable
                        style={styles.paletteCloseButton}
                        onPress={() => dispatchColorPalette({ type: "close" })}
                        accessibilityRole="button"
                        accessibilityLabel={i18n.t("close")}
                      >
                        <Feather name="x" size={18} color={theme.textSecondary} />
                      </Pressable>
                    </View>
                    <View style={styles.paletteColors}>
                      {colorOptions.map((optionColor, index) => {
                        const selected = color === optionColor;
                        return (
                          <Pressable
                            key={optionColor}
                            style={styles.colorButton}
                            onPress={() =>
                              dispatchColorPalette({ type: "select", color: optionColor })
                            }
                            accessibilityRole="button"
                            accessibilityState={{ selected }}
                            accessibilityLabel={`${i18n.t("memoColor")} ${index + 1}`}
                          >
                            <View
                              style={[
                                styles.swatch,
                                {
                                  backgroundColor: optionColor,
                                  borderColor: selected ? theme.primary : theme.border,
                                  borderWidth: selected ? 2 : 1,
                                },
                              ]}
                            >
                              {selected && (
                                <Feather name="check" size={17} color="#14171A" />
                              )}
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                </View>
              )}
            </View>

            <FormActions onCancel={onClose} onSave={save} />
          </KeyboardAvoidingView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    minHeight: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingTop: 4,
    paddingHorizontal: 18,
  },
  headerTitle: {
    flexShrink: 1,
    fontSize: 18,
    fontFamily: "NotoSansKR",
  },
  editor: {
    flex: 1,
    minHeight: 0,
    paddingHorizontal: 16,
  },
  textInput: {
    flex: 1,
    minHeight: 0,
    padding: 17,
    borderWidth: 1,
    borderRadius: 12,
    fontSize: 17,
    lineHeight: 27,
    fontFamily: "NotoSansKR-Regular",
  },
  counter: {
    maxWidth: "65%",
    textAlign: "right",
    fontSize: 12,
    fontVariant: ["tabular-nums"],
    fontFamily: "NotoSansKR-Regular",
  },
  folderToolbar: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingBottom: 4,
  },
  optionsScroll: {
    flex: 1,
  },
  folderOptions: {
    alignItems: "center",
    gap: 8,
    paddingLeft: 16,
    paddingVertical: 8,
  },
  folderChip: {
    minHeight: 44,
    maxWidth: 160,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderRadius: 22,
  },
  folderText: {
    flexShrink: 1,
    fontSize: 13,
    fontFamily: "NotoSansKR",
  },
  paletteButton: {
    width: 52,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    marginRight: 16,
    borderWidth: 1,
    borderRadius: 12,
  },
  currentColor: {
    width: 22,
    height: 22,
    borderWidth: 1,
    borderRadius: 11,
  },
  palettePopover: {
    alignSelf: "flex-end",
    width: 286,
    marginRight: 16,
    paddingHorizontal: 10,
    paddingBottom: 8,
    borderWidth: 1,
    borderRadius: 16,
    boxShadow: "0 6px 20px rgba(0, 0, 0, 0.16)",
  },
  paletteHeader: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
  },
  paletteTitle: {
    flex: 1,
    fontSize: 13,
    fontFamily: "NotoSansKR",
  },
  paletteCloseButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    marginRight: -10,
  },
  paletteColors: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  colorButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  swatch: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
  },
  pressed: {
    opacity: 0.72,
  },
});
