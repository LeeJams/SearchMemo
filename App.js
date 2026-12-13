import React, { useEffect, useMemo, useState } from "react";
import "react-native-gesture-handler";
import { Animated, Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Feather } from "@expo/vector-icons";
import { isRunningInExpoGo } from "expo";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import {
  initialWindowMetrics,
  SafeAreaProvider,
} from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from "@react-navigation/native";
import RootNavigator from "./components/navigation/RootNavigator";
import { ThemeProvider, useTheme } from "./hooks/useTheme";
import { LanguageProvider, useLanguage } from "./hooks/useLanguage";
import { MemoStoreProvider, useMemoStore } from "./hooks/useMemoStore";
import { BRAND_NAVY } from "./utill/theme";
import i18n from "./locales/i18n";

const IS_EXPO_GO = isRunningInExpoGo();
const USE_NATIVE_SPLASH = Platform.OS !== "web" && !IS_EXPO_GO;
// Expo Go fades its own loading view over the first ~300 ms of our preview.
const SPLASH_MIN_MS = IS_EXPO_GO ? 1100 : 800;
const SPLASH_FADE_MS = 220;
const PREVIEW_TIMEOUT_MS = 2000;

if (USE_NATIVE_SPLASH) {
  SplashScreen.preventAutoHideAsync().catch((error) => {
    console.warn("Unable to keep the splash screen visible", error);
  });
  SplashScreen.setOptions({ fade: true, duration: SPLASH_FADE_MS });
}

function LaunchSplash({ navigationReady }) {
  // Only Expo Go and web need a copy of the native launch artwork.
  const [imageReady, setImageReady] = useState(USE_NATIVE_SPLASH);
  const [canDismiss, setCanDismiss] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    // A stalled preview image request must never block access to the memos.
    const delay = imageReady ? SPLASH_MIN_MS : PREVIEW_TIMEOUT_MS;
    const timer = setTimeout(() => setCanDismiss(true), delay);
    return () => clearTimeout(timer);
  }, [imageReady]);

  useEffect(() => {
    if (!navigationReady || !canDismiss) return;
    if (USE_NATIVE_SPLASH) {
      SplashScreen.hide();
      return;
    }
    const fade = Animated.timing(opacity, {
      toValue: 0,
      duration: SPLASH_FADE_MS,
      useNativeDriver: Platform.OS !== "web",
    });
    fade.start(({ finished }) => {
      if (finished) setDismissed(true);
    });
    return () => fade.stop();
  }, [navigationReady, canDismiss, opacity]);

  if (USE_NATIVE_SPLASH || dismissed) return null;
  return (
    <Animated.View
      style={{
        ...StyleSheet.absoluteFill,
        opacity,
        backgroundColor: BRAND_NAVY,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Image
        source={require("./assets/splash.png")}
        style={{ width: 200, height: 200 }}
        onLoadEnd={() => setImageReady(true)}
        accessibilityLabel="MemoFind"
      />
    </Animated.View>
  );
}

function AppContent() {
  const [navigationReady, setNavigationReady] = useState(false);
  const [fontsLoaded, fontError] = useFonts({
    ...Feather.font,
    NotoSansKR: require("./assets/fonts/NotoSansKR-Medium.ttf"),
    "NotoSansKR-Regular": require("./assets/fonts/NotoSansKR-Regular.ttf"),
  });
  const { theme, themeName, themePreference } = useTheme();
  const { locale } = useLanguage();
  const { initialized, loadFailed, retryLoad } = useMemoStore();
  const navigationTheme = useMemo(() => {
    const base = themeName === "dark" ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.primary,
        background: theme.background,
        card: theme.background,
        text: theme.text,
        border: theme.border,
      },
    };
  }, [theme, themeName]);

  const preferencesReady = themePreference !== null && locale !== null;
  const appReady = preferencesReady && initialized && (fontsLoaded || !!fontError);

  return (
    <>
      {appReady && (
        <>
          <StatusBar style={themeName === "dark" ? "light" : "dark"} />
          <NavigationContainer
            theme={navigationTheme}
            onReady={() => setNavigationReady(true)}
          >
            <RootNavigator />
          </NavigationContainer>
        </>
      )}
      {loadFailed && (
        <View style={{ flex: 1, justifyContent: "center", padding: 32, backgroundColor: theme.background }}>
          <Text accessibilityRole="alert" style={{ textAlign: "center", color: theme.text }}>
            {i18n.t("libraryLoadError")}
          </Text>
          <Pressable accessibilityRole="button" onPress={retryLoad} style={{ padding: 16 }}>
            <Text style={{ textAlign: "center", color: theme.primary, fontWeight: "600" }}>
              {i18n.t("retry")}
            </Text>
          </Pressable>
        </View>
      )}
      <LaunchSplash navigationReady={navigationReady || loadFailed} />
    </>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <LanguageProvider>
          <ThemeProvider>
            <MemoStoreProvider>
              <AppContent />
            </MemoStoreProvider>
          </ThemeProvider>
        </LanguageProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
