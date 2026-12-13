import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { useTheme } from "../../hooks/useTheme";
import { useMemoStore } from "../../hooks/useMemoStore";
import { getSelectedAIOptions } from "../../utill/option";
import {
  canShareText,
  shareMemoText,
  writeClipboard,
} from "../../utill/memoTransfer";
import ScreenHeader from "../ui/ScreenHeader";
import i18n from "../../locales/i18n";
import { searchIconMap } from "../icons/SearchIcons";
import MemoActionModal from "../modal/MemoActionModal";

const { getMemoTitle } = require("../../utill/memoModel");
const { memoActionSheetReducer } = require("../../utill/memoDetailFlow");
const { buildActionGridRows } = require("../../utill/memoActionLayout");
const {
  buildSearchLaunchPlan,
  copyMemoText,
  executeSearchLaunch,
  MemoCopyError,
} = require("../../utill/searchActionModel");

function openService(url) {
  // A delayed popup can be blocked once the browser's tap activation expires.
  if (Platform.OS === "web" && navigator.userActivation?.isActive === false) {
    window.location.assign(url);
    return;
  }
  return Linking.openURL(url);
}

export default function MemoDetailScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { height } = useWindowDimensions();
  const { findMemo, openEditor, deleteMemo } = useMemoStore();
  const [copied, setCopied] = useState(false);
  const [aiOptions, setAIOptions] = useState([]);
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState(null);
  const handoff = useRef(null);
  const [transferError, setTransferError] = useState(null);
  const [actionsVisible, dispatchActionSheet] = useReducer(
    memoActionSheetReducer,
    false
  );

  // Deleting pops the screen, but it stays mounted until the animation ends.
  // Keep the last snapshot so the page does not flash empty on the way out.
  const lastMemo = useRef(null);
  const storedMemo = findMemo(route.params?.memoId);
  if (storedMemo) lastMemo.current = storedMemo;
  const memo = storedMemo || lastMemo.current;
  const text = memo?.text || "";
  const shortcuts = useMemo(
    () => aiOptions.map((option) => ({
      option,
      plan: buildSearchLaunchPlan(option, text, Platform.OS),
    })),
    [aiOptions, text]
  );
  const aiRows = buildActionGridRows(shortcuts, 4);
  const compact = height < 720 && aiRows.length > 1;

  useEffect(() => {
    setTransferError(null);
    setCopied(false);
  }, [text]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const cancelHandoff = () => {
        handoff.current?.cancel?.();
        handoff.current = null;
      };
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "background") cancelHandoff();
      });
      getSelectedAIOptions().then((options) => {
        if (active) setAIOptions(options);
      });
      return () => {
        active = false;
        subscription.remove();
        cancelHandoff();
      };
    }, [])
  );

  useEffect(() => {
    if (!copied) return;
    const timeout = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timeout);
  }, [copied]);

  if (!memo) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]} />
    );
  }

  const showLaunchNotice = (request, { prefill, clipboardText }) => {
    if (handoff.current !== request) return false;
    setNotice({
      length: Array.from(clipboardText).length.toLocaleString(i18n.locale),
      prefill,
    });
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(true), prefill ? 1000 : 1600);
      request.cancel = () => {
        clearTimeout(timer);
        resolve(false);
      };
    });
  };

  const copyAndOpen = async (shortcut) => {
    if (pending || handoff.current) return;
    setPending(shortcut?.option.key || "copy");
    setTransferError(null);
    setCopied(false);
    try {
      if (shortcut) {
        const request = {};
        handoff.current = request;
        const launched = await executeSearchLaunch(shortcut.plan, {
          copyText: writeClipboard,
          afterCopy: (plan) => showLaunchNotice(request, plan),
          openUrl: openService,
        });
        if (launched === false) return;
      } else {
        await copyMemoText(text, writeClipboard);
      }
      setCopied(true);
    } catch (error) {
      setTransferError(error instanceof MemoCopyError ? "copyFailed" : "openLinkError");
    } finally {
      handoff.current = null;
      setNotice(null);
      setPending(null);
    }
  };

  const share = async () => {
    if (pending || handoff.current) return;
    if (!canShareText) {
      setTransferError("shareUnsupported");
      return;
    }
    setTransferError(null);
    setPending("share");
    try {
      await shareMemoText(text);
    } catch (error) {
      if (error?.name !== "AbortError") setTransferError("shareFailed");
    } finally {
      setPending(null);
    }
  };

  const confirmDelete = () => {
    const title = i18n.t("deleteConfirmTitle");
    const message = i18n.t("deleteConfirmMessage");
    const removeMemo = () => {
      navigation.goBack();
      deleteMemo(memo.id);
    };

    if (Platform.OS === "web") {
      if (window.confirm(`${title}\n\n${message}`)) removeMemo();
      return;
    }

    Alert.alert(title, message, [
      { text: i18n.t("cancel"), style: "cancel" },
      { text: i18n.t("delete"), style: "destructive", onPress: removeMemo },
    ]);
  };

  return (
    <SafeAreaView
      edges={["top", "bottom", "left", "right"]}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <ScreenHeader
        title={getMemoTitle(memo.text)}
        onBack={() => navigation.goBack()}
        numberOfLines={1}
      />

      <View style={styles.scroll}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          contentInsetAdjustmentBehavior="automatic"
        >
          <Text selectable style={[styles.body, { color: theme.text }]}>
            {memo.text}
          </Text>
          <Text selectable style={[styles.date, { color: theme.textSecondary }]}>
            {memo.date}
          </Text>
        </ScrollView>
        {notice && (
          <View
            pointerEvents="none"
            accessible
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[
              styles.aiHint,
              { backgroundColor: theme.backgroundSecondary, borderColor: theme.border },
            ]}
          >
            <Feather name="check-circle" size={21} color={theme.primary} />
            <View style={styles.hintBody}>
              <Text style={[styles.hintTitle, { color: theme.primary }]}>
                {i18n.t("copyFullMemo", { length: notice.length })}
              </Text>
              <Text style={[styles.aiHintText, { color: theme.textSecondary }]}>
                {i18n.t(notice.prefill ? "pasteIfEmpty" : "pasteAfterOpen")}
              </Text>
            </View>
          </View>
        )}
      </View>

      <View style={[styles.actionDock, { borderTopColor: theme.border }]}>
        <View style={styles.aiHeading}>
          {shortcuts.length > 0 && (
            <Text accessibilityRole="header" style={[styles.aiTitle, { color: theme.text }]}>
              {i18n.t("aiServices")}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={i18n.t("shareFullMemo")}
            accessibilityState={{ disabled: pending !== null, busy: pending === "share" }}
            style={({ pressed }) => [styles.shareButton, pressed && styles.pressed]}
            disabled={pending !== null}
            onPress={share}
          >
            {pending === "share" ? (
              <ActivityIndicator size="small" color={theme.primary} />
            ) : (
              <Feather name="share" size={17} color={theme.primary} />
            )}
            <Text style={[styles.shareLabel, { color: theme.primary }]}>
              {i18n.t("shareFullMemo")}
            </Text>
          </Pressable>
        </View>
        {transferError && (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
            style={[styles.transferError, { color: theme.danger }]}
          >
            {i18n.t(transferError)}
          </Text>
        )}
        {shortcuts.length > 0 && (
          <ScrollView
            style={{ flexGrow: 0, maxHeight: height * (compact ? 0.34 : 0.36) }}
            contentContainerStyle={styles.aiGrid}
          >
            {aiRows.map((row, rowIndex) => (
              <View key={`ai-row-${rowIndex}`} style={styles.aiRow}>
                {row.map((shortcut, columnIndex) =>
                  shortcut ? (
                    <AIShortcut
                      key={shortcut.option.key}
                      option={shortcut.option}
                      compact={compact}
                      prefill={shortcut.plan.prefill}
                      onPress={() => copyAndOpen(shortcut)}
                      loading={pending === shortcut.option.key}
                      disabled={pending !== null}
                    />
                  ) : (
                    <View
                      key={`ai-placeholder-${columnIndex}`}
                      style={styles.aiPlaceholder}
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                    />
                  )
                )}
              </View>
            ))}
          </ScrollView>
        )}

        <View
          style={[
            styles.toolbar,
            {
              backgroundColor: theme.backgroundSecondary,
              borderColor: theme.border,
            },
          ]}
        >
          <DetailAction
            icon="trash-2"
            label={i18n.t("delete")}
            onPress={confirmDelete}
            disabled={pending !== null}
            destructive
            iconOnly
          />
          <DetailAction
            icon="edit-2"
            label={i18n.t("modify")}
            onPress={() => openEditor({ memoId: memo.id })}
            disabled={pending !== null}
            iconOnly
          />
          <View
            style={[styles.actionDivider, { backgroundColor: theme.border }]}
          />
          <DetailAction
            icon={copied ? "check" : "copy"}
            label={i18n.t(copied ? "copied" : "copy")}
            onPress={() => copyAndOpen(null)}
            disabled={pending !== null}
            active={copied}
          />
          <DetailAction
            icon="search"
            label={i18n.t("searchAction")}
            onPress={() => dispatchActionSheet({ type: "open" })}
            disabled={pending !== null}
            prominent
          />
        </View>
      </View>

      <MemoActionModal
        visible={actionsVisible}
        closeModal={() => dispatchActionSheet({ type: "close" })}
        selectedMemo={memo}
      />
    </SafeAreaView>
  );
}

function AIShortcut({ option, compact, prefill, onPress, loading, disabled }) {
  const { theme } = useTheme();
  const Icon = searchIconMap[option.key];

  return (
    <Pressable
      style={({ pressed }) => [
        styles.aiButton,
        compact && styles.compactAIButton,
        { backgroundColor: theme.backgroundSecondary, borderColor: theme.border },
        disabled && !loading && styles.disabled,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={option.label}
      accessibilityHint={i18n.t(prefill ? "pasteIfEmpty" : "pasteAfterOpen")}
      accessibilityState={{ disabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={theme.primary} />
      ) : (
        <Icon size={compact ? 18 : 26} color={theme.text} />
      )}
      <Text
        style={[styles.aiLabel, { color: theme.text }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
      >
        {option.shortLabel || option.label}
      </Text>
    </Pressable>
  );
}

function DetailAction({
  icon,
  label,
  onPress,
  destructive = false,
  iconOnly = false,
  prominent = false,
  active = false,
  disabled = false,
}) {
  const { theme } = useTheme();
  const labelColor = prominent
    ? theme.addButtonText
    : active ? theme.primary : theme.text;
  let foregroundColor = active ? theme.primary : theme.icon;
  if (destructive) {
    foregroundColor = theme.danger;
  } else if (prominent) {
    foregroundColor = theme.addButtonText;
  }

  return (
    <Pressable
      style={({ pressed }) => [
        styles.action,
        iconOnly && styles.iconAction,
        prominent && { backgroundColor: theme.addButton },
        active && { backgroundColor: theme.textInputBG },
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Feather name={icon} size={19} color={foregroundColor} />
      {!iconOnly && (
        <Text
          style={[
            styles.actionText,
            { color: labelColor },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 40,
  },
  body: {
    fontSize: 17,
    lineHeight: 28,
    fontFamily: "NotoSansKR-Regular",
  },
  date: {
    marginTop: 24,
    fontSize: 12,
    fontFamily: "NotoSansKR-Regular",
  },
  actionDock: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  aiHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 12,
    paddingHorizontal: 4,
  },
  aiTitle: {
    flex: 1,
    fontSize: 14,
    fontFamily: "NotoSansKR",
  },
  shareButton: {
    maxWidth: "68%",
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  shareLabel: {
    flexShrink: 1,
    fontSize: 13,
    fontFamily: "NotoSansKR",
  },
  aiHint: {
    position: "absolute",
    bottom: 14,
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    boxShadow: "0 4px 18px rgba(0, 0, 0, 0.14)",
  },
  hintBody: { flex: 1, gap: 3 },
  hintTitle: { fontSize: 14, fontFamily: "NotoSansKR" },
  aiHintText: { fontSize: 13, fontFamily: "NotoSansKR-Regular" },
  transferError: { marginBottom: 8, fontSize: 14, fontFamily: "NotoSansKR" },
  aiGrid: {
    gap: 8,
  },
  aiRow: {
    flexDirection: "row",
    gap: 8,
  },
  aiPlaceholder: {
    flex: 1,
  },
  aiButton: {
    flex: 1,
    minWidth: 0,
    minHeight: 66,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 4,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  aiLabel: {
    fontSize: 12,
    fontFamily: "NotoSansKR",
  },
  compactAIButton: {
    minHeight: 58,
    paddingVertical: 5,
    gap: 1,
    borderRadius: 14,
  },
  toolbar: {
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    padding: 6,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actionDivider: {
    width: StyleSheet.hairlineWidth,
    height: 22,
    marginHorizontal: 2,
  },
  action: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 16,
    paddingHorizontal: 10,
  },
  iconAction: {
    flex: 0,
    minWidth: 44,
    paddingHorizontal: 0,
  },
  actionText: {
    flexShrink: 1,
    fontSize: 13,
    fontFamily: "NotoSansKR",
    textAlign: "center",
  },
  pressed: {
    opacity: 0.65,
    transform: [{ scale: 0.97 }],
  },
  disabled: {
    opacity: 0.45,
  },
});
