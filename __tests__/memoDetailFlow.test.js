const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const {
  MEMO_HOME_ROUTE,
  MEMO_DETAIL_ROUTE,
  INITIAL_MEMO_DETAIL_FLOW,
  memoDetailFlowReducer,
  buildMemoDetailRoute,
} = require("../utill/memoDetailFlow");

const readSource = (relativePath) =>
  fs.readFileSync(path.join(__dirname, relativePath), "utf8");

module.exports = [
  {
    name: "opening a memo builds a detail route instead of a modal flag",
    test: () => {
      assert.equal(MEMO_HOME_ROUTE, "MemoHome");
      assert.equal(MEMO_DETAIL_ROUTE, "MemoDetail");
      assert.deepEqual(buildMemoDetailRoute({ id: "memo-1" }), [
        "MemoDetail",
        { memoId: "memo-1" },
      ]);
      assert.equal(buildMemoDetailRoute(null), null);
      assert.equal(buildMemoDetailRoute({}), null);
      assert.equal("detailVisible" in INITIAL_MEMO_DETAIL_FLOW, false);
    },
  },
  {
    name: "the editor overlays any screen and remembers its target memo",
    test: () => {
      const editingState = memoDetailFlowReducer(INITIAL_MEMO_DETAIL_FLOW, {
        type: "openEditor",
        memoId: "memo-1",
      });
      assert.deepEqual(editingState, {
        editorVisible: true,
        editingMemoId: "memo-1",
        editorFolderId: null,
      });

      assert.deepEqual(
        memoDetailFlowReducer(INITIAL_MEMO_DETAIL_FLOW, {
          type: "openEditor",
          folderId: "folder-1",
        }),
        {
          editorVisible: true,
          editingMemoId: null,
          editorFolderId: "folder-1",
        }
      );

      assert.deepEqual(
        memoDetailFlowReducer(editingState, { type: "closeEditor" }),
        INITIAL_MEMO_DETAIL_FLOW
      );
      assert.deepEqual(
        memoDetailFlowReducer(editingState, { type: "closeAll" }),
        INITIAL_MEMO_DETAIL_FLOW
      );
    },
  },
  {
    name: "the service Dock starts expanded on memo detail and stays off the home page",
    test: () => {
      const detailSource = readSource("../components/memo/MemoDetailScreen.js");
      assert.match(detailSource, /<ServiceDock/);
      assert.match(
        readSource("../components/memo/ServiceDock.js"),
        /\[expanded, setExpanded\] = useState\(true\)/
      );
      assert.doesNotMatch(
        readSource("../components/memo/MemoHomeScreen.js"),
        /<ServiceDock/
      );
    },
  },
  {
    name: "memo detail is a swipe-dismissable stack screen, not a modal",
    test: () => {
      const detailSource = readSource("../components/memo/MemoDetailScreen.js");
      const navigatorSource = readSource(
        "../components/navigation/RootNavigator.js"
      );
      const homeSource = readSource("../components/memo/MemoHomeScreen.js");

      assert.doesNotMatch(detailSource, /<Modal\b/);
      assert.match(detailSource, /navigation\.goBack\(\)/);
      assert.match(navigatorSource, /createNativeStackNavigator/);
      assert.match(navigatorSource, /gestureEnabled: true/);
      assert.match(navigatorSource, /fullScreenGestureEnabled: true/);
      assert.match(navigatorSource, /name=\{MEMO_DETAIL_ROUTE\}/);
      assert.match(homeSource, /navigation\.navigate\(\.\.\.route\)/);

      assert.equal(
        fs.existsSync(
          path.join(__dirname, "../components/modal/MemoDetailModal.js")
        ),
        false
      );
    },
  },
  {
    name: "detail keeps delete, edit, copy and text sharing in the toolbar",
    test: () => {
      const detailSource = readSource("../components/memo/MemoDetailScreen.js");
      const optionSource = readSource("../utill/option.js");

      const deleteIndex = detailSource.indexOf('icon="trash-2"');
      const modifyIndex = detailSource.indexOf('icon="edit-2"');
      const copyIndex = detailSource.indexOf(
        'icon={copied ? "check" : "copy"}'
      );
      const shareIndex = detailSource.indexOf('icon="share"');

      assert.ok(deleteIndex > -1);
      assert.ok(deleteIndex < modifyIndex);
      assert.ok(modifyIndex < copyIndex);
      assert.ok(copyIndex < shareIndex);

      const headerStart = detailSource.indexOf("<ScreenHeader");
      assert.ok(headerStart >= 0);
      const headerSource = detailSource.slice(headerStart, detailSource.indexOf("<ScrollView"));
      assert.doesNotMatch(headerSource, /openEditor/);
      assert.match(detailSource, /label=\{i18n\.t\("shareFullMemo"\)\}/);
      assert.match(detailSource, /destructive/);

      assert.doesNotMatch(optionSource, /getFixedActionOptions/);
    },
  },
  {
    name: "the Dock floats over the full-width memo and leaves the toolbar in place",
    test() {
      const detail = readSource("../components/memo/MemoDetailScreen.js");
      const dock = detail.indexOf("<ServiceDock");
      assert.ok(dock > detail.indexOf("</ScrollView>") && dock < detail.indexOf("styles.actionDock"));
      assert.match(detail, /<ScrollView\s+style=\{styles\.scroll\}/);
      assert.match(detail, /content: \{\s+paddingHorizontal: 22,/);
      assert.match(readSource("../components/memo/ServiceDock.js"), /edge: \{\s+position: "absolute"/);
      assert.match(detail, /await shareMemoText\(text\)/);
      assert.match(detail, /onPress=\{share\}/);
      assert.doesNotMatch(detail, /shareMemoFile|aiRows|AIShortcut/);
    },
  },
  {
    name: "memo and service editors keep the same actions below the editable content",
    test() {
      const editor = readSource("../components/modal/MemoInputModal.js");
      const settings = readSource("../components/settings/SearchOptionsScreen.js");
      assert.ok(editor.indexOf("<TextInput") < editor.indexOf("<FormActions"));
      assert.ok(settings.indexOf("</ScrollView>") < settings.indexOf("<FormActions"));
      const actions = readSource("../components/ui/FormActions.js");
      assert.match(actions, /onPress=\{onCancel\}[\s\S]*onPress=\{onSave\}/);
    },
  },
  {
    name: "selecting a service passes the launch request through without folding the Dock",
    test() {
      const dock = readSource("../components/memo/ServiceDock.js");
      assert.match(dock, /<DockItems\b[^>]*onSelect=\{onSelect\}/);
      assert.match(dock, /<DockIcon\b[^>]*onSelect=\{onSelect\}/);
      assert.match(dock, /onPress=\{\(\) => onSelect\(option\)\}/);
    },
  },
  {
    name: "the Dock scrolls selected icons and only opens the settings panel for edits",
    test: () => {
      const dock = readSource("../components/memo/ServiceDock.js");
      assert.match(dock, /<ScrollView[\s\S]*groups\.ai, groups\.search[\s\S]*<\/ScrollView>/);
      assert.match(dock, /searchIconMap\[option\.key\]/);
      assert.match(dock, /accessibilityLabel=\{option\.label\}/);
      assert.match(dock, /onLongPress=/);
      assert.match(dock, /aria-expanded=\{false\}/);
      assert.match(dock, /aria-expanded=\{true\}/);
      assert.match(dock, /hardwareBackPress/);
      assert.match(dock, /<RightPanel visible=\{editing\}/);
      assert.match(dock, /<SearchOptionsScreen/);
      assert.doesNotMatch(dock, /modifyMemo|deleteMemo|shareMemoText|linkInput|modeLabel/);
    },
  },
  {
    name: "first-run setup and subsequent editing share the same service selection screen",
    test: () => {
      const root = readSource("../components/navigation/RootNavigator.js");
      const settings = readSource("../components/settings/SettingsScreen.js");
      assert.match(root, /services\.needsSetup/);
      assert.match(root, /<SearchOptionsScreen firstRun/);
      assert.match(settings, /<SearchOptionsScreen onClose/);
    },
  },
];
