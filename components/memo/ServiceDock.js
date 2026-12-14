import React, { useCallback, useRef, useState } from "react";
import {
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeInRight, FadeOutRight } from "react-native-reanimated";
import { useFocusEffect } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "../../hooks/useTheme";
import i18n from "../../locales/i18n";
import { searchIconMap } from "../icons/SearchIcons";
import RightPanel from "../modal/RightPanel";
import SearchOptionsScreen from "../settings/SearchOptionsScreen";

const SIZE = 52;
const INSET = 6;
const TARGET = 44;
const ICON_SIZE = 34;
const enter = FadeInRight.duration(180);
const exit = FadeOutRight.duration(130);

function DockIcon({ option, disabled, onSelect, onPreview, highlighted }) {
  const Icon = searchIconMap[option.key];
  const center = useRef(0);
  const showName = () => onPreview(option, center.current);
  const hideName = () => onPreview(null);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={option.label}
      disabled={disabled}
      onLayout={({ nativeEvent: { layout } }) => {
        center.current = layout.y + layout.height / 2;
      }}
      onPress={() => onSelect(option)}
      onLongPress={showName}
      delayLongPress={320}
      onHoverIn={showName}
      onHoverOut={hideName}
      onPressOut={hideName}
      style={styles.button}
    >
      {({ pressed }) => (
        <Animated.View
          style={[
            styles.tile,
            option.key === "grok" && styles.black,
            (pressed || highlighted) && styles.magnified,
          ]}
        >
          <Icon size={option.key === "grok" ? ICON_SIZE : 25} color="#111827" />
        </Animated.View>
      )}
    </Pressable>
  );
}

function DockItems({ groups, onSelect, disabled }) {
  const { theme } = useTheme();
  const offset = useRef(0);
  const [preview, setPreview] = useState(null);

  const showPreview = (option, center) => {
    setPreview(option ? { option, y: center - offset.current } : null);
  };

  return (
    <View style={styles.items}>
      <ScrollView
        style={styles.scroller}
        contentContainerStyle={styles.icons}
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical={false}
        scrollEventThrottle={16}
        onScroll={({ nativeEvent }) => {
          offset.current = nativeEvent.contentOffset.y;
          if (preview) setPreview(null);
        }}
      >
        {[groups.ai, groups.search].map((options, index) => (
          <React.Fragment key={index}>
            {index === 1 && groups.ai.length > 0 && groups.search.length > 0 && (
              <View style={[styles.divider, { backgroundColor: theme.textSecondary }]} />
            )}
            {options.map((option) => (
              <DockIcon
                key={option.key}
                option={option}
                onSelect={onSelect}
                disabled={disabled}
                onPreview={showPreview}
                highlighted={preview?.option.key === option.key}
              />
            ))}
          </React.Fragment>
        ))}
      </ScrollView>
      {preview && (
        <View
          pointerEvents="none"
          style={[styles.preview, { top: preview.y - TARGET / 2 }]}
        >
          <Text
            style={[
              styles.tooltip,
              { backgroundColor: theme.primary, color: theme.primaryText },
            ]}
          >
            {preview.option.label}
          </Text>
        </View>
      )}
    </View>
  );
}

export default function ServiceDock({ groups, onSelect, disabled }) {
  const { theme, themeName } = useTheme();
  const [expanded, setExpanded] = useState(true);
  const [editing, setEditing] = useState(false);
  const collapse = () => setExpanded(false);

  useFocusEffect(
    useCallback(() => {
      if (!expanded || editing) return;
      if (Platform.OS === "web") {
        const onKey = (event) => {
          if (event.key === "Escape") setExpanded(false);
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
      }
      const back = BackHandler.addEventListener("hardwareBackPress", () => {
        setExpanded(false);
        return true;
      });
      return () => back.remove();
    }, [expanded, editing])
  );

  return (
    <View pointerEvents="box-none" style={styles.edge}>
      {expanded ? (
        <Animated.View
          key="dock"
          entering={enter}
          exiting={exit}
          style={[styles.dock, themeName === "dark" ? styles.dark : styles.light]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={i18n.t("collapseServices")}
            aria-expanded={true}
            onPress={collapse}
            style={styles.button}
          >
            <Feather name="chevron-right" size={21} color={theme.icon} />
          </Pressable>
          <DockItems groups={groups} disabled={disabled} onSelect={onSelect} />
          <View style={[styles.divider, { backgroundColor: theme.textSecondary }]} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={i18n.t("editServices")}
            disabled={disabled}
            onPress={() => setEditing(true)}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          >
            <Feather name="settings" size={21} color={theme.icon} />
          </Pressable>
        </Animated.View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={i18n.t("expandServices")}
          aria-expanded={false}
          disabled={disabled}
          onPress={() => setExpanded(true)}
          style={({ pressed }) => [styles.handleTarget, pressed && styles.pressed]}
        >
          <View style={[styles.handle, { backgroundColor: theme.primary }]}>
            <Feather name="chevron-left" size={24} color={theme.primaryText} />
            <Feather name="grid" size={20} color={theme.primaryText} />
          </View>
        </Pressable>
      )}
      <RightPanel visible={editing} onClose={() => setEditing(false)}>
        <SearchOptionsScreen onClose={() => setEditing(false)} />
      </RightPanel>
    </View>
  );
}

const styles = StyleSheet.create({
  edge: {
    position: "absolute",
    right: 0,
    top: 8,
    bottom: 8,
    width: SIZE + INSET,
    justifyContent: "center",
    alignItems: "flex-end",
  },
  handleTarget: {
    width: SIZE,
    height: 88,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  handle: {
    width: TARGET,
    height: 76,
    borderTopLeftRadius: 20,
    borderBottomLeftRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    boxShadow: "0 2px 8px rgba(17, 39, 67, 0.14)",
  },
  dock: {
    marginRight: INSET,
    width: SIZE,
    maxHeight: "100%",
    alignItems: "center",
    borderRadius: 24,
    borderWidth: 1,
    paddingVertical: 2,
    boxShadow: "0 5px 16px rgba(17, 39, 67, 0.14), 0 1px 3px rgba(17, 39, 67, 0.1)",
  },
  light: {
    backgroundColor: "rgba(228, 234, 242, 0.94)",
    borderColor: "rgba(255,255,255,0.95)",
  },
  dark: {
    backgroundColor: "rgba(43, 50, 61, 0.95)",
    borderColor: "rgba(255,255,255,0.16)",
  },
  items: { flexShrink: 1, minHeight: 0, width: "100%" },
  scroller: { flexGrow: 0 },
  icons: { alignItems: "center" },
  button: { width: TARGET, height: TARGET, alignItems: "center", justifyContent: "center" },
  tile: {
    height: ICON_SIZE,
    width: ICON_SIZE,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderRadius: 10,
    boxShadow: "0 1px 2px rgba(17, 39, 67, 0.20)",
    transform: [{ scale: 1 }],
    transitionProperty: "transform",
    transitionDuration: "150ms",
  },
  black: { backgroundColor: "#050505" },
  magnified: { transform: [{ scale: 1.23 }] },
  divider: { width: 29, height: 1, marginVertical: 4, opacity: 0.32 },
  preview: {
    position: "absolute",
    right: SIZE + 8,
    height: TARGET,
    width: 205,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  tooltip: {
    borderRadius: 11,
    overflow: "hidden",
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontSize: 14,
    fontFamily: "NotoSansKR",
    boxShadow: "0 2px 8px rgba(0,0,0,0.13)",
  },
  pressed: { opacity: 0.65 },
});
