import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useTheme } from "../../hooks/useTheme";
import { useLanguage } from "../../hooks/useLanguage";
import {
  allSearchOptions,
  getSelectedSearchOptions,
  saveSelectedSearchOptions,
} from "../../utill/option";
import ScreenHeader from "../ui/ScreenHeader";
import FormActions from "../ui/FormActions";
import i18n from "../../locales/i18n";
import { searchIconMap } from "../icons/SearchIcons";

const SearchOptionsScreen = ({ onClose }) => {
  const { theme } = useTheme();
  useLanguage();
  const [selectedOptions, setSelectedOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadSelectedOptions();
  }, []);

  const loadSelectedOptions = async () => {
    try {
      setLoading(true);
      const selected = await getSelectedSearchOptions();
      setSelectedOptions(selected);
    } catch (error) {
      console.error("Failed to load options:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleOption = (key) => {
    if (selectedOptions.length === 1 && selectedOptions[0] === key) {
      setError("searchOptionsWarning");
      return;
    }
    setError(null);
    setSelectedOptions((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const success = await saveSelectedSearchOptions(selectedOptions);
      if (success) {
        onClose();
      } else {
        setError("storageError");
      }
    } catch (error) {
      console.error("Failed to save options:", error);
      setError("storageError");
    } finally {
      setSaving(false);
    }
  };

  // 지역별로 그룹화
  const groupedOptions = allSearchOptions.reduce((acc, option) => {
    if (!acc[option.region]) {
      acc[option.region] = [];
    }
    acc[option.region].push(option);
    return acc;
  }, { ai: [] });

  const regionLabels = {
    global: i18n.t("regionGlobal"),
    ai: i18n.t("regionAI"),
    research: i18n.t("regionResearch"),
    kr: i18n.t("regionKR"),
    cn: i18n.t("regionCN"),
    jp: i18n.t("regionJP"),
    us: i18n.t("regionUS"),
    ru: i18n.t("regionRU"),
    in: i18n.t("regionIN"),
    de: i18n.t("regionDE"),
    fr: i18n.t("regionFR"),
  };

  const renderIcon = (option) => {
    const IconComponent = searchIconMap[option.key];
    if (!IconComponent) return null;
    return (
      <IconComponent
        size={20}
        color={
          option.color || (option.key === "chatgpt" ? theme.text : undefined)
        }
      />
    );
  };

  if (loading) {
    return (
      <SafeAreaView
        edges={["top", "bottom", "left", "right"]}
        style={[styles.container, { backgroundColor: theme.background }]}
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={["top", "bottom", "left", "right"]}
      style={[styles.container, { backgroundColor: theme.background }]}
    >
      <ScreenHeader title={i18n.t("searchOptionsTitle")} onBack={onClose} />

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        contentInsetAdjustmentBehavior="automatic"
      >
        <Text style={[styles.description, { color: theme.textSecondary }]}>
          {i18n.t("searchOptionsDescription")}
        </Text>

        {Object.entries(groupedOptions).map(([region, options]) => (
          <View key={region} style={styles.regionSection}>
            <Text style={[styles.regionTitle, { color: theme.text }]}>
              {regionLabels[region] || region}
            </Text>
            {options.map((option) => (
              <Pressable
                key={option.key}
                style={({ pressed }) => [
                  styles.optionItem,
                  {
                    backgroundColor: pressed ? theme.textInputBG : theme.backgroundSecondary,
                    borderColor: theme.border,
                  },
                ]}
                disabled={saving}
                onPress={() => toggleOption(option.key)}
                accessibilityRole="checkbox"
                aria-checked={selectedOptions.includes(option.key)}
                accessibilityLabel={option.label}
              >
                <View style={styles.optionLeft}>
                  <View style={styles.optionIcon}>{renderIcon(option)}</View>
                  <Text style={[styles.optionLabel, { color: theme.text }]}>
                    {option.label}
                  </Text>
                </View>
                <View
                  style={[
                    styles.checkbox,
                    {
                      backgroundColor: selectedOptions.includes(option.key)
                        ? theme.primary
                        : theme.background,
                      borderColor: selectedOptions.includes(option.key)
                        ? theme.primary
                        : theme.border,
                    },
                  ]}
                >
                  {selectedOptions.includes(option.key) && (
                    <Feather name="check" size={16} color={theme.primaryText} />
                  )}
                </View>
              </Pressable>
            ))}
          </View>
        ))}
      </ScrollView>
      {error && (
        <Text accessibilityRole="alert" style={[styles.error, { color: theme.danger }]}>
          {i18n.t(error)}
        </Text>
      )}
      <FormActions onCancel={onClose} onSave={handleSave} saving={saving} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    flex: 1,
  },
  error: {
    fontSize: 13,
    paddingTop: 8,
    paddingHorizontal: 16,
    fontFamily: "NotoSansKR",
  },
  contentContainer: {
    paddingBottom: 24,
  },
  description: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontFamily: "NotoSansKR-Regular",
    fontSize: 13,
    lineHeight: 20,
  },
  regionSection: {
    marginBottom: 24,
  },
  regionTitle: {
    fontSize: 16,
    fontFamily: "NotoSansKR",
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginHorizontal: 16,
    marginVertical: 4,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  optionLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  optionIcon: {
    width: 24,
    height: 24,
    marginRight: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  optionLabel: {
    flexShrink: 1,
    marginRight: 8,
    fontFamily: "NotoSansKR-Regular",
    fontSize: 15,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default SearchOptionsScreen;
