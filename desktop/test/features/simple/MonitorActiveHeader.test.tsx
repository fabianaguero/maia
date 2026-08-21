import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MonitorActiveHeader } from "../../../src/features/simple/MonitorActiveHeader";

vi.mock("../../../src/components/Branding", () => ({
  BrandIcon: (props: { className?: string }) => (
    <div data-testid="brand-icon" data-class={props.className} />
  ),
}));

vi.mock("../../../src/i18n/I18nContext", () => ({
  useT: () => ({
    workspace: "Maia",
    simpleMode: {
      monitor: {
        waitingFirstData: "Waiting for the first data window",
        showFullStream: "Show full stream",
        filterAnomalies: "Focus anomaly rows",
      },
      common: {
        stop: "Stop",
        endSession: "End session",
      },
    },
  }),
}));

describe("MonitorActiveHeader", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders pending state copy and localized stop/filter controls", () => {
    const onToggleAnomalyFilter = vi.fn();
    const onStop = vi.fn();

    render(
      <MonitorActiveHeader
        monitorSourceTitle="services"
        monitorSourcePath="gcp-cloud-run://project/services"
        statusLabel="Connecting stream"
        statusTone="pending"
        showFirstDataWait={true}
        isAnomalyFilterActive={false}
        metrics={[
          { key: "anomalies", label: "Anomalies", value: "4", tone: "alert" },
          { key: "uptime", label: "Uptime", value: "15s", tone: "neutral" },
        ]}
        onToggleAnomalyFilter={onToggleAnomalyFilter}
        onStop={onStop}
      />,
    );

    expect(screen.getByText("Waiting for the first data window")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "End session" })).toHaveTextContent("Stop");
    expect(screen.getByTitle("Focus anomaly rows")).toBeInTheDocument();

    fireEvent.click(screen.getByTitle("Focus anomaly rows"));
    fireEvent.click(screen.getByRole("button", { name: "End session" }));

    expect(onToggleAnomalyFilter).toHaveBeenCalledTimes(1);
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it("switches the anomaly metric tooltip when the filter is active", () => {
    render(
      <MonitorActiveHeader
        monitorSourceTitle="visits-service"
        monitorSourcePath="/logs/visits-service.log"
        statusLabel="System active"
        statusTone="live"
        showFirstDataWait={false}
        isAnomalyFilterActive={true}
        metrics={[{ key: "anomalies", label: "Anomalies", value: "2", tone: "alert" }]}
        onToggleAnomalyFilter={vi.fn()}
        onStop={vi.fn()}
      />,
    );

    expect(screen.getByTitle("Show full stream")).toBeInTheDocument();
    expect(screen.queryByText("Waiting for the first data window")).not.toBeInTheDocument();
  });

  it("does not show first-response copy for a connected stream between events", () => {
    render(
      <MonitorActiveHeader
        monitorSourceTitle="visits-service"
        monitorSourcePath="/logs/visits-service.log"
        statusLabel="Monitor active · waiting for data"
        statusTone="live"
        showFirstDataWait={false}
        isAnomalyFilterActive={false}
        metrics={[]}
        onToggleAnomalyFilter={vi.fn()}
        onStop={vi.fn()}
      />,
    );

    expect(screen.getByText("Monitor active · waiting for data")).toBeInTheDocument();
    expect(screen.queryByText("Waiting for the first data window")).not.toBeInTheDocument();
  });
});
