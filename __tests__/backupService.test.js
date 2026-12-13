const assert = require("node:assert/strict");
const babel = require("@babel/core");

const { code } = babel.transformFileSync(require.resolve("../utill/backupService"), {
  configFile: false,
  babelrc: false,
  plugins: [require.resolve("@babel/plugin-transform-modules-commonjs")],
});

function loadExportBackup(write, shareAsync) {
  class File {
    constructor(cache, filename) {
      this.uri = cache + filename;
      this.write = write;
    }
    create() {}
  }
  const dependencies = {
    "expo-document-picker": {},
    "expo-file-system": { File, Paths: { cache: "file:///cache/" } },
    "expo-sharing": { isAvailableAsync: async () => true, shareAsync },
    "./backupModel": require("../utill/backupModel"),
  };
  const services = {};
  new Function("require", "exports", code)((name) => dependencies[name], services);
  return services.exportBackup;
}

module.exports = [
  {
    name: "backup sharing waits for the file write to finish",
    async test() {
      const events = [];
      const exportBackup = loadExportBackup(
        async () => {
          await Promise.resolve();
          events.push("saved");
        },
        async () => events.push("shared")
      );
      await exportBackup({});
      assert.deepEqual(events, ["saved", "shared"]);
    },
  },
  {
    name: "a failed backup write rejects the export without sharing",
    async test() {
      const exportBackup = loadExportBackup(
        async () => { throw new Error("write failed"); },
        async () => assert.fail("An incomplete backup was shared")
      );
      await assert.rejects(exportBackup({}), /write failed/);
    },
  },
];
