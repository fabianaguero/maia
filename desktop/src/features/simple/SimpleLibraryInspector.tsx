import { Pause, Play } from "lucide-react";

import type { AppTranslations } from "../../i18n/types";
import type { SimpleLibraryAssetRow } from "./simpleLibraryBrowserRuntime";
import {
  SIMPLE_LIBRARY_EMPTY_VALUE,
  formatSimpleLibraryBpm,
  formatSimpleLibraryDuration,
  formatSimpleLibraryPercent,
} from "./simpleLibraryBrowserRuntime";
import { getSimpleLibraryKindLabel, simpleLibraryAssetIcons } from "./simpleLibraryAssetIcons";
import { formatShortDate } from "../../utils/date";

interface SimpleLibraryInspectorProps {
  row: SimpleLibraryAssetRow | null;
  isPreviewing: boolean;
  canPreview: boolean;
  canStartSession: boolean;
  sessionHint: string | null;
  t: AppTranslations;
  onTogglePreview: () => void;
  onStartSession: () => void;
}

export function SimpleLibraryInspector({
  row,
  isPreviewing,
  canPreview,
  canStartSession,
  sessionHint,
  t,
  onTogglePreview,
  onStartSession,
}: SimpleLibraryInspectorProps) {
  if (!row) {
    return (
      <aside className="library-inspector">
        <p className="library-inspector__empty">{t.simpleMode.library.inspectorEmpty}</p>
      </aside>
    );
  }

  const Icon = simpleLibraryAssetIcons[row.kind];
  const sessionLabel =
    row.kind === "repository"
      ? t.simpleMode.library.startMonitoring
      : t.simpleMode.library.monitorWithTrack;

  return (
    <aside className="library-inspector">
      <div className="library-inspector__art">
        <Icon size={40} aria-hidden="true" />
      </div>
      <h3 className="library-inspector__title">{row.title}</h3>
      <p className="library-inspector__sub">
        {getSimpleLibraryKindLabel(row.kind, t)} · {formatShortDate(row.importedAt)}
      </p>

      <dl className="library-inspector__rows">
        <InspectorRow
          label={t.simpleMode.library.detailType}
          value={getSimpleLibraryKindLabel(row.kind, t)}
        />
        <InspectorRow
          label={t.simpleMode.library.columnBpm}
          value={formatSimpleLibraryBpm(row.bpm)}
        />
        <InspectorRow
          label={t.simpleMode.library.columnKey}
          value={row.keySignature ?? SIMPLE_LIBRARY_EMPTY_VALUE}
        />
        <InspectorRow
          label={t.simpleMode.library.columnEnergy}
          value={formatSimpleLibraryPercent(row.energyLevel)}
        />
        <InspectorRow
          label={t.simpleMode.library.detailDanceability}
          value={formatSimpleLibraryPercent(row.danceability)}
        />
        <InspectorRow
          label={t.simpleMode.library.columnDuration}
          value={formatSimpleLibraryDuration(row.durationSeconds)}
        />
        <InspectorRow label={t.simpleMode.library.detailSource} value={row.subtitle} />
      </dl>

      <div className="library-inspector__actions">
        {row.kind === "track" ? (
          <button
            type="button"
            className="library-inspector__btn primary"
            disabled={!canPreview}
            onClick={onTogglePreview}
          >
            {isPreviewing ? <Pause size={14} /> : <Play size={14} />}
            {isPreviewing ? t.simpleMode.library.stopPreview : t.simpleMode.library.previewTrack}
          </button>
        ) : null}
        {row.kind === "basePack" ? null : (
          <button
            type="button"
            className="library-inspector__btn"
            disabled={!canStartSession}
            onClick={onStartSession}
          >
            {sessionLabel}
          </button>
        )}
      </div>
      {sessionHint ? <p className="library-inspector__hint">{sessionHint}</p> : null}
    </aside>
  );
}

function InspectorRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="library-inspector__row">
      <dt>{label}</dt>
      <dd className="tabular">{value}</dd>
    </div>
  );
}
