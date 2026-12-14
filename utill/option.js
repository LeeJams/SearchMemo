import AsyncStorage from "@react-native-async-storage/async-storage";

const {
  SEARCH_OPTIONS_VERSION,
  defaultSelectedSearchOptions,
  migrateSelectedSearchOptions,
  sanitizeSelectedSearchOptions,
} = require("./optionModel");

const SEARCH_OPTIONS_KEY = "selectedSearchOptions";
const SEARCH_OPTIONS_VERSION_KEY = "selectedSearchOptionsVersion";

// 모든 검색 옵션들 (사용자가 선택할 수 있는 전체 목록)
export const allSearchOptions = [
  // 글로벌
  {
    label: "Google",
    key: "google",
    baseUrl: "https://www.google.com/search?q=",
    region: "global",
  },
  {
    label: "YouTube",
    key: "youtube",
    baseUrl: "https://www.youtube.com/results?search_query=",
    region: "global",
  },
  {
    label: "Bing",
    key: "bing",
    baseUrl: "https://www.bing.com/search?q=",
    region: "global",
  },
  {
    label: "Pinterest",
    key: "pinterest",
    baseUrl: "https://www.pinterest.com/search/pins/?q=",
    region: "global",
  },
  {
    label: "Reddit",
    key: "reddit",
    baseUrl: "https://www.reddit.com/search/?q=",
    region: "global",
  },
  {
    label: "Brave Search",
    key: "brave",
    baseUrl: "https://search.brave.com/search?q=",
    region: "global",
  },
  // Budgets apply to the complete percent-encoded link, not the draft length.
  // These are best-effort handoff limits, not provider guarantees (see docs).
  {
    label: "ChatGPT",
    shortLabel: "GPT",
    key: "chatgpt",
    baseUrl: "https://chatgpt.com",
    appUrl: "https://chatgpt.com/#native", // The home Universal Link requires #native.
    prefillUrl: "https://chatgpt.com/?prompt=",
    prefillUrlLimit: 16000,
    region: "ai",
    copyToClipboard: true, // 클립보드 복사 필요
  },
  {
    label: "Claude",
    key: "claude",
    baseUrl: "https://claude.ai",
    appUrl: "https://claude.ai/new",
    prefillUrl: "https://claude.ai/new?q=",
    prefillUrlLimit: 8000,
    region: "ai",
    copyToClipboard: true, // 클립보드 복사 필요
  },
  {
    label: "Gemini",
    key: "gemini",
    baseUrl: "https://gemini.google.com",
    appUrl: "https://gemini.google.com/app",
    iosAppUrl: "googlegemini://",
    region: "ai",
    copyToClipboard: true, // 클립보드 복사 필요
  },
  {
    label: "Grok",
    key: "grok",
    baseUrl: "https://grok.com",
    appUrl: "https://grok.com/",
    prefillUrl: "https://grok.com/?q=",
    prefillSuffix: "&autoSubmit=false",
    prefillUrlLimit: 7000,
    region: "ai",
    copyToClipboard: true, // 클립보드 복사 필요
  },
  {
    label: "Perplexity",
    key: "perplexity",
    // /search is listed in the provider’s apple-app-site-association file.
    appUrl: "https://www.perplexity.ai/search",
    baseUrl: "https://www.perplexity.ai",
    region: "ai",
    copyToClipboard: true, // 클립보드 복사 필요
  },
  {
    label: "Microsoft Copilot",
    shortLabel: "Copilot",
    key: "copilot",
    baseUrl: "https://copilot.com",
    region: "ai",
    copyToClipboard: true,
  },
  {
    label: "DeepSeek",
    key: "deepseek",
    // Verified in the manifest of https://download.deepseek.com/apk/deepseek.apk.
    androidAppUrl: "dpsk://chat/new",
    baseUrl: "https://chat.deepseek.com",
    region: "ai",
    copyToClipboard: true,
  },
  // 학술 검색
  {
    label: "Google Scholar",
    key: "scholar",
    baseUrl: "https://scholar.google.com/scholar?q=",
    region: "research",
  },
  {
    label: "Semantic Scholar",
    key: "semanticScholar",
    baseUrl: "https://www.semanticscholar.org/search?q=",
    region: "research",
  },
  // 한국
  {
    label: "Naver",
    key: "naver",
    // https://developers.naver.com/docs/utils/mobileapp/ (in-app browser v6).
    appBrowserUrl: "naversearchapp://inappbrowser?version=6&target=new&url=",
    baseUrl: "https://search.naver.com/search.naver?query=",
    region: "kr",
  },
  {
    label: "Daum",
    key: "daum",
    baseUrl: "https://search.daum.net/search?q=",
    region: "kr",
  },
  // 중국
  {
    label: "Baidu",
    key: "baidu",
    baseUrl: "https://www.baidu.com/s?wd=",
    region: "cn",
  },
  // 일본
  {
    label: "Yahoo JP",
    key: "yahoojp",
    baseUrl: "https://search.yahoo.co.jp/search?p=",
    region: "jp",
  },
  // 러시아
  {
    label: "Yandex",
    key: "yandex",
    baseUrl: "https://yandex.com/search/?text=",
    region: "ru",
  },
  // 미국/유럽
  {
    label: "DuckDuckGo",
    key: "duckduckgo",
    baseUrl: "https://duckduckgo.com/?q=",
    region: "us",
  },
  {
    label: "Yahoo",
    key: "yahoo",
    baseUrl: "https://search.yahoo.com/search?p=",
    region: "us",
  },
  // 인도
  {
    label: "Google India",
    key: "googlein",
    baseUrl: "https://www.google.co.in/search?q=",
    region: "in",
  },
  // 독일
  {
    label: "Ecosia",
    key: "ecosia",
    baseUrl: "https://www.ecosia.org/search?method=index&q=",
    region: "de",
  },
];

// 기본 선택된 검색 옵션들 (초기값)
export { defaultSelectedSearchOptions };

export const colorOptions = [
  "#e6e6e6",
  "#fa5252",
  "#fae952",
  "#fab452",
  "#52c2fa",
  "#8452fa",
];

// Bootstrap runs before the memo library is seeded. Keep an unfinished setup
// distinct from an upgrade that already has a library but no saved shortcuts.
const SETUP_KEY = "searchServiceSetup";

export async function loadServicePreferences({ hasLibrary }) {
  try {
    const [[, saved], [, version], [, setup]] = await AsyncStorage.multiGet([
      SEARCH_OPTIONS_KEY,
      SEARCH_OPTIONS_VERSION_KEY,
      SETUP_KEY,
    ]);
    if (saved === null && (setup === "pending" || (!hasLibrary && !setup))) {
      if (!setup) await AsyncStorage.multiSet([[SETUP_KEY, "pending"]]);
      return { keys: defaultSelectedSearchOptions, needsSetup: true };
    }

    const keys = migrateSelectedSearchOptions(saved ? JSON.parse(saved) : null, version);
    if (saved !== JSON.stringify(keys) || version !== SEARCH_OPTIONS_VERSION) {
      await saveSelectedSearchOptions(keys);
    }
    return { keys, needsSetup: false };
  } catch (error) {
    console.warn("Unable to load service preferences", error);
    return { keys: defaultSelectedSearchOptions, needsSetup: false };
  }
}

export async function saveSelectedSearchOptions(selectedKeys) {
  try {
    const keys = sanitizeSelectedSearchOptions(selectedKeys);
    await AsyncStorage.multiSet([
      [SEARCH_OPTIONS_KEY, JSON.stringify(keys)],
      [SEARCH_OPTIONS_VERSION_KEY, SEARCH_OPTIONS_VERSION],
      [SETUP_KEY, "done"],
    ]);
    return keys;
  } catch (error) {
    console.warn("Unable to save service preferences", error);
    return null;
  }
}

export function getServiceGroups(keys) {
  const selected = keys.map((key) => allSearchOptions.find((item) => item.key === key)).filter(Boolean);
  return {
    ai: selected.filter((option) => option.region === "ai"),
    search: selected.filter((option) => option.region !== "ai"),
  };
}

// Start with four services per group, including a local search engine when available.
// Keep extra selections visible even after collapsing the full list.
export function getSetupOptions(locale, selected, expanded) {
  const localSearch = {
    ko: "naver", ja: "yahoojp", zh: "baidu", de: "ecosia", hi: "googlein", ru: "yandex",
  }[locale] || "duckduckgo";
  const initial = [...defaultSelectedSearchOptions, localSearch];
  const remaining = allSearchOptions.filter((item) => !initial.includes(item.key));
  const groups = getServiceGroups([...initial, ...remaining.map((item) => item.key)]);
  for (const group of ["ai", "search"]) {
    if (!expanded[group]) {
      groups[group] = groups[group].filter((item) =>
        initial.includes(item.key) || selected.includes(item.key)
      );
    }
  }
  return groups;
}
