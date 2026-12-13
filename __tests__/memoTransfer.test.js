const assert = require("node:assert/strict");
const babel = require("@babel/core");

function loadTransfer(file, { share, navigator } = {}) {
  const { code } = babel.transformFileSync(require.resolve(file), {
    configFile: false,
    babelrc: false,
    plugins: [require.resolve("@babel/plugin-transform-modules-commonjs")],
  });
  const dependencies = {
    "expo-clipboard": {
      setStringAsync: () => assert.fail("Sharing must not overwrite the clipboard"),
    },
    "react-native": { Share: { share } },
  };
  const transfer = {};
  new Function("require", "exports", "navigator", code)(
    (name) => dependencies[name],
    transfer,
    navigator
  );
  return transfer;
}

const content = "메모 🔎\n& ".repeat(2500);

module.exports = [
  {
    name: "native share passes the full 20,000-character text to the system once",
    async test() {
      const events = [];
      const transfer = loadTransfer("../utill/memoTransfer", {
        share: async (data) => events.push(data),
      });
      assert.equal(content.length, 20000);
      assert.equal(transfer.canShareText, true);
      await transfer.shareMemoText(content);
      assert.deepEqual(events, [{ message: content }]);
    },
  },
  {
    name: "web share uses only text and preserves the browser's cancel signal",
    async test() {
      const events = [];
      const transfer = loadTransfer("../utill/memoTransfer.web", {
        navigator: {
          share: async (data) => {
            events.push(data);
            throw new DOMException("Cancelled", "AbortError");
          },
        },
      });
      assert.equal(transfer.canShareText, true);
      await assert.rejects(transfer.shareMemoText(content), { name: "AbortError" });
      assert.deepEqual(events, [{ text: content }]);
    },
  },
  {
    name: "web browsers without a system share sheet report text sharing unavailable",
    test() {
      const transfer = loadTransfer("../utill/memoTransfer.web", { navigator: {} });
      assert.equal(transfer.canShareText, false);
    },
  },
];
