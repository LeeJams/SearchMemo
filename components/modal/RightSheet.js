import React, { useEffect, useState } from "react";
import SettingsScreen from "../settings/SettingsScreen";
import RightPanel from "./RightPanel";

export default function RightSheet({ visible, onClose, memos, folders, onImportData }) {
  const [page, setPage] = useState(null);
  useEffect(() => {
    if (visible) setPage(null);
  }, [visible]);

  return (
    <RightPanel
      visible={visible}
      onClose={onClose}
      onBack={page ? () => setPage(null) : undefined}
    >
      <SettingsScreen
        page={page}
        onNavigate={setPage}
        memos={memos}
        folders={folders}
        onImportData={onImportData}
        onClose={onClose}
      />
    </RightPanel>
  );
}
