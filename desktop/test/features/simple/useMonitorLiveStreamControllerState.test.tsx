import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useMonitorLiveStreamControllerState } from "../../../src/features/simple/useMonitorLiveStreamControllerState";

describe("useMonitorLiveStreamControllerState", () => {
  it("keeps state refs in sync", () => {
    const { result } = renderHook(() => useMonitorLiveStreamControllerState());

    act(() => {
      result.current.setters.setLiveSuggestedBpm(126);
      result.current.setters.setSelectedAnomalyId("anomaly-1");
    });

    expect(result.current.refs.liveSuggestedBpmRef.current).toBe(126);
    expect(result.current.refs.selectedAnomalyIdRef.current).toBe("anomaly-1");

    expect(result.current.refs.liveLinesRef.current).toEqual(result.current.liveLines);
    expect(result.current.refs.logSignalBufferRef.current).toEqual(result.current.logSignalBuffer);
  });
});
