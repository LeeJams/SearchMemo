import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../../hooks/useTheme";
import ScreenHeader from "../ui/ScreenHeader";
import FolderNameForm from "./FolderNameForm";
import i18n from "../../locales/i18n";

const { folderDeletionTarget } = require("../../utill/folderModel");

function RowAction({ icon, color, label, disabled = false, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.rowButton,
        { opacity: disabled ? 0.25 : pressed ? 0.6 : 1 },
      ]}
    >
      <Feather name={icon} size={19} color={color} />
    </Pressable>
  );
}

export default function FolderManagerModal({
  visible,
  folders,
  memos,
  onAdd,
  onRename,
  onDelete,
  onReorder,
  onClose,
}) {
  const { theme } = useTheme();
  const list = useRef(null);
  const [editing, setEditing] = useState(null);
  const [reordering, setReordering] = useState(false);
  const [showMinimum, setShowMinimum] = useState(false);

  useEffect(() => {
    if (!visible) {
      setEditing(null);
      setReordering(false);
      setShowMinimum(false);
    }
  }, [visible]);

  const counts = useMemo(() => {
    const result = new Map();
    for (const { folderId } of memos) {
      result.set(folderId, (result.get(folderId) || 0) + 1);
    }
    return result;
  }, [memos]);

  const submit = (name) => {
    if (editing) {
      onRename(editing.id, name);
      setEditing(null);
    } else {
      onAdd(name);
      requestAnimationFrame(() => list.current?.scrollToEnd());
    }
    setShowMinimum(false);
    Keyboard.dismiss();
  };

  const confirmDelete = (folder) => {
    Keyboard.dismiss();
    const target = folderDeletionTarget(folders, folder.id);
    if (!target) {
      setShowMinimum(true);
      return;
    }
    const title = i18n.t("deleteFolderTitle");
    const message = i18n.t("deleteFolderMessage", { folder: target.name });
    const remove = () => {
      if (editing?.id === folder.id) setEditing(null);
      onDelete(folder.id);
    };
    if (Platform.OS === "web") {
      if (window.confirm([title, message].join("\n\n"))) remove();
      return;
    }
    Alert.alert(title, message, [
      { text: i18n.t("cancel"), style: "cancel" },
      { text: i18n.t("delete"), style: "destructive", onPress: remove },
    ]);
  };

  const move = (item, index, offset) => {
    onReorder(item.id, offset);
    requestAnimationFrame(() => {
      list.current?.scrollToIndex({ index: index + offset, viewPosition: 0.5 });
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={() => {
        if (editing) setEditing(null);
        else if (reordering) setReordering(false);
        else onClose();
      }}
    >
      <SafeAreaProvider>
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
          <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <ScreenHeader title={i18n.t("manageFolders")} onClose={onClose} />
            {!reordering && (
              <View style={styles.form}>
                <FolderNameForm
                  key={editing?.id ?? "new"}
                  folders={folders}
                  editing={editing}
                  onCancel={editing ? () => setEditing(null) : undefined}
                  onSubmit={submit}
                />
              </View>
            )}
            {showMinimum && (
              <Text
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                style={[styles.notice, { color: theme.danger }]}
              >
                {i18n.t("minimumFolders")}
              </Text>
            )}
            <View style={styles.heading}>
              <Text style={[styles.title, { color: theme.textSecondary }]}>
                {i18n.t("folderCount", { count: folders.length })}
              </Text>
              {folders.length > 1 && !editing && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={i18n.t(reordering ? "done" : "reorderFolders")}
                  onPress={() => {
                    Keyboard.dismiss();
                    setReordering(!reordering);
                  }}
                  style={({ pressed }) => [styles.reorder, pressed && styles.pressed]}
                >
                  <Feather
                    name={reordering ? "check" : "list"}
                    size={16}
                    color={theme.primary}
                  />
                  <Text style={[styles.action, { color: theme.primary }]}>
                    {i18n.t(reordering ? "done" : "reorderFolders")}
                  </Text>
                </Pressable>
              )}
            </View>
            {reordering && (
              <Text style={[styles.hint, { color: theme.textSecondary }]}>
                {i18n.t("firstFolderHint")}
              </Text>
            )}
            <FlatList
              ref={list}
              keyboardShouldPersistTaps="handled"
              data={folders}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.list}
              onScrollToIndexFailed={({ index, averageItemLength }) =>
                list.current?.scrollToOffset({ offset: index * averageItemLength })
              }
              renderItem={({ item, index }) => (
                <View
                  style={[
                    styles.row,
                    {
                      backgroundColor: theme.backgroundSecondary,
                      borderColor: editing?.id === item.id ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <View style={[styles.folderIcon, { backgroundColor: theme.textInputBG }]}>
                    <Feather name="folder" size={18} color={theme.primary} />
                  </View>
                  <View style={styles.info}>
                    <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={[styles.count, { color: theme.textSecondary }]}>
                      {index === 0 && (
                        <Text style={{ color: theme.primary }}>
                          {i18n.t("defaultFolder")} ·{" "}
                        </Text>
                      )}
                      {i18n.t("memoCount", { count: counts.get(item.id) || 0 })}
                    </Text>
                  </View>
                  {reordering ? (
                    <>
                      <RowAction
                        icon="arrow-up"
                        color={theme.primary}
                        label={i18n.t("moveFolderUp", { folder: item.name })}
                        disabled={index === 0}
                        onPress={() => move(item, index, -1)}
                      />
                      <RowAction
                        icon="arrow-down"
                        color={theme.primary}
                        label={i18n.t("moveFolderDown", { folder: item.name })}
                        disabled={index === folders.length - 1}
                        onPress={() => move(item, index, 1)}
                      />
                    </>
                  ) : (
                    <>
                      <RowAction
                        icon="edit-2"
                        color={theme.icon}
                        label={i18n.t("rename") + " " + item.name}
                        onPress={() => {
                          setShowMinimum(false);
                          setEditing(item);
                        }}
                      />
                      <RowAction
                        icon="trash-2"
                        color={theme.danger}
                        label={i18n.t("delete") + " " + item.name}
                        onPress={() => confirmDelete(item)}
                      />
                    </>
                  )}
                </View>
              )}
            />
          </KeyboardAvoidingView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  form: { paddingTop: 16 },
  heading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    minHeight: 48,
    marginTop: 6,
    gap: 8,
  },
  title: { flexShrink: 1, fontSize: 14, fontFamily: "NotoSansKR" },
  reorder: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 },
  action: { fontSize: 14, fontFamily: "NotoSansKR" },
  pressed: { opacity: 0.72 },
  notice: {
    paddingHorizontal: 18,
    paddingTop: 9,
    fontSize: 13,
    fontFamily: "NotoSansKR-Regular",
  },
  hint: {
    paddingHorizontal: 20,
    marginBottom: 12,
    fontSize: 13,
    fontFamily: "NotoSansKR-Regular",
  },
  list: { gap: 8, paddingHorizontal: 16, paddingBottom: 28 },
  row: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 14,
  },
  folderIcon: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
  },
  info: { flex: 1, minWidth: 0, marginLeft: 10 },
  name: { fontSize: 15, fontFamily: "NotoSansKR" },
  count: { marginTop: 2, fontSize: 12, fontFamily: "NotoSansKR-Regular" },
  rowButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
});
