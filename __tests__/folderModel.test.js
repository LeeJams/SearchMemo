const assert = require("node:assert/strict");
const {
  FOLDER_SCHEMA_VERSION,
  createFolder,
  renameFolder,
  migrateFolderCollection,
  isFolderNameAvailable,
  prepareLibrary,
  localizeFolders,
  moveFolder,
  folderDeletionTarget,
  parseStoredFolders,
} = require("../utill/folderModel");

const fixedNow = () => new Date("2026-07-24T01:00:00.000Z");
const labels = { memos: "Memos", prompts: "Prompts" };
const korean = { memos: "메모", prompts: "프롬프트" };
const work = { id: "work", name: "Work" };
const travel = { id: "travel", name: "Travel" };
const prepare = (data) => prepareLibrary(data, labels, { now: fixedNow });

module.exports = [
  {
    name: "legacy memo and prompt filters become folders without changing note contents or dates",
    test() {
      const memos = [null, "prompts", "work"].map((folderId, index) => ({
        id: String(index),
        text: "기존 메모 " + index,
        updatedAt: "2025-04-02T01:00:00.000Z",
        folderId,
      }));
      const library = prepare({ folders: [work], memos, legacy: true });
      assert.deepEqual(
        library.folders.map((folder) => folder.name),
        ["Memos", "Prompts", "Work"]
      );
      assert.deepEqual(library.memos, [
        { ...memos[0], folderId: "memos" },
        ...memos.slice(1),
      ]);
      assert.deepEqual(prepare(library), library);
    },
  },
  {
    name: "a single real folder is required even in an empty library",
    test() {
      const { folders } = prepare({});
      assert.deepEqual(
        folders.map((folder) => folder.id),
        ["memos"]
      );
      assert.equal(folderDeletionTarget(folders, "memos"), null);
      assert.equal(folderDeletionTarget([work, travel], "missing"), null);
    },
  },
  {
    name: "migration reuses a matching user folder and protects custom names after language changes",
    test() {
      const library = prepare({
        legacy: true,
        folders: [work, { id: "existing", name: "memos" }],
        memos: [{ folderId: null }],
      });
      assert.deepEqual(
        library.folders.map((folder) => folder.id),
        ["existing", "work"]
      );
      assert.equal(library.memos[0].folderId, "existing");
      assert.equal(localizeFolders(library.folders, korean)[0].name, "memos");
      const localized = localizeFolders(prepare({}).folders, korean);
      assert.equal(localized[0].name, "메모");
      const renamed = renameFolder(localized[0], "일기", { now: fixedNow });
      assert.equal(prepare({ folders: [renamed] }).folders[0].name, "일기");
    },
  },
  {
    name: "reordering persists and sets the first remaining folder as the deletion target",
    test() {
      const { folders } = prepare({ folders: [work, travel], legacy: true });
      const moved = moveFolder(folders, "work", -1);
      assert.deepEqual(moveFolder(folders, "memos", 1), moved);
      assert.equal(moveFolder(moved, "work", -1), moved);
      assert.equal(moveFolder(moved, "travel", 1), moved);
      assert.equal(moveFolder(moved, "missing", 1), moved);
      assert.deepEqual(parseStoredFolders(JSON.stringify(moved)), moved);
      assert.equal(folderDeletionTarget(moved, "memos").id, "work");
      assert.equal(folderDeletionTarget(moved, "work").id, "memos");
      assert.equal(folders[0].id, "memos");
    },
  },
  {
    name: "deleted Memos stays deleted and unfiled notes use the remaining default",
    test() {
      const { folders, memos } = prepare({
        folders: [travel, work],
        memos: [{ folderId: null }, { folderId: "memos" }, { folderId: "work" }],
      });
      assert.deepEqual(
        folders.map((folder) => folder.id),
        ["travel", "work"]
      );
      assert.deepEqual(
        memos.map((memo) => memo.folderId),
        ["travel", "travel", "work"]
      );
    },
  },
  {
    name: "notes from duplicate backup folder names remain in the matching folder",
    test() {
      const { folders, memos } = prepare({
        folders: [work, travel, { id: "other", name: " travel " }],
        memos: [{ folderId: "other" }],
      });
      assert.equal(folders.length, 2);
      assert.equal(memos[0].folderId, "travel");
    },
  },
  {
    name: "folder creation trims names and writes stable schema fields",
    test() {
      const folder = createFolder(
        { name: "  업무 자료  " },
        { now: fixedNow, idFactory: () => "folder-1" }
      );
      assert.deepEqual(folder, {
        schemaVersion: FOLDER_SCHEMA_VERSION,
        id: "folder-1",
        name: "업무 자료",
        createdAt: "2026-07-24T01:00:00.000Z",
        updatedAt: "2026-07-24T01:00:00.000Z",
      });
    },
  },
  {
    name: "folder rename preserves creation date and rejects blank names",
    test() {
      const folder = createFolder(
        { name: "업무" },
        {
          now: () => new Date("2026-01-01T00:00:00.000Z"),
          idFactory: () => "folder-2",
        }
      );
      const renamed = renameFolder(folder, " 프로젝트 ", { now: fixedNow });
      assert.equal(renamed.name, "프로젝트");
      assert.equal(renamed.createdAt, "2026-01-01T00:00:00.000Z");
      assert.equal(renamed.updatedAt, "2026-07-24T01:00:00.000Z");
      assert.throws(
        () => renameFolder(folder, "  ", { now: fixedNow }),
        /folder-name-required/
      );
    },
  },
  {
    name: "folder names are unique ignoring case and invalid saved folders are dropped",
    test() {
      const folders = migrateFolderCollection([
        {
          schemaVersion: 1,
          id: "one",
          name: "Work",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        {
          schemaVersion: 1,
          id: "two",
          name: " work ",
          createdAt: "2026-01-02T00:00:00.000Z",
          updatedAt: "2026-01-02T00:00:00.000Z",
        },
        { id: "bad", name: " " },
      ]);
      assert.equal(folders.length, 1);
      assert.equal(folders[0].name, "Work");
      assert.equal(isFolderNameAvailable(folders, "WORK"), false);
      assert.equal(isFolderNameAvailable(folders, "Personal"), true);
    },
  },
];
