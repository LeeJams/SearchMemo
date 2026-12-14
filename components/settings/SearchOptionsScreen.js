import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "../../hooks/useTheme";
import { useLanguage } from "../../hooks/useLanguage";
import { useMemoStore } from "../../hooks/useMemoStore";
import {
  allSearchOptions,
  defaultSelectedSearchOptions,
  getSetupOptions,
} from "../../utill/option";
import ScreenHeader from "../ui/ScreenHeader";
import FormActions from "../ui/FormActions";
import i18n from "../../locales/i18n";
import { searchIconMap } from "../icons/SearchIcons";

const { buildActionGridRows } = require("../../utill/memoActionLayout");

const regions = allSearchOptions.reduce(
  (groups, option) => {
    (groups[option.region] ??= []).push(option);
    return groups;
  },
  { ai: [] }
);

function ServiceChoice({ option, checked, onPress, disabled, compact }) {
  const { theme } = useTheme();
  const Icon = searchIconMap[option.key];
  return (
    <Pressable
      accessibilityRole="checkbox"
      aria-checked={checked}
      accessibilityLabel={option.label}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.choice,
        compact && styles.compact,
        {
          backgroundColor: theme.backgroundSecondary,
          borderColor: checked && compact ? theme.primary : theme.border,
        },
        pressed && styles.pressed,
      ]}
    >
      <Icon size={21} color={theme.text} />
      <Text style={[styles.label, { color: theme.text }, compact && styles.compactLabel]}>
        {option.label}
      </Text>
      <View
        style={[
          styles.check,
          {
            borderColor: checked ? theme.primary : theme.border,
            backgroundColor: checked ? theme.primary : theme.background,
          },
        ]}
      >
        {checked && <Feather name="check" size={14} color={theme.primaryText} />}
      </View>
    </Pressable>
  );
}

export default function SearchOptionsScreen({ firstRun = false, onClose }) {
  const { theme } = useTheme();
  const { locale } = useLanguage();
  const { services, saveServices } = useMemoStore();
  const [selected, setSelected] = useState(services.keys);
  const [expanded, setExpanded] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { width, fontScale } = useWindowDimensions();
  const columns = firstRun && width / fontScale >= 315 ? 2 : 1;
  const groups = firstRun ? getSetupOptions(locale, selected, expanded) : regions;
  const titles = {
    ai: "aiServices",
    search: "searchServices",
    global: "regionGlobal",
    research: "regionResearch",
    kr: "regionKR",
    cn: "regionCN",
    jp: "regionJP",
    us: "regionUS",
    ru: "regionRU",
    in: "regionIN",
    de: "regionDE",
    fr: "regionFR",
  };

  const toggle = (key) => {
    if (selected.length === 1 && selected[0] === key) {
      setError("searchOptionsWarning");
      return;
    }
    setError(null);
    setSelected((keys) =>
      keys.includes(key) ? keys.filter((item) => item !== key) : [...keys, key]
    );
  };

  const save = async (keys) => {
    if (saving) return;
    setSaving(true);
    if (await saveServices(keys)) {
      onClose?.();
    } else {
      setSaving(false);
      setError("storageError");
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
      {firstRun ? (
        <View style={[styles.welcomeBar, styles.centered]}>
          <Image source={require("../../assets/icon.png")} style={styles.logo} />
          <Text style={[styles.brand, { color: theme.text }]}>MemoFind</Text>
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={() => save(defaultSelectedSearchOptions)}
            style={({ pressed }) => [styles.skip, pressed && styles.pressed]}
          >
            <Text style={[styles.skipLabel, { color: theme.textSecondary }]}>
              {i18n.t("useDefaults")}
            </Text>
          </Pressable>
        </View>
      ) : (
        <ScreenHeader title={i18n.t("searchOptionsTitle")} onBack={onClose} />
      )}

      <ScrollView
        style={styles.container}
        contentContainerStyle={[styles.content, firstRun && styles.centered]}
        contentInsetAdjustmentBehavior="never"
      >
        {firstRun && (
          <Text
            accessibilityRole="header"
            style={[styles.welcomeTitle, { color: theme.text }]}
          >
            {i18n.t("serviceSetupTitle")}
          </Text>
        )}
        <Text style={[styles.description, { color: theme.textSecondary }]}>
          {i18n.t(firstRun ? "serviceSetupDescription" : "searchOptionsDescription")}
        </Text>
        {Object.entries(groups).map(([region, options]) => {
          const title = i18n.t(titles[region]);
          const moreLabel = i18n.t(expanded[region] ? "showLess" : "showMore");
          return (
            <View key={region} style={styles.section}>
              <View style={styles.sectionHeading}>
                <Text
                  accessibilityRole="header"
                  style={[styles.sectionTitle, { color: theme.text }]}
                >
                  {title}
                </Text>
                {firstRun && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={title + " " + moreLabel}
                    aria-expanded={Boolean(expanded[region])}
                    onPress={() =>
                      setExpanded((current) => ({ ...current, [region]: !current[region] }))
                    }
                    style={({ pressed }) => [styles.more, pressed && styles.pressed]}
                  >
                    <Text style={[styles.moreLabel, { color: theme.primary }]}>
                      {moreLabel}
                    </Text>
                    <Feather
                      name={expanded[region] ? "chevron-up" : "chevron-down"}
                      size={15}
                      color={theme.primary}
                    />
                  </Pressable>
                )}
              </View>
              {buildActionGridRows(options, columns).map((row) => (
                <View style={styles.row} key={row[0].key}>
                  {row.map((option) =>
                    option ? (
                      <ServiceChoice
                        key={option.key}
                        option={option}
                        checked={selected.includes(option.key)}
                        onPress={() => toggle(option.key)}
                        disabled={saving}
                        compact={firstRun}
                      />
                    ) : (
                      <View key="spacer" style={styles.container} />
                    )
                  )}
                </View>
              ))}
            </View>
          );
        })}
      </ScrollView>
      {error && (
        <Text accessibilityRole="alert" style={[styles.error, { color: theme.danger }]}>
          {i18n.t(error)}
        </Text>
      )}
      {firstRun ? (
        <View style={[styles.footer, styles.centered]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={i18n.t("getStarted")}
            accessibilityState={{ disabled: saving, busy: saving }}
            disabled={saving}
            onPress={() => save(selected)}
            style={({ pressed }) => [
              styles.start,
              { backgroundColor: theme.primary },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.startLabel, { color: theme.primaryText }]}>
              {i18n.t("getStarted")}
            </Text>
            {saving ? (
              <ActivityIndicator color={theme.primaryText} />
            ) : (
              <Feather name="arrow-right" size={19} color={theme.primaryText} />
            )}
          </Pressable>
        </View>
      ) : (
        <FormActions onCancel={onClose} onSave={() => save(selected)} saving={saving} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: { alignSelf: "center", width: "100%", maxWidth: 560, paddingHorizontal: 20 },
  welcomeBar: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
  logo: { width: 36, height: 36, borderRadius: 10 },
  brand: { fontSize: 17, fontFamily: "NotoSansKR", fontWeight: "600" },
  skip: { marginLeft: "auto", flexShrink: 1, minHeight: 44, justifyContent: "center" },
  skipLabel: { textAlign: "right", fontSize: 13, fontFamily: "NotoSansKR" },
  welcomeTitle: {
    fontSize: 25,
    fontFamily: "NotoSansKR",
    letterSpacing: -0.7,
    marginBottom: 9,
  },
  content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 28 },
  description: {
    fontSize: 14,
    lineHeight: 22,
    fontFamily: "NotoSansKR-Regular",
    marginBottom: 4,
  },
  section: { marginTop: 10 },
  sectionHeading: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8 },
  sectionTitle: { flex: 1, fontSize: 16, fontFamily: "NotoSansKR" },
  more: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    gap: 4,
    maxWidth: "50%",
  },
  moreLabel: { flexShrink: 1, fontSize: 13, fontFamily: "NotoSansKR" },
  row: { flexDirection: "row", gap: 10, marginTop: 8 },
  choice: {
    flex: 1,
    minWidth: 0,
    minHeight: 54,
    alignItems: "center",
    flexDirection: "row",
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  compact: {
    minHeight: 60,
    paddingHorizontal: 9,
    gap: 6,
    borderWidth: 1.5,
    borderRadius: 16,
  },
  label: { flex: 1, fontFamily: "NotoSansKR-Regular", fontSize: 15 },
  compactLabel: { fontSize: 14, fontFamily: "NotoSansKR" },
  check: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    borderWidth: 1.5,
  },
  pressed: { opacity: 0.66 },
  error: { fontSize: 13, paddingTop: 8, paddingHorizontal: 16, fontFamily: "NotoSansKR" },
  footer: { paddingTop: 12, paddingBottom: 12 },
  start: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 56,
    borderRadius: 17,
    padding: 10,
  },
  startLabel: {
    flexShrink: 1,
    textAlign: "center",
    fontSize: 16,
    fontFamily: "NotoSansKR",
  },
});
