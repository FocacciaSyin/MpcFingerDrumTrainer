// 音色圖鑑的雙語目錄與說明；介面語言沿用 document.documentElement.lang。
export const soundAtlasCatalog = [
  {
    id: 1, zh: "大鼓", en: "Kick",
    use: {
      zh: "低沉的「咚」。試著敲第 1、3 拍，穩住節奏。",
      en: "A low \"boom\". Try beats 1 and 3 to anchor the groove.",
    },
    look: { zh: "分解圖：鼓皮、鼓身與調音螺絲。", en: "Exploded view: heads, shell and tension rods." },
  },
  {
    id: 808, zh: "808 低音", en: "808 Bass",
    use: {
      zh: "源自 TR-808 鼓機的大鼓聲。拉長尾音，讓低音跟著和弦走。",
      en: "The kick voice of the TR-808 drum machine. Its long tail lets the bass follow the chords.",
    },
    look: { zh: "完整鼓機機身，下方是四色步進鍵。", en: "The complete drum machine, with four colors of step keys below." },
  },
  {
    id: 2, zh: "小鼓", en: "Snare",
    use: {
      zh: "清脆的「啪」，帶著響弦的沙沙聲。試著放在第 2、4 拍。",
      en: "A crisp \"crack\" with the buzz of the snare wires. Try it on beats 2 and 4.",
    },
    look: { zh: "分解圖：鼓皮與底下的響弦。", en: "Exploded view: the head and the snare wires underneath." },
  },
  {
    id: 21, zh: "拍手聲", en: "Clap",
    use: {
      zh: "幾下拍手緊接在一起。試著和小鼓疊在一起。",
      en: "Several claps stacked close together. Try layering it with the snare.",
    },
    look: { zh: "圖中是觸發拍手聲的 Pad，不是樂器構造。", en: "The picture shows the pad that triggers the clap, not an acoustic instrument." },
  },
  {
    id: 5, zh: "閉鈸", en: "Closed Hi-hat",
    use: {
      zh: "踩緊腳踏鈸，聲音短促。連敲八分音符，幫雙手對齊拍點。",
      en: "The pedal is held down, so the sound is short. Play eighth notes to line up both hands.",
    },
    look: { zh: "兩片鈸貼合，中間沒有間距。", en: "The two cymbals are pressed together with no gap." },
  },
  {
    id: 22, zh: "開鈸", en: "Open Hi-hat",
    use: {
      zh: "鬆開踏板，讓鈸聲延長。試著在第 4 拍後半拍加入，帶到下一小節。",
      en: "The pedal opens and the cymbal rings longer. Try it on the last \"&\" to lead into the next bar.",
    },
    look: { zh: "鈸片拉開間距，聲音較長。", en: "The cymbals are apart, so the sound rings longer." },
  },
  {
    id: 6, zh: "節奏鈸", en: "Ride",
    use: {
      zh: "金屬敲擊聲清楚，尾音綿長。用它代替腳踏鈸，維持穩定律動。",
      en: "A clear metallic ping with a long wash. Use it instead of the hi-hat to keep a steady pulse.",
    },
    look: { zh: "厚鈸與中央鈸帽。", en: "A heavier cymbal with a raised bell." },
  },
  {
    id: 23, zh: "碎音鈸", en: "Crash",
    use: {
      zh: "明亮的「鏘」向外散開。放在新段落的第一拍，強調轉折。",
      en: "A bright \"crash\" that spreads outward. Put it on the first beat of a new section.",
    },
    look: { zh: "薄鈸與外緣。", en: "A thin cymbal with a wide edge." },
  },
  {
    id: 24, zh: "通鼓", en: "Tom",
    use: {
      zh: "圓潤、有音高的鼓聲。用連打填滿段落之間的空拍。",
      en: "A round drum with pitch. Use a short run to fill the space between sections.",
    },
    look: { zh: "圓筒鼓身與調音螺絲。", en: "A cylindrical shell with tension rods." },
  },
  {
    id: 25, zh: "鼓邊重擊", en: "Rimshot",
    use: {
      zh: "鼓棒同時打到鼓面和鼓框，聲音更銳利。用來突出某一拍。",
      en: "The stick hits the head and rim together for a sharper accent. Use it to highlight one beat.",
    },
    look: { zh: "鼓框上的紅點是擊點。", en: "The red dot on the rim marks the strike point." },
  },
  {
    id: 26, zh: "沙鈴", en: "Shaker",
    use: {
      zh: "輕柔的沙沙聲。填在主拍之間，讓節奏更有流動感。",
      en: "A light, sandy rustle. Fill between the main beats to keep the motion flowing.",
    },
    look: { zh: "筒身內的沙粒。", en: "The beads inside the tube." },
  },
];

export const soundAtlasCopy = {
  zh: {
    title: "音色圖鑑",
    intro: "點圖放大看結構，點名稱試聽合成音。建議戴耳機比較大鼓與 808 的尾音。",
    synthetic: "試聽是本站即時合成的示意音，不是 MPC 的實際音色。",
    guideTitle: "使用指南",
    guide: [
      "列表分成鼓件、鈸與電子／打擊音色；每一項都保留中英文名稱，對照鼓譜上的寫法。",
      "試聽不會改變跟打、速度、音色設定或課程進度；切換、返回或關閉都會停止上一段聲音。",
      "大鼓與 808 低音比較尾音長度；閉鈸與開鈸看鈸片間距，也聽聲音長短。",
      "拍手聲的圖示是觸發用的 Pad；鼓邊重擊的紅點標出鼓框擊點。",
    ],
    enlarge: "放大",
    listen: "試聽",
    stopListen: "停止試聽",
    close: "關閉圖鑑",
    back: "返回圖鑑",
    lookHint: "看圖重點",
  },
  en: {
    title: "Sound atlas",
    intro: "Tap a picture to enlarge it, and tap a name to hear a synthesized preview. Headphones help when comparing the tails of the kick and 808.",
    synthetic: "Previews are synthesized in this site for illustration; they are not the actual MPC sounds.",
    guideTitle: "How to use this atlas",
    guide: [
      "The list groups drums, cymbals and electronic or percussion voices. Every entry keeps both the Chinese and English names used in the notation.",
      "Listening does not change your practice, tempo, sound settings or lesson progress. Switching, going back or closing stops the previous sound.",
      "Compare the kick and 808 by tail length. For closed and open hi-hats, look at the gap between the cymbals and listen for the length.",
      "The clap picture shows a trigger pad; the red dot on the rimshot marks where the stick lands.",
    ],
    enlarge: "Enlarge",
    listen: "Listen to",
    stopListen: "Stop preview",
    close: "Close atlas",
    back: "Back to atlas",
    lookHint: "What to look for",
  },
};
