---
name: blood-3d-studio
description: 維護與建置 MPC Sample 的 Blood 3D 面板（studio-3d/ 與 wwwroot/public/mpc-studio.html）。修改 3D 幾何、Blood WASM、Three.js 材質打光、鏡頭跟隨、FFI 介面或重新打包 3D 頁面時載入。
---

# Blood 3D Studio 維護與踩雷紀錄

本專案的 3D MPC 面板採 **Blood（WASM）＋ Three.js（WebGL）** 混合架構，原始碼集中於 `studio-3d/`，打包輸出至 `wwwroot/public/mpc-studio.html`。

## 改哪裡、怎麼建置

| 要改什麼 | 修改位置 | 建置指令 |
| --- | --- | --- |
| 材質、棚燈、貼圖、互動、鏡頭跟隨、`window.mpcPanel` | `studio-3d/view.html` | `npm run build:3d`（免 Podman） |
| 2D 上面板 SVG、音色庫、課程資料同步進 3D | 原專案檔案（`docs/media/diagrams/mpc-sample-top.svg`、`wwwroot/audio/`、`wwwroot/course-plan.js`） | `npm run build:3d` |
| 3D 零件幾何網格、軌道鏡頭數學、WASM 狀態機 | `studio-3d/core/*.blood`、`studio-3d/web/*.blood` | `.\studio-3d\compile.ps1` 再跑 `npm run build:3d` |

- 首次在乾淨 worktree 打包前，先執行 `npm --prefix studio-3d ci` 安裝 `three`。
- `compile.ps1` 需要 Podman 與本機映像 `localhost/blood:0.0.19`。
- **CI 部署依賴**：`.github/workflows/deploy-cloudflare.yml` 只跑 `npm run build`（無 Podman／Blood 環境），因此 `studio-3d/mpc.wasm` 與 `wwwroot/public/mpc-studio.html` 必須保留版本控制追蹤，不可加入 `.gitignore`。

## FFI 與主站契約

- **Blood → JS**：`env.gl_mesh(vp, vn, ip, inn, split)` 傳入頂點／索引緩衝與純色／貼圖分界點；`env.gl_eye(x, y, z, center, focus, focusZ)` 更新 Three.js 相機。
- **JS → Blood**：`pb_model`、`pb_open`、`pb_view`、`pb_panel`、`pb_input`、`pb_control`、`pb_adjust`、`pb_depth`、`pb_guide`、`pb_progress`、`pb_task`、`pb_pad`、`pb_press`。
- **零件 ID 對應**：`0` 機殼、`1..16` Pad、`17..39` 按鍵、`40` 推桿、`41..45` 旋鈕（`main-volume`、`k1`–`k3`、`encoder`）、`46` 背面 `power`。每個可高亮零件需保有獨立材質實例，避免 `light(id)` 互相染色。
- **嵌入模式契約（`#panel`）**：不得破壞 `window.mpcPanel`（`select`、`outcome`、`check`、`update`、`home`、`focus`、`shift`、`flash`、`midi`、`front`、`moving`、`screenTransform`）與自訂事件（`mpc-ready`、`mpc-error`、`mpc-screen`、`mpc-front`、`mpc-control`），否則會影響 `/learn.html` LCD 投影與 `tests/ui/learn-studio.spec.js`。

## 已知雷點與對策（持續追加）

1. **Blood v0.0.19 WASM 記憶體不會自動縮減**
   - `blood_free` 會合併並重用空閒區塊，但不會縮小線性記憶體頁數，**不能單看 `memory.buffer.byteLength` 判斷是否洩漏**。
   - 若觸發 `memory.grow`，JS 端必須重建 `Float32Array`／`Uint32Array` 檢視，不可快取舊的 `memory.buffer`。
2. **`std.hot` 的 `box_take` 必配 `defer box_put`**
   - 取出 handle 後若因提前返回漏掉 `box_put`，槽位會留在 `TAKEN`，再次取出或銷毀會直接 trap；獨立 WASM 槽位上限為 1,023 格。
3. **瀏覽器端保留 Three.js、Web Audio 與 Web MIDI**
   - Blood v0.0.19 的 `math` 與 `motion` 適合跑在 WASM；但官方 `gpu`（`Gpu.Sim` 僅模擬）、`audio`（帶 `.Fs` 檔案系統依賴）與 MIDI 皆不適合直接接管瀏覽器端，應由 JS 主機負責渲染、播音與 Web MIDI。
4. **Windows Podman 掛載權限**
   - `compile.ps1` 必須先將 `core/`、`web/`、`workspace.blood`、`package.lock` 複製進容器內 Linux 檔案系統再跑 `blood pkg fetch` 與 `blood build`，不可直接在 Windows bind mount 目錄下編譯。
5. **`three@0.160.1` 的 `exports` 限制**
   - `require.resolve('three/package.json')` 會噴 `ERR_PACKAGE_PATH_NOT_EXPORTED`；`studio-3d/pack.cjs` 應直接以檔案路徑讀取 `node_modules/three/build/three.min.js`。
6. **Three.js 材質金屬度需要 `scene.environment`**
   - `MeshStandardMaterial` 調高 `metalness`（如鋁金屬旋鈕）若沒有 `PMREMGenerator` 環境貼圖會整顆變黑；修改燈光時需保留 `scene.environment`。
7. **2D SVG 與 3D 貼圖修改方向**
   - 改 3D 視覺時請改 `studio-3d/view.html` 再跑 `npm run build:3d`，**不要只手改 `wwwroot/public/mpc-studio.html`**，否則下次打包會被覆蓋。

<!-- 日後遇到新卡關或雷點，直接照「編號＋現象＋對策」追加在上方清單。 -->
