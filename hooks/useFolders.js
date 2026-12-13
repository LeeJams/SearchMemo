import { useEffect, useState } from "react";
import {
  buildFolder,
  buildRenamedFolder,
  storeFolders,
} from "../utill/folder";

const { moveFolder, isFolderNameAvailable } = require("../utill/folderModel");

export function useFolders() {
  const [folders, setFolders] = useState(null);
  const [storageError, setStorageError] = useState(null);

  useEffect(() => {
    if (!folders?.length) return;
    storeFolders(folders).then((success) => {
      if (!success) setStorageError(new Error("Failed to store folders"));
    });
  }, [folders]);

  const addFolder = (name) => {
    if (!isFolderNameAvailable(folders, name)) return null;
    const folder = buildFolder({ name });
    setFolders((current) => [...current, folder]);
    return folder;
  };

  const updateFolder = (id, name) => {
    if (!isFolderNameAvailable(folders, name, id)) return;
    setFolders((current) =>
      current.map((folder) =>
        folder.id === id ? buildRenamedFolder(folder, name) : folder
      )
    );
  };

  const reorderFolder = (id, offset) => {
    setFolders((current) => moveFolder(current, id, offset));
  };

  return {
    folders: folders ?? [],
    storageError,
    addFolder,
    updateFolder,
    reorderFolder,
    replaceFolders: setFolders,
  };
}
