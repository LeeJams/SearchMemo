const assert = require("node:assert/strict");
const path = require("node:path");
const babel = require("@babel/core");
const {
  SEARCH_OPTIONS_VERSION,
  defaultSelectedSearchOptions,
  migrateSelectedSearchOptions,
  sanitizeSelectedSearchOptions,
} = require("../utill/optionModel");
const { buildSearchLaunchPlan } = require("../utill/searchActionModel");

function loadOptionServices(selectedKeys) {
  const storage = new Map(selectedKeys ? [
    ["selectedSearchOptions", JSON.stringify(selectedKeys)],
    ["selectedSearchOptionsVersion", SEARCH_OPTIONS_VERSION],
  ] : []);
  const asyncStorage = {
    multiGet: async (keys) => keys.map((key) => [key, storage.get(key) ?? null]),
    multiSet: async (entries) => entries.forEach(([key, value]) => storage.set(key, value)),
  };
  const { code } = babel.transformFileSync(path.join(__dirname, "../utill/option.js"), {
    configFile: false,
    babelrc: false,
    plugins: [require.resolve("@babel/plugin-transform-modules-commonjs")],
  });
  const loaded = { exports: {} };
  new Function("require", "module", "exports", code)((name) => {
    if (name === "@react-native-async-storage/async-storage") return asyncStorage;
    if (name === "./optionModel") return require("../utill/optionModel");
    throw new Error(`Unexpected dependency: ${name}`);
  }, loaded, loaded.exports);
  return { services: loaded.exports, storage };
}

module.exports = [
  {
    name: "sanitizeSelectedSearchOptions removes unknown keys and keeps at least one default",
    test() {
      assert.deepEqual(sanitizeSelectedSearchOptions(["google", "unknown", "google"]), ["google"]);
      const expectedDefaults = ["chatgpt", "claude", "gemini", "grok", "google", "youtube", "bing"];
      assert.deepEqual(defaultSelectedSearchOptions, expectedDefaults);
      assert.deepEqual(sanitizeSelectedSearchOptions([]), expectedDefaults);
      assert.deepEqual(sanitizeSelectedSearchOptions("bad"), expectedDefaults);
    },
  },
  {
    name: "sanitizeSelectedSearchOptions preserves intentional user deselection of default options",
    test() {
      assert.deepEqual(sanitizeSelectedSearchOptions(["youtube", "google"]), ["youtube", "google"]);
    },
  },
  {
    name: "legacy default preferences migrate once to include all four primary AI services",
    test() {
      const legacyDefaults = ["google", "youtube", "bing", "chatgpt", "gemini", "perplexity"];
      assert.deepEqual(
        migrateSelectedSearchOptions(legacyDefaults, null),
        defaultSelectedSearchOptions
      );
      assert.deepEqual(
        migrateSelectedSearchOptions(legacyDefaults, SEARCH_OPTIONS_VERSION),
        legacyDefaults
      );
      assert.deepEqual(
        migrateSelectedSearchOptions(["google", "claude"], null),
        ["google", "claude"]
      );
      const previousDefaults = [...defaultSelectedSearchOptions, "perplexity"];
      assert.deepEqual(
        migrateSelectedSearchOptions(previousDefaults, "2"),
        defaultSelectedSearchOptions
      );
      assert.deepEqual(
        migrateSelectedSearchOptions(previousDefaults, SEARCH_OPTIONS_VERSION),
        previousDefaults
      );
      assert.deepEqual(
        migrateSelectedSearchOptions(["perplexity", "deepseek", "google"], "2"),
        ["perplexity", "deepseek", "google"]
      );
    },
  },
  {
    name: "first launch offers defaults and unfinished setup survives the library being created",
    async test() {
      const { services, storage } = loadOptionServices();
      const initial = await services.loadServicePreferences({ hasLibrary: false });
      assert.deepEqual(initial, { keys: defaultSelectedSearchOptions, needsSetup: true });
      assert.equal(storage.has("selectedSearchOptions"), false);
      assert.deepEqual(await services.loadServicePreferences({ hasLibrary: true }), initial);
      await services.saveSelectedSearchOptions(["claude", "naver"]);
      assert.deepEqual(await services.loadServicePreferences({ hasLibrary: true }), {
        keys: ["claude", "naver"], needsSetup: false,
      });
    },
  },
  {
    name: "accepting defaults completes setup with four AI and three search services",
    async test() {
      const { services, storage } = loadOptionServices();
      const initial = await services.loadServicePreferences({ hasLibrary: false });
      await services.saveSelectedSearchOptions(initial.keys);
      const saved = await services.loadServicePreferences({ hasLibrary: false });
      assert.equal(saved.needsSetup, false);
      const groups = services.getServiceGroups(saved.keys);
      assert.deepEqual(groups.ai.map((option) => option.key), [
        "chatgpt", "claude", "gemini", "grok",
      ]);
      assert.deepEqual(groups.search.map((option) => option.key), ["google", "youtube", "bing"]);
      assert.deepEqual(JSON.parse(storage.get("selectedSearchOptions")), defaultSelectedSearchOptions);
    },
  },
  {
    name: "upgrades with existing notes or service choices bypass first-run setup",
    async test() {
      const { services } = loadOptionServices();
      const result = await services.loadServicePreferences({ hasLibrary: true });
      assert.deepEqual(result, { keys: defaultSelectedSearchOptions, needsSetup: false });
      const keys = ["deepseek", "google", "claude", "copilot", "scholar", "perplexity", "grok"];
      const existing = loadOptionServices(keys).services;
      const saved = await existing.loadServicePreferences({ hasLibrary: false });
      assert.deepEqual(saved, { keys, needsSetup: false });
      const groups = existing.getServiceGroups(saved.keys);
      assert.deepEqual(groups.ai.map((option) => option.key), [
        "deepseek", "claude", "copilot", "perplexity", "grok",
      ]);
      assert.deepEqual(groups.search.map((option) => option.key), ["google", "scholar"]);
      assert.ok(groups.ai.every((option) => option.region === "ai"));
      assert.ok(groups.search.every((option) => option.region !== "ai"));
    },
  },
  {
    name: "setup includes local choices, exposes the full catalog and keeps selections when collapsed",
    test() {
      const { services } = loadOptionServices();
      for (const locale of ["ko", "en", "ja", "de", "ru", "hi", "zh"]) {
        const initial = services.getSetupOptions(locale, defaultSelectedSearchOptions, {});
        assert.equal(initial.ai.length, 4);
        assert.equal(initial.search.length, 4);
        if (locale === "ko") assert.equal(initial.search[3].key, "naver");
        const all = services.getSetupOptions(locale, [], { ai: true, search: true });
        assert.deepEqual([...all.ai, ...all.search].map((o) => o.key).sort(),
          services.allSearchOptions.map((o) => o.key).sort());
        const collapsed = services.getSetupOptions(locale, ["scholar", "deepseek"], {});
        assert.ok(collapsed.ai.some((o) => o.key === "deepseek"));
        assert.ok(collapsed.search.some((o) => o.key === "scholar"));
      }
    },
  },
  {
    name: "configured AI link budgets include the full URL and never send partial text",
    test() {
      const { services } = loadOptionServices();
      for (const [key, limit, param] of [
        ["chatgpt", 16000, "prompt"],
        ["claude", 8000, "q"],
        ["grok", 7000, "q"],
      ]) {
        const option = services.allSearchOptions.find((item) => item.key === key);
        const available = limit - option.prefillUrl.length - (option.prefillSuffix || "").length;
        const mixed = "한글 📝 &?#/+'\n끝";
        const encodedLength = encodeURIComponent(mixed).replace(/'/g, "%27").length;
        for (const platform of ["ios", "android", "web"]) {
          for (const text of [
            "a".repeat(available),
            "한".repeat(Math.floor(available / 9)),
            "🔎".repeat(Math.floor(available / 12)),
            mixed + "x".repeat(available - encodedLength),
          ]) {
            const plan = buildSearchLaunchPlan(option, text, platform);
            assert.equal(plan.prefill, true);
            assert.ok(plan.url.length <= limit);
            assert.equal(new URL(plan.url).searchParams.get(param), text);
            assert.equal(plan.clipboardText, text);
            const longer = text + Array.from(text)[0];
            const overflow = buildSearchLaunchPlan(option, longer, platform);
            assert.equal(overflow.prefill, false);
            assert.equal(overflow.url, platform === "web" ? option.baseUrl : option.appUrl);
            assert.equal(overflow.clipboardText, longer);
            assert.equal(overflow.truncated, false);
          }
        }
      }
    },
  },
  {
    name: "only verified AI providers prefill drafts while retaining native app fallbacks",
    test() {
      const { services } = loadOptionServices();
      const text = "메모 원문\n한글 📝 &?#/+";
      const providers = { chatgpt: "prompt", claude: "q", grok: "q" };
      for (const [key, parameter] of Object.entries(providers)) {
        const option = services.allSearchOptions.find((item) => item.key === key);
        for (const platform of ["ios", "android"]) {
          const plan = buildSearchLaunchPlan(option, text, platform);
          const url = new URL(plan.url);
          assert.equal(url.searchParams.get(parameter), text);
          assert.equal(plan.clipboardText, text);
          assert.equal(plan.fallbackUrl, option.baseUrl);
          if (key === "chatgpt") assert.equal(url.searchParams.has("q"), false);
          if (key === "grok") assert.equal(url.searchParams.get("autoSubmit"), "false");
        }
      }
      for (const key of ["gemini", "perplexity", "copilot", "deepseek"]) {
        const option = services.allSearchOptions.find((item) => item.key === key);
        assert.equal(option.prefillUrl, undefined);
        const plan = buildSearchLaunchPlan(option, text, "ios");
        assert.equal(plan.prefill, false);
        assert.equal(plan.url, option.iosAppUrl || option.appUrl || option.baseUrl);
        assert.equal(plan.clipboardText, text);
      }
    },
  },
  {
    name: "AI-only and search-only preferences keep the other service area empty",
    async test() {
      const { services } = loadOptionServices(["chatgpt", "deepseek"]);
      const saved = await services.loadServicePreferences({ hasLibrary: true });
      const first = services.getServiceGroups(saved.keys);
      assert.deepEqual(first.search, []);
      assert.deepEqual(first.ai.map((o) => o.key), ["chatgpt", "deepseek"]);
      const keys = await services.saveSelectedSearchOptions(["google"]);
      const second = services.getServiceGroups(keys);
      assert.deepEqual(second.ai, []);
      assert.deepEqual(second.search.map((o) => o.key), ["google"]);
    },
  },
];
