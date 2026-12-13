import "expo-sqlite/localStorage/install";

const {
  createFolder,
  renameFolder,
  migrateFolderCollection,
} = require("./folderModel");

const FOLDERS_STORAGE_KEY = "memofind.folders.v2";
const LEGACY_FOLDERS_KEY = "memofind.folders.v1";

export async function getFolders() {
  const stored = localStorage.getItem(FOLDERS_STORAGE_KEY);
  const value = stored ?? localStorage.getItem(LEGACY_FOLDERS_KEY);
  const folders = value === null ? [] : JSON.parse(value);
  if (!Array.isArray(folders)) throw new Error("invalid-stored-folders");
  return { folders, legacy: stored === null };
}

export async function storeFolders(folders) {
  try {
    localStorage.setItem(
      FOLDERS_STORAGE_KEY,
      JSON.stringify(migrateFolderCollection(folders))
    );
    return true;
  } catch (error) {
    console.error("Failed to store folders", error);
    return false;
  }
}

export function buildFolder(folderData) {
  return createFolder(folderData);
}

export function buildRenamedFolder(existingFolder, name) {
  return renameFolder(existingFolder, name);
}
