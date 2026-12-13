import { useState, useEffect } from "react";
import { buildMemo, buildUpdatedMemo, storeMemos } from "../utill/memo";

export function useMemos() {
  const [memos, setMemos] = useState(null);
  const [storageError, setStorageError] = useState(null);

  useEffect(() => {
    if (memos) {
      storeMemos(memos).then((success) => {
        if (!success) {
          setStorageError(new Error("Failed to store memos"));
        }
      });
    }
  }, [memos]);

  const addMemo = (memoData) => {
    setMemos((currentMemos) => [buildMemo(memoData), ...currentMemos]);
  };

  const updateMemo = (memoData) => {
    setMemos((currentMemos) =>
      currentMemos.map((memo) =>
        memo.id === memoData.id ? buildUpdatedMemo(memo, memoData) : memo
      )
    );
  };

  const deleteMemo = (id) => {
    setMemos((currentMemos) => currentMemos.filter((memo) => memo.id !== id));
  };

  const moveMemosFromFolder = (folderId, nextFolderId) => {
    setMemos((currentMemos) =>
      currentMemos.map((memo) =>
        memo.folderId === folderId
          ? buildUpdatedMemo(memo, {
              text: memo.text,
              color: memo.color,
              folderId: nextFolderId,
            })
          : memo
      )
    );
  };

  return {
    memos: memos ?? [],
    isInit: memos !== null,
    storageError,
    addMemo,
    updateMemo,
    deleteMemo,
    moveMemosFromFolder,
    replaceMemos: setMemos,
  };
}
