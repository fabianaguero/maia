import React from "react";
import { Activity, AlertTriangle, Check, Database, Music2 } from "lucide-react";

import type { LibraryTrack } from "../../types/library";
import { BrandIcon } from "../../components/Branding";
import { TrackWaveformMini } from "../../components/TrackWaveformMini";
import { useT } from "../../i18n/I18nContext";
import { MonitorSetupHero } from "./MonitorSetupHero";
import { MonitorSetupModernSelector } from "./MonitorSetupModernSelector";
import { MonitorSetupSourceFilterBar } from "./MonitorSetupSourceFilterBar";
import { MonitorSetupTrackPreviewAction } from "./MonitorSetupTrackPreviewAction";
import { buildMonitorSetupSourceFilterOptions } from "./monitorSetupPanelRuntime";
import type { MonitorLaunchSource } from "../../types/monitorLaunch";
import type { MonitorSourceFilter } from "./monitorSourceOptions";

export interface MonitorSetupPanelProps {
  sourceFilter: MonitorSourceFilter;
  onSourceFilterChange: (filter: MonitorSourceFilter) => void;
  filteredMonitorSourceOptions: MonitorLaunchSource[];
  selectedSourceId: string;
  onSelectSourceId: (id: string) => void;
  sourceEmptyMessage: string;
  codeProjectSourceOptions: MonitorLaunchSource[];
  selectedCodeProjectId: string;
  onSelectCodeProjectId: (id: string) => void;
  tracks: LibraryTrack[];
  selectedSoundId: string;
  onSelectSoundId: (id: string) => void;
  getTrackTitle: (track: LibraryTrack) => string;
  previewTrackId: string | null;
  onToggleTrackPreview: (track: LibraryTrack) => void | Promise<void>;
  canStartSelectedSource: boolean;
  startHint: string;
  isLaunchingMonitor: boolean;
  onStartMonitoringRequest: () => void | Promise<void>;
}

export function MonitorSetupPanel({
  sourceFilter,
  onSourceFilterChange,
  filteredMonitorSourceOptions,
  selectedSourceId,
  onSelectSourceId,
  sourceEmptyMessage,
  codeProjectSourceOptions,
  selectedCodeProjectId,
  onSelectCodeProjectId,
  tracks,
  selectedSoundId,
  onSelectSoundId,
  getTrackTitle,
  previewTrackId,
  onToggleTrackPreview,
  canStartSelectedSource,
  startHint,
  isLaunchingMonitor,
  onStartMonitoringRequest,
}: MonitorSetupPanelProps) {
  const t = useT();
  const sourceFilterOptions = buildMonitorSetupSourceFilterOptions(t);
  const hasMonitorSource = Boolean(selectedSourceId || selectedCodeProjectId);
  const canLaunch = Boolean(hasMonitorSource && selectedSoundId && canStartSelectedSource);
  const filteredOperationalSources = filteredMonitorSourceOptions.filter(
    (source) => source.origin !== "codeProject",
  );
  const safeCodeProjectSourceOptions = codeProjectSourceOptions ?? [];
  const selectedSource =
    filteredOperationalSources.find((source) => source.id === selectedSourceId) ??
    safeCodeProjectSourceOptions.find((source) => source.id === selectedCodeProjectId) ??
    null;
  const selectedTrack = tracks.find((track) => track.id === selectedSoundId) ?? null;

  return (
    <section className="monitor-setup-workbench" aria-label={t.simpleMode.setup.startMonitoring}>
      <div className="setup-container-modern">
        <div className="setup-browser-pane setup-browser-pane--sources">
          <div className="setup-workflow-heading">
            <span className="setup-workflow-step">1</span>
            <div>
              <h3>{t.simpleMode.setup.chooseSource}</h3>
              <p>{t.simpleMode.setup.chooseSourceHint}</p>
            </div>
          </div>
          <MonitorSetupModernSelector
            label={t.simpleMode.setup.logSource}
            items={filteredOperationalSources}
            selectedId={selectedSourceId}
            onSelect={onSelectSourceId}
            headerAside={
              <MonitorSetupSourceFilterBar
                sourceFilter={sourceFilter}
                sourceFilterOptions={sourceFilterOptions}
                filterAriaLabel={t.simpleMode.setup.filterAria}
                onSourceFilterChange={onSourceFilterChange}
              />
            }
            renderLeading={(source, isSelected) => (
              <span
                className={`selector-brand-shell selector-brand-shell--${source.sourceType}${isSelected ? " active" : ""}`}
              >
                <BrandIcon className="selector-brand-icon" />
              </span>
            )}
            renderTitle={(source) => source.title}
            renderSub={(source) => source.sourcePath}
            renderBadge={(source) => (
              <span className={`selector-type-badge selector-type-badge--${source.sourceType}`}>
                {source.sourceTypeLabel}
              </span>
            )}
            emptyMessage={sourceEmptyMessage}
            color="var(--color-calm)"
            seedPrefix="repo"
          />

          {safeCodeProjectSourceOptions.length > 0 ? (
            <MonitorSetupModernSelector
              label={t.simpleMode.setup.codeProject}
              items={safeCodeProjectSourceOptions}
              selectedId={selectedCodeProjectId}
              onSelect={(id) => onSelectCodeProjectId(id === selectedCodeProjectId ? "" : id)}
              renderLeading={(source, isSelected) => (
                <span
                  className={`selector-brand-shell selector-brand-shell--code${isSelected ? " active" : ""}`}
                >
                  <BrandIcon className="selector-brand-icon" />
                </span>
              )}
              renderTitle={(source) => source.title}
              renderSub={(source) => source.sourcePath}
              renderBadge={(source) => (
                <span className={`selector-type-badge selector-type-badge--${source.sourceType}`}>
                  {source.sourceTypeLabel}
                </span>
              )}
              emptyMessage={t.simpleMode.setup.emptyCodeMissing}
              color="var(--color-warning)"
              seedPrefix="code-project"
            />
          ) : null}
        </div>

        <div className="setup-browser-pane setup-browser-pane--tracks">
          <div className="setup-workflow-heading">
            <span className="setup-workflow-step">2</span>
            <div>
              <h3>{t.simpleMode.setup.chooseSound}</h3>
              <p>{t.simpleMode.setup.chooseSoundHint}</p>
            </div>
          </div>
          <MonitorSetupModernSelector
            label={t.simpleMode.setup.soundProfile}
            items={tracks}
            selectedId={selectedSoundId}
            onSelect={onSelectSoundId}
            renderLeading={(_, isSelected) => (
              <span
                className={`selector-brand-shell selector-brand-shell--track${isSelected ? " active" : ""}`}
              >
                <BrandIcon className="selector-brand-icon" />
              </span>
            )}
            renderTitle={(track) => getTrackTitle(track)}
            renderSub={(track) => track.tags.musicStyleLabel || t.simpleMode.setup.ambientFallback}
            color="var(--color-accent)"
            seedPrefix="track"
            renderBadge={(track) =>
              track.file.availabilityState === "missing" ? (
                <span className="track-lost-badge" title={t.library.lost}>
                  <AlertTriangle size={10} />
                  {t.library.lost}
                </span>
              ) : null
            }
            renderAction={(track) => (
              <MonitorSetupTrackPreviewAction
                track={track}
                previewTrackId={previewTrackId}
                previewLabel={t.simpleMode.setup.previewTrack}
                pauseLabel={t.simpleMode.setup.pausePreview}
                disabled={track.file.availabilityState === "missing"}
                onToggleTrackPreview={onToggleTrackPreview}
              />
            )}
            renderWave={(track, isSelected) => (
              <TrackWaveformMini bins={track.analysis?.waveformBins ?? null} active={isSelected} />
            )}
            emptyMessage={t.simpleMode.setup.noItemsAvailable}
          />
        </div>

        <aside className="setup-launch-deck">
          <div className="setup-workflow-heading setup-workflow-heading--launch">
            <span className="setup-workflow-step">3</span>
            <div>
              <h3>{t.simpleMode.setup.reviewAndStart}</h3>
              <p>{t.simpleMode.setup.reviewAndStartHint}</p>
            </div>
          </div>
          <div
            className="setup-launch-deck__route"
            aria-label={t.simpleMode.setup.selectionSummary}
          >
            <div className={selectedSource ? "complete" : ""}>
              <Database size={16} />
              <span>
                <small>{t.simpleMode.setup.logSource}</small>
                <strong>{selectedSource?.title ?? t.simpleMode.setup.notSelected}</strong>
              </span>
              {selectedSource ? <Check size={15} /> : null}
            </div>
            <span className="setup-launch-deck__connector" aria-hidden="true" />
            <div className={selectedTrack ? "complete" : ""}>
              <Music2 size={16} />
              <span>
                <small>{t.simpleMode.setup.soundProfile}</small>
                <strong>
                  {selectedTrack ? getTrackTitle(selectedTrack) : t.simpleMode.setup.notSelected}
                </strong>
              </span>
              {selectedTrack ? <Check size={15} /> : null}
            </div>
            <span className="setup-launch-deck__connector" aria-hidden="true" />
            <div className={canLaunch ? "complete" : ""}>
              <Activity size={16} />
              <span>
                <small>{t.simpleMode.setup.monitorDeck}</small>
                <strong>
                  {canLaunch ? t.simpleMode.setup.ready : t.simpleMode.setup.awaitingSelection}
                </strong>
              </span>
              {canLaunch ? <Check size={15} /> : null}
            </div>
          </div>
          <MonitorSetupHero
            canLaunch={canLaunch}
            isLaunchingMonitor={isLaunchingMonitor}
            startHint={startHint}
            launchLabel={t.simpleMode.setup.initializeMonitoring}
            loadingLabel={t.simpleMode.setup.connectingToStream}
            onStartMonitoringRequest={onStartMonitoringRequest}
          />
        </aside>
      </div>
    </section>
  );
}
