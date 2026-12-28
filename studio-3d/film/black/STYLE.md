# AFTERTOUCH｜可重用的風格提示詞

原片以 Blood 編寫、Bloodshot 3D 算圖。以下把場景、動作和燈光翻成提示詞，方便其他鏡頭沿用。可將「MPC Sample」換成要拍的器材。

| 用途 | 英文關鍵詞 | 中文方向 |
|---|---|---|
| 基調 | low-key product cinematography, deep black background, restrained color palette | 黑調產品攝影、深黑背景、保留機身原色 |
| 光線 | crimson rim light, cool silver edge light, moving softbox reflections | 左側窄紅輪廓光、右側冷銀邊光、柔光箱反射掃過表面 |
| 材質 | matte rubber pads, satin ivory housing, fine knurled dial, brushed metal highlights | 消光橡膠、象牙白霧面外殼、細齒旋鈕、拉絲金屬高光 |
| 鏡頭 | extreme macro, low-angle tracking shot, shallow depth of field, slow orbital pullback, full product reveal | 微距、低角度橫移、淺景深、繞機拉遠到全景 |
| 節奏 | beat-synced cuts, pad compression and rebound, decaying red glow | 切鏡對拍、下壓回彈、紅色餘光漸退 |
| 字幕與聲音 | bold ivory sans serif, spaced red monospace captions, negative space, sub-bass impacts, mechanical clicks | 米白粗體、紅色等寬小字、大面積留黑、低頻重擊、機械短響 |

## 直接複製｜原版八秒

> Film the MPC Sample as a low-key cinematic hardware spot against deep black. Preserve the ivory housing and matte rubber pads. Skim the knobs at a low angle. Let a narrow crimson rim and a cool silver reflection reveal the ridges of the encoder in extreme macro. Track across the 4×4 pads as each strike compresses the rubber and leaves a fading red glow. Cut on the beat. Orbit slowly out to reveal the full device on the right. Hold the left side in darkness for bold ivory type and a small, widely spaced red monospace caption. Restrained bloom. Mechanical ticks and deep, short impacts. 16:9, 24 fps.

> 深黑棚景中的 MPC Sample，保留象牙白機身與霧面橡膠。鏡頭低掠旋鈕，窄紅輪廓光和冷銀反光依次擦過編碼器齒紋。沿著 4×4 Pad 移動，打下去的瞬間鍵面下沉，回彈時紅光漸退。踩鼓點切鏡，最後繞機拉遠，讓完整機身停在畫面右側。左側留黑，米白粗體配紅色寬字距等寬小字。柔和光暈、機械短響、低頻重擊。16:9，24 fps。

## 延長版加詞｜依鏡頭選用

- 血液：`viscous dark-red liquid flowing from the top edge, glossy thin film, stretching droplets, narrow specular streaks, black negative space for credits`。深紅液膜從上緣緩慢流下，末端拉絲成珠，留黑給製作署名。
- 接線：`USB-C insertion macro, black rubber cable, metallic contact, match cut to the laptop port, connected wide shot`。接頭特寫，切到筆電另一端，再交代完整線路。
- 筆電：`matte anti-glare display, broad soft reflections, diffused highlights, gentle screen haze, continuous push-in, keyboard and bezel in frame`。從連線全景推近，保留霧面反射與鍵盤。課程只出現在筆電裡，亮鍵時沿用相同的光線和材質（`roughness: 0.88`）。
- 跟打：`screen cue, fingertip contact, physical pad rebound, synchronized MIDI feedback, legible laptop display`。先讓人看清提示，再看指尖落鍵與網站回饋。精確的介面、商標、署名和打擊時序用實際素材合成。

原版程式參數：左側紅光功率比例 `81 : 2.7 : 1.2`、右側冷光 `48 : 61 : 82`，鏡頭 `sensor_height 0.24 / focal 0.55 / stop 8`，暗角 `0.21`、泛光強度 `0.056`。數值按原場景尺度使用。
