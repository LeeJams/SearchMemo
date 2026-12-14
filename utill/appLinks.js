function getAppLinks(locale, platform) {
  // The site serves Korean at the root, with English and Japanese translations.
  const prefix = locale === "ko" ? "" : locale === "ja" ? "/ja" : "/en";
  const site = `https://inonoi.com${prefix}`;
  const links = [
    { key: "appWebsite", icon: "info", url: `${site}/apps/searchmemo/` },
    { key: "appSupport", icon: "help-circle", url: `${site}/support/searchmemo/` },
    { key: "privacyPolicy", icon: "shield", url: `${site}/legal/searchmemo/privacy/` },
  ];
  if (platform === "ios") {
    links.push({ key: "appleEula", icon: "file-text", url: `${site}/legal/apple/` });
  }
  return links;
}

module.exports = { getAppLinks };
