# AFTERTOUCH ｜ Akai MPC Sample

[36 秒霧面筆電版：製作方式、元素與分鏡](link/README.md) · [中英文風格關鍵字](STYLE.md)

## 光線與硬體參考

光線設計參考 Kit Langton 兩則貼文的封面。以下觀察只涵蓋靜態構圖和材質，影片的運鏡、節奏和音效另行設計。

* 2026-12-25 22:10 UTC，[BLOODSHOT](https://x.com/kitlangton/status/2136585468942893119)｜[原站封面](https://pbs.twimg.com/amplify_video_thumb/2136583709382127616/img/ZantdSUqnbSoMHCQ.jpg)｜[貼文資料](https://api.fxtwitter.com/kitlangton/status/2136585468942893119)。懸在黑底中央的透光方盒，紅緞帶沿著轉角折下。盒體有不規則的霧面亮斑，蝴蝶結邊緣則是窄而亮的反射。借用同一束光在不同表面的反差，讓旋鈕、橡膠和機殼各有不同的高光寬度。
* 2026-12-22 20:28 UTC，[BLOOD](https://x.com/kitlangton/status/2135472599459320165)｜[原站封面](https://pbs.twimg.com/amplify_video_thumb/2135455298806816768/img/4iwmCoYtVNXC8iJ9.jpg)｜[貼文資料](https://api.fxtwitter.com/kitlangton/status/2135472599459320165)。近黑畫面中可辨紅色門面、上方一對半圓形指示器和左右牆框。取其暗部對稱與狹窄色域，讓雙側輪廓光先顯出幾何，再揭露面板。

硬體依 [Akai Features](https://www.akaipro.com/guides/mpc-sample/features.htm) 的[正面圖](https://www.akaipro.com/guides/mpc-sample/drex_features_screen_2.png)及[背面圖](https://www.akaipro.com/guides/mpc-sample/drex_features_screen.png)核對。黑色上面板、淺色殼身、K1–K3、左推桿、右編碼器和下方四列灰 Pad。印刷來自專案 SVG，側鍵與揚聲器採平面貼圖，細節是造型近似。LCD 全程留黑。Pad 紅光和下壓幅度是視覺化敲擊，非韌體行為示範。片名指擊後的餘韻。

## 分鏡（24 fps，含起訖幀）

|幀|動作與聲音|
|---|---|
|0–35|低角度越過 Pad 看三顆旋鈕，主光隨上升音打開。|
|36–59|切到右側編碼器，沿齒緣繞行，六聲由低到高的短響逐漸收細。|
|60–95|掠過四乘四陣列。60、69、72、78、87、90、93 幀壓下，紅光隨回彈消退。|
|96–191|切至整機，鏡頭拉高並繞向正面；96、102、108、117、120、126、132、135、144 幀敲擊。最後兩秒留給機身與型號。|

聲音由 Blood 合成。敲擊時刻與 Pad 共用 `hits()`，48 kHz 每幀恰為 2000 個取樣。沒有外部取樣或音樂。

## 重建

初次建置時，把 [Bloodshot](https://github.com/anomalyco/bloodshot) 和 [Blood](https://github.com/anomalyco/blood) 放在本專案的同層目錄。Bloodshot 使用 `e8994a264df4c63363489a00187d869a36f1b81b`，Blood 使用該版本 `scripts/BLOOD_SHA` 指定的提交。先從專案根目錄建置[基礎映像](../../portrait/Containerfile)，再用 [build.ps1](../build.ps1) 核對版本並建立影片映像。已備妥映像可跳過這一步。

```powershell
wsl -d podman-machine-default --exec podman build -t localhost/mpc-bloodshot:latest -f studio-3d/portrait/Containerfile studio-3d/portrait
./studio-3d/film/build.ps1
```

從專案根目錄用 PowerShell 7，沿用 `localhost/mpc-film:dev`（Blood 0.0.23、Bloodshot `e8994a264`）。每次建置在獨立的拋棄式容器中進行，限制 4 CPU，不掛載共用編譯目錄。貼圖以 `portrait/texture.mjs` 的空白螢幕版本為準，本片用了既有同款 `panel.png`，SHA-256 `23E14E03B87CA25D4086C3ABE346ADC9644F4DF7B83DE427606F91CCB96973FC`。

```powershell
$dir = New-Item -Type Directory "$env:TEMP/opencode/aftertouch-$(Get-Date -Format yyyyMMdd-HHmmss)"
node studio-3d/portrait/texture.mjs "$dir/panel.png"
$dest = wsl -d podman-machine-default --exec wslpath $dir.FullName
wsl -d podman-machine-default --exec sh studio-3d/film/black/run.sh $dest
# 逐張檢視 key/f*.png；合圖 key.png 按檔名字典序排列。
wsl -d podman-machine-default --exec sh studio-3d/film/black/render.sh $dest
./studio-3d/film/black/check.ps1 $dir.FullName
```

`aftertouch.mp4` 是成片；`board.png` 按時間排列，`contact.png` 是連續動作圖。`lint.json`、`streams.json` 和 `play.log` 分別記錄場景、解碼、FFplay 正常速無頭播放；`check.ps1` 比較解碼後編碼器首響和 16 個敲擊點前後各 20 ms 的均方根音量。只改片尾或混流可在 `render.sh $dest` 後加 `finish`。
