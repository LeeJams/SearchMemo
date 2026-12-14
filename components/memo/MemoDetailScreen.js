import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { useTheme } from "../../hooks/useTheme";
import { useMemoStore } from "../../hooks/useMemoStore";
import { getServiceGroups } from "../../utill/option";
import {
  canShareText,
  shareMemoText,
  writeClipboard,
} from "../../utill/memoTransfer";
import ScreenHeader from "../ui/ScreenHeader";
import i18n from "../../locales/i18n";
import ServiceDock from "./ServiceDock";

const { getMemoTitle } = require("../../utill/memoModel");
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
  const { findMemo, openEditor, deleteMemo, services } = useMemoStore();
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState(null);
  const [notice, setNotice] = useState(null);
  const handoff = useRef(null);
  const [transferError, setTransferError] = useState(null);

  // Deleting pops the screen, but it stays mounted until the animation ends.
  // Keep the last snapshot so the page does not flash empty on the way out.
  const lastMemo = useRef(null);
  const storedMemo = findMemo(route.params?.memoId);
  if (storedMemo) lastMemo.current = storedMemo;
  const memo = storedMemo || lastMemo.current;
  const text = memo?.text || "";
  const groups = useMemo(() => getServiceGroups(services.keys), [services.keys]);

  useEffect(() => {
    setTransferError(null);
    setCopied(false);
  }, [text]);

  useFocusEffect(
    useCallback(() => {
      const cancelHandoff = () => {
        handoff.current?.cancel?.();
        handoff.current = null;
      };
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "background") cancelHandoff();
      });
      return () => {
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

  const copyAndOpen = async (option) => {
    if (pending || handoff.current) return;
    setPending(option?.key || "copy");
    setTransferError(null);
    setCopied(false);
    try {
      if (!option) {
        await copyMemoText(text, writeClipboard);
        setCopied(true);
        return;
      }

      const request = {};
      handoff.current = request;
      const plan = buildSearchLaunchPlan(option, text, Platform.OS);
      const launched = await executeSearchLaunch(plan, {
        copyText: writeClipboard,
        afterCopy: (copiedPlan) => showLaunchNotice(request, copiedPlan),
        openUrl: openService,
      });
      if (launched !== false && plan.clipboardText !== null) setCopied(true);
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
        <ServiceDock groups={groups} onSelect={copyAndOpen} disabled={pending !== null} />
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
        {transferError && (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
            style={[styles.transferError, { color: theme.danger }]}
          >
            {i18n.t(transferError)}
          </Text>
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
            icon="share"
            label={i18n.t("shareFullMemo")}
            onPress={share}
            disabled={pending !== null}
            loading={pending === "share"}
            prominent
          />
        </View>
      </View>
    </SafeAreaView>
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
  loading = false,
  disabled = false,
}) {
  const { theme } = useTheme();
  const labelColor = prominent
    ? theme.primaryText
    : active ? theme.primary : theme.text;
  let foregroundColor = active ? theme.primary : theme.icon;
  if (destructive) {
    foregroundColor = theme.danger;
  } else if (prominent) {
    foregroundColor = theme.primaryText;
  }

  return (
    <Pressable
      style={({ pressed }) => [
        styles.action,
        iconOnly && styles.iconAction,
        prominent && { backgroundColor: theme.primary },
        active && { backgroundColor: theme.textInputBG },
        pressed && styles.pressed,
      ]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={foregroundColor} />
      ) : (
        <Feather name={icon} size={19} color={foregroundColor} />
      )}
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
  transferError: { marginTop: 8, fontSize: 14, fontFamily: "NotoSansKR" },
  toolbar: {
    marginTop: 8,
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
});
