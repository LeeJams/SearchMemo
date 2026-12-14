const assert = require("node:assert/strict");
const { getAppLinks } = require("../utill/appLinks");

module.exports = [
  {
    name: "settings use the localized MemoFind pages and only show Apple's license on iOS",
    test() {
      for (const [locale, prefix] of [["ko", ""], ["en", "/en"], ["ja", "/ja"]]) {
        const base = `https://inonoi.com${prefix}`;
        const common = [
          ["appWebsite", `${base}/apps/searchmemo/`],
          ["appSupport", `${base}/support/searchmemo/`],
          ["privacyPolicy", `${base}/legal/searchmemo/privacy/`],
        ];
        const targets = (platform) =>
          getAppLinks(locale, platform).map(({ key, url }) => [key, url]);
        assert.deepEqual(targets("android"), common);
        assert.deepEqual(targets("ios"), [...common, ["appleEula", `${base}/legal/apple/`]]);
      }
    },
  },
  {
    name: "settings fall back to English for languages without localized pages",
    test() {
      for (const locale of ["zh", "de", "ru", "hi", null]) {
        assert.deepEqual(getAppLinks(locale, "ios"), getAppLinks("en", "ios"));
      }
    },
  },
];
