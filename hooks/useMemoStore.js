import React, { createContext, useContext, useEffect, useReducer, useState } from "react";
import { Alert } from "react-native";
import { useMemos } from "./useMemos";
import { useFolders } from "./useFolders";
import { useLanguage } from "./useLanguage";
import { getFolders } from "../utill/folder";
import { getMemos } from "../utill/memo";
import { loadServicePreferences, saveSelectedSearchOptions } from "../utill/option";
import i18n from "../locales/i18n";

const { mergePromptsIntoMemos } = require("../utill/memoModel");
const {
  prepareLibrary,
  localizeFolders,
  folderDeletionTarget,
} = require("../utill/folderModel");
const {
  INITIAL_MEMO_DETAIL_FLOW,
  memoDetailFlowReducer,
} = require("../utill/memoDetailFlow");

const MemoStoreContext = createContext(null);

function folderLabels() {
  return { memos: i18n.t("memos"), prompts: i18n.t("prompts") };
}

export function MemoStoreProvider({ children }) {
  const { locale } = useLanguage();
  const [loadFailed, setLoadFailed] = useState(false);
  const [services, setServices] = useState(null);
  const {
    memos,
    isInit,
    addMemo,
    updateMemo,
    deleteMemo,
    moveMemosFromFolder,
    replaceMemos,
    storageError,
  } = useMemos();
  const {
    folders,
    addFolder,
    updateFolder,
    reorderFolder,
    replaceFolders,
    storageError: folderStorageError,
  } = useFolders();

  const [editorFlow, dispatchEditorFlow] = useReducer(
    memoDetailFlowReducer,
    INITIAL_MEMO_DETAIL_FLOW
  );

  useEffect(() => {
    if (!locale || loadFailed) return;
    if (isInit) {
      replaceFolders((current) => localizeFolders(current, folderLabels()));
      return;
    }
    let active = true;
    // Both reads must succeed before either persistence effect can run.
    Promise.all([getFolders(), getMemos()])
      .then(async ([stored, notes]) => {
        if (!active) return;
        const preferences = await loadServicePreferences({
          hasLibrary: stored.folders.length > 0 || notes.length > 0,
        });
        if (!active) return;
        const library = prepareLibrary({ ...stored, memos: notes }, folderLabels());
        setServices(preferences);
        replaceFolders(library.folders);
        replaceMemos(library.memos);
      })
      .catch((error) => {
        if (!active) return;
        console.warn("Unable to load memos and folders", error);
        setLoadFailed(true);
      });
    return () => {
      active = false;
    };
  }, [locale, isInit, loadFailed, replaceFolders, replaceMemos]);

  useEffect(() => {
    if (storageError || folderStorageError) {
      Alert.alert(i18n.t("settings"), i18n.t("storageError"));
    }
  }, [storageError, folderStorageError, locale]);

  const openEditor = ({ memoId = null, folderId = null } = {}) =>
    dispatchEditorFlow({ type: "openEditor", memoId, folderId: folderId ?? folders[0].id });

  const closeEditor = () => dispatchEditorFlow({ type: "closeEditor" });

  const saveServices = async (selectedKeys) => {
    const keys = await saveSelectedSearchOptions(selectedKeys);
    if (!keys) return false;
    setServices({ keys, needsSetup: false });
    return true;
  };

  const saveMemo = (memoData) => {
    if (memoData.id) {
      updateMemo(memoData);
    } else {
      addMemo(memoData);
    }
  };

  const removeFolder = (id) => {
    const target = folderDeletionTarget(folders, id);
    if (!target) return null;
    moveMemosFromFolder(id, target.id);
    replaceFolders(folders.filter((folder) => folder.id !== id));
    return target.id;
  };

  const importData = ({
    memos: importedMemos,
    prompts: importedPrompts,
    folders: importedFolders,
  }) => {
    const library = prepareLibrary(
      {
        memos: mergePromptsIntoMemos(importedMemos, importedPrompts),
        folders: importedFolders,
      },
      folderLabels()
    );
    replaceMemos(library.memos);
    replaceFolders(library.folders);
  };

  const findMemo = (id) => memos.find((memo) => memo.id === id) || null;

  const value = {
    services,
    saveServices,
    memos,
    folders,
    initialized: isInit,
    loadFailed,
    retryLoad: () => setLoadFailed(false),
    editorVisible: editorFlow.editorVisible,
    editingMemo: findMemo(editorFlow.editingMemoId),
    editorFolderId: editorFlow.editorFolderId,
    findMemo,
    openEditor,
    closeEditor,
    saveMemo,
    deleteMemo,
    addFolder,
    updateFolder,
    reorderFolder,
    removeFolder,
    importData,
  };

  return <MemoStoreContext.Provider value={value}>{children}</MemoStoreContext.Provider>;
}

export const useMemoStore = () => useContext(MemoStoreContext);
