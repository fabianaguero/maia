import { FolderPlus } from "lucide-react";

import { useT } from "../../i18n/I18nContext";
import type {
  LibraryTrack,
  RepositoryAnalysis,
  BaseAssetRecord,
  ImportRepositoryInput,
  ImportBaseAssetInput,
} from "../../types/library";
import { SimpleLibraryAssetTable } from "./SimpleLibraryAssetTable";
import { SimpleLibraryHeader } from "./SimpleLibraryHeader";
import { SimpleLibraryInspector } from "./SimpleLibraryInspector";
import { SimpleLibrarySourceTree } from "./SimpleLibrarySourceTree";
import type { SimpleLibraryAssetRow } from "./simpleLibraryBrowserRuntime";
import {
  buildSimpleModeImportRepositoryInput,
  shouldShowSimpleModeStartButton,
} from "./simpleModeLibraryRuntime";
import { useSimpleLibraryBrowser } from "./useSimpleLibraryBrowser";
import { useSimpleModeLibraryPreview } from "./useSimpleModeLibraryPreview";
import { useUnifiedLibraryState } from "./useUnifiedLibraryState";

interface SimpleModeLibraryViewProps {
  tracks: LibraryTrack[];
  repositories: RepositoryAnalysis[];
  baseAssets: BaseAssetRecord[];
  selectedRepositoryId: string | null;
  onSelectRepository: (repositoryId: string) => void;
  onImportRepository: (input: ImportRepositoryInput) => Promise<boolean>;
  onImportBaseAsset: (input: ImportBaseAssetInput) => Promise<boolean>;
  selectedTrackId: string | null;
  onSelectTrack: (trackId: string) => void;
  onStartMonitoring?: (repoId: string, trackId?: string) => void;
}

export function SimpleModeLibraryView({
  tracks,
  repositories,
  baseAssets,
  selectedRepositoryId,
  onSelectRepository,
  onImportRepository,
  onImportBaseAsset,
  selectedTrackId,
  onSelectTrack,
  onStartMonitoring,
}: SimpleModeLibraryViewProps) {
  const t = useT();
  const { previewTrackId, toggleTrackPreview } = useSimpleModeLibraryPreview();

  // Use unified state management (behavior-agnostic)
  const adapter = useUnifiedLibraryState({
    tracks,
    repositories,
    baseAssets,
    selectedRepositoryId,
    onSelectRepository,
    onImportRepository,
    onImportBaseAsset,
    onStartMonitoring,
  });

  const browser = useSimpleLibraryBrowser({
    tracks: adapter.tracks,
    repositories: adapter.repositories,
    baseAssets: adapter.baseAssets,
  });

  const selectedRow = browser.selectedRow;
  const selectedTrack =
    selectedRow?.kind === "track"
      ? (adapter.tracks.find((track) => track.id === selectedRow.sourceId) ?? null)
      : null;
  const isPreviewing = selectedTrack !== null && previewTrackId === selectedTrack.id;
  const canPreview = selectedTrack !== null && selectedTrack.file.availabilityState !== "missing";
  const canStartSession = resolveCanStartSession(
    selectedRow,
    adapter.selectedRepositoryId,
    adapter.baseAssets.length,
  );
  const sessionHint =
    selectedRow?.kind === "track" && adapter.selectedRepositoryId === null
      ? t.simpleMode.library.selectSourceHint
      : null;

  const handleSelectRow = (row: SimpleLibraryAssetRow) => {
    browser.setSelectedRowId(row.id);
    if (row.kind === "track") {
      onSelectTrack(row.sourceId);
      return;
    }
    if (row.kind === "repository") {
      adapter.onSelectRepository(row.sourceId);
    }
  };

  const handleStartSession = () => {
    if (!selectedRow || !canStartSession) {
      return;
    }
    if (selectedRow.kind === "repository") {
      adapter.onStartMonitoring?.(selectedRow.sourceId, selectedTrackId ?? undefined);
      return;
    }
    if (selectedRow.kind === "track" && adapter.selectedRepositoryId) {
      adapter.onStartMonitoring?.(adapter.selectedRepositoryId, selectedRow.sourceId);
    }
  };

  const handleImportRepository = () => {
    const path = prompt(t.simpleMode.library.enterLogPath);
    if (!path) {
      return;
    }
    void adapter.onImportRepository(
      buildSimpleModeImportRepositoryInput(path, t.simpleMode.library.logSourceFallback),
    );
  };

  return (
    <div className="simple-library-view">
      <SimpleLibrarySourceTree
        counts={browser.counts}
        activeFilter={browser.filter}
        t={t}
        onSelectFilter={browser.setFilter}
      />

      <section className="library-browser">
        <SimpleLibraryHeader
          title={t.simpleMode.nav.files}
          subtitle={t.simpleMode.library.subtitle}
        />
        <div className="library-browser__toolbar">
          <input
            type="search"
            className="library-browser__search"
            placeholder={t.simpleMode.library.searchPlaceholder}
            aria-label={t.simpleMode.library.searchPlaceholder}
            value={browser.query}
            onChange={(event) => browser.setQuery(event.target.value)}
          />
          <button
            type="button"
            className="library-browser__import"
            onClick={handleImportRepository}
          >
            <FolderPlus size={14} />
            {t.simpleMode.library.importLog}
          </button>
        </div>
        <SimpleLibraryAssetTable
          rows={browser.visibleRows}
          selectedRowId={selectedRow?.id ?? null}
          t={t}
          onSelectRow={handleSelectRow}
        />
      </section>

      <SimpleLibraryInspector
        row={selectedRow}
        isPreviewing={isPreviewing}
        canPreview={canPreview}
        canStartSession={canStartSession}
        sessionHint={sessionHint}
        t={t}
        onTogglePreview={() => {
          if (selectedTrack) {
            void toggleTrackPreview(selectedTrack);
          }
        }}
        onStartSession={handleStartSession}
      />
    </div>
  );
}

function resolveCanStartSession(
  row: SimpleLibraryAssetRow | null,
  selectedRepositoryId: string | null,
  baseAssetCount: number,
): boolean {
  if (!row) {
    return false;
  }
  if (row.kind === "repository") {
    return shouldShowSimpleModeStartButton(row.sourceId, selectedRepositoryId, baseAssetCount);
  }
  return row.kind === "track" && selectedRepositoryId !== null;
}
