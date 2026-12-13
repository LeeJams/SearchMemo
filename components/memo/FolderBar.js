import React, { useEffect, useRef } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "../../hooks/useTheme";
import i18n from "../../locales/i18n";

export default function FolderBar({
  folders,
  selectedFolderId,
  onSelectFolder,
  onManageFolders,
  editor = false,
}) {
  const { theme } = useTheme();
  const scroll = useRef(null);
  const positions = useRef(new Map());
  const viewport = useRef({ x: 0, width: 0 });
  const options = editor ? folders : [{ id: "all", name: i18n.t("all") }, ...folders];

  // A newly created or reordered folder can be beyond the visible chips.
  const reveal = (id) => {
    const layout = positions.current.get(id);
    const { x, width } = viewport.current;
    if (!layout || !width) return;
    const right = layout.x + layout.width;
    if (layout.x < x || right > x + width) {
      const offset = layout.x < x ? layout.x - 16 : right - width + 8;
      scroll.current?.scrollTo({ x: Math.max(0, offset), animated: false });
    }
  };
  useEffect(() => {
    reveal(selectedFolderId);
  }, [selectedFolderId]);

  return (
    <View style={[styles.container, !editor && styles.home]}>
      <ScrollView
        ref={scroll}
        horizontal
        style={styles.folderList}
        onLayout={({ nativeEvent }) => {
          viewport.current.width = nativeEvent.layout.width;
          reveal(selectedFolderId);
        }}
        onScroll={({ nativeEvent }) => {
          viewport.current.x = nativeEvent.contentOffset.x;
        }}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {options.map((item) => {
          const selected = selectedFolderId === item.id;
          return (
            <Pressable
              key={item.id}
              onLayout={({ nativeEvent }) => {
                positions.current.set(item.id, nativeEvent.layout);
                if (selected) reveal(item.id);
              }}
              style={({ pressed }) => [
                styles.folderChip,
                {
                  backgroundColor: selected ? theme.primary : theme.backgroundSecondary,
                  borderColor: selected ? theme.primary : theme.border,
                },
                pressed && styles.pressed,
              ]}
              onPress={() => onSelectFolder(item.id)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={item.name}
            >
              {editor && (
                <Feather
                  name="folder"
                  size={15}
                  color={selected ? theme.primaryText : theme.icon}
                />
              )}
              <Text
                numberOfLines={1}
                style={[
                  styles.folderText,
                  { color: selected ? theme.primaryText : theme.text },
                ]}
              >
                {item.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <Pressable
        style={({ pressed }) => [
          styles.manageButton,
          { backgroundColor: theme.backgroundSecondary, borderColor: theme.border },
          pressed && styles.pressed,
        ]}
        onPress={onManageFolders}
        accessibilityRole="button"
        accessibilityLabel={i18n.t(editor ? "newFolder" : "manageFolders")}
      >
        <Feather name="folder-plus" size={18} color={theme.icon} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 8 },
  home: { flex: 0, minHeight: 68, paddingRight: 16 },
  folderList: { flex: 1 },
  pressed: { opacity: 0.72 },
  content: { alignItems: "center", gap: 8, paddingLeft: 16, paddingVertical: 8 },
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
  folderText: { flexShrink: 1, fontSize: 13, fontFamily: "NotoSansKR" },
  manageButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 22,
  },
});
