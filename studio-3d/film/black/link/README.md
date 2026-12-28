# AFTERTOUCH｜Link 與 Three Grooves

沿用 [八秒原版](../README.md) 的機身、低角度微距與紅色輪廓光。[中英文風格提示詞](../STYLE.md) 可單獨複製。

## 製作方式與元素

[36 秒高畫質成片](../../../../docs/media/videos/aftertouch-link.mp4) · [分鏡圖](board.png)

| 元素 | 製作方式與原始檔 |
|---|---|
| 機身與光線 | [面板圖](../../../../docs/media/diagrams/mpc-sample-top.svg) 經 [貼圖腳本](../../../portrait/texture.mjs) 移除 LCD 示意畫面。[Bloodshot 場景](../aftertouch.blood) 用窄紅輪廓光、冷銀邊光和移動柔光照出旋鈕齒紋與橡膠 Pad。 |
| 液膜與署名 | [Blood 液膜](flow/main.blood) 計算液珠拉長、脫離和高光。[剪輯腳本](edit.mjs) 排入米白字、紅色小標和片尾。 |
| 接線與霧面筆電 | [3D 場景](link.blood) 建立 USB-C 接頭、線材、筆電與黑手套指尖。[霧面近拍](matte.sh) 以同一個鏡位重算八次螢幕內容，保留粗糙度 0.88 的柔和反光。 |
| 跟打與聲音 | [擷取腳本](capture.mjs) 記錄練習站的提示和落點。[音效腳本](score.mjs) 依同一張事件表合成鼓聲，另加入液滴、接頭卡合與轉場聲。[混流腳本](finish.sh) 輸出 H.264 與 48 kHz 立體聲 AAC。 |

## Link｜36 秒，24 fps

| 幀（含首尾） | 畫面與聲音 |
|---|---|
| 0–191 | 複製原版視訊，稍微收低 1.91 秒附近的旋鈕聲尾音。整片聲音重新編成一條 AAC。 |
| 192–287 | Blood 距離場繪出上緣液膜、細頸和兩滴先後脫離的血珠。低音和短響帶出 `MADE WITH BLOOD + BLOODSHOT`。 |
| 288–359 | USB-C 黑線兩端在第 313、349 幀插入 MPC 背面和筆電左側。各有雙段卡合聲。 |
| 360–407 | 拉開到主機、線材及筆電同框，確認線路兩端。 |
| 408–455 | 從雙機全景連續推近霧面筆電，保留鍵盤與邊框。 |
| 456–551 | 霧面螢幕內的 KICK 01 和 SNARE 02 隨第 456、480、504、528 幀交替亮起。 |
| 552–647 | 全幅拍攝指尖照著剛才的 60 BPM 節奏打大鼓和小鼓。 |
| 648–791 | Ghost Jam 80 BPM。第 648、684、752、756 幀雙擊；第 788 幀移到第二排 Pad 08。 |
| 792–863 | 回到全景，收至平台名稱。 |

`capture.mjs` 在本機練習站注入測試用 Web MIDI 輸入，透過原本的連線、音符對應和跟打判定取得 40 個步驟。採用測試用時鐘；每個 Note On 都要在當前格得到正確判定。前八個步驟各維持半秒，網站只出現在筆電裡。轉為 24 fps 時將十六分音符對齊最近一幀。聲音、指尖下壓和紅光使用相同的幀號。

硬體參考 [Akai 面板與背板](https://www.akaipro.com/guides/mpc-sample/features.htm)、[USB-IF 插頭尺寸](https://usb.org/sites/default/files/USB_Type-C_Compliance_Document_rev_1_2.pdf) 和 [Surface Laptop 5 左側連接埠](https://support.microsoft.com/en-us/surface/models/surface-laptop-5-specs-and-features)。鍵帽印字和後面板印刷簡化。黑手套、紅光和下壓幅度屬動畫表現，MPC LCD 保留空白。

## Three Grooves｜24 秒，120 BPM

每段四小節、每小節兩秒。共用八秒原版的無字底片，調整重音幀，下方十六格顯示當下位置。`grooves.mjs` 合成所有音色，包括底鼓、拍手、踩鈸、木塊、短低音及帶回聲的敲擊旋律。主機亮燈對應木塊重音，伴奏有獨立聲部。

| 時間 | 主題 | 聽點 |
|---|---|---|
| 0–8 秒 | Skip Step | 低音每半小節按 3、3、2 個十六分音符分組。 |
| 8–16 秒 | Pocket Swing | 每對十六分音符改成 4 幀加 2 幀，插入較輕的拍手。 |
| 16–24 秒 | Side to Side | 每小節前半由左側提問、後半右側回應，弱拍提前一幀。 |

## 重建

在專案根目錄用 PowerShell 7 執行。先依[八秒原版的重建步驟](../README.md#重建)準備映像和無字幕底片，保留該段的 `$dir`。另開終端機啟動本機練習站（`npm run dev`，連接埠 5278）。`build.sh` 擷取原片的機身繪製段落，替換事件來源。只改署名與文字時重跑 `edit.mjs` 和 `finish.sh` 即可。

```powershell
$src = 'studio-3d/film/black/link'
$out = (New-Item -Type Directory "$env:TEMP/opencode/aftertouch-$(Get-Date -Format yyyyMMddHHmmss)").FullName
node studio-3d/portrait/texture.mjs "$out/panel.png"
Copy-Item "$dir/silent.mp4" "$out/original-plate.mp4"
foreach ($task in 'capture','score','edit','grooves') { node "$src/$task.mjs" $out }
$dest = wsl -d podman-machine-default --exec wslpath $out
$art = wsl -d podman-machine-default --exec realpath studio-3d/film/black
wsl -d podman-machine-default --exec podman run --rm -d --name after-link --network=none --cpus 10 --user 0 -v "${art}:/art:ro" -v "${dest}:/film" localhost/mpc-film:dev sleep infinity
function shot { wsl -d podman-machine-default --exec podman exec after-link bash "/art/link/$($args[0]).sh" $args[1] }
shot build
shot flow render
shot render scout
shot render
shot lesson
shot matte
shot finish
shot proof
shot grooves
shot beat-check
node "$src/check.mjs" $out grooves
node "$src/check.mjs" $out
shot qa Three-Grooves
shot qa Aftertouch-Link
wsl -d podman-machine-default --exec podman stop after-link
```
