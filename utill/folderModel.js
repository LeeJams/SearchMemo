const { PROMPTS_FOLDER_ID } = require("./memoModel");

const FOLDER_SCHEMA_VERSION = 1;
const MEMOS_FOLDER_ID = "memos";

function normalizeFolderName(name) {
  return typeof name === "string" ? name.trim() : "";
}

function createIsoTimestamp(now = () => new Date()) {
  const value = now();
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function normalizeTimestamp(value, fallback) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed.toISOString();
}

function createFolderId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `folder-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function createFolder(
  folderData,
  { now = () => new Date(), idFactory = createFolderId } = {}
) {
  const name = normalizeFolderName(folderData?.name);
  if (!name) {
    throw new Error("folder-name-required");
  }
  const timestamp = createIsoTimestamp(now);
  return {
    schemaVersion: FOLDER_SCHEMA_VERSION,
    id: String(idFactory()),
    name,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function renameFolder(existingFolder, name, { now = () => new Date() } = {}) {
  const normalizedName = normalizeFolderName(name);
  if (!normalizedName) {
    throw new Error("folder-name-required");
  }
  const updatedAt = createIsoTimestamp(now);
  const renamed = {
    ...existingFolder,
    schemaVersion: FOLDER_SCHEMA_VERSION,
    name: normalizedName,
    createdAt: existingFolder?.createdAt || updatedAt,
    updatedAt,
  };
  delete renamed.nameKey;
  return renamed;
}

function migrateFolder(folder, { now = () => new Date() } = {}) {
  if (!folder || typeof folder !== "object") {
    return null;
  }
  const name = normalizeFolderName(folder.name);
  if (!name) {
    return null;
  }
  const fallback = createIsoTimestamp(now);
  const createdAt = normalizeTimestamp(folder.createdAt, fallback);
  const updatedAt = normalizeTimestamp(folder.updatedAt, createdAt);
  return {
    schemaVersion: FOLDER_SCHEMA_VERSION,
    id: String(folder.id || createFolderId()),
    name,
    ...([MEMOS_FOLDER_ID, PROMPTS_FOLDER_ID].includes(folder.nameKey)
      ? { nameKey: folder.nameKey }
      : {}),
    createdAt,
    updatedAt,
  };
}

function migrateFolderCollection(folders, options, aliases) {
  if (!Array.isArray(folders)) {
    return [];
  }
  const names = new Map();
  const ids = new Set(["all"]);
  return folders
    .map((folder) => migrateFolder(folder, options))
    .filter((folder) => {
      if (!folder) return false;
      const key = folder.name.toLocaleLowerCase();
      if (ids.has(folder.id)) return false;
      // A merged backup may use a different ID for a folder with the same name.
      if (names.has(key)) {
        aliases?.set(folder.id, names.get(key));
        return false;
      }
      ids.add(folder.id);
      names.set(key, folder.id);
      return true;
    });
}

// Built-in names follow the app language until the user renames them.
function localizeFolders(folders, labels) {
  let changed = false;
  const localized = folders.map((folder) => {
    const name = labels[folder.nameKey];
    if (!name || folder.name === name || !isFolderNameAvailable(folders, name, folder.id)) {
      return folder;
    }
    changed = true;
    return { ...folder, name };
  });
  return changed ? localized : folders;
}

// The old folder list omitted Memos (null) and migrated Prompts ("prompts").
function prepareLibrary({ folders = [], memos = [], legacy = false }, labels, options) {
  const aliases = new Map();
  const list = localizeFolders(migrateFolderCollection(folders, options, aliases), labels);
  function ensureFolder(key, index) {
    const existing =
      list.find((item) => item.id === key) ||
      list.find(
        (item) => item.name.toLocaleLowerCase() === labels[key].toLocaleLowerCase()
      );
    if (existing) {
      if (legacy && key === MEMOS_FOLDER_ID) {
        list.splice(list.indexOf(existing), 1);
        list.unshift(existing);
      }
      return existing.id;
    }
    const folder = createFolder(
      { name: labels[key] },
      { ...options, idFactory: () => key }
    );
    list.splice(index, 0, { ...folder, nameKey: key });
    return key;
  }

  const unfiledId =
    legacy || !list.length
      ? ensureFolder(MEMOS_FOLDER_ID, 0)
      : list.find((folder) => folder.id === MEMOS_FOLDER_ID)?.id || list[0].id;
  const promptsId = memos.some((memo) => memo.folderId === PROMPTS_FOLDER_ID)
    ? ensureFolder(PROMPTS_FOLDER_ID, 1)
    : null;
  const ids = new Set(list.map((folder) => folder.id));
  return {
    folders: list,
    memos: memos.map((memo) => {
      if (ids.has(memo.folderId)) return memo;
      const folderId =
        aliases.get(memo.folderId) ??
        (memo.folderId === PROMPTS_FOLDER_ID ? promptsId : unfiledId);
      return { ...memo, folderId };
    }),
  };
}

function moveFolder(folders, id, offset) {
  const from = folders.findIndex((folder) => folder.id === id);
  const to = from + offset;
  if (from < 0 || Math.abs(offset) !== 1 || to < 0 || to >= folders.length) {
    return folders;
  }
  const next = [...folders];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

function folderDeletionTarget(folders, id) {
  if (folders.length <= 1 || !folders.some((folder) => folder.id === id)) return null;
  return folders.find((folder) => folder.id !== id);
}

function parseStoredFolders(value, options) {
  if (!value) {
    return [];
  }
  try {
    return migrateFolderCollection(JSON.parse(value), options);
  } catch (error) {
    return [];
  }
}

function isFolderNameAvailable(folders, name, excludingId = null) {
  const key = normalizeFolderName(name).toLocaleLowerCase();
  if (!key) {
    return false;
  }
  return !folders.some(
    (folder) =>
      folder.id !== excludingId &&
      normalizeFolderName(folder.name).toLocaleLowerCase() === key
  );
}

module.exports = {
  FOLDER_SCHEMA_VERSION,
  MEMOS_FOLDER_ID,
  prepareLibrary,
  localizeFolders,
  moveFolder,
  folderDeletionTarget,
  normalizeFolderName,
  createFolder,
  renameFolder,
  migrateFolderCollection,
  parseStoredFolders,
  isFolderNameAvailable,
};
