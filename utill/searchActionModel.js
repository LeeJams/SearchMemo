const MAX_SEARCH_URL_LENGTH = 1900;

function encodeQueryWithinBudget(text, budget, fitsAppUrl = () => true) {
  const normalizedText = String(text ?? "")
    .trim()
    .replace(/\s+/gu, " ");
  const characters = [...normalizedText];
  let encodedQuery = "";
  let consumedCharacters = 0;

  for (const character of characters) {
    const encodedCharacter = encodeURIComponent(character);
    if (encodedQuery.length + encodedCharacter.length > budget ||
        !fitsAppUrl(encodedQuery + encodedCharacter)) {
      break;
    }
    encodedQuery += encodedCharacter;
    consumedCharacters += 1;
  }

  return {
    encodedQuery,
    truncated: consumedCharacters < characters.length,
  };
}

function buildAIPrefillUrl(option, text) {
  if (typeof option.prefillUrl !== "string") return null;

  try {
    // Browsers also escape apostrophes in an HTTPS query.
    const encodedText = encodeURIComponent(text).replace(/'/g, "%27");
    const url = option.prefillUrl + encodedText + (option.prefillSuffix || "");
    // Send the complete memo or keep the clipboard flow; never prefill a fragment.
    const limit = option.prefillUrlLimit ?? MAX_SEARCH_URL_LENGTH;
    return url.length <= limit ? url : null;
  } catch {
    // A malformed UTF-16 string can still be copied, even when it cannot be URL-encoded.
    return null;
  }
}

function buildSearchLaunchPlan(option, memoText, platform) {
  if (!option || typeof option.baseUrl !== "string") {
    throw new TypeError("A search option with a baseUrl is required.");
  }

  const mobile = platform === "ios" || platform === "android";
  const appUrl = mobile
    ? (platform === "ios" ? option.iosAppUrl : option.androidAppUrl) || option.appUrl
    : null;

  if (option.copyToClipboard) {
    const text = String(memoText ?? "");
    const prefillUrl = buildAIPrefillUrl(option, text);
    return {
      url: prefillUrl || appUrl || option.baseUrl,
      appUrl: appUrl && !appUrl.startsWith("https://") ? appUrl : null,
      fallbackUrl: (prefillUrl || appUrl) ? option.baseUrl : null,
      clipboardText: text,
      prefill: Boolean(prefillUrl),
      truncated: false,
    };
  }

  const queryBudget = Math.max(
    0,
    MAX_SEARCH_URL_LENGTH - option.baseUrl.length
  );
  const buildAppUrl = (query) => {
    if (!mobile) return null;
    if (option.appBrowserUrl) return option.appBrowserUrl + encodeURIComponent(option.baseUrl + query);
    return null;
  };
  const { encodedQuery, truncated } = encodeQueryWithinBudget(
    memoText,
    queryBudget,
    (query) => (buildAppUrl(query)?.length || 0) <= MAX_SEARCH_URL_LENGTH
  );

  return {
    url: `${option.baseUrl}${encodedQuery}`,
    appUrl: buildAppUrl(encodedQuery),
    clipboardText: null,
    truncated,
  };
}

class MemoCopyError extends Error {}

async function copyMemoText(text, copyText) {
  if (typeof copyText !== "function") {
    throw new TypeError("copyText is required for clipboard launch plans.");
  }
  try {
    if ((await copyText(text)) === false) {
      throw new Error("Clipboard unavailable");
    }
  } catch (error) {
    throw new MemoCopyError(error?.message || "Clipboard unavailable");
  }
}

async function executeSearchLaunch(
  plan,
  { copyText, openUrl, afterCopy } = {}
) {
  if (!plan || typeof plan.url !== "string" || typeof openUrl !== "function") {
    throw new TypeError("A launch plan and openUrl function are required.");
  }

  if (plan.clipboardText !== null) {
    await copyMemoText(plan.clipboardText, copyText);
    // A cancelled preview must stop the handoff, including all fallback URLs.
    if (afterCopy && (await afterCopy(plan)) === false) return false;
  }

  // A successful app handoff must never also open a browser.
  if (plan.appUrl && plan.appUrl !== plan.url) {
    try {
      await openUrl(plan.appUrl);
      return;
    } catch {
      // Missing/disabled apps continue with the normal web launch below.
    }
  }

  try {
    await openUrl(plan.url);
  } catch (error) {
    if (!plan.fallbackUrl || plan.fallbackUrl === plan.url) {
      throw error;
    }
    await openUrl(plan.fallbackUrl);
  }
}

module.exports = {
  MAX_SEARCH_URL_LENGTH,
  MemoCopyError,
  copyMemoText,
  buildSearchLaunchPlan,
  executeSearchLaunch,
};
