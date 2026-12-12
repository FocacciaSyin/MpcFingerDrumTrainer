// 由 obj/layout-prototype/exploded.js 移植：共用金屬材質，零件沿裝配軸分開。
// 縮圖與放大圖共用同一份向量，放大時補上鈸片刻紋與細節。
export function soundAtlasArt(id, large = false) {
  const prefix = `p${id}${large ? "L" : "S"}`;
  const paint = (name) => `url(#${prefix}${name})`;
  const gradient = (name, colors) => `<linearGradient id="${prefix}${name}">${
    colors.split(" ").map((color, index, all) => `<stop offset="${index / (all.length - 1)}" stop-color="#${color}"/>`).join("")
  }</linearGradient>`;
  const steel = paint("steel");
  const shell = paint("shell");
  const gold = paint("gold");
  const skin = paint("skin");
  const ink = "#26292b";
  const oval = (y, w, h, color, x = 0) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${color}"/>`;
  const box = (x, y, w, h, color, r = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" rx="${r}"/>`;
  const path = (d, color = "none", stroke = ink, width = 1) => `<path d="${d}" fill="${color}" stroke="${stroke}" stroke-width="${width}"/>`;
  const group = (transform, content) => `<g transform="${transform}">${content}</g>`;
  const axis = (d) => `<path d="${d}" stroke="#657375" stroke-dasharray="5 4" fill="none" stroke-width="1.4"/>`;
  const band = (y, w, r, h, color) => path(`M${-w} ${y}a${w} ${r} 0 0 0 ${w * 2} 0v${h}a${w} ${r} 0 0 1 ${-w * 2} 0Z`, color);

  function head(y, w, r, open = false) {
    let shape = oval(y, w, r, steel) + oval(y, w - 8, r - 3, open ? "#e8e7df" : skin) + band(y, w, r, 9, steel);
    if (!open) {
      for (let index = 0; index < 10; index++) {
        const angle = index * Math.PI / 5;
        const x = (w - 2) * Math.sin(angle);
        const value = y + r * Math.cos(angle);
        shape += box(x - 4, value - 4, 8, 5, steel) + oval(value - 4, 4, 2, steel, x);
      }
    }
    return shape;
  }

  function drum(w, h, r, color) {
    let shape = band(-h / 2, w, r, h, color) + oval(-h / 2, w, r, steel) + oval(-h / 2, w - 6, r - 3, "#32393c");
    for (const angle of [-80, -51, -19, 19, 51, 80]) {
      const x = w * Math.sin(angle * Math.PI / 180);
      const y = r * Math.cos(angle * Math.PI / 180) - h / 2;
      shape += box(x - 2, y, 4, h, steel) + box(x - 5, y + 5, 10, h - 10, steel, 3)
        + box(x - 6, y + 6, 12, 4, steel) + box(x - 6, y + h - 10, 12, 4, steel);
    }
    return shape + box(-21, r - 9, 42, 18, ink) + path(`M-13 ${r + 4}l5-8m5 8 5-8m5 8 5-8`, "none", "#e8e7df", 3);
  }

  function cymbal(y) {
    let shape = oval(y, 102, 22, gold);
    for (let radius = 34; radius < 100; radius += large ? 5 : 18) {
      shape += `<ellipse cy="${y}" rx="${radius}" ry="${radius * 0.21}" fill="none" stroke="#644017" opacity=".38"/>`;
    }
    return shape + path(`M-35 ${y}q15-23 35-23t35 23q-35 13-70 0Z`, gold, "#71471d") + oval(y - 23, 6, 2, ink);
  }

  let art = "";
  if ([2, 24, 25].includes(id)) {
    const tom = id === 24;
    const w = tom ? 80 : 110;
    const r = tom ? 18 : 26;
    art = axis(`M-${w} -61V61M${w} -61V61`) + head(54, w, r, true)
      + drum(w - 4, tom ? 74 : 40, r, tom ? paint("wood") : shell) + head(-61, w, r);
    if (id === 25) art += group("translate(-10 -57) rotate(-16)", box(-110, -5, 122, 10, paint("wood"), 5)) + oval(-31, 7, 7, "#c53423", -100);
  } else if (id === 1) {
    art = axis("M-110 0H110") + oval(0, 25, 78, steel, -77) + oval(0, 21, 72, skin, -77)
      + group("rotate(-90)", drum(74, 88, 20, shell)) + oval(0, 31, 80, steel, 78) + oval(0, 26, 74, skin, 78) + oval(30, 6, 14, ink, 86);
    art += path("M-24 55l-18 36M25 55l20 36", "none", ink, 5);
  } else if ([5, 22, 6, 23].includes(id)) {
    const pair = id === 5 || id === 22;
    art = box(-3, -86, 6, 178, steel) + box(-7, 57, 14, 33, steel) + oval(-77, 14, 5, steel) + box(-9, -66, 18, 8, ink);
    if (pair) {
      const gap = id === 5 ? 4 : 31;
      art += group(`translate(0 ${gap}) scale(1 -1)`, cymbal(0)) + cymbal(-gap);
    } else {
      art += group(`rotate(${id === 6 ? -12 : 21})`, cymbal(0));
    }
    art += oval(52, 17, 5, steel);
    if (id === 23) art += group("translate(55 25) rotate(-47)", box(0, -5, 88, 10, paint("wood"), 5));
  } else if (id === 808) {
    // 808 以完整鼓機呈現，保留經典四色步進鍵。
    art = box(-114, -61, 228, 140, ink, 6) + box(-114, -70, 228, 139, "#434749", 5);
    art += box(-108, -66, 216, 131, "#292d2e", 3) + box(-102, -35, 204, 3, "#ef8136");
    art += '<text x="-100" y="-42" fill="#ff974a" stroke="none" font-family="Arial,sans-serif" font-weight="900" font-size="24">TR-808</text>';
    for (let index = 0; index < 12; index++) {
      const x = -94 + index * 17;
      art += box(x - 7, -27, 14, 46, index % 2 ? "#373c3e" : "#414548");
      for (const y of [-17, 2]) {
        art += oval(y + 2, 6, 6, "#151819", x) + oval(y, 6, 6, shell, x) + path(`M${x} ${y}l${index % 3 * 3 - 3} -5`, "#f7f1de", 1.6);
      }
    }
    for (let index = 0; index < 4; index++) art += oval(-50, 9, 9, steel, 22 + index * 22) + oval(-50, 6, 6, ink, 22 + index * 22);
    for (let index = 0; index < 16; index++) {
      const x = -101 + index * 12.7;
      art += oval(26, 1.8, 1.8, index % 4 ? "#6f3d2e" : "#ff672a", x + 5);
      art += box(x, 34, 11, 24, "#141718", 2) + box(x, 31, 11, 23, ["#e64c31", "#ed8c34", "#f6cb52", "#eee9cf"][index >> 2], 2);
    }
  } else if (id === 26) {
    art = axis("M0 -99V99") + band(-8, 39, 12, 75, steel) + oval(-8, 39, 12, ink) + band(19, 39, 12, 22, shell)
      + band(-89, 39, 12, 16, steel) + oval(-89, 39, 12, steel);
    for (let index = 0; index < 18; index++) art += oval(-55 + index * 2.6, 4, 4, gold, Math.sin(index * 4) * 24);
    art = group("rotate(32)", art);
  } else {
    // 拍手聲以取樣器的按鍵、觸點和波形表示。
    art = axis("M-94 -39V66M94 -39V66");
    for (const [y, color] of [[62, "#325f53"], [15, steel], [-42, shell]]) {
      art += group(`translate(0 ${y}) skewX(-28)`, box(-81, -19, 162, 55, ink, 6) + box(-81, -25, 162, 51, color, 6));
      if (y === 15) for (const x of [-42, 0, 42]) art += oval(y, 13, 8, gold, x);
    }
    for (let index = 0; index < 40; index++) {
      const height = 2 + Math.abs(Math.sin(index * 2)) * 18 * Math.exp(-0.23 * (index % 13));
      art += path(`M${index * 3 - 58} ${-42 - height}v${2 * height}`, "none", "#94edd7", 2);
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -108 240 216" aria-hidden="true" shape-rendering="geometricPrecision"><defs>
  ${gradient("steel", "353b40 bbc2c5 ffffff 565b60 fdfdfd 737b81 363b40 ffffff 686f73")}
  ${gradient("shell", "252c30 949b9e 41474b 596166 171b1d 353c40 787f82")}
  ${gradient("skin", "b7baba fffffb e6e6e1 c6c8c7")}
  ${gradient("gold", "805019 d0a552 fde4a1 b47b2b ffe5a0 986125")}
  ${gradient("wood", "64331c c97f45 eeb578 7b3819")}
  <radialGradient id="${prefix}shade"><stop stop-opacity=".32"/><stop offset="1" stop-opacity="0"/></radialGradient></defs>
  <ellipse cy="89" rx="116" ry="18" fill="${paint("shade")}"/><g stroke="${ink}" stroke-width="${large ? 1 : 1.7}">${art}</g></svg>`;
}
