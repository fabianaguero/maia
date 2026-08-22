import { useT } from "../i18n/I18nContext";
import { useUserMode } from "../features/simple/UserModeContext";
import type { AppSection } from "../features/simple/appSections";
import { Radio, Library, AudioWaveform, Cable, Users, Sliders, ScanSearch } from "lucide-react";
import { BrandIcon, BrandLockup } from "./Branding";
import { getMonitorAnomaliesInlineLabel, getMonitorLiveStatusLabel } from "../utils/monitorLabels";
import { buildShellNavItems } from "./appNavigationViewModel";
import { AppShellMonitorStatusBadge } from "./AppShellMonitorStatusBadge";
import { AppShellStatsFooter } from "./AppShellStatsFooter";

export interface AppShellProps {
  children: React.ReactNode;
  currentSection?: AppSection;
  isMonitoring?: boolean;
  monitoringStatus?: {
    source?: string;
    anomalies?: number;
    uptime?: string;
    confidence?: number;
  };
  selectedItem?: string;
  trackCount?: number;
  repositoryCount?: number;
  baseAssetCount?: number;
  onSectionChange?: (section: AppSection) => void;
  onInspect?: () => void;
  onStopMonitoring?: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function AppShell({
  children,
  currentSection = "library",
  isMonitoring = false,
  monitoringStatus = {},
  selectedItem = "",
  trackCount = 0,
  repositoryCount = 0,
  baseAssetCount = 0,
  onSectionChange,
  onInspect,
  onStopMonitoring,
  isCollapsed = false,
  onToggleCollapse,
}: AppShellProps) {
  const t = useT();
  const { userMode, setUserMode } = useUserMode();
  const isMonitorActive = isMonitoring;
  const liveStatusLabel = getMonitorLiveStatusLabel(t);
  const anomaliesInlineLabel = getMonitorAnomaliesInlineLabel(t);
  const statusPulseLabel = isMonitorActive
    ? t.simpleMode.shell.systemListening
    : t.simpleMode.shell.systemIdle;

  const navItems = buildShellNavItems({ t, userMode });
  const navGroupLabels: Partial<Record<AppSection, string>> = {
    monitor: t.simpleMode.shell.operationGroup,
    setup: t.simpleMode.shell.configurationGroup,
    library: t.simpleMode.shell.libraryGroup,
  };
  const shellIcons = {
    monitor: Radio,
    connections: Cable,
    codeProjects: ScanSearch,
    setup: Sliders,
    compose: AudioWaveform,
    library: Library,
    inspect: Library,
  } satisfies Record<AppSection, typeof Radio>;

  return (
    <div className={`app-shell-layout ${isCollapsed ? "sidebar-collapsed" : ""}`}>
      {/* Sidebar */}
      <aside className="app-sidebar">
        {/* Logo + Branding */}
        <div className="sidebar-brand">
          <div className="sidebar-logo">
            {isCollapsed ? (
              <BrandIcon className="logo-main" />
            ) : (
              <BrandLockup className="sidebar-brand-lockup" wordmarkClassName="sidebar-wordmark" />
            )}
          </div>
          <button
            type="button"
            className="btn-collapse"
            onClick={onToggleCollapse}
            title={
              isCollapsed ? t.simpleMode.shell.expandSidebar : t.simpleMode.shell.collapseSidebar
            }
            aria-label={
              isCollapsed ? t.simpleMode.shell.expandSidebar : t.simpleMode.shell.collapseSidebar
            }
          >
            <span aria-hidden="true">{isCollapsed ? "→" : "←"}</span>
          </button>
          {!isCollapsed && (
            <p className="sidebar-tagline">
              {userMode === "simple"
                ? t.simpleMode.shell.simpleTagline
                : t.simpleMode.shell.expertTagline}
            </p>
          )}
        </div>

        {/* Mode Toggle */}
        <div className="mode-toggle">
          <button
            type="button"
            className={`mode-toggle-btn ${userMode === "simple" ? "active" : ""}`}
            onClick={() => setUserMode("simple")}
            title={t.simpleMode.shell.basicMode}
            aria-pressed={userMode === "simple"}
          >
            <Users size={16} />
            {!isCollapsed && t.simpleMode.shell.basicShort}
          </button>
          <button
            type="button"
            className={`mode-toggle-btn ${userMode === "expert" ? "active" : ""}`}
            onClick={() => setUserMode("expert")}
            title={t.simpleMode.shell.proMode}
            aria-pressed={userMode === "expert"}
          >
            <Sliders size={16} />
            {!isCollapsed && t.simpleMode.shell.proShort}
          </button>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = shellIcons[item.id];
            const isActive = currentSection === item.id;

            return (
              <div key={item.id} className="nav-item-wrapper">
                {!isCollapsed && navGroupLabels[item.id] ? (
                  <span className="sidebar-nav__group-label">{navGroupLabels[item.id]}</span>
                ) : null}
                <button
                  type="button"
                  className={`nav-item ${isActive ? "active" : ""}`}
                  onClick={() => onSectionChange?.(item.id)}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon size={18} className="nav-icon" />
                  {!isCollapsed && (
                    <>
                      <div className="nav-label-group">
                        <span className="nav-label">{item.label}</span>
                        {item.lane && <span className="nav-lane">{item.lane}</span>}
                      </div>
                      <span className="nav-subtitle">{item.subtitle}</span>
                    </>
                  )}
                </button>

                {/* Monitor status badge (when monitoring) */}
                {item.id === "monitor" && isMonitorActive && (
                  <AppShellMonitorStatusBadge
                    liveStatusLabel={liveStatusLabel}
                    anomaliesInlineLabel={anomaliesInlineLabel}
                    anomalies={monitoringStatus.anomalies}
                    uptime={monitoringStatus.uptime}
                    source={monitoringStatus.source}
                    inspectLabel={t.simpleMode.common.inspect}
                    stopLabel={t.simpleMode.common.stop}
                    onInspect={onInspect}
                    onStopMonitoring={onStopMonitoring}
                  />
                )}
              </div>
            );
          })}
        </nav>

        {/* Stats Footer (only in Pro mode) */}
        {userMode === "expert" && (
          <AppShellStatsFooter
            tracksTitle={t.simpleMode.shell.tracksTitle}
            tracksShort={t.simpleMode.shell.tracksShort}
            trackCount={trackCount}
            logsTitle={t.simpleMode.shell.logsTitle}
            logsShort={t.simpleMode.shell.logsShort}
            repositoryCount={repositoryCount}
            profilesTitle={t.simpleMode.shell.profilesTitle}
            profilesShort={t.simpleMode.shell.profilesShort}
            baseAssetCount={baseAssetCount}
          />
        )}

        {/* System status pulse */}
        <div
          className={`sidebar-pulse ${isMonitorActive ? "sidebar-pulse--live" : ""}`}
          title={statusPulseLabel}
        >
          <span className="sidebar-pulse__dot" aria-hidden="true" />
          {!isCollapsed && <span className="sidebar-pulse__label">{statusPulseLabel}</span>}
        </div>

        {/* Selected Item Footer */}
        <div className="sidebar-footer">
          <span className="footer-label">
            {userMode === "simple" ? t.simpleMode.shell.currentFocus : t.sidebar.selected}
          </span>
          <span className="footer-value" title={selectedItem || t.simpleMode.shell.none}>
            {selectedItem || t.simpleMode.shell.none}
          </span>
        </div>
      </aside>

      {/* Main Content */}
      <main className="app-main-content">{children}</main>
    </div>
  );
}
