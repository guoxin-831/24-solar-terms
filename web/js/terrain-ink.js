/* ============================================
   terrain-ink.js — 地形墨色
   程序化高程（非测绘 DEM）+ 按高程的墨色明暗 + 节气当令色
   只依赖经纬度与省级边界，纯前端计算
   ============================================ */
(function () {
  'use strict';

  const RANGES = [
    { pts: [[76, 35], [81, 31], [86, 28.8], [91, 28], [96, 28.8]], w: .65, h: 2200 },
    { pts: [[76, 36], [83, 36], [89, 36], [95, 35.5], [100, 34.8]], w: .85, h: 1800 },
    { pts: [[75, 42], [81, 43], [86, 43.4], [92, 42.8]], w: .8, h: 2600 },
    { pts: [[83, 48], [88, 48], [91, 46.5]], w: .65, h: 2100 },
    { pts: [[94, 39], [99, 38.5], [103, 36.7]], w: .65, h: 1600 },
    { pts: [[98, 33], [99, 30], [99.5, 27], [100, 25]], w: 1.2, h: 1600 },
    { pts: [[103, 33.7], [108, 33.8], [112, 33.4]], w: .45, h: 1500 },
    { pts: [[112.5, 39.8], [113.5, 37.5], [113.5, 35.5]], w: .48, h: 1000 },
    { pts: [[121, 50], [121, 47], [119, 44], [117, 41]], w: .65, h: 950 },
    { pts: [[128, 43], [127, 41], [124, 40]], w: .65, h: 1150 },
    { pts: [[118, 29], [117, 27], [116, 25]], w: .6, h: 1100 },
    { pts: [[109, 25], [112, 25], [115, 25]], w: .55, h: 900 },
    { pts: [[121, 25], [121, 23], [120.7, 22]], w: .35, h: 1900 }
  ];

  /* 主要盆地与平原：压低地形，避免噪声盖过地貌骨架 */
  const BASINS = [
    [83, 40, 7, 3.5, .74], [86, 45.5, 5, 2.5, .64], [105, 30.5, 3.5, 2.8, .82],
    [117, 35.5, 4, 5, .80], [122, 46, 4.5, 5, .85], [116, 30.5, 5, 1.5, .78]
  ];

  /* 四季墨色：墨影、雪色、雪线系数与当令色渗入比例 */
  const SEASON_INK = {
    spring: { ink: '#4b5a55', snow: '#f0f3ea', snowLine: .98, tint: .30 },
    summer: { ink: '#3f5a52', snow: '#f2f6f2', snowLine: 1.14, tint: .26 },
    autumn: { ink: '#52564c', snow: '#f1f1e8', snowLine: 1.0, tint: .30 },
    winter: { ink: '#46525c', snow: '#f4f6f4', snowLine: .86, tint: .32 }
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(a, b, v) { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function hash(x, y) { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }
  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), u = x - ix, v = y - iy;
    const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
    return (hash(ix, iy) * (1 - su) + hash(ix + 1, iy) * su) * (1 - sv) +
      (hash(ix, iy + 1) * (1 - su) + hash(ix + 1, iy + 1) * su) * sv;
  }
  function ellipse(x, y, cx, cy, rx, ry) {
    return Math.exp(-2 * (Math.pow((x - cx) / rx, 2) + Math.pow((y - cy) / ry, 2)));
  }
  function distance(x, y, pts) {
    let best = 1e4;
    for (let i = 1; i < pts.length; i += 1) {
      const a = pts[i - 1], b = pts[i];
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1);
      best = Math.min(best, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy));
    }
    return best;
  }

  /** 艺术化高程（米）：西高东低三级阶梯 + 山脉隆起 + 盆地压低 */
  function sample(lon, lat) {
    const edge = 112 + (lat - 35) * .25;
    const second = 1 - smooth(edge - 3, edge + 3, lon);
    const plateau = (1 - smooth(99, 105, lon)) * smooth(26, 30, lat) *
      (1 - smooth(35, 39, lat)) * smooth(74, 80, lon);
    const rough = noise(lon * 1.1, lat * 1.3) * .60 + noise(lon * 2.8, lat * 3.2) * .28 +
      noise(lon * 5.4, lat * 6.1) * .12;
    let h = 120 + 1250 * second + 3300 * plateau;
    h += 500 * ellipse(lon, lat, 106, 37, 5, 4) + 900 * ellipse(lon, lat, 103, 25, 6, 4);
    h += (rough - .35) * (70 + 240 * second + 330 * plateau);
    RANGES.forEach(r => {
      const d = distance(lon, lat, r.pts);
      if (d < r.w * 3) h += r.h * Math.exp(-d * d / (r.w * r.w)) * (.40 + rough * 1.05);
    });
    BASINS.forEach(([cx, cy, rx, ry, cut]) => { h *= 1 - cut * ellipse(lon, lat, cx, cy, rx, ry); });
    return clamp(h, 55, 6900);
  }

  /** 坡向明暗：西北来光，朝西、朝北的坡面偏亮，背光面偏暗（-1 ~ 1） */
  function aspect(lon, lat) {
    const e = sample(lon + .45, lat), w = sample(lon - .45, lat);
    const n = sample(lon, lat + .45), s = sample(lon, lat - .45);
    return clamp(((e - w) * .55 - (n - s) * .75) / 900, -1, 1);
  }

  /* ---------- 颜色工具 ---------- */

  function hexToRgb(hex) {
    let h = String(hex || '#cccccc').replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    const to = v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
    return '#' + to(r) + to(g) + to(b);
  }
  function mix(a, b, t) {
    const x = hexToRgb(a), y = hexToRgb(b), k = clamp(t, 0, 1);
    return rgbToHex(x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k);
  }

  /* ---------- 省级高程统计 ---------- */

  function shortName(name) {
    return String(name).replace(/(壮族自治区|回族自治区|维吾尔自治区|自治区|特别行政区|省|市)$/, '');
  }
  function ringContains(lon, lat, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
      const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
      if (((yi > lat) !== (yj > lat)) && (lon < (xj - xi) * (lat - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function inPolygons(lon, lat, polys) {
    for (let p = 0; p < polys.length; p += 1) {
      const poly = polys[p];
      if (!poly || !poly[0] || !ringContains(lon, lat, poly[0])) continue;
      let hole = false;
      for (let h = 1; h < poly.length; h += 1) {
        if (ringContains(lon, lat, poly[h])) { hole = true; break; }
      }
      if (!hole) return true;
    }
    return false;
  }

  /** 采样各省高程均值、起伏与坡向明暗，供地图着色与抬升使用 */
  function provinceStats(geo) {
    const out = new Map();
    ((geo && geo.features) || []).forEach(feature => {
      const full = feature.properties && feature.properties.name;
      const geom = feature.geometry;
      if (!full || !geom) return;
      const polys = geom.type === 'Polygon' ? [geom.coordinates] : (geom.coordinates || []);
      if (!polys.length) return;
      let w = 180, s = 90, e = -180, n = -90;
      polys.forEach(poly => (poly || []).forEach(ring => (ring || []).forEach(([lon, lat]) => {
        if (lon < w) w = lon;
        if (lon > e) e = lon;
        if (lat < s) s = lat;
        if (lat > n) n = lat;
      })));
      const N = 11;
      let sum = 0, max = -1, min = 1e9, shadeSum = 0, count = 0;
      for (let i = 0; i < N; i += 1) {
        for (let j = 0; j < N; j += 1) {
          const lon = w + (e - w) * (i + .5) / N;
          const lat = s + (n - s) * (j + .5) / N;
          if (!inPolygons(lon, lat, polys)) continue;
          const h = sample(lon, lat);
          sum += h; max = Math.max(max, h); min = Math.min(min, h);
          shadeSum += aspect(lon, lat); count += 1;
        }
      }
      if (!count) {
        const lon = (w + e) / 2, lat = (s + n) / 2;
        const h = sample(lon, lat);
        sum = h; max = h; min = h; shadeSum = aspect(lon, lat); count = 1;
      }
      out.set(shortName(full), {
        mean: sum / count,
        max, min,
        relief: max - min,
        shade: shadeSum / count,
        lon: (w + e) / 2,
        lat: (s + n) / 2
      });
    });
    return out;
  }

  /** 高程 → 地图世界高度：平原低平，高原隆起，整体克制 */
  function heightOf(elev) {
    const t = clamp(elev / 6200, 0, 1);
    return +(0.72 + Math.pow(t, 0.76) * 3.15).toFixed(2);
  }

  /**
   * 高程墨色：季节带色先渗入节气当令色，再按高程走墨色明暗——
   * 低地浅淡、丘陵见墨、高原沉入青灰、雪线以上转冷白。
   */
  function inkColor(baseHex, elev, relief, shade, theme) {
    const t = theme || SEASON_INK.spring;
    const base = mix(baseHex, t.color || baseHex, t.tint == null ? .3 : t.tint);
    const ink = t.ink || '#4b5a55';
    const snow = t.snow || '#f1f3ec';
    const snowH = 4200 * (t.snowLine || 1);
    const stops = [
      [-100, mix(base, '#fffdf4', .30)],
      [250, mix(base, '#fffdf4', .12)],
      [900, base],
      [1800, mix(base, ink, .24)],
      [3000, mix(base, ink, .46)],
      [snowH, mix(base, snow, .60)],
      [5600, mix(snow, base, .12)]
    ];
    let col = stops[stops.length - 1][1];
    if (elev <= stops[0][0]) col = stops[0][1];
    else {
      for (let i = 1; i < stops.length; i += 1) {
        if (elev <= stops[i][0]) {
          const [h0, c0] = stops[i - 1], [h1, c1] = stops[i];
          col = mix(c0, c1, (elev - h0) / Math.max(1, h1 - h0));
          break;
        }
      }
    }
    const rugged = clamp((relief || 0) / 2600, 0, 1);
    if (rugged > 0) col = mix(col, ink, rugged * .08);
    if (shade > 0) col = mix(col, '#fffdf4', shade * .10);
    else if (shade < 0) col = mix(col, ink, -shade * .14);
    return col;
  }

  window.TerrainInk = {
    sample,
    aspect,
    provinceStats,
    heightOf,
    inkColor,
    mix,
    seasonTheme(seasonKey) {
      const base = SEASON_INK[seasonKey] || SEASON_INK.spring;
      return { ink: base.ink, snow: base.snow, snowLine: base.snowLine, tint: base.tint };
    }
  };
})();
