import React, { useEffect, useReducer, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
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
import FolderBar from "../memo/FolderBar";
import FolderNameForm from "./FolderNameForm";
import { useTheme } from "../../hooks/useTheme";
import FormActions from "../ui/FormActions";
import i18n from "../../locales/i18n";

const {
  DEFAULT_MEMO_COLOR,
  MEMO_MAX_LENGTH,
} = require("../../utill/memoModel");
const {
  createMemoColorPaletteState,
  memoColorPaletteReducer,
} = require("../../utill/memoEditorModel");

export default function MemoInputModal({
  visible,
  memo,
  folders,
  onAddFolder,
  initialFolderId,
  onClose,
  onSave,
}) {
  const { theme } = useTheme();
  const input = useRef(null);
  const [addingFolder, setAddingFolder] = useState(false);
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
    setAddingFolder(false);
    setText(memo?.text || "");
    dispatchColorPalette({
      type: "reset",
      color: memo?.color || DEFAULT_MEMO_COLOR,
    });
    setFolderId(memo?.folderId ?? initialFolderId ?? null);
    setWarning(false);
  }, [visible, memo, initialFolderId]);

  const finishAddingFolder = (name) => {
    if (name) {
      const folder = onAddFolder(name);
      if (!folder) return;
      setFolderId(folder.id);
    }
    setAddingFolder(false);
    input.current?.focus();
  };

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
        addingFolder ? () => finishAddingFolder()
          : colorPalette.visible ? () => dispatchColorPalette({ type: "close" }) : onClose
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

            {addingFolder ? (
              <View style={styles.newFolder}>
                <FolderNameForm
                  folders={folders}
                  onSubmit={finishAddingFolder}
                  onCancel={() => finishAddingFolder()}
                />
              </View>
            ) : (
              <View style={styles.folderToolbar}>
                <FolderBar
                  editor
                  folders={folders}
                  selectedFolderId={folderId}
                  onSelectFolder={(id) => {
                    setFolderId(id);
                    dispatchColorPalette({ type: "close" });
                  }}
                  onManageFolders={() => {
                    dispatchColorPalette({ type: "close" });
                    setAddingFolder(true);
                  }}
                />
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
            )}

            <View style={styles.editor}>
              <TextInput
                ref={input}
                {...theme.inputColors}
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

            {!addingFolder && <FormActions onCancel={onClose} onSave={save} />}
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
  newFolder: { paddingTop: 6, paddingBottom: 10 },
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
