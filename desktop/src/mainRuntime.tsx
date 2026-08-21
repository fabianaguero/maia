import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App-v0";
import { AppErrorBoundary } from "./components/AppErrorBoundary";
import { MonitorProvider } from "./features/monitor/MonitorContext";
import { AudioSelfTestHarness } from "./features/simple/AudioSelfTestHarness";

export function shouldRenderAudioSelfTestHarness(search: string): boolean {
  return new URLSearchParams(search).get("maiaAudioSelfTest") === "1";
}

export function renderDesktopApp(rootElement: HTMLElement) {
  if (shouldRenderAudioSelfTestHarness(window.location.search)) {
    return ReactDOM.createRoot(rootElement).render(
      <React.StrictMode>
        <AppErrorBoundary>
          <AudioSelfTestHarness />
        </AppErrorBoundary>
      </React.StrictMode>,
    );
  }

  return ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <AppErrorBoundary>
        <MonitorProvider>
          <App />
        </MonitorProvider>
      </AppErrorBoundary>
    </React.StrictMode>,
  );
}
