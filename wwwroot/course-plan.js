// MPC Sample 實機課綱。
// 每堂固定三段：按哪顆鍵（press）、照著做會看到什麼（expect）、怎麼算過關（check）。

import { copySequence, openProjectMenu, panelStep } from "./panel-steps.js";

export const tutorialUrl = "https://www.akaipro.com/guides/mpc-sample/tutorial.htm";

const midiSettings = [
  ["MIDI Port", "USB"],
  ["Pad MIDI Out", "Always"],
  ["MIDI Sync Out", "Midi Clock"],
];

export const midiSetupLesson = {
  id: "midi-setup",
  title: "USB MIDI 設定",
  goal: "用 USB-C 資料線接上電腦。對照圖示，在 MPC 上設定。",
  guideUrl: "https://www.akaipro.com/guides/mpc-sample/midi_configuration.htm",
  settings: midiSettings,
  steps: [
    { action: "tap", control: "pad-8", hold: "shift" },
    ...midiSettings.flatMap(([setting, value]) => [
      { action: "turn", control: "encoder", cue: [`，找到 ${setting}`, ` to find ${setting}`] },
      { action: "press", control: "encoder", cue: [`，編輯 ${setting}`, ` to edit ${setting}`] },
      { action: "turn", control: "encoder", cue: [`，選擇 ${value}`, ` to select ${value}`] },
      { action: "press", control: "encoder", cue: [`，確認 ${value}`, ` to confirm ${value}`] },
    ]),
  ].map(panelStep),
  expect: "按「連接 USB MIDI」，敲 Pad 看到「音符開啟」就成功。",
  detail: "連不上？確認 USB-C 線能傳資料、網頁開在接著 MPC 的裝置上，並允許網站存取 MIDI。",
  check: "敲 Pad，再按實機 PLAY 和 STOP，確認「MIDI 監看」收到敲擊、開始和停止訊息。",
};

export const tutorialLessons = [
  {
    id: "tutorial-01",
    officialTitle: "Playing Sounds",
    guideUrl: "https://www.akaipro.com/guides/mpc-sample/sample_mode.htm",
    title: "先播一段，再敲幾下",
    goal: "播放示範節奏（Demo）再按停。敲不同的 Pad，比較聲音和波形。",
    steps: [
      {
        press: "有實機的話，按下背面的 POWER",
        expect: "實機螢幕會亮起；如果是原廠開機設定，會自動載入示範節奏。用網頁練習的話，直接按「下一步」。",
        detail: `若開機回到自己的作品，先用 Save Project 保留它。${openProjectMenu.press}，選 Load Project → Demos 載入示範專案。`,
        guideUrl: "https://www.akaipro.com/guides/mpc-sample/project.htm",
        targets: ["power"],
      },
      {
        press: "慢慢轉高 MAIN VOLUME",
        expect: "稍後播放時，可從內建喇叭、接上的耳機或外部音響聽到聲音。",
        detail: "先從低音量開始。這顆旋鈕調整整體輸出音量。",
        targets: ["main-volume"],
      },
      { press: "按 PLAY，聽一輪", expect: "注意哪幾顆 Pad 跟著節奏亮起。", targets: ["play"] },
      {
        press: "按一下 STOP",
        expect: "節奏停止播放。",
        detail: "如果還有聲音在延續，快速按兩次 STOP 可以立即停止所有聲音。",
        targets: ["stop"],
      },
      { press: "按一下 SAMPLE", expect: "進入 Sample Mode，Pad 用來觸發個別音色。", targets: ["sample"] },
      { press: "敲幾顆不同的 Pad", expect: "每次只觸發敲到的音色，螢幕會顯示該取樣的波形。", targets: ["pads"] },
    ],
    check: "播一段再按停，接著敲兩顆不同的 Pad。聽聽聲音有什麼不一樣，再看看螢幕上的波形。",
  },
  {
    id: "tutorial-02",
    officialTitle: "Exploring Samples",
    guideUrl: "https://www.akaipro.com/guides/mpc-sample/loading_and_saving_samples.htm",
    title: "幫一顆 Pad 換個聲音",
    goal: "沿用第 01 章的 Demo。按 STOP，留在 SAMPLE 模式，準備換掉 PAD 2 的小鼓聲。",
    steps: [
      { press: "先敲一下 PAD 2", expect: "聽聽它原本的聲音。等一下換完，再敲一次比比看。", targets: ["pad-2"] },
      { press: "按一下 SAMPLE SELECT", expect: "螢幕會打開音色瀏覽器。上方的 Internal 表示你正在看內部儲存，對應中間的 B2。", detail: "進入音色資料夾後，左邊 B1 會顯示 Back，右邊 B3 會顯示 Preview。實機插了 microSD 才能用 B2 切到 External；網頁有示範卡可試。", targets: ["sample-select"] },
      { press: "轉 ENCODER，或按 − / + 找到 Snares", expect: "Snares（小鼓）反白時，只是移到這一項。下一步要按下 ENCODER 才會打開資料夾。", detail: "如果停在示範 microSD，按 B2 切回內部儲存。", targets: ["encoder", "minus", "plus"] },
      { press: "按下 ENCODER，打開 Snares", expect: "實機往下按旋鈕，網頁輕點一下。螢幕會列出小鼓音色。", targets: ["encoder"] },
      {
        press: "轉 ENCODER，或按 − / + 逐個試聽",
        expect: "反白會移到不同音色；開啟 Preview 時，反白的音色就會出聲。",
        detail: "沒聽到聲音？按 B3 打開 Preview，再換到另一個音色。想回資料夾清單就按 B1。",
        targets: ["encoder", "minus", "plus", "b3"],
      },
      { press: "選定後按下 ENCODER", expect: "將反白的音色載入 PAD 2。轉動只是瀏覽，按下才會載入。", targets: ["encoder"] },
      { press: "再按一次 SAMPLE SELECT", expect: "離開取樣瀏覽器，回到 Sample Mode。", targets: ["sample-select"] },
      { press: "再敲一下 PAD 2", expect: "聽到剛載入的小鼓聲，螢幕顯示這個音色的波形。", targets: ["pad-2"] },
      { press: "按 PLAY 回聽原本的節奏", expect: "節奏落點維持原樣，PAD 2 出聲的位置改用新的小鼓聲。聽完可以按 STOP。", targets: ["play"] },
    ],
    check: "敲一下 PAD 2，再按 PLAY 聽整段。聲音換了，節奏還是一樣。",
  },
  {
    id: "tutorial-03",
    officialTitle: "Playing Sequences",
    guideUrl: "https://www.akaipro.com/guides/mpc-sample/sequence_mode.htm",
    title: "讓下一段節奏接上來",
    goal: "按 SEQ，讓 Pad 從觸發單一音色改成選段。排好下一段，再改一格聽差別。",
    steps: [
      {
        press: "按 SEQ", expect: "機身螢幕顯示目前段落；Pad 改為選擇段落。",
        en: { press: "Press SEQ", expect: "The screen shows the current sequence. Pads now select sequences." },
        targets: ["seq"], sequenceCheck: "seq",
      },
      {
        press: "敲 PAD 1 選主段", expect: "停播時 PAD 1 閃爍，表示已選好，等你播放。",
        en: { press: "Strike PAD 1 to select the main beat", expect: "With playback stopped, PAD 1 blinks to show it is ready to play." },
        targets: ["pad-1"], sequenceCheck: "selectMain", resumePad: 1,
      },
      {
        press: "按 PLAY，聽主段循環", expect: "PAD 1 轉為恆亮，螢幕上的拍點開始前進。",
        en: { press: "Press PLAY and listen to the loop", expect: "PAD 1 stays lit and the beat position moves on the screen." },
        targets: ["play"], sequenceCheck: "playMain", resumePad: 1,
      },
      {
        press: "播放中敲 PAD 2，等過門接上",
        expect: "PAD 2 閃爍表示排隊。主段播完，PAD 2 恆亮，過門接上。聽結尾的兩下小鼓。",
        detail: "如果剛重開頁面，先按 PLAY，再敲 PAD 2 排隊。網站的段落用本站鼓聲示範；實機可先練習切換 Demo 裡的兩段。",
        en: {
          press: "While playing, strike PAD 2 and wait for the fill",
          expect: "PAD 2 blinks while queued. When the main beat ends, PAD 2 stays lit and the fill starts. Listen for two snare hits at the end.",
          detail: "If you just reopened the page, press PLAY before queuing PAD 2. The web uses demo sounds; on hardware, try two sequences in the factory demo.",
        },
        targets: ["pad-2"], sequenceCheck: "switchFill", resumePad: 1,
      },
      {
        press: "過門播放中敲 PAD 1，排回主段",
        expect: "先聽完過門，下一段第一拍才回到主段。過程不用按 STOP。",
        detail: "如果剛重開頁面，先播放 PAD 2 的過門，再排回 PAD 1。",
        en: {
          press: "Tap PAD 1 during the fill to queue the main beat",
          expect: "The fill finishes before the main beat returns on beat 1. You don't need to press STOP.",
          detail: "If you just reopened the page, play the fill on PAD 2 before queuing PAD 1.",
        },
        targets: ["pad-1"], sequenceCheck: "switchMain", resumePad: 2,
      },
      {
        press: "改一格鼓譜，再把變化段接進播放",
        expect: "網頁可比較過門、推進、留白。先挑一個變化，切換一格，再用對應的 Pad 播出結果。",
        detail: "實機練習：依「一小節變奏練習」 錄製一小節，複製後只改一個拍點，再從主段排隊切入。",
        en: {
          press: "Change one grid cell and play the variation",
          expect: "Compare the fill, push and break. Choose a variation, toggle a hit and play the corresponding pad.",
          detail: "On hardware, follow the guide to record one bar, copy it, edit one beat and queue it from the main beat.",
        },
        targets: ["pad-2", "pad-3", "pad-4"], sequenceCheck: "playEdit", resumePad: 1,
      },
    ],
    check: "再換段一次，看看哪顆 Pad 在等、哪顆正在播。播到你改過的那一拍時，聽聽有什麼不同。",
  },
  {
    id: "tutorial-04",
    officialTitle: "Recording a Sequence",
    guideUrl: "https://www.akaipro.com/guides/mpc-sample/recording_sequences.htm",
    title: "錄一段自己的節奏",
    goal: "錄一小節，再回聽。SEQ RECORD 記下敲哪顆 Pad、何時敲；SAMPLE RECORD 才錄音訊。",
    steps: [
      { press: "在 SEQ 模式敲 PAD 9", expect: "畫面切到第 9 段。這是空段落，還沒有敲擊。", detail: "實機 Demo 也可用暗亮的空白 PAD 9。網頁已設好 80 BPM、一小節和四分音符量化。實機用 K1 設一小節、按住 B1 轉 ENCODER 設速度、用 K2 選 Q 1/4，再用 B3 開量化。", targets: ["seq", "pad-9"], sequenceCheck: "selectEmpty" },
      { press: "按 SEQ RECORD 待錄", expect: "現在敲 Pad 只會試音。按 PLAY 才開始錄製。", targets: ["seq-record"], sequenceCheck: "armRecording" },
      { press: "按 PLAY 錄製，敲 PAD 1、2", expect: "例如第 1 拍敲 PAD 1、第 3 拍敲 PAD 2。每次敲擊會對齊最近的一拍；播回第一拍後，可以繼續疊錄。", detail: "等聽到第一聲節拍再敲。你可以先敲一下看看錄到幾個敲擊，再聽下一輪有沒有回放。", targets: ["play", "pad-1", "pad-2"], sequenceCheck: "recordHit" },
      { press: "按 STOP", expect: "錄製和播放都停下來。網頁狀態列會保留敲擊次數。", targets: ["stop"], sequenceCheck: "stopRecording" },
      { press: "只按 PLAY，放開雙手聽一輪", expect: "不用再按 SEQ RECORD。聽聽剛才的敲擊落在哪幾拍。", detail: `實機加練：停播後選剛錄好的段落。${copySequence.press}。到 Step Edit 移除或修正一個敲擊，比較兩段聽起來差在哪。`, targets: ["play"], sequenceCheck: "replayRecording", guideUrl: "https://www.akaipro.com/guides/mpc-sample/step_edit.htm" },
    ],
    check: "不用再敲 Pad 就能聽見自己的節奏，並指出至少一個 Pad 是在哪一拍出聲。",
  },
  {
    id: "tutorial-05", officialTitle: "Starting a New Project", guideUrl: tutorialUrl,
    title: "存好作品，建立新專案",
    goal: "先保留上一課的節奏，再開一個空白專案錄音。",
    steps: [
      { ...openProjectMenu, expect: "看到 Project 選單後，先找出存檔的位置。" },
      { press: "轉 ENCODER 到 Save Project", expect: "網頁只練習選取，不會存檔。實機請先另存作品。", detail: "實機按下 ENCODER，用 ENCODER 和 −／＋ 命名，按 B3（Do It!）存檔，再按 SHIFT ＋ PAD 16。", targets: ["encoder"] },
      { press: "轉 ENCODER 到 New Project，再按下", expect: "看到 Clear everything? 先停下，不要清除作品。", targets: ["encoder"] },
      { press: "按 B1（No）取消清除", expect: "回到 Project 選單。實機確定要捨棄變更才按 B3。", targets: ["b1"] },
    ],
    check: "能保留原作並建立空白專案，知道如何取消清除。",
  },
  {
    id: "tutorial-06", officialTitle: "Recording a Sample", guideUrl: tutorialUrl,
    title: "用內建麥克風錄一個聲音",
    goal: "把拍手聲錄到空白 Pad，下一章用它練習剪輯。",
    steps: [
      { press: "按 SAMPLE RECORD", expect: "網頁只示範錄音畫面，不會收音。請用實機錄下拍手聲。", targets: ["sample-record"] },
      { press: "轉動 K1，把 Source 設為 Mic", expect: "若已顯示 Mic，往下拖 K1 確認。", targets: ["k1"] },
      { press: "敲一顆空白 Pad，再拍一下手", expect: "敲 Pad 就開始錄音。拍手前後各留一點空白。", targets: ["pads"] },
      { press: "再敲同一顆 Pad 停止錄音", expect: "回到取樣錄音頁。記住這顆 Pad 的位置。", targets: ["pads"] },
    ],
    check: "能用同一顆 Pad 開始和結束錄音。",
  },
  {
    id: "tutorial-07", officialTitle: "Editing a Sample", guideUrl: tutorialUrl,
    title: "剪出拍手聲，試試變調",
    goal: "保留拍手的起音和尾音，再用推桿改變音高。",
    steps: [
      { press: "按 SAMPLE，再敲 Pad", expect: "網頁使用示範音色。實機請敲剛才錄音的 Pad。", targets: ["sample", "pads"] },
      { press: "轉動 K1 調起點，K2 調終點", expect: "K1 往上拖、K2 往下拖，讓兩條白線往內移。", detail: "實機若數值沒有變，先順著參數旁的箭頭轉，直到旋鈕接手。", targets: ["k1", "k2"] },
      { press: "再敲 Pad，確認拍手聲完整", expect: "只會播放起點到終點。先保留原音，不必執行永久裁切。", detail: "SHIFT ＋ PAD 13（TRIM SAMPLE）會永久丟棄範圍外的音訊。先備份原音。", targets: ["pads"] },
      { press: "按 LOOP，再敲 Pad 聽循環", expect: "再敲同一顆 Pad 停止，然後按 LOOP 關閉。", detail: "可用 B1、B2、B3 切換參數頁，試試 K1–K3。", targets: ["loop"] },
      { press: "SHIFT＋PAD 9 → 轉 ENCODER 選 Pad Tune，按下確認", expect: "Pad Tune 轉藍後，留在 FADER 選單。", targets: ["shift", "pad-9", "encoder"] },
      { press: "敲剛才的 Pad，移動推桿，再敲同一顆", expect: "比較兩次音高。往上推變高，往下拉變低。", targets: ["fader"] },
    ],
    check: "能剪掉播放前的空白，並用推桿改變音高。",
  },
  {
    id: "tutorial-08", officialTitle: "Using FX", guideUrl: tutorialUrl,
    title: "用效果器替節奏加變化",
    goal: "先用第 04 章的方法錄一段有聲音的節奏，再比較三種效果。",
    steps: [
      { press: "準備有聲音的段落，按 PAD FX", expect: "若新專案還是空的，先照第 04 章錄一段。每顆 Pad 對應不同效果。", targets: ["pad-fx"] },
      { press: "按 PLAY，按住 PAD 4 上下拖動", expect: "聽 Phaser 強弱變化，放開後轉 K1、K2、K3。", detail: "網頁播放示範節奏。實機用手指壓力控制效果強度。", targets: ["play", "pad-4", "k1", "k2", "k3"] },
      { press: "按 KNOB FX，再按 SEQ、PLAY", expect: "這次用旋鈕控制一種效果，Pad 可以用來切換段落。", targets: ["knob-fx", "seq", "play"] },
      { press: "轉動 K1–K3，試著在換段時加效果", expect: "先只轉一顆，聽清楚它改變了什麼。", targets: ["k1", "k2", "k3"] },
      { press: "按住 SHIFT，按 KNOB FX", expect: "轉 ENCODER，讓選取列停在 BP Filter，先不按下。", detail: "實機按下 ENCODER 才會載入。亮起的 Pad 會套用效果，按 B2 可套用到全部。", targets: ["shift", "knob-fx", "encoder"] },
      { press: "SHIFT＋PAD FX，再按 PLAY", expect: "K1 往上轉到 Loop，敲 PAD 2，轉 K3 調整 Mix。", targets: ["shift", "pad-fx", "play", "k1", "pad-2", "k3"] },
      { press: "敲 PAD 1 回到 Empty", expect: "聽原節奏。若已停止，重開 Flex Beat，按 PLAY 再敲 PAD 2。", targets: ["pad-1"] },
    ],
    check: "能分辨 Pad FX、Knob FX 和 Flex Beat，並退出 Flex Beat 效果。",
  },
];

export const firstStepsLessons = [
  {
    id: "mpc-controls",
    title: "基本操作：先認識面板",
    goal: "對照紅框，在實機上找按鍵。先不用接電腦，也不用錄音。",
    guideUrl: tutorialUrl,
    steps: [
      { press: "先把 MAIN VOLUME 轉低", expect: "這是總音量。按背面 POWER 開機，等螢幕亮起。已經開機就直接往下。", targets: ["main-volume"] },
      { press: "找到 PLAY 和 STOP，先按 STOP", expect: "PLAY 播放，STOP 停止。現在先讓機器安靜，下一課再試聲音。", targets: ["play","stop"] },
      { press: "找出螢幕旁的 ENCODER", expect: "這顆大旋鈕可以轉，也可以往下按。在選單裡，轉是移動選項，按下才是確認。先認位置就好。", targets: ["encoder"] },
      { press: "找到 16 顆方形按鍵", expect: "每顆都叫 Pad。先看左下角的 1，右邊是 2。下一課會用它們試聲音。", targets: ["pad-1","pad-2"] },
    ],
    check: "能指出總音量、停止鍵和左下角的 Pad 1。",
  },
  {
    id: "mpc-sound",
    title: "設定聲音：先聽清楚",
    goal: "用已載入的聲音調整音量，挑兩種容易分辨的鼓聲。",
    guideUrl: "https://www.akaipro.com/guides/mpc-sample/sample_mode.htm",
    steps: [
      { press: "按 SAMPLE", expect: "現在每顆 Pad 都能觸發分配給它的聲音。先用現成的音色就好。", targets: ["sample"] },
      { press: "輕敲 PAD 1，慢慢調高 MAIN VOLUME", expect: "每調一點就試聽一下，聽得清楚就停。這是在調音量，還沒有錄音。", detail: "沒聲音先試別顆 Pad。若專案是空的，先保存作品，再看「跟著官方入門」第 01 章的操作細節載入 Demo。", targets: ["pad-1","main-volume"] },
      { press: "逐顆試聽，挑一個「咚」、一個「啪」", expect: "記住這兩顆的位置。聲音跟著鼓組變，不一定是 1 和 2。想換音色可看官方入門第 02 章。", targets: ["pads"] },
    ],
    check: "不用看音色名稱，也聽得出兩顆 Pad 的差別。",
  },
  {
    id: "mpc-beat",
    title: "開始敲打：慢慢數四拍",
    goal: "留在 SAMPLE，只練手感。先求穩，不用跟速度，也不用按錄製。",
    guideUrl: tutorialUrl,
    steps: [
      { press: "按 SAMPLE，先只敲一下「咚」", expect: "嘴裡慢慢數 1、2、3、4。只在 1 敲一下，另外三拍手放鬆。每次回到 1 再敲。", targets: ["sample","pads"] },
      { press: "同一顆 Pad，再加第 3 拍", expect: "1 咚、2 空、3 咚、4 空。「空」也要數，讓兩聲咚之間一樣長。", targets: ["pads"] },
      { press: "把「啪」放進空的兩拍", expect: "1 咚、2 啪、3 咚、4 啪。慢慢重複兩輪。亂了就先回到只敲 1 和 3。", targets: ["pads"] },
    ],
    check: "能連敲兩輪且不越敲越快。想讓機器記住這四拍，再進入 SEQ 基礎。",
  },
];

export const rhythmLessons = [
  {
    id: "rhythm-beat", title: "Beat｜一拍是什麼？",
    goal: "拍子像走路的腳步，沒敲鼓時也一直往前。",
    guideUrl: tutorialUrl,
    steps: [
      { press: "按網頁播放，數 1、2、3、4", expect: "每一下節拍聲就是一拍。聽到重音，從 1 再數一次。", targets: ["play"] },
      { press: "播放後，跟敲網頁 PAD 1", expect: "只在 1、3 敲，2、4 手停嘴不停。連續數兩輪。", targets: ["pad-1"] },
      { press: "在 MPC 按 SAMPLE，挑一顆 Pad", expect: "跟著網頁節拍敲兩輪。試著不看指針，聽重音回到 1。", targets: ["sample","pads"] },
    ], check: "能在空拍繼續數，準時回到第 1 拍。",
  },
  {
    id: "rhythm-bpm", title: "BPM｜跟不上怎麼辦？",
    goal: "BPM 是每分鐘的拍數。數字越大，兩拍之間越短。",
    guideUrl: "https://www.akaipro.com/guides/mpc-sample/recording_sequences.htm",
    steps: [
      { press: "按播放，聽 80 BPM", expect: "BPM 是每分鐘幾拍。這裡每輪四拍，聽聽多久回到 1。", targets: ["play"] },
      { press: "播放中先選 60，再選 120", expect: "一樣是咚、啪、咚、啪。跟著拍手，太快就放慢，跟得上就沿用原速。", targets: ["pads"] },
      { press: "MPC：在 SEQ 按住 B1 轉 ENCODER", expect: "選你跟得上的速度，80 只是起點。網頁試聽不會改動實機。", targets: ["seq","b1","encoder"] },
    ], check: "能自己選一個連續跟上兩輪的速度。",
  },
  {
    id: "rhythm-bars", title: "Bars｜還沒打完就重播？",
    goal: "小節數決定一段有多長。這裡每四拍是一小節。",
    guideUrl: "https://www.akaipro.com/guides/mpc-sample/recording_sequences.htm",
    steps: [
      { press: "按播放，比較 1 和 2 小節", expect: "4/4 拍每四拍一小節。速度不變，兩小節要數兩次四拍才回到開頭。", targets: ["play"] },
      { press: "選 4 小節，聽最後一拍", expect: "關掉節拍器。第 4 小節最後少一聲「啪」，空一拍才重播。", detail: "只想在第 4 小節加變化時，選 4 Bars：前三小節照常敲，等第 4 次回到 1 再敲。", targets: ["k1"] },
      { press: "MPC：在 SEQ 選空段，轉 K1", expect: "練四拍選 1 Bar。想第 4 小節才換結尾就選 4 Bars。網頁不會改動實機。", targets: ["seq","k1"] },
    ], check: "能分辨要放慢速度，還是加長段落。",
  },
];

export const seqBasicsLessons = [
  {
    id: "seq-events",
    title: "先聽聽：一個聲音和一整段",
    goal: "Sequence 像一張會自己演奏的鼓譜。用實機 Demo 比較一個聲音和一整段。",
    guideUrl: "https://www.akaipro.com/guides/mpc-sample/features.htm",
    steps: [
      { press: "在實機 Demo 按 SAMPLE，敲 PAD 1", expect: "先不用錄。停播時敲一下，聽這顆方形按鍵（Pad）發出什麼聲音。這就是它的音色。", targets: ["sample","pad-1"] },
      { press: "按 SEQ，再敲同一顆 PAD 1", expect: "SEQ 是 Sequence 的縮寫。現在選的是第 1 段，裡面可以有很多顆 Pad 的敲擊。", targets: ["seq","pad-1"] },
      { press: "按 PLAY，放手聽開頭何時再出現", expect: "同一段從頭再播，就叫「循環」。SEQ 像一張會自己演奏的鼓譜，記得何時敲哪顆、敲多重。", detail: "假設第 1、3 拍都敲 A01。把 A01 從大鼓換成拍手，兩下都變成拍手，拍點不變。其他用到 A01 的段落也會跟著變。", targets: ["play"] },
      { press: "按 STOP，比較兩顆 RECORD", expect: "想記下怎麼敲，用 SEQ RECORD。想把自己的拍手聲錄成素材，用 SAMPLE RECORD。", detail: "切歌時，CHOP 決定每顆 Pad 播哪一片；SEQ 記下什麼時候觸發哪一片。", targets: ["stop","seq-record","sample-record"] },
    ],
    check: "同一顆 Pad，在 SAMPLE 會發出聲音，在 SEQ 則能選一整段。你能示範一次嗎？",
  },
  {
    id: "seq-loop",
    title: "先錄兩下大鼓，再加小鼓",
    goal: "先錄大鼓當伴奏，再疊錄小鼓，讓機器自己播出「咚、啪、咚、啪」。",
    guideUrl: "https://www.akaipro.com/guides/mpc-sample/recording_sequences.htm",
    steps: [
      { press: "按 SAMPLE，找「咚」和「啪」", expect: "低低的「咚」當大鼓，清脆的「啪」當小鼓。先在桌上數四拍，只在 1、3 拍敲一下。", targets: ["sample","pads"] },
      { press: "按 SEQ 選空白段落，轉 K1 到 1 Bar", expect: "這段叫 A。1 Bar 就是一小節，這裡數完 1、2、3、4 就回到 1。先用原來的速度。", detail: "太快時，按住 B1 轉 ENCODER 到 80 BPM，也就是每分鐘 80 拍。想讓敲擊靠近整拍，可用 K2 選 Q 1/4、B3 開錄製量化。", targets: ["seq","pads","k1"] },
      { press: "按 SEQ RECORD 準備，再按 PLAY 開始", expect: "有預數就等它數完。只敲一輪大鼓：1 咚、2 空、3 咚、4 空。接著放手，聽兩下「咚」自己重播。", targets: ["seq-record","play","pads"] },
      { press: "聽到大鼓重播，再加兩下小鼓", expect: "等下一個 1。大鼓交給機器，你只敲 2、4 拍的「啪」。保留大鼓再加小鼓，就叫「疊錄」。", detail: "沒聽到大鼓？先按 STOP，再只按 PLAY 檢查。若整段無聲，回上一步重錄；已有大鼓就按 STOP，再用 SEQ RECORD、PLAY 繼續錄。", targets: ["pads"] },
      { press: "按 STOP 停錄，再只按 PLAY", expect: "放手聽「咚、啪、咚、啪」。現在用它當伴奏，跟著拍手四輪。拍手不會被錄進去。", detail: "如果大鼓越來越厚，可能每輪都多敲了一次。下次敲完兩下就先放手，聽一輪再加小鼓。", targets: ["stop","play"] },
    ],
    check: "跟著 A 敲四輪，放手後只剩大鼓和小鼓。",
  },
  {
    id: "seq-fill",
    title: "換個結尾，做出第一個過門",
    goal: "把上一課的主段 A 複製成過門 B。只改一拍，就能提醒聽眾下一段要來了。",
    guideUrl: "https://www.akaipro.com/guides/mpc-sample/features.htm",
    steps: [
      { press: "STOP → SEQ → PAD 1（主段 A）", expect: "A 用上一課的錄音，沒錄過就用示範。PAD 2 留給 B。", targets: ["stop","seq","pads"] },
      { ...copySequence, expect: "敲 PAD 2（B），亮紅後放開兩鍵，完成複製。" },
      { press: "PAD 2 → SEQ RECORD → PLAY", expect: "第 4 拍敲 PAD 1 加大鼓，再按 STOP。", targets: ["seq-record","play","pads","stop"] },
      { press: "SEQ → PAD 1 → PLAY", expect: "第 2 拍敲 PAD 2。閃綠表示排隊，等整段 A 播完才會切到 B。", detail: "如果 A 有四小節，在第一小節就選 B，仍要等 A 的第四小節播完。排隊看的是整段的結尾。", targets: ["seq","play","pads"] },
      { press: "聽到 B 在播，敲 PAD 1 排隊", expect: "等 B 的第 4 拍多一聲大鼓，下一輪回到 A。", detail: "來不及按也沒關係，等 B 再播一輪。熟了試試 A 三輪、B 一輪。要固定順序，可在 Song Mode 排列段落。記得在實機儲存專案。", targets: ["pads"] },
    ],
    check: "不看螢幕，能從第 4 拍多出的大鼓聽出哪一輪是 B。",
  },
];

export const integrationLessons = [
  {
    id: "i01",
    title: "同一顆 Pad，試試另一組聲音",
    goal: "在 MPC 上播放 Demo。按停後切換 PAD BANK，比較同一顆 Pad 的音色。",
    steps: [
      { press: "PLAY", expect: "內建 Demo 專案開始播放。", targets: ["play"] },
      { press: "STOP", expect: "停止播放。若沒有在播放，先按 PLAY。", targets: ["stop"] },
      { press: "SAMPLE", expect: "進入 Sample Mode，敲 Pad 會發出對應音色。", targets: ["sample"] },
      { press: "PAD 1 → PAD BANK → PAD 1", expect: "看主音量旁的 Bank 燈，再比較兩次的音色和波形。", targets: ["pad-bank","pad-1"] },
    ],
    check: "敲一顆 Pad，按一下 PAD BANK，再敲同一顆。聽聽聲音怎麼變。",
    video: "https://www.youtube.com/watch?v=Q3DzJ2t6p68",
  },
  {
    id: "i02",
    title: "換一整組鼓聲，再存起來",
    goal: "在 MPC 上換鼓組、另存專案。重開機後到 User 找回作品。",
    steps: [
      { ...openProjectMenu, expect: "開啟 Project 選單，讓選取列停在 Load Project。若選到別列，轉 ENCODER 回來。" },
      { press: "Load Project → Kits", expect: "選一組 Kit，按 B3 Load Kit 只換鼓組；按 ENCODER 會連四段預設 Sequence 一起載入。", targets: ["encoder"] },
      { press: "敲幾顆 Pad", expect: "每顆 Pad 都換成新鼓組的音色。", targets: ["pads"] },
      { ...openProjectMenu, expect: "選 Save Project，轉 ENCODER 輸入名稱，按 B3 Do It! 完成另存。" },
      { press: "關機再開", expect: "專案自動回到上次狀態；在 Project → Load Project → User 找到剛才另存的名稱。", targets: ["power"] },
    ],
    check: "重開機後能自己找到並載入剛才存的專案。",
    video: "https://www.youtube.com/playlist?list=PLyawkFIWnO1N7khexebKN0vxrlPsi3MsF",
  },
  {
    id: "i03",
    title: "錄一段自己的節奏，改一點試試",
    goal: "在 MPC 上錄四小節，把 A 段複製成 B。只改 B 段的一個拍點，再交替回聽。",
    steps: [
      { press: "按 SEQ，再選空白 PAD 9", expect: "網頁以 Seq A09 練習。實機請選未使用的段落。", targets: ["seq","pad-9"] },
      { press: "K1 轉到 4 Bars，按住 B1 轉 ENCODER", expect: "調整 BPM 後放開 B1，確認速度與小節數。", targets: ["k1","b1","encoder"] },
      { press: "SHIFT + PAD 4 – COUNT-IN", expect: "1234 圖示變紅，表示錄製前會先數一小節。", targets: ["shift", "pad-4"] },
      { press: "SEQ RECORD → PLAY", expect: "SEQ RECORD 先待錄。按 PLAY，等四拍再敲 Pad。四小節結束後自動疊錄。", targets: ["seq-record", "play"] },
      { ...copySequence, press: "PAD 9 → 按住 SHIFT + ERASE，再敲 Pad 10，放開兩鍵", pressEn: "PAD 9 → Hold SHIFT + ERASE and tap Pad 10, then release both", expect: "把 A09 複製到 A10。" },
      { press: "PAD 10 → SEQ RECORD → PLAY，數四拍補一下 → STOP。PAD 9 → PLAY → PAD 10", expect: "聽完兩段，確認只有 A10 多了一個鼓點。", targets: ["pad-10","seq-record","play","stop","pad-9"] },
    ],
    check: "A、B 兩段來回播放，你能指出自己改了哪一下。",
    video: "https://www.youtube.com/watch?v=1vMGz735pe8",
  },
  {
    id: "i04",
    title: "取樣與修剪",
    goal: "在 MPC 上錄一聲拍手，修掉頭尾空白。敲 Pad，確認拍手聲立刻響起。",
    steps: [
      { press: "SAMPLE RECORD → K1 選 Mic", expect: "對著內建麥克風講話，螢幕看到輸入音量跳動。", targets: ["sample-record", "k1"] },
      { press: "拍一下手 → STOP", expect: "錄到一段帶前後空白的波形，並被指定到一顆 Pad。", targets: ["stop"] },
      { press: "SHIFT + PAD 13 – TRIM SAMPLE", expect: "起點前與終點後的空白被移除。", targets: ["shift", "pad-13"] },
      { press: "敲那顆 Pad", expect: "聲音立刻出來，結尾沒有多餘空白。", targets: ["pads"] },
    ],
    check: "新錄的拍手聲一敲就響，結尾沒有多餘空白。",
    video: "https://www.youtube.com/playlist?list=PLyawkFIWnO1N7khexebKN0vxrlPsi3MsF",
  },
];

export const songPracticeLessons = [
  {
    id: "i05",
    title: "切四片，重排旋律",
    goal: "在 MPC 上把兩小節旋律切成四片，重排後錄成 A 段。後面兩章沿用這段旋律。",
    guideUrl: "https://www.akaipro.com/guides/mpc-sample/pad_play.htm",
    steps: [
      { press: "在 SAMPLE 選空白 Pad → SAMPLE SELECT → B2 切到 External", expect: "在 microSD 上找到一段已剪好的兩小節旋律，反白後按下 ENCODER 載入。退出瀏覽器後敲 Pad，確認能聽到原旋律。", detail: "用已知 BPM、拍點清楚的 4/4 音檔。準備至少五顆空白 Sample Pad 放原音和切片，保留鼓聲 Pad；若音檔已在內部儲存，可留在 Internal。", targets: ["sample", "sample-select", "b2", "encoder"], guideUrl: "https://www.akaipro.com/guides/mpc-sample/loading_and_saving_samples.htm" },
      { press: "選旋律 Pad → CHOP → 用 K3 選 Regions 4", expect: "PAD 1–4 可以試聽四片。先敲 1–2–3–4，再敲 1–3–2–4，聽聽哪兩片交換了位置。", detail: "四等分按 Sample 的起訖時間切。若切到一半的音，選中那片，用 K1／K2 微調起訖；調整後會切到 Manual，先試聽確認再抽取。", targets: ["chop", "k3", "pad-1", "pad-2", "pad-3", "pad-4"] },
      { press: "選一片，按住 SHIFT 再按 B1（Extract）", expect: "每片各抽一次，記下四片被放到哪些新 Pad。再按 CHOP 退出，用新 Pad 也能彈出四片。", targets: ["shift", "b1", "chop"] },
      { press: "在 SEQ 選空白段落，設兩小節，再按 SEQ RECORD → PLAY", expect: "用新 Pad 錄下 1–3–2–4：每小節第 1、3 拍各敲一片。按 STOP 再按 PLAY，你會聽到重排後的 A 段。", detail: "用 K1 選 2 Bars，按住 B1 轉 ENCODER，把速度設成素材的 BPM。若要對齊整拍，用 K2 選 Q 1/4，再查看 B3 的錄製量化是否已開。", targets: ["seq", "k1", "seq-record", "play"], guideUrl: "https://www.akaipro.com/guides/mpc-sample/recording_sequences.htm" },
    ],
    check: "放開雙手回聽 A 段，可以聽出第 2、3 片對調，這時還沒有鼓。",
  },
  {
    id: "overdub",
    title: "在同一段旋律上疊鼓",
    goal: "把 A 複製成 B，只在 B 逐輪疊鼓。回聽 A，確認只剩旋律。",
    guideUrl: "https://www.akaipro.com/guides/mpc-sample/recording_sequences.htm",
    steps: [
      { ...copySequence, expect: "停播選 A，再用這個組合敲空白段落 Pad。放開兩鍵完成複製，播放確認 A、B 旋律相同，再停播選 B。", guideUrl: "https://www.akaipro.com/guides/mpc-sample/features.htm" },
      { press: "按 SEQ RECORD → PLAY，第一輪先加大鼓", expect: "旋律繼續播，大鼓也被記下。等迴圈回到開頭，聽聽前一輪敲的大鼓有沒有出現。", targets: ["seq-record", "play"] },
      { press: "下一輪加小鼓，想再加一層就等下一輪敲 Hi-hat", expect: "旋律和前一輪的鼓都保留。加夠了再按 SEQ RECORD，只停錄，音樂繼續播。", targets: ["seq-record", "pads"] },
    ],
    check: "A 只有旋律，B 是同一段旋律加鼓。先保留這兩段，組歌時會用到。",
  },
  {
    id: "i06",
    title: "把段落排成一首歌",
    goal: "用 A 開場、B 當主段。讓 C 的鼓在結尾留白，再接回 A。",
    guideUrl: "https://www.akaipro.com/guides/mpc-sample/song_mode.htm",
    steps: [
      { press: "把 B 複製成 C，選 C 後按 SHIFT＋SEQ 開啟 Step Edit", expect: "只移除最後一拍的鼓點，保留旋律。如果這一拍本來就沒鼓，移除最靠近結尾的一下。", detail: "轉 ENCODER 找到拍點，用 −／＋ 選中鼓的敲擊，再按 B3 刪除這一個敲擊。", targets: ["seq", "shift", "encoder", "minus", "plus", "b3"], guideUrl: "https://www.akaipro.com/guides/mpc-sample/step_edit.htm" },
      { press: "SHIFT + PAD 12 – SONG", expect: "開啟 Song Mode，看到可組合的 Sequence 清單。", targets: ["shift", "pad-12"] },
      { press: "用 Pad 選段，每次按 B3 插入，排成 A → B → B → C → A", expect: "按 PLAY 從頭聽，段落會依清單自動接上。", detail: "插錯時先用 ENCODER 選中錯誤項目，再按 B2 移除。選中正確位置的上一段，再用 Pad 選段並按 B3 插入。", targets: ["pads", "b3", "encoder", "play"] },
      { press: "回聽後按 STOP，再按 B1 → B2（Audio Mixdown），命名後按 B3 Do It!", expect: "回聽匯出的音檔，確認鼓在哪裡進來、哪裡留白，以及最後有沒有回到單獨的旋律。", detail: "轉 ENCODER 選字元，按下確認並移到下一格；也可用 −／＋ 移動游標。按 B3 才開始匯出。", targets: ["stop", "b1", "b2", "encoder", "b3"] },
    ],
    check: "從頭聽到尾，能指出旋律開場、鼓進來、C 段留白，以及回到 A 的結尾。",
  },
];

// 機身示意圖會標亮的控制項；步驟的 targets 只能從這裡挑。
export const machineControls = [
  "power", "main-volume", "play", "stop", "shift", "erase", "encoder",
  "b1", "b2", "b3", "k1", "k2", "k3",  "sample", "seq", "seq-record", "sample-select", "sample-record",
  "chop", "pad-bank", "pads", "minus", "plus", "fader", "loop", "pad-fx", "knob-fx",
  ...Array.from({ length: 16 }, (_, index) => `pad-${index + 1}`),
];

// 分塊練習：卡在哪個動作就回哪一塊重練，不必重跑整條整合練習。
// levels 依序是入門、熟練、深入。
export const practiceBlocks = [
  {
    id: "device",
    title: "實機操作",
    levels: [
      "播放與停止，敲 Pad 聽每一顆音色。",
      "切換 SAMPLE 和 SEQ，敲同一顆 Pad，比較單音和段落。",
      "換 Bank、換 Kit，另存專案後重開找回。",
    ],
  },
  {
    id: "fingers",
    title: "手指鼓",
    levels: [
      "單手每拍一下，跟節拍器不搶拍。",
      "右手敲 Hi-hat，左手交替敲大鼓和小鼓。",
      "練反拍和重音。打完過門，準時接回第 1 拍。",
    ],
  },
  {
    id: "record",
    title: "錄製與編輯",
    levels: [
      "錄一段四小節，停下來能重播。",
      "疊錄、復原，比較量化前後的差別。",
      "把 A 複製成 B，只改一個拍點再比較。",
    ],
  },
  {
    id: "sample",
    title: "取樣與修剪",
    levels: [
      "錄一聲拍手，放到 Pad 上敲得出來。",
      "修起點與終點，去掉多餘空白。",
      "循環播放，微調頭尾，直到接點聽不出停頓。",
    ],
  },
  {
    id: "chop",
    lessonId: "i05",
    title: "切歌與重組",
    levels: [
      "把一段旋律切成四片，逐一試聽。",
      "修切點，讓每片結尾不拖音。",
      "交換兩片的位置，把新旋律錄進 Sequence。",
    ],
  },
  {
    id: "arrange",
    lessonId: "i06",
    title: "組歌與匯出",
    levels: [
      "在 A、B 兩個 Sequence 之間切換播放。",
      "設定重複次數，排出前奏、主段與結尾。",
      "回聽匯出的音檔，核對每段的順序和長度。",
    ],
  },
];
