# Operational Risk Matrix

A mobile-first risk assessment app built with Expo, React Native, Expo Router, and NativeWind. It runs on iOS, Android, and the web, and starts with an empty matrix so teams can add only the scenarios they need.

## Features

- Add scenarios one at a time, adjust impact and likelihood, rename them, or remove them.
- View scenario exposure in a 5 × 5 risk matrix with Low, Medium, and High classifications.
- Save named snapshots on the device, then search, sort, load, or delete them later.
- Export the active matrix or a saved snapshot as CSV or PDF.
- Use the same adaptive interface on phones and tablets; saved sets display in one or two columns as space allows.

Saved sets stay in local device/browser storage. They are not synced to an account or shared between devices.

## Export behavior

- **CSV** includes the matrix name, scenario ID and name, impact, likelihood, and risk level.
- **PDF** includes a color-coded exposure map and a scenario detail table.
- On iOS and Android, exports open the system share sheet.
- On web, CSV downloads directly. PDF opens the browser print dialog; choose **Save as PDF** to create a PDF file.

## Run locally

Install dependencies from the lockfile:

```sh
npm ci
```

Start the web app:

```sh
npx @expo/agent-cli dev --web
```

For Android, run `npx @expo/agent-cli dev --android`. For iOS, run `npx @expo/agent-cli dev --ios` on macOS.

## Checks

```sh
npx @expo/agent-cli typecheck
npx @expo/agent-cli lint
```
