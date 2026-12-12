# eva-ui-monitor

macOS system-monitoring desktop app built with Tauri 2, React, TypeScript, and EVA-UI.

## Run locally

```bash
npm install
npm run tauri dev
```

The dashboard polls CPU utilization, memory use, disk capacity, and uptime from the Rust backend every two seconds. Metrics stay on the local device.

## EVA-UI components

Installed from the official ff.bio shadcn registry:

- `EvaShell` with the `original` theme
- `EvaMeter` for CPU and memory gauges
- `EvaStatTile` for telemetry readouts

The Vite setup uses EVA-UI's non-Next font configuration in `src/components/evangelion/fonts.ts`.
