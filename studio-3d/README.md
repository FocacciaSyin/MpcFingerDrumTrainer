# MPC Sample 3D Studio（Blood 原始碼與打包）

此目錄收錄原 `Mpc3DStudio` 的 Blood 3D 模型原始碼、WASM 產物與單頁打包工具，統一在同一個版本庫內維護，直接同步讀取本專案的 `docs/media/diagrams/mpc-sample-top.svg`、`wwwroot/audio/` 與 `wwwroot/course-plan.js`。

## 目錄說明

- `core/model.blood`、`core/mesh.blood`、`core/package.blood`：MPC Sample 3D 機身、旋鈕、按鍵與插孔的程式化幾何。
- `web/export.blood`、`web/package.blood`：軌道鏡頭、按鍵下壓動畫、MIDI 與手勢判定 FFI 匯出。
- `mpc.wasm`：已預編譯的 Blood WASM（未安裝 Podman／Blood 時也可直接打包）。
- `view.html`：Three.js 渲染、PBR 材質／棚燈、互動與 `window.mpcPanel` 橋接模板。
- `pack.cjs`：將 `view.html`、`mpc.wasm`、本專案 2D SVG、音色庫與課程資料打包至 `wwwroot/public/mpc-studio.html`。
- `compile.ps1`、`Containerfile`：使用 Podman 與 `localhost/blood:0.0.19` 重編 `mpc.wasm`。

## 建置流程

1. **只改視覺／材質／互動（`view.html`）、2D SVG、音色或課程資料**：
   - 首次執行先在 `studio-3d/` 執行 `npm ci` 安裝 `three`。
   - 回到專案根目錄執行 `npm run build:3d`（或 `node studio-3d/pack.cjs`），即會更新 `wwwroot/public/mpc-studio.html`。
2. **修改 Blood 3D 幾何或狀態機（`core/*.blood`、`web/*.blood`）**：
   - 執行 `.\studio-3d\compile.ps1` 重新編譯 `studio-3d/mpc.wasm`（需要 Podman 與 `localhost/blood:0.0.19` 映像）。
   - 再執行 `npm run build:3d` 產出新版 `wwwroot/public/mpc-studio.html`。
