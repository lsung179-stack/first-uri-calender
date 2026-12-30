// ⚠️ 자동 생성 파일 — 고치지 말 것. 원본: uri-calendar-app supabase/functions/ext-account + _shared/ext_server·ext_engine (명세 11).
// 만들기: esbuild ext-account/index.ts --bundle --format=esm --platform=neutral --external:jsr:*  (원본 커밋 cce64e2)
// 배포된 Edge Function 'ext-account' 는 이 파일을 커밋 주소로 고정해 불러온다(비밀값 없음 — 시크릿은 Supabase 에만).
// supabase/functions/_shared/ext_engine/dart_compat.ts
function isDartWhitespace(c) {
  return c >= 9 && c <= 13 || c === 32 || c === 133 || c === 160 || c === 5760 || c >= 8192 && c <= 8202 || c === 8232 || c === 8233 || c === 8239 || c === 8287 || c === 12288 || c === 65279;
}
function dartTrim(s2) {
  let a = 0;
  let b = s2.length;
  while (a < b && isDartWhitespace(s2.charCodeAt(a))) a++;
  while (b > a && isDartWhitespace(s2.charCodeAt(b - 1))) b--;
  return a === 0 && b === s2.length ? s2 : s2.substring(a, b);
}
function dartUpper(s2) {
  let out = "";
  for (const ch of s2) {
    const u = ch.toUpperCase();
    out += [...u].length === 1 ? u : ch;
  }
  return out;
}
var INT64_MIN = -(2n ** 63n);
var INT64_MAX = 2n ** 63n - 1n;
function dartIntTryParse(s2, radix) {
  const t = dartTrim(s2);
  let m;
  let big;
  if (radix === 16) {
    m = /^([+-]?)([0-9a-fA-F]+)$/.exec(t);
    if (!m) return null;
    big = BigInt("0x" + m[2]);
  } else {
    m = /^([+-]?)(0[xX][0-9a-fA-F]+|[0-9]+)$/.exec(t);
    if (!m) return null;
    const body = m[2];
    big = /^0[xX]/.test(body) ? BigInt("0x" + body.substring(2)) : BigInt(body);
  }
  if (m[1] === "-") big = -big;
  if (big < INT64_MIN || big > INT64_MAX) return null;
  return Number(big);
}
function cmpStr(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}
function utf16Cut(s2, max) {
  if (s2.length <= max) return s2;
  let end = max;
  if (end > 0) {
    const c = s2.charCodeAt(end - 1);
    if (c >= 55296 && c <= 56319) end--;
  }
  return s2.substring(0, end);
}
var INSERTION_SORT_THRESHOLD = 32;
function dartSort(a, compare) {
  doSort(a, 0, a.length - 1, compare);
  return a;
}
function doSort(a, left, right, compare) {
  if (right - left <= INSERTION_SORT_THRESHOLD) {
    insertionSort(a, left, right, compare);
  } else {
    dualPivotQuicksort(a, left, right, compare);
  }
}
function insertionSort(a, left, right, compare) {
  for (let i = left + 1; i <= right; i++) {
    const el = a[i];
    let j = i;
    while (j > left && compare(a[j - 1], el) > 0) {
      a[j] = a[j - 1];
      j--;
    }
    a[j] = el;
  }
}
function dualPivotQuicksort(a, left, right, compare) {
  const sixth = Math.trunc((right - left + 1) / 6);
  const index1 = left + sixth;
  const index5 = right - sixth;
  const index3 = Math.trunc((left + right) / 2);
  const index2 = index3 - sixth;
  const index4 = index3 + sixth;
  let el1 = a[index1];
  let el2 = a[index2];
  let el3 = a[index3];
  let el4 = a[index4];
  let el5 = a[index5];
  let t;
  if (compare(el1, el2) > 0) {
    t = el1;
    el1 = el2;
    el2 = t;
  }
  if (compare(el4, el5) > 0) {
    t = el4;
    el4 = el5;
    el5 = t;
  }
  if (compare(el1, el3) > 0) {
    t = el1;
    el1 = el3;
    el3 = t;
  }
  if (compare(el2, el3) > 0) {
    t = el2;
    el2 = el3;
    el3 = t;
  }
  if (compare(el1, el4) > 0) {
    t = el1;
    el1 = el4;
    el4 = t;
  }
  if (compare(el3, el4) > 0) {
    t = el3;
    el3 = el4;
    el4 = t;
  }
  if (compare(el2, el5) > 0) {
    t = el2;
    el2 = el5;
    el5 = t;
  }
  if (compare(el2, el3) > 0) {
    t = el2;
    el2 = el3;
    el3 = t;
  }
  if (compare(el4, el5) > 0) {
    t = el4;
    el4 = el5;
    el5 = t;
  }
  const pivot1 = el2;
  const pivot2 = el4;
  a[index1] = el1;
  a[index3] = el3;
  a[index5] = el5;
  a[index2] = a[left];
  a[index4] = a[right];
  let less = left + 1;
  let great = right - 1;
  const pivotsAreEqual = compare(pivot1, pivot2) === 0;
  if (pivotsAreEqual) {
    const pivot = pivot1;
    for (let k = less; k <= great; k++) {
      const ak = a[k];
      let comp = compare(ak, pivot);
      if (comp === 0) continue;
      if (comp < 0) {
        if (k !== less) {
          a[k] = a[less];
          a[less] = ak;
        }
        less++;
      } else {
        while (true) {
          comp = compare(a[great], pivot);
          if (comp > 0) {
            great--;
            continue;
          } else if (comp < 0) {
            a[k] = a[less];
            a[less++] = a[great];
            a[great--] = ak;
            break;
          } else {
            a[k] = a[great];
            a[great--] = ak;
            break;
          }
        }
      }
    }
  } else {
    for (let k = less; k <= great; k++) {
      const ak = a[k];
      const compPivot1 = compare(ak, pivot1);
      if (compPivot1 < 0) {
        if (k !== less) {
          a[k] = a[less];
          a[less] = ak;
        }
        less++;
      } else {
        const compPivot2 = compare(ak, pivot2);
        if (compPivot2 > 0) {
          while (true) {
            let comp = compare(a[great], pivot2);
            if (comp > 0) {
              great--;
              if (great < k) break;
              continue;
            } else {
              comp = compare(a[great], pivot1);
              if (comp < 0) {
                a[k] = a[less];
                a[less++] = a[great];
                a[great--] = ak;
              } else {
                a[k] = a[great];
                a[great--] = ak;
              }
              break;
            }
          }
        }
      }
    }
  }
  a[left] = a[less - 1];
  a[less - 1] = pivot1;
  a[right] = a[great + 1];
  a[great + 1] = pivot2;
  doSort(a, left, less - 2, compare);
  doSort(a, great + 2, right, compare);
  if (pivotsAreEqual) return;
  if (less < index1 && great > index5) {
    while (compare(a[less], pivot1) === 0) less++;
    while (compare(a[great], pivot2) === 0) great--;
    for (let k = less; k <= great; k++) {
      const ak = a[k];
      const compPivot1 = compare(ak, pivot1);
      if (compPivot1 === 0) {
        if (k !== less) {
          a[k] = a[less];
          a[less] = ak;
        }
        less++;
      } else {
        const compPivot2 = compare(ak, pivot2);
        if (compPivot2 === 0) {
          while (true) {
            let comp = compare(a[great], pivot2);
            if (comp === 0) {
              great--;
              if (great < k) break;
              continue;
            } else {
              comp = compare(a[great], pivot1);
              if (comp < 0) {
                a[k] = a[less];
                a[less++] = a[great];
                a[great--] = ak;
              } else {
                a[k] = a[great];
                a[great--] = ak;
              }
              break;
            }
          }
        }
      }
    }
    doSort(a, less, great, compare);
  } else {
    doSort(a, less, great, compare);
  }
}
function dartJsonEncode(v) {
  if (v === null || v === void 0) return "null";
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") {
    if (!Number.isSafeInteger(v)) throw new Error(`dartJsonEncode: non-integer number ${v}`);
    return Object.is(v, -0) ? "0" : String(v);
  }
  if (typeof v === "string") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(dartJsonEncode).join(",") + "]";
  if (typeof v === "object") {
    const parts = [];
    for (const [k, x] of Object.entries(v)) {
      parts.push(JSON.stringify(k) + ":" + dartJsonEncode(x));
    }
    return "{" + parts.join(",") + "}";
  }
  throw new Error(`dartJsonEncode: unsupported ${typeof v}`);
}
function utf8Bytes(s2) {
  return new TextEncoder().encode(s2);
}
function sha1Hex(bytes) {
  const ml = bytes.length;
  const withPad = ml + 9 + 63 >> 6 << 6;
  const buf = new Uint8Array(withPad);
  buf.set(bytes);
  buf[ml] = 128;
  const bitLen = ml * 8;
  const dv = new DataView(buf.buffer);
  dv.setUint32(withPad - 8, Math.floor(bitLen / 4294967296), false);
  dv.setUint32(withPad - 4, bitLen >>> 0, false);
  let h0 = 1732584193, h1 = 4023233417, h2 = 2562383102, h3 = 271733878, h4 = 3285377520;
  const w = new Uint32Array(80);
  for (let off = 0; off < withPad; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
    for (let i = 16; i < 80; i++) {
      const x = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16];
      w[i] = x << 1 | x >>> 31;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4;
    for (let i = 0; i < 80; i++) {
      let f, k;
      if (i < 20) {
        f = b & c | ~b & d;
        k = 1518500249;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 1859775393;
      } else if (i < 60) {
        f = b & c | b & d | c & d;
        k = 2400959708;
      } else {
        f = b ^ c ^ d;
        k = 3395469782;
      }
      const temp = (a << 5 | a >>> 27) + f + e + k + w[i] >>> 0;
      e = d;
      d = c;
      c = b << 30 | b >>> 2;
      b = a;
      a = temp;
    }
    h0 = h0 + a >>> 0;
    h1 = h1 + b >>> 0;
    h2 = h2 + c >>> 0;
    h3 = h3 + d >>> 0;
    h4 = h4 + e >>> 0;
  }
  return [h0, h1, h2, h3, h4].map((h) => h.toString(16).padStart(8, "0")).join("");
}
function dartStr(v) {
  return v === null || v === void 0 ? "null" : String(v);
}

// supabase/functions/_shared/ext_engine/date_key.ts
var DAY_MS = 864e5;
function pad2(n) {
  return n < 10 ? "0" + n : "" + n;
}
function wallMs(y, m, d, hh = 0, mi = 0, ss = 0, ms = 0) {
  const dt = /* @__PURE__ */ new Date(0);
  dt.setUTCFullYear(y, m - 1, d);
  dt.setUTCHours(hh, mi, ss, ms);
  return dt.getTime();
}
function partsOf(t) {
  const dt = new Date(t);
  return {
    y: dt.getUTCFullYear(),
    m: dt.getUTCMonth() + 1,
    d: dt.getUTCDate(),
    hh: dt.getUTCHours(),
    mi: dt.getUTCMinutes(),
    ss: dt.getUTCSeconds(),
    ms: dt.getUTCMilliseconds()
  };
}
function dayOf(t) {
  const p = partsOf(t);
  return wallMs(p.y, p.m, p.d);
}
function dateKey(y, m0, d) {
  return keyOf(wallMs(y, m0 + 1, d));
}
function parseDateKey(k) {
  const p = k.split("-");
  const n = (s2) => {
    if (s2 === void 0 || !/^\s*[+-]?\d+\s*$/.test(s2)) throw new Error(`FormatException: ${k}`);
    return parseInt(s2, 10);
  };
  return wallMs(n(p[0]), n(p[1]), n(p[2]));
}
function keyOf(t) {
  const p = partsOf(t);
  return `${p.y}-${pad2(p.m)}-${pad2(p.d)}`;
}
function shiftDateKey(k, diff) {
  return keyOf(parseDateKey(k) + diff * DAY_MS);
}
function dowOf(t) {
  return new Date(t).getUTCDay();
}
function dowOfKey(k) {
  return dowOf(parseDateKey(k));
}
function daysInMonth(y, m0) {
  return partsOf(wallMs(y, m0 + 2, 0)).d;
}
function firstDow(y, m0) {
  return dowOf(wallMs(y, m0 + 1, 1));
}
function dayDiff(a, b) {
  return Math.trunc((parseDateKey(b) - parseDateKey(a)) / DAY_MS);
}
var WALL_RE = /^(-?\d{1,6})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/;
function parseWall(s2) {
  const m = WALL_RE.exec(s2);
  if (!m) throw new Error(`bad wall time: ${s2}`);
  const ms = m[7] ? parseInt(m[7].padEnd(3, "0"), 10) : 0;
  return wallMs(+m[1], +m[2], +m[3], m[4] ? +m[4] : 0, m[5] ? +m[5] : 0, m[6] ? +m[6] : 0, ms);
}
function formatWall(t) {
  const p = partsOf(t);
  const y = p.y < 0 ? "-" + String(-p.y).padStart(4, "0") : String(p.y).padStart(4, "0");
  const base = `${y}-${pad2(p.m)}-${pad2(p.d)}T${pad2(p.hh)}:${pad2(p.mi)}:${pad2(p.ss)}`;
  return p.ms ? `${base}.${String(p.ms).padStart(3, "0")}` : base;
}
var utcIdentity = (t) => t;

// supabase/functions/_shared/ext_engine/event_colors.ts
var eventColors = [
  { key: "c-vintage", hex: "#ea4d4d", name: "\uB808\uB4DC" },
  { key: "c-bronze", hex: "#ee9447", name: "\uC624\uB80C\uC9C0" },
  { key: "c-sage", hex: "#f5d028", name: "\uC610\uB85C\uC6B0" },
  { key: "c-stone", hex: "#4ea454", name: "\uD3EC\uB808\uC2A4\uD2B8" },
  { key: "c-honey", hex: "#3d85d4", name: "\uBE14\uB8E8" },
  { key: "c-sky", hex: "#9462c0", name: "\uD37C\uD50C" },
  { key: "c-rose", hex: "#f5b596", name: "\uD53C\uCE58" },
  { key: "c-moss", hex: "#f5c2d0", name: "\uBE14\uB7EC\uC2DC" },
  { key: "c-lavender", hex: "#d5c5e8", name: "\uB77C\uC77C\uB77D" },
  { key: "c-pink", hex: "#b5dcc4", name: "\uBBFC\uD2B8" },
  { key: "c-aqua", hex: "#b5cce8", name: "\uC2A4\uCE74\uC774" },
  { key: "c-peach", hex: "#ffe87a", name: "\uBC84\uD130" }
];

// supabase/functions/_shared/ext_engine/repeat_rules.ts
function repeatPayload(p = {}) {
  return {
    repeatType: p.repeatType ?? "none",
    repeatWeekdays: p.repeatWeekdays ?? null,
    repeatMonthlyMode: p.repeatMonthlyMode ?? null,
    repeatNthWeek: p.repeatNthWeek ?? null,
    repeatLunarMonth: p.repeatLunarMonth ?? null,
    repeatLunarDay: p.repeatLunarDay ?? null,
    recurringYearly: p.recurringYearly ?? false,
    repeatUntil: p.repeatUntil ?? null,
    repeatInterval: p.repeatInterval ?? null,
    repeatCount: p.repeatCount ?? null,
    startDate: p.startDate ?? null
  };
}
function repeatFields(p) {
  return {
    recurring_yearly: p.recurringYearly,
    repeat_type: p.repeatType,
    repeat_weekdays: p.repeatWeekdays == null ? null : [...p.repeatWeekdays],
    repeat_monthly_mode: p.repeatMonthlyMode,
    repeat_nth_week: p.repeatNthWeek,
    repeat_until: p.repeatUntil,
    repeat_interval: p.repeatInterval,
    repeat_count: p.repeatCount,
    repeat_lunar_month: p.repeatLunarMonth,
    repeat_lunar_day: p.repeatLunarDay
  };
}
function daysBetween(s2, e) {
  if (cmpStr(s2, e) > 0) return [s2];
  const out = [];
  let cur = parseDateKey(s2);
  const end = parseDateKey(e);
  while (!(cur > end)) {
    out.push(keyOf(cur));
    cur += DAY_MS;
  }
  return out;
}
function rangeRepeatFields(d, firstD, o) {
  if (d !== firstD) {
    return {
      recurring_yearly: false,
      repeat_type: "none",
      repeat_weekdays: null,
      repeat_monthly_mode: null,
      repeat_nth_week: null,
      repeat_until: null,
      repeat_interval: null,
      repeat_count: null,
      repeat_lunar_month: null,
      repeat_lunar_day: null
    };
  }
  const nz2 = (v) => v == null || v === 0 ? null : v;
  return {
    recurring_yearly: o.recurringYearly,
    repeat_type: o.repeatType,
    repeat_weekdays: o.repeatWeekdays == null ? null : [...o.repeatWeekdays],
    repeat_monthly_mode: o.repeatMonthlyMode ?? null,
    repeat_nth_week: o.repeatNthWeek ?? null,
    repeat_until: o.repeatUntil ?? null,
    repeat_interval: nz2(o.repeatInterval),
    repeat_count: nz2(o.repeatCount),
    repeat_lunar_month: nz2(o.repeatLunarMonth),
    repeat_lunar_day: nz2(o.repeatLunarDay)
  };
}

// supabase/functions/_shared/ext_engine/calendar_engine.ts
function toInt(v) {
  if (v == null) return null;
  if (typeof v === "number") return Math.trunc(v);
  const n = parseInt(String(v), 10);
  return Number.isNaN(n) ? null : n;
}
function toStr(v) {
  return v == null ? null : String(v);
}
function engineRowFromJson(j) {
  const wd = j["repeat_weekdays"];
  const ex = j["repeat_except"];
  return {
    id: toStr(j["id"]),
    date: toStr(j["date"]) ?? "",
    title: toStr(j["title"]),
    rangeGroupId: toStr(j["range_group_id"]),
    repeatType: toStr(j["repeat_type"]),
    recurringYearly: j["recurring_yearly"] === true,
    repeatWeekdays: Array.isArray(wd) ? wd.map((e) => typeof e === "number" ? Math.trunc(e) : toInt(e) ?? 0) : null,
    repeatMonthlyMode: toStr(j["repeat_monthly_mode"]),
    repeatNthWeek: toInt(j["repeat_nth_week"]),
    repeatInterval: toInt(j["repeat_interval"]),
    repeatCount: toInt(j["repeat_count"]),
    repeatUntil: toStr(j["repeat_until"]),
    repeatLunarMonth: toInt(j["repeat_lunar_month"]),
    repeatLunarDay: toInt(j["repeat_lunar_day"]),
    repeatExcept: Array.isArray(ex) ? ex.map((e) => String(e)) : null,
    rangeSpanDays: 1
  };
}
function effectiveRepeatType(r) {
  return r.repeatType != null && r.repeatType !== "" ? r.repeatType : r.recurringYearly ? "yearly" : "none";
}
var jsTruthyInt = (v) => v != null && v !== 0;
var nz = (s2) => s2 == null || s2 === "" ? null : s2;
function repeatCycleUnit(rt) {
  switch (rt) {
    case "daily":
      return "day";
    case "weekly":
      return "week";
    case "monthly":
      return "month";
    case "yearly":
    case "lunar":
      return "year";
    default:
      return null;
  }
}
function repeatCycleIndex(originStr, dateStr, unit, ws) {
  if (unit === "day") return dayDiff(originStr, dateStr);
  if (unit === "week") {
    const wkStart = (s2) => {
      const dt2 = parseDateKey(s2);
      const dow = (dowOf(dt2) - ws + 7) % 7;
      return dt2 - dow * DAY_MS;
    };
    return Math.round(Math.trunc((wkStart(dateStr) - wkStart(originStr)) / DAY_MS) / 7);
  }
  const o = partsOf(parseDateKey(originStr));
  const dt = partsOf(parseDateKey(dateStr));
  if (unit === "month") return (dt.y - o.y) * 12 + (dt.m - o.m);
  if (unit === "year") return dt.y - o.y;
  return 0;
}
function repeatIntervalCountOk(originStr, repeatType, interval, count, dateStr, ws) {
  const unit = repeatCycleUnit(repeatType);
  if (unit == null) return true;
  const iv = interval != null && interval > 1 ? interval : 1;
  const cycleIdx = repeatCycleIndex(originStr, dateStr, unit, ws);
  if (cycleIdx < 0) return false;
  if (iv > 1 && cycleIdx % iv !== 0) return false;
  if (count != null && count !== 0) {
    const cycleNum = Math.floor(cycleIdx / iv) + 1;
    if (cycleNum > count) return false;
  }
  return true;
}
function lastRowOwnerMonth(dt, ws) {
  const p = partsOf(dt);
  const col = (dowOf(dt) - ws + 7) % 7;
  const rs = wallMs(p.y, p.m, p.d - col);
  const rp = partsOf(rs);
  const re = wallMs(rp.y, rp.m, rp.d + 6);
  const ep = partsOf(re);
  for (const c of [
    { y: rp.y, m0: rp.m - 1 },
    { y: ep.y, m0: ep.m - 1 }
  ]) {
    const lastDay = wallMs(c.y, c.m0 + 1, daysInMonth(c.y, c.m0));
    if (!(lastDay < rs) && !(lastDay > re)) return c;
  }
  return null;
}
function calendarRowOfDate(y, m0, dn, ws) {
  const firstCol = (firstDow(y, m0) - ws + 7) % 7;
  return Math.floor((dn - 1 + firstCol) / 7) + 1;
}
function originMatchesDate(ev, d, ws) {
  if (cmpStr(d, ev.date) <= 0) return false;
  const rt = effectiveRepeatType(ev);
  let matched = false;
  let cycleDate = null;
  if (rt === "daily") {
    matched = true;
  } else if (rt === "yearly") {
    matched = d.substring(5) === ev.date.substring(5);
  } else if (rt === "monthly") {
    const mmode = nz(ev.repeatMonthlyMode) ?? "dom";
    if (mmode === "nth") {
      const wds = ev.repeatWeekdays;
      if (wds == null || wds.length === 0 || !jsTruthyInt(ev.repeatNthWeek)) return false;
      const dt = parseDateKey(d);
      if (ev.rangeSpanDays > 1) {
        if (dowOf(dt) !== wds[0]) return false;
      } else if (!wds.includes(dowOf(dt))) {
        return false;
      }
      const p = partsOf(dt);
      const y = p.y, m0 = p.m - 1, dn = p.d;
      if (ev.repeatNthWeek === -1) {
        const owner = lastRowOwnerMonth(dt, ws);
        matched = owner != null;
        if (owner != null && (owner.y !== y || owner.m0 !== m0)) {
          cycleDate = dateKey(owner.y, owner.m0, daysInMonth(owner.y, owner.m0));
        }
      } else {
        matched = calendarRowOfDate(y, m0, dn, ws) === ev.repeatNthWeek;
      }
    } else if (mmode === "last") {
      const p = partsOf(parseDateKey(d));
      matched = p.d === daysInMonth(p.y, p.m - 1);
    } else {
      matched = d.substring(8, 10) === ev.date.substring(8, 10);
    }
  } else if (rt === "weekly") {
    const wds = ev.repeatWeekdays;
    if (wds == null || wds.length === 0) return false;
    const dow = dowOfKey(d);
    matched = ev.rangeSpanDays > 1 ? dow === wds[0] : wds.includes(dow);
  } else if (rt === "lunar") {
    throw new Error("ext_engine: lunar repeat is not supported");
  }
  if (!matched) return false;
  return repeatIntervalCountOk(ev.date, rt, ev.repeatInterval, ev.repeatCount, cycleDate ?? d, ws);
}
function rowVisibleOn(row, date, ws) {
  if (row.rangeSpanDays > 1) throw new Error("ext_engine: range rows are not supported");
  let hit = row.date === date;
  if (!hit && row.date.length >= 10) {
    const rt = effectiveRepeatType(row);
    const repHasExtra = row.repeatInterval != null && row.repeatInterval > 1 || jsTruthyInt(row.repeatCount);
    const repOk = () => !repHasExtra || originMatchesDate(row, date, ws);
    const before = cmpStr(row.date, date) < 0;
    const cellDt = parseDateKey(date);
    const cellDow = dowOf(cellDt);
    if (rt === "yearly") {
      hit = row.date.substring(5) === date.substring(5) && row.date !== date && repOk();
    } else if (rt === "monthly") {
      const mmode = nz(row.repeatMonthlyMode) ?? "dom";
      const wds = row.repeatWeekdays;
      if (mmode === "nth" && wds != null && wds.length > 0 && jsTruthyInt(row.repeatNthWeek)) {
        const keys = wds.map((d) => `${row.repeatNthWeek}-${d}`);
        const p = partsOf(cellDt);
        const firstCol = (firstDow(p.y, p.m - 1) - ws + 7) % 7;
        const nthWk = Math.floor((p.d - 1 + firstCol) / 7) + 1;
        const isLastOcc = lastRowOwnerMonth(cellDt, ws) != null;
        const inNth = keys.includes(`${nthWk}-${cellDow}`) && before && repOk();
        const inLast = isLastOcc && keys.includes(`-1-${cellDow}`) && before && repOk();
        hit = inNth || inLast;
      } else if (mmode === "last") {
        const p = partsOf(cellDt);
        hit = p.d === daysInMonth(p.y, p.m - 1) && before && repOk();
      } else {
        hit = row.date.substring(8, 10) === date.substring(8, 10) && before && repOk();
      }
    } else if (rt === "weekly" && row.repeatWeekdays != null && row.repeatWeekdays.length > 0) {
      hit = row.repeatWeekdays.includes(cellDow) && before && repOk();
    } else if (rt === "daily") {
      hit = before && originMatchesDate(row, date, ws);
    } else if (rt === "lunar") {
      throw new Error("ext_engine: lunar repeat is not supported");
    }
  }
  if (!hit) return false;
  const ex = row.repeatExcept;
  if (ex != null && ex.includes(date)) return false;
  const until = row.repeatUntil;
  if (until != null && until !== "" && cmpStr(date, until) > 0) return false;
  return dartTrim(row.title ?? "") !== "";
}

// supabase/functions/_shared/ext_engine/rrule_map.ts
var DOW_CODES = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
var KNOWN = /* @__PURE__ */ new Set(["FREQ", "INTERVAL", "COUNT", "UNTIL", "BYDAY", "BYMONTHDAY", "BYMONTH", "BYSETPOS", "WKST"]);
var FREQS = /* @__PURE__ */ new Set(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]);
function parseDevRule(s2) {
  if (s2 == null) return null;
  let t = dartTrim(s2);
  if (dartUpper(t).startsWith("RRULE:")) t = t.substring(6);
  if (t === "") return null;
  const p = /* @__PURE__ */ new Map();
  for (const part of t.split(";")) {
    const i = part.indexOf("=");
    if (i <= 0) continue;
    p.set(dartUpper(dartTrim(part.substring(0, i))), dartTrim(part.substring(i + 1)));
  }
  const freqRaw = p.get("FREQ");
  if (freqRaw === void 0) return null;
  const freq = dartUpper(freqRaw);
  let unsupported = [...p.keys()].some((k) => !KNOWN.has(k)) || !FREQS.has(freq);
  const ints = (v) => {
    if (v === void 0 || v === "") return [];
    const out = [];
    for (const x of v.split(",")) {
      const n = dartIntTryParse(dartTrim(x));
      if (n == null) {
        unsupported = true;
      } else {
        out.push(n);
      }
    }
    return out;
  };
  const days = [];
  const bd = p.get("BYDAY");
  if (bd !== void 0 && bd !== "") {
    for (const raw of bd.split(",")) {
      const m = /^([+-]?\d{1,2})?([A-Z]{2})$/.exec(dartUpper(dartTrim(raw)));
      const dow = m == null ? void 0 : DOW_CODES[m[2]];
      if (m == null || dow === void 0) {
        unsupported = true;
        continue;
      }
      const ps = m[1];
      days.push({ dow, pos: ps === void 0 ? null : parseInt(ps.split("+").join(""), 10) });
    }
  }
  const iv = dartIntTryParse(p.get("INTERVAL") ?? "1") ?? 1;
  const countRaw = p.get("COUNT");
  const cnt = countRaw === void 0 ? null : dartIntTryParse(countRaw);
  const byMonthDay = ints(p.get("BYMONTHDAY"));
  const byMonth = ints(p.get("BYMONTH"));
  const bySetPos = ints(p.get("BYSETPOS"));
  return {
    freq,
    interval: iv < 1 ? 1 : iv,
    count: cnt != null && cnt > 0 ? cnt : null,
    untilRaw: p.get("UNTIL") ?? null,
    byDay: days,
    byMonthDay,
    byMonth,
    bySetPos,
    unsupported
  };
}
function untilToDateKey(raw, opts = {}) {
  if (raw == null) return null;
  const r = dartUpper(dartTrim(raw));
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(r);
  if (m == null) return null;
  const y = parseInt(m[1], 10), mo = parseInt(m[2], 10), d = parseInt(m[3], 10);
  if (m[4] === void 0) return keyOf(wallMs(y, mo, d));
  const hh = parseInt(m[4], 10), mi = parseInt(m[5], 10), ss = parseInt(m[6], 10);
  const local = m[7] !== void 0 ? (opts.utcToWall ?? utcIdentity)(wallMs(y, mo, d, hh, mi, ss)) : wallMs(y, mo, d, hh, mi, ss);
  let day = dayOf(local);
  const startHm = opts.startHm ?? null;
  if (startHm != null) {
    const lp = partsOf(local);
    const untilHm = `${pad2(lp.hh)}:${pad2(lp.mi)}`;
    if (cmpStr(startHm, untilHm) > 0) {
      const dp = partsOf(day);
      day = wallMs(dp.y, dp.m, dp.d - 1);
    }
  }
  return keyOf(day);
}
function sortedDows(days) {
  return dartSort([...new Set(days.map((d) => d.dow))], (a, b) => a - b);
}
function ruleToRepeat(r, origin) {
  if (r.unsupported || r.bySetPos.length > 0) return null;
  const iv = r.interval > 1 ? r.interval : null;
  const originDow = dowOf(origin);
  const op = partsOf(origin);
  switch (r.freq) {
    case "DAILY":
      if (r.byMonthDay.length > 0 || r.byMonth.length > 0) return null;
      if (r.byDay.length === 0) return repeatPayload({ repeatType: "daily", repeatInterval: iv });
      if (iv != null || r.byDay.some((d) => d.pos != null)) return null;
      return repeatPayload({ repeatType: "weekly", repeatWeekdays: sortedDows(r.byDay) });
    case "WEEKLY": {
      if (r.byMonthDay.length > 0 || r.byMonth.length > 0) return null;
      if (r.byDay.some((d) => d.pos != null)) return null;
      const wd = r.byDay.length === 0 ? [originDow] : sortedDows(r.byDay);
      return repeatPayload({ repeatType: "weekly", repeatWeekdays: wd, repeatInterval: iv });
    }
    case "MONTHLY": {
      if (r.byMonth.length > 0) return null;
      if (r.byDay.length === 0) {
        if (r.byMonthDay.length === 0 || r.byMonthDay.length === 1 && r.byMonthDay[0] === op.d) {
          return repeatPayload({ repeatType: "monthly", repeatMonthlyMode: "dom", repeatInterval: iv });
        }
        if (r.byMonthDay.length === 1 && r.byMonthDay[0] === -1) {
          return repeatPayload({ repeatType: "monthly", repeatMonthlyMode: "last", repeatInterval: iv });
        }
        return null;
      }
      if (r.byMonthDay.length > 0) return null;
      const pos = r.byDay[0].pos;
      if (pos == null || !(pos === -1 || pos >= 1 && pos <= 5)) return null;
      if (r.byDay.some((d) => d.pos !== pos)) return null;
      return repeatPayload({
        repeatType: "monthly",
        repeatMonthlyMode: "nth",
        repeatNthWeek: pos,
        repeatWeekdays: sortedDows(r.byDay),
        repeatInterval: iv
      });
    }
    case "YEARLY":
      if (r.byDay.length > 0) return null;
      if (r.byMonth.length > 0 && !(r.byMonth.length === 1 && r.byMonth[0] === op.m)) return null;
      if (r.byMonthDay.length > 0 && !(r.byMonthDay.length === 1 && r.byMonthDay[0] === op.d)) return null;
      return repeatPayload({ repeatType: "yearly", recurringYearly: true, repeatInterval: iv });
  }
  return null;
}
function countMapsDirectly(p, origin) {
  const op = partsOf(origin);
  switch (p.repeatType) {
    case "daily":
      return true;
    case "weekly":
      return (p.repeatWeekdays?.length ?? 0) === 1 && p.repeatWeekdays[0] === dowOf(origin);
    case "monthly":
      if (p.repeatMonthlyMode === "last") return true;
      return p.repeatMonthlyMode === "dom" && op.d <= 28;
    case "yearly":
      return !(op.m === 2 && op.d === 29);
  }
  return false;
}
function simRow(date, p, o = {}) {
  return engineRowFromJson({
    id: "sim",
    date,
    title: "x",
    ...repeatFields(p),
    repeat_until: o.until ?? null,
    repeat_count: o.count ?? null,
    repeat_except: o.except ?? null
  });
}
function engineDates(row, from, to, ws) {
  const out = [];
  let d = cmpStr(from, row.date) < 0 ? row.date : from;
  let guard = 0;
  while (cmpStr(d, to) <= 0 && guard++ < 4e3) {
    if (rowVisibleOn(row, d, ws)) out.push(d);
    d = shiftDateKey(d, 1);
  }
  return out;
}
function nthOccurrenceDate(origin, p, count, ws) {
  const row = simRow(origin, p);
  let n = 1;
  if (count <= 1) return origin;
  let d = origin;
  for (let i = 0; i < 366 * 30; i++) {
    d = shiftDateKey(d, 1);
    if (originMatchesDate(row, d, ws)) {
      n++;
      if (n === count) return d;
    }
  }
  return null;
}

// supabase/functions/_shared/ext_engine/ext_plan.ts
var extOpenEnd = "9999-12-31";
var extMaxRangeDays = 180;
function mapKey(extEventId, occ) {
  return `${extEventId}${occ}`;
}
function hashRows(rows) {
  const canon = rows.map((r) => {
    const keys = dartSort(Object.keys(r), cmpStr);
    const o = {};
    for (const k of keys) o[k] = r[k];
    return o;
  });
  return sha1Hex(utf8Bytes(dartJsonEncode(canon))).substring(0, 16);
}
var PlannedItem = class {
  extEventId;
  occ;
  /** 내용 행. 순서 = 날짜순 */
  rows;
  /** 이 항목이 차지하는 날짜 범위 */
  first;
  last;
  /** 우리 반복으로 옮긴 시리즈(행 1개 + 반복 필드) */
  isSeries;
  _fp = null;
  constructor(o) {
    this.extEventId = o.extEventId;
    this.occ = o.occ;
    this.rows = o.rows;
    this.first = o.first;
    this.last = o.last;
    this.isSeries = o.isSeries ?? false;
  }
  get isRange() {
    return this.rows.length > 1;
  }
  get key() {
    return mapKey(this.extEventId, this.occ);
  }
  /** 'sha1앞16|first|last' — 내용이 같으면 같다(Dart 와 바이트까지 같음) */
  get fingerprint() {
    if (this._fp == null) this._fp = `${hashRows(this.rows)}|${this.first}|${this.last}`;
    return this._fp;
  }
};
function fingerprintRange(fp) {
  if (fp == null) return null;
  const p = fp.split("|");
  if (p.length !== 3) return null;
  return { first: p[1], last: p[2] };
}
var occMultiDay = (s2) => s2.start !== s2.last;
function hm(t) {
  const p = partsOf(t);
  return `${pad2(p.hh)}:${pad2(p.mi)}`;
}
function minusDay(t) {
  const p = partsOf(t);
  return wallMs(p.y, p.m, p.d - 1);
}
function spanOf(e) {
  const st = parseWall(e.start);
  const en = parseWall(e.end);
  if (e.allDay) {
    const s3 = dayOf(st);
    const endEx = dayOf(en);
    const last = endEx > s3 ? minusDay(endEx) : s3;
    return { start: keyOf(s3), last: keyOf(last < s3 ? s3 : last), time: null, endTime: null };
  }
  const s2 = dayOf(st);
  const time = hm(st);
  if (!(en > st)) return { start: keyOf(s2), last: keyOf(s2), time, endTime: null };
  const ep = partsOf(en);
  const atMidnight = ep.hh === 0 && ep.mi === 0 && ep.ss === 0;
  let endDay = dayOf(en);
  let endTime;
  if (atMidnight) {
    endDay = minusDay(endDay);
    endTime = "23:59";
  } else {
    endTime = hm(en);
  }
  if (endDay < s2) endDay = s2;
  const single = !(endDay > s2);
  return { start: keyOf(s2), last: keyOf(endDay), time, endTime: single && endTime === time ? null : endTime };
}
function occKeyOf(e) {
  const s2 = spanOf(e);
  return s2.time == null ? s2.start : `${s2.start}T${s2.time}`;
}
function extTitle(raw) {
  const t = dartTrim(raw.replace(/\s+/g, " "));
  return utf16Cut(t === "" ? "(\uC81C\uBAA9 \uC5C6\uC74C)" : t, 40);
}
function extMemo(location, description) {
  const parts = [];
  const loc = location == null ? "" : dartTrim(location);
  if (loc !== "") parts.push(`\u{1F4CD} ${loc}`);
  let d = description ?? "";
  if (d !== "") {
    d = dartTrim(
      d.replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>/gi, "\n").replace(/<[^>]+>/g, "").split("&nbsp;").join(" ").split("&amp;").join("&").split("&lt;").join("<").split("&gt;").join(">").replace(/\n{3,}/g, "\n\n")
    );
    if (d !== "") parts.push(d);
  }
  if (parts.length === 0) return null;
  return utf16Cut(parts.join("\n"), 500);
}
function rgb(hex) {
  if (hex == null) return null;
  let h = dartTrim(hex);
  if (h.startsWith("#")) h = h.substring(1);
  if (h.length === 8) h = h.substring(2);
  if (h.length !== 6) return null;
  const t = dartTrim(h);
  const m = /^([+-]?)([0-9a-fA-F]+)$/.exec(t);
  if (!m) return null;
  let n = parseInt(m[2], 16);
  if (m[1] === "-") n = -n;
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
function nearestColorKey(hex) {
  const c = rgb(hex);
  if (c == null) return "c-vintage";
  let best = eventColors[0].key;
  let bestD = Infinity;
  for (const ec of eventColors) {
    const e = rgb(ec.hex);
    const rm = (c[0] + e[0]) / 2;
    const dr = c[0] - e[0], dg = c[1] - e[1], db = c[2] - e[2];
    const d = (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
    if (d < bestD) {
      bestD = d;
      best = ec.key;
    }
  }
  return best;
}
var noRepeatFields = () => repeatFields(repeatPayload());
function content(o) {
  return {
    date: o.date,
    title: o.title,
    time: o.time,
    end_time: o.endTime,
    color: o.color,
    bar_style: "solid",
    multi_group_id: null,
    shared_id: null,
    is_multi: false,
    ...o.repeat,
    repeat_except: o.except == null || o.except.length === 0 ? null : o.except,
    memo: o.memo,
    photo_url: null,
    photo_urls: []
  };
}
function itemForOccurrence(e, occ, ctx) {
  const sp = spanOf(e);
  const title = extTitle(e.title);
  const memo = extMemo(e.location, e.description);
  const color = nearestColorKey(e.colorHex ?? ctx.calendarColorHex);
  if (!occMultiDay(sp)) {
    return new PlannedItem({
      extEventId: e.eventId,
      occ,
      first: sp.start,
      last: sp.last,
      rows: [content({ date: sp.start, title, time: sp.time, endTime: sp.endTime, color, memo, repeat: noRepeatFields() })]
    });
  }
  let s2 = sp.start, l = sp.last;
  if (daysBetween(s2, l).length > extMaxRangeDays) {
    if (cmpStr(s2, ctx.windowFrom) < 0) s2 = ctx.windowFrom;
    if (cmpStr(l, ctx.windowTo) > 0) l = ctx.windowTo;
    if (cmpStr(s2, l) > 0) s2 = l;
    if (daysBetween(s2, l).length > extMaxRangeDays) l = shiftDateKey(s2, extMaxRangeDays - 1);
  }
  const dates = daysBetween(s2, l);
  return new PlannedItem({
    extEventId: e.eventId,
    occ,
    first: sp.start,
    last: sp.last,
    rows: dates.map(
      (d) => content({
        date: d,
        title,
        time: sp.time,
        endTime: sp.endTime,
        color,
        memo,
        repeat: rangeRepeatFields(d, dates[0], { repeatType: "none", recurringYearly: false })
      })
    )
  });
}
function sig(e) {
  const sp = spanOf(e);
  return dartJsonEncode([
    extTitle(e.title),
    e.allDay === true,
    sp.time,
    sp.endTime,
    extMemo(e.location, e.description),
    e.colorHex ?? null
  ]);
}
function planSeries(eventId, occs, master, ctx) {
  const live = dartSort(
    occs.filter((o) => !o.canceled),
    (a, b) => {
      const x = parseWall(a.start), y = parseWall(b.start);
      return x < y ? -1 : x > y ? 1 : 0;
    }
  );
  if (live.length === 0) return [];
  const expand = () => dedupe(live.map((o) => itemForOccurrence(o, occKeyOf(o), ctx)));
  const m = master ?? null;
  const rule = parseDevRule(m?.rrule ?? live[0].rrule);
  if (rule == null || m == null) return expand();
  if (live.some((o) => occMultiDay(spanOf(o))) || occMultiDay(spanOf(m))) return expand();
  const counts = /* @__PURE__ */ new Map();
  for (const o of live) {
    const k = sig(o);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  let regular = sig(live[0]);
  for (const [k, v] of counts) {
    if (v > counts.get(regular)) regular = k;
  }
  const reg = live.find((o) => sig(o) === regular);
  const regSpan = spanOf(reg);
  const originD = dayOf(parseWall(m.start));
  const origin = keyOf(originD);
  if (cmpStr(origin, spanOf(live[0]).start) > 0) return expand();
  const cand = ruleToRepeat(rule, originD);
  if (cand == null) return expand();
  let until = untilToDateKey(rule.untilRaw, { startHm: regSpan.time, utcToWall: ctx.utcToWall });
  if (rule.untilRaw != null && until == null) return expand();
  let count = null;
  if (rule.count != null) {
    if (countMapsDirectly(cand, originD)) {
      count = rule.count;
    } else {
      until = nthOccurrenceDate(origin, cand, rule.count, 0);
      if (until == null) return expand();
    }
  }
  if (until != null && cmpStr(until, origin) < 0) return expand();
  const p = repeatPayload({
    repeatType: cand.repeatType,
    repeatWeekdays: cand.repeatWeekdays,
    repeatMonthlyMode: cand.repeatMonthlyMode,
    repeatNthWeek: cand.repeatNthWeek,
    recurringYearly: cand.recurringYearly,
    repeatInterval: cand.repeatInterval,
    repeatUntil: until,
    repeatCount: count
  });
  const sim = simRow(origin, p, { until, count });
  const e0 = engineDates(sim, ctx.windowFrom, ctx.windowTo, 0);
  const e1 = engineDates(sim, ctx.windowFrom, ctx.windowTo, 1);
  if (e0.length !== e1.length || !e0.every((d) => e1.includes(d))) return expand();
  const engine = new Set(e0);
  if (engine.size === 0) return expand();
  const regularDates = /* @__PURE__ */ new Set();
  const irregular = [];
  for (const o of live) {
    const d = spanOf(o).start;
    if (sig(o) === regular && engine.has(d) && !regularDates.has(d)) {
      regularDates.add(d);
    } else {
      irregular.push(o);
    }
  }
  const except = dartSort(
    [...engine].filter((d) => !regularDates.has(d)),
    cmpStr
  );
  if (irregular.length + except.length > Math.floor(engine.size / 2) + 1) return expand();
  let last = until ?? extOpenEnd;
  if (count != null) last = nthOccurrenceDate(origin, p, count, 0) ?? extOpenEnd;
  const series = new PlannedItem({
    extEventId: eventId,
    occ: "",
    first: origin,
    last,
    isSeries: true,
    rows: [
      content({
        date: origin,
        title: extTitle(reg.title),
        time: regSpan.time,
        endTime: regSpan.endTime,
        color: nearestColorKey(reg.colorHex ?? ctx.calendarColorHex),
        memo: extMemo(reg.location, reg.description),
        repeat: repeatFields(p),
        except
      })
    ]
  });
  return dedupe([series, ...irregular.map((o) => itemForOccurrence(o, occKeyOf(o), ctx))]);
}
function dedupe(items) {
  const seen = /* @__PURE__ */ new Set();
  const out = [];
  for (const i of items) {
    if (seen.has(i.key)) continue;
    seen.add(i.key);
    out.push(i);
  }
  return out;
}
function planCalendar(events, masters, ctx) {
  const out = [];
  const series = /* @__PURE__ */ new Map();
  const recurringIds = /* @__PURE__ */ new Set();
  for (const e of events) {
    if (!e.canceled && e.isRecurring) recurringIds.add(e.eventId);
  }
  for (const e of events) {
    if (e.canceled) continue;
    if (e.isRecurring || recurringIds.has(e.eventId)) {
      let l = series.get(e.eventId);
      if (l === void 0) series.set(e.eventId, l = []);
      l.push(e);
    } else {
      out.push(itemForOccurrence(e, "", ctx));
    }
  }
  for (const [id, occs] of series) {
    out.push(...planSeries(id, occs, masters.get(id) ?? null, ctx));
  }
  return dedupe(out);
}

// supabase/functions/_shared/ext_engine/ext_diff.ts
function extMapRowFromJson(j) {
  const ids = j["event_ids"];
  const occ = j["ext_occ"];
  const fp = j["fingerprint"];
  return {
    extEventId: dartStr(j["ext_event_id"]),
    occ: occ == null ? "" : String(occ),
    eventIds: Array.isArray(ids) ? ids.map((x) => dartStr(x)) : [],
    fingerprint: fp == null ? null : String(fp)
  };
}
var extMapRowKey = (m) => mapKey(m.extEventId, m.occ);
var diffWork = (d) => d.creates.length + d.updates.length + d.deletes.length;
function inWindow(m, from, to) {
  const r = fingerprintRange(m.fingerprint);
  if (r == null) return true;
  return cmpStr(r.first, to) <= 0 && cmpStr(r.last, from) >= 0;
}
function diffPlan(a) {
  const { planned, existing, mode, windowFrom, windowTo } = a;
  const old = /* @__PURE__ */ new Map();
  for (const m of existing) old.set(extMapRowKey(m), m);
  const plannedKeys = new Set(planned.map((p) => p.key));
  const creates = [];
  const updates = [];
  let unchanged = 0;
  for (const p of planned) {
    const o = old.get(p.key);
    if (o === void 0) {
      creates.push(p);
    } else if (o.fingerprint == null || o.fingerprint === "") {
      updates.push([p, o]);
    } else if (mode === "sync" && o.fingerprint !== p.fingerprint) {
      updates.push([p, o]);
    } else {
      unchanged++;
    }
  }
  const deletes = [];
  if (mode === "sync") {
    const seriesNow = /* @__PURE__ */ new Set();
    const occNow = /* @__PURE__ */ new Set();
    for (const p of planned) (p.occ === "" ? seriesNow : occNow).add(p.extEventId);
    const seriesBefore = /* @__PURE__ */ new Set();
    for (const m of existing) if (m.occ === "") seriesBefore.add(m.extEventId);
    for (const m of existing) {
      if (plannedKeys.has(extMapRowKey(m))) continue;
      const reshaped = m.occ !== "" && seriesNow.has(m.extEventId) && !seriesBefore.has(m.extEventId) || m.occ === "" && occNow.has(m.extEventId) && !seriesNow.has(m.extEventId);
      if (reshaped || inWindow(m, windowFrom, windowTo)) deletes.push(m);
    }
  }
  return { creates, updates, deletes, unchanged };
}

// supabase/functions/_shared/ext_engine/ext_db.ts
var s = (v) => v == null ? null : String(v);
var sd = (v, d) => v == null ? d : String(v);
function extLinkFromJson(j) {
  return {
    id: String(j["id"] ?? "null"),
    userId: s(j["user_id"]),
    roomId: String(j["room_id"] ?? "null"),
    deviceId: sd(j["device_id"], ""),
    platform: sd(j["platform"], ""),
    calendarId: sd(j["calendar_id"], ""),
    calendarName: sd(j["calendar_name"], ""),
    accountName: s(j["account_name"]),
    sourceKind: s(j["source_kind"]),
    mode: sd(j["mode"], "import"),
    enabled: j["enabled"] !== false,
    windowFrom: s(j["window_from"]),
    windowTo: s(j["window_to"]),
    lastSyncedAt: s(j["last_synced_at"]),
    lastError: s(j["last_error"])
  };
}
var extLinkIsSync = (l) => l.mode === "sync";
function* chunks(list, size = 200) {
  for (let i = 0; i < list.length; i += size) yield list.slice(i, i + size);
}

// supabase/functions/_shared/ext_engine/ext_sync.ts
function extWindow(nowWall) {
  const p = partsOf(nowWall);
  return { from: keyOf(wallMs(p.y, p.m - 3, p.d)), to: keyOf(wallMs(p.y, p.m + 12, p.d)) };
}
var extEmptyNote = "\uD734\uB300\uD3F0 \uC77C\uC815\uC744 \uC77D\uC9C0 \uBABB\uD574 \uC9C0\uC6B0\uC9C0 \uC54A\uC558\uC5B4\uC694";
function take(list, n) {
  if (n < 0) {
    const e = new RangeError(`Invalid value: Not greater than or equal to 0: ${n}`);
    e.name = "RangeError (end)";
    throw e;
  }
  return list.slice(0, n);
}
var ExtSyncEngine = class {
  db;
  source;
  userId;
  newId;
  now;
  utcToWall;
  maxItemsPerRun;
  maxSeries;
  constructor(o) {
    this.db = o.db;
    this.source = o.source;
    this.userId = o.userId;
    this.newId = o.newId ?? (() => crypto.randomUUID());
    this.now = o.now ?? (() => /* @__PURE__ */ new Date());
    this.utcToWall = o.utcToWall ?? utcIdentity;
    this.maxItemsPerRun = o.maxItemsPerRun ?? 400;
    this.maxSeries = o.maxSeries ?? 300;
  }
  stamp() {
    return this.now().toISOString();
  }
  /** [adopt] = 불러오기 → 자동 연동으로 바꿀 때: 전에 불러온 행에도 ext_link_id 를 달아 읽기 전용으로 묶는다 */
  async run(link, opts = {}) {
    const adopt = opts.adopt ?? false;
    const w = extWindow(this.utcToWall(this.now().getTime()));
    try {
      const events = await this.source.events(link.calendarId, w.from, shiftDateKey(w.to, 1));
      const seriesIdSet = /* @__PURE__ */ new Set();
      for (const e of events) if (e.isRecurring && !e.canceled) seriesIdSet.add(e.eventId);
      const seriesIds = take([...seriesIdSet], this.maxSeries);
      const masters = /* @__PURE__ */ new Map();
      for (const id of seriesIds) {
        try {
          masters.set(id, await this.source.master(id) ?? null);
        } catch (_) {
          masters.set(id, null);
        }
      }
      const ctx = {
        windowFrom: w.from,
        windowTo: w.to,
        calendarColorHex: opts.calendarColorHex ?? null,
        utcToWall: this.utcToWall
      };
      const planned = planCalendar(events, masters, ctx);
      const existing = (await this.db.mapRows(link.id)).map(extMapRowFromJson);
      if (adopt && extLinkIsSync(link)) {
        const ids = existing.flatMap((m) => m.eventIds);
        if (ids.length > 0) await this.db.setEventsLink(ids, link.id);
      }
      const diff = diffPlan({ planned, existing, mode: link.mode, windowFrom: w.from, windowTo: w.to });
      const suspectEmpty = extLinkIsSync(link) && events.length === 0 && diff.deletes.length > 0;
      let budget = this.maxItemsPerRun;
      const deletes = suspectEmpty ? [] : take(diff.deletes, budget);
      budget -= deletes.length;
      const updates = take(diff.updates, budget < 0 ? 0 : budget);
      budget -= updates.length;
      const creates = take(diff.creates, budget < 0 ? 0 : budget);
      const more = deletes.length + updates.length + creates.length < diffWork(diff) - (suspectEmpty ? diff.deletes.length : 0);
      await this.deleteItems(link, deletes);
      await this.writeItems(
        link,
        [...creates.map((c) => [c, null]), ...updates.map((u) => [u[0], u[1]])],
        w.from
      );
      await this.db.updateLink(link.id, {
        last_synced_at: this.stamp(),
        last_error: suspectEmpty ? extEmptyNote : null,
        window_from: w.from,
        window_to: w.to
      });
      return {
        created: creates.length,
        updated: updates.length,
        deleted: deletes.length,
        unchanged: diff.unchanged,
        more,
        error: suspectEmpty ? extEmptyNote : null
      };
    } catch (e) {
      const msg = extErrorText(e);
      try {
        await this.db.updateLink(link.id, { last_error: msg });
      } catch (_) {
      }
      return { created: 0, updated: 0, deleted: 0, unchanged: 0, more: false, error: msg };
    }
  }
  async deleteItems(link, dels) {
    if (dels.length === 0) return;
    const ids = dels.flatMap((d) => d.eventIds);
    if (ids.length > 0) await this.db.deleteEvents(ids);
    const groups = /* @__PURE__ */ new Map();
    for (const d of dels) {
      let g = groups.get(d.extEventId);
      if (g === void 0) groups.set(d.extEventId, g = []);
      g.push(d);
    }
    for (const [key, g] of groups) {
      await this.db.deleteMap(link.id, key, g.map((d) => d.occ));
    }
  }
  async writeItems(link, items, windowFrom) {
    if (items.length === 0) return;
    const oldSeriesIds = [];
    for (const [p, o] of items) {
      if (p.isSeries && o != null && o.eventIds.length > 0) oldSeriesIds.push(o.eventIds[0]);
    }
    const oldExcept = /* @__PURE__ */ new Map();
    if (oldSeriesIds.length > 0) {
      for (const r of await this.db.eventsByIds(oldSeriesIds, "id,repeat_except")) {
        const ex = r["repeat_except"];
        if (Array.isArray(ex)) oldExcept.set(dartStr(r["id"]), ex.map((x) => dartStr(x)));
      }
    }
    const stamp = this.stamp();
    const pending = [];
    const finals = [];
    const rows = [];
    const surplus = [];
    const isSync = extLinkIsSync(link);
    for (const [p, o] of items) {
      const old = o?.eventIds ?? [];
      const ids = [];
      for (let i = 0; i < p.rows.length; i++) ids.push(i < old.length ? old[i] : this.newId());
      if (old.length > ids.length) surplus.push(...old.slice(ids.length));
      const rg = p.isRange ? `rg_${this.newId()}` : null;
      for (let i = 0; i < p.rows.length; i++) {
        const r = {
          id: ids[i],
          room_id: link.roomId,
          user_id: this.userId,
          ...p.rows[i],
          range_group_id: rg,
          ext_link_id: isSync ? link.id : null
        };
        if (p.isSeries && old.length > 0) {
          const keep = (oldExcept.get(old[0]) ?? []).filter((d) => cmpStr(d, windowFrom) < 0);
          if (keep.length > 0) {
            const cur = r["repeat_except"];
            const curList = Array.isArray(cur) ? cur.map((e) => dartStr(e)) : [];
            r["repeat_except"] = dartSort([.../* @__PURE__ */ new Set([...keep, ...curList])], cmpStr);
          }
        }
        rows.push(r);
      }
      const base = {
        link_id: link.id,
        ext_event_id: p.extEventId,
        ext_occ: p.occ,
        event_ids: ids,
        updated_at: stamp
      };
      pending.push({ ...base, event_ids: [...ids, ...old.slice(ids.length)], fingerprint: "" });
      finals.push({ ...base, fingerprint: p.fingerprint });
    }
    await this.db.upsertMap(pending);
    await this.db.upsertEvents(rows);
    if (surplus.length > 0) await this.db.deleteEvents(surplus);
    await this.db.upsertMap(finals);
  }
};
function errorString(e) {
  if (typeof e === "string") return e;
  if (e instanceof Error) return String(e);
  if (e != null && typeof e === "object" && typeof e.message === "string") {
    return e.message;
  }
  return String(e);
}
function extErrorText(e) {
  const s2 = errorString(e);
  if (s2.includes("ermission") || s2.includes("\uAD8C\uD55C")) return "\uD734\uB300\uD3F0 \uCE98\uB9B0\uB354 \uC811\uADFC \uAD8C\uD55C\uC774 \uAEBC\uC838 \uC788\uC5B4\uC694";
  if (s2.includes("SocketException") || s2.includes("Failed host lookup") || s2.includes("ClientException")) {
    return "\uC778\uD130\uB137 \uC5F0\uACB0\uC744 \uD655\uC778\uD574 \uC8FC\uC138\uC694";
  }
  return s2.length > 80 ? `${s2.substring(0, 80)}\u2026` : s2;
}

// supabase/functions/_shared/ext_server/google.ts
var API = "https://www.googleapis.com/calendar/v3";
var GoogleAuthRevoked = class extends Error {
  constructor(msg = "invalid_grant") {
    super(msg);
    this.name = "GoogleAuthRevoked";
  }
};
var GoogleApiError = class extends Error {
  constructor(status, reason) {
    super(`google ${status} ${reason}`);
    this.status = status;
    this.reason = reason;
    this.name = "GoogleApiError";
  }
};
async function refreshAccess(cfg, refreshToken, f = fetch) {
  const r = await f("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      grant_type: "refresh_token"
    })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (j.error === "invalid_grant" || j.error === "unauthorized_client") throw new GoogleAuthRevoked(String(j.error));
    throw new GoogleApiError(r.status, String(j.error ?? "refresh"));
  }
  return String(j.access_token);
}
async function getJson(url, access, f) {
  const r = await f(url, { headers: { Authorization: `Bearer ${access}` } });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) throw new GoogleAuthRevoked("unauthorized");
  if (!r.ok) {
    const reason = j?.error?.errors?.[0]?.reason ?? j?.error?.status ?? "api";
    throw new GoogleApiError(r.status, String(reason));
  }
  return j;
}
async function listEvents(access, calendarId, timeMin, timeMax, f = fetch) {
  const out = [];
  let pageToken;
  do {
    const q = new URLSearchParams({
      singleEvents: "true",
      showDeleted: "false",
      timeMin,
      timeMax,
      maxResults: "2500"
    });
    if (pageToken) q.set("pageToken", pageToken);
    const j = await getJson(`${API}/calendars/${encodeURIComponent(calendarId)}/events?${q}`, access, f);
    out.push(...j.items ?? []);
    pageToken = j.nextPageToken;
  } while (pageToken);
  return out;
}
async function getEvent(access, calendarId, eventId, f = fetch) {
  try {
    return await getJson(
      `${API}/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
      access,
      f
    );
  } catch (e) {
    if (e instanceof GoogleApiError && (e.status === 404 || e.status === 410)) return null;
    throw e;
  }
}
async function changedSince(access, calendarId, sinceIso, f = fetch) {
  const q = new URLSearchParams({ updatedMin: sinceIso, showDeleted: "true", maxResults: "1" });
  const j = await getJson(`${API}/calendars/${encodeURIComponent(calendarId)}/events?${q}`, access, f);
  return (j.items ?? []).length > 0;
}

// supabase/functions/_shared/ext_server/gcal_source.ts
var fmtCache = /* @__PURE__ */ new Map();
function fmt(tz) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
    fmtCache.set(tz, f);
  }
  return f;
}
function safeZone(tz, fallback = "Asia/Seoul") {
  if (!tz) return fallback;
  try {
    fmt(tz);
    return tz;
  } catch {
    return fallback;
  }
}
function zoneOffsetMs(tz, utcMs) {
  const p = {};
  for (const part of fmt(tz).formatToParts(new Date(utcMs))) {
    if (part.type !== "literal") p[part.type] = parseInt(part.value, 10);
  }
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(utcMs / 1e3) * 1e3;
}
function zoneUtcToWall(tz) {
  return (t) => t + zoneOffsetMs(tz, t);
}
function wallToUtc(tz, wallMs2) {
  const guess = wallMs2 - zoneOffsetMs(tz, wallMs2);
  return wallMs2 - zoneOffsetMs(tz, guess);
}
function dayStartIso(tz, dateKey2) {
  const [y, m, d] = dateKey2.split("-").map(Number);
  return new Date(wallToUtc(tz, Date.UTC(y, m - 1, d))).toISOString();
}
var GOOGLE_EVENT_COLORS = {
  "1": "#7986CB",
  "2": "#33B679",
  "3": "#8E24AA",
  "4": "#E67C73",
  "5": "#F6BF26",
  "6": "#F4511E",
  "7": "#039BE5",
  "8": "#616161",
  "9": "#3F51B5",
  "10": "#0B8043",
  "11": "#D50000"
};
function wallOf(t, tz) {
  if (!t) return null;
  if (t.date) return { wall: t.date, allDay: true };
  if (t.dateTime) {
    const ms = Date.parse(t.dateTime);
    if (Number.isNaN(ms)) return null;
    return { wall: formatWall(zoneUtcToWall(tz)(ms)), allDay: false };
  }
  return null;
}
function rruleOf(recurrence) {
  const line = (recurrence ?? []).find((l) => /^RRULE:/i.test(l));
  return line ? line.replace(/^RRULE:/i, "") : null;
}
function toDevEvent(e, calendarId, tz) {
  const s2 = wallOf(e.start, tz);
  const en = wallOf(e.end, tz);
  if (!s2 || !en) return null;
  const isMaster = (e.recurrence?.length ?? 0) > 0;
  return {
    eventId: e.recurringEventId ?? e.id,
    calendarId,
    title: e.summary ?? "",
    description: e.description ?? null,
    location: e.location ?? null,
    start: s2.wall,
    end: en.wall,
    allDay: s2.allDay,
    isRecurring: e.recurringEventId != null || isMaster,
    rrule: isMaster ? rruleOf(e.recurrence) : null,
    colorHex: e.colorId ? GOOGLE_EVENT_COLORS[e.colorId] ?? null : null,
    canceled: e.status === "cancelled"
  };
}
var GoogleCalendarSource = class {
  constructor(access, calendarId, tz, f = fetch) {
    this.access = access;
    this.calendarId = calendarId;
    this.tz = tz;
    this.f = f;
  }
  async events(calendarId, fromDate, toDateExclusive) {
    const items = await listEvents(
      this.access,
      calendarId,
      dayStartIso(this.tz, fromDate),
      dayStartIso(this.tz, toDateExclusive),
      this.f
    );
    const out = [];
    for (const it of items) {
      const d = toDevEvent(it, calendarId, this.tz);
      if (d) out.push(d);
    }
    return out;
  }
  async master(eventId) {
    const e = await getEvent(this.access, this.calendarId, eventId, this.f);
    return e ? toDevEvent(e, this.calendarId, this.tz) : null;
  }
};

// supabase/functions/_shared/ext_server/caldav.ts
var CALDAV_SERVERS = {
  naver: { base: "https://caldav.calendar.naver.com/", hosts: /(^|\.)naver\.com$/i, label: "\uB124\uC774\uBC84" },
  icloud: { base: "https://caldav.icloud.com/", hosts: /(^|\.)icloud\.com$/i, label: "iCloud" }
};
var isCalDavServer = (s2) => s2 === "naver" || s2 === "icloud";
var CalDavAuthError = class extends Error {
  constructor() {
    super("caldav_auth");
    this.name = "CalDavAuthError";
  }
};
var CalDavError = class extends Error {
  constructor(status, reason) {
    super(`caldav ${status} ${reason}`);
    this.status = status;
    this.reason = reason;
    this.name = "CalDavError";
  }
};
function safeUrl(server, href, base) {
  let u;
  try {
    u = new URL(href.trim(), base);
  } catch {
    throw new CalDavError(0, "bad_href");
  }
  if (u.protocol !== "https:" || !CALDAV_SERVERS[server].hosts.test(u.hostname) || u.username || u.password) {
    throw new CalDavError(0, "host");
  }
  u.hash = "";
  return u.toString();
}
var ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
function xmlText(s2) {
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(s2);
  if (cdata) return cdata[1];
  return s2.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, c) => c).replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENT[e.toLowerCase()] ?? m;
  });
}
var tagRe = (name, flags = "i") => new RegExp(`<(?:[\\w-]+:)?${name}(?:\\s[^>]*)?(?:/>|>([\\s\\S]*?)</(?:[\\w-]+:)?${name}\\s*>)`, flags);
function xmlInner(xml, name) {
  const m = tagRe(name).exec(xml);
  return m ? m[1] ?? "" : null;
}
function xmlAll(xml, name) {
  const out = [];
  const re = tagRe(name, "gi");
  let m;
  while (m = re.exec(xml)) out.push(m[1] ?? "");
  return out;
}
function parseMultistatus(xml) {
  const out = [];
  for (const r of xmlAll(xml, "response")) {
    const href = xmlInner(r, "href");
    if (href == null) continue;
    const stats = xmlAll(r, "propstat");
    const ok = stats.filter((p) => /\s200\s/.test(` ${xmlInner(p, "status") ?? ""} `)).map((p) => xmlInner(p, "prop") ?? "");
    out.push({ href: xmlText(href).trim(), props: ok.join("\n") });
  }
  return out;
}
function basic(c) {
  const bytes = new TextEncoder().encode(`${c.username}:${c.password}`);
  let s2 = "";
  for (const b of bytes) s2 += String.fromCharCode(b);
  return `Basic ${btoa(s2)}`;
}
async function dav(c, f, method, url, body, depth) {
  let cur = url;
  for (let hop = 0; hop < 4; hop++) {
    const res = await f(cur, {
      method,
      redirect: "manual",
      headers: { Authorization: basic(c), Depth: depth, "Content-Type": "application/xml; charset=utf-8", Prefer: "return-minimal" },
      body
    });
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const loc = res.headers.get("Location");
      if (!loc) throw new CalDavError(res.status, "redirect");
      cur = safeUrl(c.server, loc, cur);
      continue;
    }
    if (res.status === 401 || res.status === 403 && method !== "REPORT") throw new CalDavAuthError();
    if (res.status !== 207 && res.status !== 200) throw new CalDavError(res.status, method);
    return { xml: await res.text(), url: cur };
  }
  throw new CalDavError(0, "redirect_loop");
}
var PF_PRINCIPAL = `<?xml version="1.0" encoding="utf-8"?><d:propfind xmlns:d="DAV:"><d:prop><d:current-user-principal/></d:prop></d:propfind>`;
var PF_HOME = `<?xml version="1.0" encoding="utf-8"?><d:propfind xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:prop><c:calendar-home-set/></d:prop></d:propfind>`;
var PF_CALS = `<?xml version="1.0" encoding="utf-8"?><d:propfind xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav" xmlns:cs="http://calendarserver.org/ns/" xmlns:ic="http://apple.com/ns/ical/"><d:prop><d:resourcetype/><d:displayname/><cs:getctag/><ic:calendar-color/><c:supported-calendar-component-set/><c:calendar-timezone/><d:current-user-privilege-set/></d:prop></d:propfind>`;
var PF_LIST = `<?xml version="1.0" encoding="utf-8"?><d:propfind xmlns:d="DAV:"><d:prop><d:resourcetype/><d:getetag/></d:prop></d:propfind>`;
var PF_CTAG = `<?xml version="1.0" encoding="utf-8"?><d:propfind xmlns:d="DAV:" xmlns:cs="http://calendarserver.org/ns/"><d:prop><cs:getctag/><d:sync-token/></d:prop></d:propfind>`;
function firstHref(props, prop) {
  const inner = xmlInner(props, prop);
  if (inner == null) return null;
  const h = xmlInner(inner, "href");
  return h == null ? null : xmlText(h).trim() || null;
}
async function discoverHome(c, f = fetch) {
  const srv = CALDAV_SERVERS[c.server];
  const starts = [srv.base, new URL("/.well-known/caldav", srv.base).toString()];
  if (c.server === "naver") starts.push(new URL(`/principals/users/${encodeURIComponent(c.username)}/`, srv.base).toString());
  let principal = null;
  let lastErr = null;
  for (const s2 of starts) {
    try {
      const r2 = await dav(c, f, "PROPFIND", s2, PF_PRINCIPAL, "0");
      const ms = parseMultistatus(r2.xml);
      const href = ms.map((x) => firstHref(x.props, "current-user-principal")).find((x) => x);
      if (href) {
        principal = safeUrl(c.server, href, r2.url);
        break;
      }
      const home2 = ms.map((x) => firstHref(x.props, "calendar-home-set")).find((x) => x);
      if (home2) return safeUrl(c.server, home2, r2.url);
      principal = principal ?? r2.url;
    } catch (e) {
      if (e instanceof CalDavAuthError) throw e;
      lastErr = e;
    }
  }
  if (!principal) throw lastErr instanceof Error ? lastErr : new CalDavError(0, "principal");
  const r = await dav(c, f, "PROPFIND", principal, PF_HOME, "0");
  const home = parseMultistatus(r.xml).map((x) => firstHref(x.props, "calendar-home-set")).find((x) => x);
  if (!home) throw new CalDavError(0, "home");
  return safeUrl(c.server, home, r.url);
}
function davColor(s2) {
  const t = (s2 ?? "").trim();
  let m = /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/i.exec(t);
  if (m) return `#${m[1].toUpperCase()}`;
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(t);
  return m ? `#${m[1]}${m[1]}${m[2]}${m[2]}${m[3]}${m[3]}`.toUpperCase() : null;
}
function tzFromVtimezone(s2) {
  if (!s2) return null;
  const m = /TZID[^:]*:([^\r\n]+)/.exec(xmlText(s2));
  return m ? m[1].trim() : null;
}
var HOLIDAY_OR_BIRTHDAY = /공휴일|휴일|holiday|생일|birthday/i;
async function listCalendars(c, home, f = fetch) {
  const r = await dav(c, f, "PROPFIND", home, PF_CALS, "1");
  const out = [];
  for (const x of parseMultistatus(r.xml)) {
    const rt = xmlInner(x.props, "resourcetype") ?? "";
    if (!/<(?:[\w-]+:)?calendar[\s/>]/i.test(rt)) continue;
    const comps = xmlInner(x.props, "supported-calendar-component-set");
    if (comps != null && comps.trim() !== "" && !/name=["']VEVENT["']/i.test(comps)) continue;
    let href;
    try {
      href = safeUrl(c.server, x.href, r.url);
    } catch {
      continue;
    }
    const name = xmlText(xmlInner(x.props, "displayname") ?? "").trim() || decodeURIComponent(href.replace(/\/$/, "").split("/").pop() ?? "") || "\uCE98\uB9B0\uB354";
    const priv = xmlInner(x.props, "current-user-privilege-set");
    const readOnly = priv != null && !/<(?:[\w-]+:)?(write|all)[\s/>]/i.test(priv);
    if (readOnly && HOLIDAY_OR_BIRTHDAY.test(name)) continue;
    out.push({
      href,
      name: name.slice(0, 100),
      color: davColor(xmlText(xmlInner(x.props, "calendar-color") ?? "")),
      ctag: xmlText(xmlInner(x.props, "getctag") ?? "").trim() || null,
      timeZone: tzFromVtimezone(xmlInner(x.props, "calendar-timezone")),
      readOnly
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, "ko"));
}
async function calendarTag(c, href, f = fetch) {
  const r = await dav(c, f, "PROPFIND", safeUrl(c.server, href, href), PF_CTAG, "0");
  const p = parseMultistatus(r.xml)[0]?.props ?? "";
  const t = xmlText(xmlInner(p, "getctag") ?? "").trim() || xmlText(xmlInner(p, "sync-token") ?? "").trim();
  return t || null;
}
var utcStamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
var MULTIGET_CHUNK = 50;
var MULTIGET_MAX = 5e3;
var xmlEscape = (s2) => s2.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function xmlShape(xml, max = 300) {
  return (xml.match(/<\/?[\w:-]+/g) ?? []).map((t) => t.replace(/^<(\/?)(?:[\w-]+:)?/, "$1")).join(" ").slice(0, max);
}
var dataOf = (rs) => rs.map((x) => xmlInner(x.props, "calendar-data")).filter((x) => x != null && x.trim() !== "").map(xmlText);
async function multiget(c, url, hrefs, f) {
  const out = [];
  for (let i = 0; i < hrefs.length; i += MULTIGET_CHUNK) {
    const list = hrefs.slice(i, i + MULTIGET_CHUNK).map((h) => `<d:href>${xmlEscape(h)}</d:href>`).join("");
    const r = await dav(
      c,
      f,
      "REPORT",
      url,
      `<?xml version="1.0" encoding="utf-8"?><c:calendar-multiget xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:prop><d:getetag/><c:calendar-data/></d:prop>${list}</c:calendar-multiget>`,
      "1"
    );
    out.push(...dataOf(parseMultistatus(r.xml)));
  }
  return out;
}
async function listHrefs(c, url, f) {
  const r = await dav(c, f, "PROPFIND", url, PF_LIST, "1");
  const self = new URL(url).pathname.replace(/\/$/, "");
  return parseMultistatus(r.xml).filter((x) => !/<(?:[\w-]+:)?collection[\s/>]/i.test(xmlInner(x.props, "resourcetype") ?? "")).map((x) => x.href).filter((h) => {
    try {
      return new URL(safeUrl(c.server, h, url)).pathname.replace(/\/$/, "") !== self;
    } catch {
      return false;
    }
  });
}
async function fetchCalendarData(c, href, fromUtc, toUtc, f = fetch) {
  const url = safeUrl(c.server, href, href);
  const q = (range) => `<?xml version="1.0" encoding="utf-8"?><c:calendar-query xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:prop><d:getetag/><c:calendar-data/></d:prop><c:filter><c:comp-filter name="VCALENDAR"><c:comp-filter name="VEVENT">${range ? `<c:time-range start="${utcStamp(fromUtc)}" end="${utcStamp(toUtc)}"/>` : ""}</c:comp-filter></c:comp-filter></c:filter></c:calendar-query>`;
  let xml = "";
  let failed = null;
  for (const range of [true, false]) {
    try {
      xml = (await dav(c, f, "REPORT", url, q(range), "1")).xml;
      failed = null;
      break;
    } catch (e) {
      if (e instanceof CalDavAuthError) throw e;
      failed = e;
    }
  }
  const found = failed ? [] : parseMultistatus(xml);
  const texts = dataOf(found);
  let hrefs = found.filter((x) => !(xmlInner(x.props, "calendar-data") ?? "").trim()).map((x) => x.href);
  let listed = -1;
  if (!found.length && (failed || c.server === "naver")) {
    hrefs = await listHrefs(c, url, f);
    listed = hrefs.length;
  }
  if (hrefs.length > MULTIGET_MAX) throw new CalDavError(0, "too_many");
  if (hrefs.length) texts.push(...await multiget(c, url, hrefs, f));
  if (!texts.length || c.server === "naver") {
    console.log("caldav read", c.server, JSON.stringify({ query: failed ? "fail" : found.length, listed, asked: hrefs.length, got: texts.length, shape: texts.length ? void 0 : xmlShape(xml) }));
  }
  if (hrefs.length && !texts.length) throw new CalDavError(0, "no_data");
  return texts;
}
function parseIcsProps(text) {
  const lines = text.replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "").split(/\r?\n/);
  const out = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    let i = 0;
    let q = false;
    for (; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') q = !q;
      else if (ch === ":" && !q) break;
    }
    if (i >= line.length) continue;
    const head = line.slice(0, i);
    const value = line.slice(i + 1);
    const parts = head.split(";");
    const params = {};
    for (const p of parts.slice(1)) {
      const eq = p.indexOf("=");
      if (eq > 0) params[p.slice(0, eq).toUpperCase()] = p.slice(eq + 1).replace(/^"|"$/g, "");
    }
    out.push({ name: parts[0].toUpperCase(), params, value });
  }
  return out;
}
function icsUnescape(s2) {
  return s2.replace(/\\([\\;,nN])/g, (_, c) => c === "n" || c === "N" ? "\n" : c);
}
function parseIcsTime(value, params) {
  const v = value.trim();
  const d = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
  if (d || params["VALUE"] === "DATE") {
    const m = d ?? /^(\d{4})(\d{2})(\d{2})/.exec(v);
    if (!m) return null;
    return { wall: Date.UTC(+m[1], +m[2] - 1, +m[3]), date: true, tz: null, utc: false };
  }
  const t = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z?)$/i.exec(v);
  if (!t) return null;
  const wall = Date.UTC(+t[1], +t[2] - 1, +t[3], +t[4], +t[5], +(t[6] ?? 0));
  if (t[7]) return { wall, date: false, tz: "UTC", utc: true };
  return { wall, date: false, tz: params["TZID"] ?? null, utc: false };
}
function parseDuration(s2) {
  const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i.exec(s2.trim());
  if (!m) return null;
  const n = (x) => x ? parseInt(x, 10) : 0;
  const ms = (((n(m[2]) * 7 + n(m[3])) * 24 + n(m[4])) * 60 + n(m[5])) * 6e4 + n(m[6]) * 1e3;
  return m[1] === "-" ? -ms : ms;
}
function parseVEvents(ics) {
  const props = parseIcsProps(ics);
  const out = [];
  let cur = null;
  let depth = 0;
  for (const p of props) {
    if (p.name === "BEGIN") {
      if (p.value.toUpperCase() === "VEVENT" && cur == null) {
        cur = [];
        depth = 0;
      } else if (cur != null) depth++;
      continue;
    }
    if (p.name === "END") {
      if (cur != null && depth > 0) depth--;
      else if (cur != null && p.value.toUpperCase() === "VEVENT") {
        const ev = veventOf(cur);
        if (ev) out.push(ev);
        cur = null;
      }
      continue;
    }
    if (cur != null && depth === 0) cur.push(p);
  }
  return out;
}
function veventOf(ps) {
  const get = (n) => ps.find((p) => p.name === n);
  const uid = get("UID")?.value.trim();
  const ds = get("DTSTART");
  if (!uid || !ds) return null;
  const start = parseIcsTime(ds.value, ds.params);
  if (!start) return null;
  const de = get("DTEND");
  const end = de ? parseIcsTime(de.value, de.params) : null;
  const du = get("DURATION");
  const multi = (n) => ps.filter((p) => p.name === n).flatMap((p) => p.value.split(",").map((v) => parseIcsTime(v, p.params))).filter((x) => x != null);
  const rid = get("RECURRENCE-ID");
  return {
    uid: uid.slice(0, 300),
    summary: icsUnescape(get("SUMMARY")?.value ?? ""),
    description: get("DESCRIPTION") ? icsUnescape(get("DESCRIPTION").value) : null,
    location: get("LOCATION") ? icsUnescape(get("LOCATION").value) : null,
    start,
    end,
    durationMs: du ? parseDuration(du.value) : null,
    rrule: get("RRULE")?.value.trim() || null,
    exdates: multi("EXDATE"),
    rdates: multi("RDATE"),
    recurrenceId: rid ? parseIcsTime(rid.value, rid.params) : null,
    cancelled: (get("STATUS")?.value ?? "").trim().toUpperCase() === "CANCELLED",
    transparentAllDay: false
  };
}
var DOW = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
var DAY = 864e5;
function parseRule(s2) {
  const kv = {};
  for (const part of s2.replace(/^RRULE:/i, "").split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0) kv[part.slice(0, eq).toUpperCase()] = part.slice(eq + 1).toUpperCase();
  }
  const freq = kv["FREQ"];
  if (!["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].includes(freq)) return null;
  const nums = (k) => (kv[k] ?? "").split(",").filter(Boolean).map((x) => parseInt(x, 10)).filter((x) => Number.isFinite(x) && x !== 0);
  const byDay = (kv["BYDAY"] ?? "").split(",").filter(Boolean).map((x) => {
    const m = /^([+-]?\d{1,2})?(SU|MO|TU|WE|TH|FR|SA)$/.exec(x);
    return m ? { pos: m[1] ? parseInt(m[1], 10) : null, dow: DOW[m[2]] } : null;
  }).filter((x) => x != null);
  return {
    freq,
    interval: Math.max(1, parseInt(kv["INTERVAL"] ?? "1", 10) || 1),
    count: kv["COUNT"] ? Math.max(1, parseInt(kv["COUNT"], 10) || 1) : null,
    until: kv["UNTIL"] ? parseIcsTime(kv["UNTIL"], {}) : null,
    byDay,
    byMonthDay: nums("BYMONTHDAY"),
    byMonth: nums("BYMONTH"),
    bySetPos: nums("BYSETPOS"),
    wkst: DOW[kv["WKST"] ?? "MO"] ?? 1
  };
}
var ymd = (ms) => {
  const d = new Date(ms);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), dow: d.getUTCDay() };
};
var dim = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
function monthDays(y, m, r, startDay) {
  const n = dim(y, m);
  let days;
  if (r.byMonthDay.length) {
    days = r.byMonthDay.map((d) => d > 0 ? d : n + d + 1).filter((d) => d >= 1 && d <= n);
    if (r.byDay.length) days = days.filter((d) => r.byDay.some((b) => b.dow === new Date(Date.UTC(y, m, d)).getUTCDay()));
  } else if (r.byDay.length) {
    days = [];
    for (const b of r.byDay) {
      const all = [];
      for (let d = 1; d <= n; d++) if (new Date(Date.UTC(y, m, d)).getUTCDay() === b.dow) all.push(d);
      if (b.pos == null) days.push(...all);
      else {
        const pick = b.pos > 0 ? all[b.pos - 1] : all[all.length + b.pos];
        if (pick != null) days.push(pick);
      }
    }
  } else days = startDay <= n ? [startDay] : [];
  days = [...new Set(days)].sort((a, b) => a - b);
  if (r.bySetPos.length) {
    const picked = r.bySetPos.map((p) => p > 0 ? days[p - 1] : days[days.length + p]).filter((x) => x != null);
    days = [...new Set(picked)].sort((a, b) => a - b);
  }
  return days;
}
function expandRule(dtstart, rule, untilWall, toWall, limit = 3e3) {
  const out = [];
  const tod = dtstart - Math.floor(dtstart / DAY) * DAY;
  const s2 = ymd(dtstart);
  const stop = (t) => untilWall != null && t > untilWall || t >= toWall;
  const push = (t) => {
    if (t < dtstart) return true;
    if (stop(t)) return false;
    out.push(t);
    return !(rule.count != null && out.length >= rule.count) && out.length < limit;
  };
  const at = (y, m, d) => Date.UTC(y, m, d) + tod;
  if (rule.freq === "DAILY") {
    for (let i = 0; ; i++) {
      const t = dtstart + i * rule.interval * DAY;
      const { m, d, dow } = ymd(t);
      if (stop(t) || i > limit * 20) break;
      if (rule.byMonth.length && !rule.byMonth.includes(m + 1)) continue;
      if (rule.byMonthDay.length && !rule.byMonthDay.includes(d)) continue;
      if (rule.byDay.length && !rule.byDay.some((b) => b.dow === dow)) continue;
      if (!push(t)) break;
    }
  } else if (rule.freq === "WEEKLY") {
    const dows = rule.byDay.length ? [...new Set(rule.byDay.map((b) => b.dow))] : [s2.dow];
    const weekStart = Math.floor(dtstart / DAY) * DAY - ((s2.dow - rule.wkst) % 7 + 7) % 7 * DAY;
    const order = dows.map((d) => ((d - rule.wkst) % 7 + 7) % 7).sort((a, b) => a - b);
    outer: for (let w = 0; w < limit * 4; w++) {
      const base = weekStart + w * 7 * rule.interval * DAY;
      if (base + tod >= toWall || untilWall != null && base > untilWall + DAY) break;
      for (const off of order) {
        const t = base + off * DAY + tod;
        if (rule.byMonth.length && !rule.byMonth.includes(ymd(t).m + 1)) continue;
        if (!push(t)) break outer;
      }
    }
  } else if (rule.freq === "MONTHLY") {
    outer: for (let i = 0; i < limit * 4; i++) {
      const mi = s2.m + i * rule.interval;
      const y = s2.y + Math.floor(mi / 12);
      const m = (mi % 12 + 12) % 12;
      if (Date.UTC(y, m, 1) >= toWall || untilWall != null && Date.UTC(y, m, 1) > untilWall) break;
      if (rule.byMonth.length && !rule.byMonth.includes(m + 1)) continue;
      for (const d of monthDays(y, m, rule, s2.d)) if (!push(at(y, m, d))) break outer;
    }
  } else {
    outer: for (let i = 0; i < limit; i++) {
      const y = s2.y + i * rule.interval;
      if (Date.UTC(y, 0, 1) >= toWall || untilWall != null && Date.UTC(y, 0, 1) > untilWall) break;
      const months = rule.byMonth.length ? [...rule.byMonth].map((x) => x - 1).sort((a, b) => a - b) : [s2.m];
      const days = [];
      for (const m of months) {
        if (!rule.byDay.length && !rule.byMonthDay.length) {
          if (s2.d <= dim(y, m)) days.push(at(y, m, s2.d));
        } else for (const d of monthDays(y, m, { ...rule, bySetPos: [] }, s2.d)) days.push(at(y, m, d));
      }
      let pick = days.sort((a, b) => a - b);
      if (rule.bySetPos.length) pick = rule.bySetPos.map((p) => p > 0 ? pick[p - 1] : pick[pick.length + p]).filter((x) => x != null);
      for (const t of pick) if (!push(t)) break outer;
    }
  }
  return out;
}
function toCalWall(t, calTz) {
  if (t.date || t.tz == null) return t.wall;
  const tz = t.utc ? "UTC" : safeZone(t.tz, calTz);
  if (tz === calTz) return t.wall;
  const utc = t.utc ? t.wall : wallToUtc(tz, t.wall);
  return zoneUtcToWall(calTz)(utc);
}
var dateOnly = (ms) => new Date(ms).toISOString().slice(0, 10);
function devOf(e, startWall, lenMs, calId, calTz, recurring, rrule) {
  const allDay = e.start.date;
  const len = allDay ? Math.max(DAY, Math.round(lenMs / DAY) * DAY) : Math.max(0, lenMs);
  return {
    eventId: e.uid,
    calendarId: calId,
    title: e.summary,
    description: e.description,
    location: e.location,
    start: allDay ? dateOnly(startWall) : formatWall(startWall),
    end: allDay ? dateOnly(startWall + len) : formatWall(startWall + len),
    allDay,
    isRecurring: recurring,
    rrule,
    colorHex: null,
    canceled: false
  };
}
function lengthOf(e, calTz) {
  if (e.end) return toCalWall(e.end, calTz) - toCalWall(e.start, calTz);
  if (e.durationMs != null) return e.durationMs;
  return e.start.date ? DAY : 0;
}
function occKey(t, master, calTz) {
  if (master.start.date || t.date) return Math.floor(toCalWall(t, calTz) / DAY) * DAY;
  return toCalWall(t, calTz);
}
function icsToDevEvents(texts, calId, calTz, fromWall, toWall) {
  const byUid = /* @__PURE__ */ new Map();
  for (const t of texts) {
    for (const e of parseVEvents(t)) {
      const g = byUid.get(e.uid) ?? { master: null, overrides: [] };
      if (e.recurrenceId) g.overrides.push(e);
      else if (!g.master) g.master = e;
      byUid.set(e.uid, g);
    }
  }
  const events = [];
  const masters = /* @__PURE__ */ new Map();
  const inWindow2 = (s2, len, allDay) => s2 < toWall && s2 + Math.max(len, allDay ? DAY : 1) > fromWall;
  for (const [uid, g] of byUid) {
    const m = g.master;
    if (!m) {
      for (const o of g.overrides) {
        if (o.cancelled) continue;
        const s2 = toCalWall(o.start, calTz);
        const len = lengthOf(o, calTz);
        if (inWindow2(s2, len, o.start.date)) events.push(devOf(o, s2, len, calId, calTz, false, null));
      }
      continue;
    }
    if (m.cancelled) continue;
    const s0 = toCalWall(m.start, calTz);
    const len0 = lengthOf(m, calTz);
    const rule = m.rrule ? parseRule(m.rrule) : null;
    if (!rule && !m.rdates.length && !g.overrides.length) {
      if (inWindow2(s0, len0, m.start.date)) events.push(devOf(m, s0, len0, calId, calTz, false, null));
      continue;
    }
    const ownTz = m.start.date || m.start.tz == null ? null : m.start.utc ? "UTC" : safeZone(m.start.tz, calTz);
    const toOwnWall = (calWall) => ownTz == null || ownTz === calTz ? calWall : zoneUtcToWall(ownTz)(wallToUtc(calTz, calWall));
    const fromOwnWall = (ownWall) => ownTz == null || ownTz === calTz ? ownWall : zoneUtcToWall(calTz)(wallToUtc(ownTz, ownWall));
    let untilWall = null;
    if (rule?.until) {
      const u = rule.until;
      untilWall = u.date ? u.wall + DAY - 1 : u.utc && ownTz != null ? zoneUtcToWall(ownTz)(u.wall) : u.wall;
    }
    const starts = rule ? expandRule(m.start.wall, rule, untilWall, toOwnWall(toWall) + DAY) : [m.start.wall];
    const occ = new Set(starts.map((x) => fromOwnWall(x)));
    for (const r of m.rdates) occ.add(toCalWall(r, calTz));
    const ex = new Set(m.exdates.map((x) => occKey(x, m, calTz)));
    const over = /* @__PURE__ */ new Map();
    for (const o of g.overrides) over.set(occKey(o.recurrenceId, m, calTz), o);
    const keyOfStart = (w) => m.start.date ? Math.floor(w / DAY) * DAY : w;
    const masterDev = devOf(m, s0, len0, calId, calTz, true, rule ? m.rrule.replace(/^RRULE:/i, "") : null);
    masters.set(uid, masterDev);
    const seen = /* @__PURE__ */ new Set();
    for (const w of [...occ].sort((a, b) => a - b)) {
      const k = keyOfStart(w);
      seen.add(k);
      if (ex.has(k)) continue;
      const o = over.get(k);
      if (o) {
        if (o.cancelled) continue;
        const s2 = toCalWall(o.start, calTz);
        const len = lengthOf(o, calTz);
        if (inWindow2(s2, len, o.start.date)) events.push(devOf(o, s2, len, calId, calTz, true, null));
        continue;
      }
      if (inWindow2(w, len0, m.start.date)) events.push(devOf(m, w, len0, calId, calTz, true, null));
    }
    for (const [k, o] of over) {
      if (seen.has(k) || o.cancelled) continue;
      const s2 = toCalWall(o.start, calTz);
      const len = lengthOf(o, calTz);
      if (inWindow2(s2, len, o.start.date)) events.push(devOf(o, s2, len, calId, calTz, true, null));
    }
  }
  return { events, masters };
}
var keyMs = (k) => {
  const [y, m, d] = k.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
var CalDavCalendarSource = class {
  constructor(creds, href, tz, f = fetch) {
    this.creds = creds;
    this.href = href;
    this.tz = tz;
    this.f = f;
  }
  masters = /* @__PURE__ */ new Map();
  async events(calendarId, fromDate, toDateExclusive) {
    const fromWall = keyMs(fromDate);
    const toWall = keyMs(toDateExclusive);
    const texts = await fetchCalendarData(this.creds, this.href, wallToUtc(this.tz, fromWall), wallToUtc(this.tz, toWall), this.f);
    const r = icsToDevEvents(texts, calendarId, this.tz, fromWall, toWall);
    for (const [k, v] of r.masters) this.masters.set(k, v);
    if (this.creds.server === "naver" || texts.length && !r.events.length) console.log("caldav parsed", this.creds.server, JSON.stringify({ files: texts.length, events: r.events.length }));
    return r.events;
  }
  // deno-lint-ignore require-await
  async master(eventId) {
    return this.masters.get(eventId) ?? null;
  }
};

// supabase/functions/_shared/ext_server/server_db.ts
async function must(p) {
  const { data, error } = await p;
  if (error) throw error;
  return data;
}
var ServerExtDb = class {
  constructor(sb, ownerId, roomId, linkId, nowIso = () => (/* @__PURE__ */ new Date()).toISOString()) {
    this.sb = sb;
    this.ownerId = ownerId;
    this.roomId = roomId;
    this.linkId = linkId;
    this.nowIso = nowIso;
  }
  /** 소유자와 다른 줄이 걸러졌을 때 세는 값(로그·테스트용) */
  rejected = 0;
  onlyThisLink(id) {
    if (id !== this.linkId) throw new Error("link scope");
  }
  async mapRows(linkId) {
    this.onlyThisLink(linkId);
    const out = [];
    const page = 1e3;
    for (let from = 0; ; from += page) {
      const rows = await must(
        this.sb.from("ext_event_map").select("ext_event_id,ext_occ,event_ids,fingerprint").eq("link_id", linkId).order("ext_event_id").order("ext_occ").range(from, from + page - 1)
      );
      out.push(...rows);
      if (rows.length < page) break;
    }
    return out;
  }
  async upsertMap(rows) {
    const mine = rows.filter((r) => r["link_id"] === this.linkId);
    this.rejected += rows.length - mine.length;
    for (const c of chunks(mine, 500)) {
      await must(this.sb.from("ext_event_map").upsert(c, { onConflict: "link_id,ext_event_id,ext_occ" }));
    }
  }
  async deleteMap(linkId, extEventId, occs) {
    this.onlyThisLink(linkId);
    if (occs.includes("")) {
      await must(this.sb.from("ext_event_map").delete().eq("link_id", linkId).eq("ext_event_id", extEventId).eq("ext_occ", ""));
    }
    const rest = occs.filter((o) => o !== "");
    for (const c of chunks(rest)) {
      await must(this.sb.from("ext_event_map").delete().eq("link_id", linkId).eq("ext_event_id", extEventId).in("ext_occ", c));
    }
  }
  /** 이미 있는 id 중 남의 것(다른 주인·다른 방)은 빼고 쓴다 — 매핑에 남의 id 가 섞여도 덮어쓰지 않게 */
  async upsertEvents(rows) {
    const shaped = rows.filter((r) => r["user_id"] === this.ownerId && r["room_id"] === this.roomId);
    this.rejected += rows.length - shaped.length;
    for (const c of chunks(shaped, 300)) {
      const ids = c.map((r) => String(r["id"]));
      const existing = await must(this.sb.from("events").select("id,user_id,room_id").in("id", ids));
      const foreign = new Set(
        existing.filter((e) => e["user_id"] !== this.ownerId || e["room_id"] !== this.roomId).map((e) => String(e["id"]))
      );
      const ok = c.filter((r) => !foreign.has(String(r["id"])));
      this.rejected += c.length - ok.length;
      if (ok.length) await must(this.sb.from("events").upsert(ok, { onConflict: "id" }));
    }
  }
  async deleteEvents(ids) {
    for (const c of chunks(ids)) {
      await must(this.sb.from("events").delete().in("id", c).eq("user_id", this.ownerId).eq("room_id", this.roomId));
    }
  }
  async eventsByIds(ids, cols) {
    const out = [];
    for (const c of chunks(ids)) {
      out.push(
        ...await must(this.sb.from("events").select(cols).in("id", c).eq("user_id", this.ownerId).eq("room_id", this.roomId))
      );
    }
    return out;
  }
  async setEventsLink(ids, linkId) {
    if (linkId !== null) this.onlyThisLink(linkId);
    for (const c of chunks(ids)) {
      await must(
        this.sb.from("events").update({ ext_link_id: linkId }).in("id", c).eq("user_id", this.ownerId).eq("room_id", this.roomId)
      );
    }
  }
  async updateLink(id, values) {
    this.onlyThisLink(id);
    await must(this.sb.from("ext_cal_links").update({ ...values, updated_at: this.nowIso() }).eq("id", id));
  }
};

// supabase/functions/_shared/ext_server/token_crypto.ts
var enc = new TextEncoder();
var dec = new TextDecoder();
function b64(bytes) {
  let s2 = "";
  for (const b of bytes) s2 += String.fromCharCode(b);
  return btoa(s2);
}
function unb64(s2) {
  const bin = atob(s2);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function importTokenKey(secretB64) {
  const raw = unb64(secretB64.trim());
  if (raw.length !== 32) throw new Error("EXT_TOKEN_KEY must be 32 bytes (base64)");
  return await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
async function sealToken(key, token, aad) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(aad) }, key, enc.encode(token));
  return { enc: b64(new Uint8Array(ct)), iv: b64(iv) };
}
async function openToken(key, sealed, aad) {
  const pt = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: unb64(sealed.iv), additionalData: enc.encode(aad) },
    key,
    unb64(sealed.enc)
  );
  return dec.decode(pt);
}

// supabase/functions/_shared/ext_server/sync_runner.ts
var MSG_PREMIUM_ENDED = "\uD504\uB9AC\uBBF8\uC5C4\uC774 \uB05D\uB098 \uC790\uB3D9 \uC5F0\uB3D9\uC744 \uBA48\uCDC4\uC5B4\uC694";
var MSG_LEFT_ROOM = "\uBC29\uC5D0\uC11C \uB098\uAC00 \uC790\uB3D9 \uC5F0\uB3D9\uC744 \uBA48\uCDC4\uC5B4\uC694";
var MSG_REVOKED = "\uAD6C\uAE00 \uACC4\uC815 \uC5F0\uACB0\uC774 \uB04A\uACBC\uC5B4\uC694 \xB7 \uB2E4\uC2DC \uC5F0\uACB0\uD574 \uC8FC\uC138\uC694";
var MSG_GOOGLE_FAIL = "\uAD6C\uAE00 \uCE98\uB9B0\uB354\uB97C \uC77D\uC9C0 \uBABB\uD588\uC5B4\uC694 \xB7 \uC7A0\uC2DC \uB4A4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574\uC694";
var MSG_CAL_GONE = "\uAD6C\uAE00\uC5D0\uC11C \uC774 \uCE98\uB9B0\uB354\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC5B4\uC694";
function providerMsgs(server) {
  if (isCalDavServer(server)) {
    const n = CALDAV_SERVERS[server].label;
    return {
      revoked: `${n} \uB85C\uADF8\uC778 \uC815\uBCF4\uAC00 \uBC14\uB00C\uC5C8\uC5B4\uC694 \xB7 \uB2E4\uC2DC \uC5F0\uACB0\uD574 \uC8FC\uC138\uC694`,
      fail: `${n} \uCE98\uB9B0\uB354\uB97C \uC77D\uC9C0 \uBABB\uD588\uC5B4\uC694 \xB7 \uC7A0\uC2DC \uB4A4 \uB2E4\uC2DC \uC2DC\uB3C4\uD574\uC694`,
      gone: `${n}\uC5D0\uC11C \uC774 \uCE98\uB9B0\uB354\uB97C \uCC3E\uC744 \uC218 \uC5C6\uC5B4\uC694`
    };
  }
  return { revoked: MSG_REVOKED, fail: MSG_GOOGLE_FAIL, gone: MSG_CAL_GONE };
}
async function must2(p) {
  const { data, error } = await p;
  if (error) throw error;
  return data;
}
var EXT_ADMIN_ID = "3bc13a8b-618d-4d47-abea-1eec4d682ec0";
async function isPremium(sb, userId, now) {
  if (userId === EXT_ADMIN_ID) return true;
  const rows = await must2(
    sb.from("subscriptions").select("id").eq("user_id", userId).eq("status", "active").gt("expires_at", now.toISOString()).limit(1)
  );
  return rows.length > 0;
}
async function isRoomMember(sb, userId, roomId) {
  const rows = await must2(sb.from("members").select("user_id").eq("room_id", roomId).eq("user_id", userId).limit(1));
  return rows.length > 0;
}
async function accessFor(deps2, accountId) {
  const hit = deps2.accessCache?.get(accountId);
  if (hit) return hit;
  const rows = await must2(deps2.sb.rpc("ext_token_get", { p_account: accountId }));
  if (!rows?.length) throw new GoogleAuthRevoked("no_token");
  if (!deps2.google) throw new GoogleApiError(0, "not_configured");
  const refresh = await openToken(deps2.tokenKey, rows[0], accountId);
  const access = await refreshAccess(deps2.google, refresh, deps2.fetch ?? fetch);
  deps2.accessCache?.set(accountId, access);
  return access;
}
async function credsFor(deps2, accountId) {
  const rows = await must2(deps2.sb.rpc("ext_token_get", { p_account: accountId }));
  if (!rows?.length) throw new CalDavAuthError();
  const j = JSON.parse(await openToken(deps2.tokenKey, rows[0], accountId));
  if (!isCalDavServer(j.s) || !j.u || !j.p) throw new CalDavAuthError();
  return { server: j.s, username: j.u, password: j.p };
}
async function markRevoked(sb, accountId, nowIso, msg = MSG_REVOKED) {
  await must2(sb.from("ext_accounts").update({ status: "revoked", last_error: msg, updated_at: nowIso }).eq("id", accountId));
  await must2(sb.from("ext_cal_links").update({ last_error: msg, updated_at: nowIso }).eq("account_id", accountId));
}
function todayIn(tz, now) {
  const wall = zoneUtcToWall(tz)(now.getTime());
  return new Date(wall).toISOString().slice(0, 10);
}
var FriendlySource = class {
  constructor(inner, msgs = providerMsgs(null)) {
    this.inner = inner;
    this.msgs = msgs;
  }
  revoked = false;
  gone = false;
  wrap(e) {
    if (e instanceof GoogleAuthRevoked || e instanceof CalDavAuthError) {
      this.revoked = true;
      throw { message: this.msgs.revoked };
    }
    if ((e instanceof GoogleApiError || e instanceof CalDavError) && (e.status === 404 || e.status === 410)) {
      this.gone = true;
      throw { message: this.msgs.gone };
    }
    throw { message: this.msgs.fail };
  }
  async events(c, f, t) {
    try {
      return await this.inner.events(c, f, t);
    } catch (e) {
      return this.wrap(e);
    }
  }
  async master(id) {
    try {
      return await this.inner.master(id);
    } catch (e) {
      return this.wrap(e);
    }
  }
};
async function syncServerLink(deps2, row, opts = {}) {
  const now = deps2.now ?? (() => /* @__PURE__ */ new Date());
  const nowIso = () => now().toISOString();
  const link = extLinkFromJson(row);
  const provider = String(row["provider"] ?? "device");
  const accountId = row["account_id"] == null ? null : String(row["account_id"]);
  if (provider !== "google" && provider !== "caldav" || !accountId || link.userId == null) return { status: "skipped", reason: "not_server" };
  if (!link.enabled || link.mode !== "sync") return { status: "skipped", reason: "disabled" };
  const owner = link.userId;
  const leased = await must2(deps2.sb.rpc("ext_take_lease", { p_link: link.id, p_seconds: 180 }));
  if (!leased) return { status: "skipped", reason: "busy" };
  try {
    const upd = (v) => must2(deps2.sb.from("ext_cal_links").update({ ...v, updated_at: nowIso() }).eq("id", link.id));
    if (!await isPremium(deps2.sb, owner, now())) {
      await upd({ enabled: false, last_error: MSG_PREMIUM_ENDED });
      return { status: "skipped", reason: "premium" };
    }
    if (!await isRoomMember(deps2.sb, owner, link.roomId)) {
      await upd({ enabled: false, last_error: MSG_LEFT_ROOM });
      return { status: "skipped", reason: "left_room" };
    }
    const tz = safeZone(row["time_zone"]);
    const today = todayIn(tz, now());
    const f = deps2.fetch ?? fetch;
    const last = row["last_synced_at"] ? Date.parse(String(row["last_synced_at"])) : NaN;
    const canSkip = !opts.force && row["full_read_on"] === today && !Number.isNaN(last) && !row["last_error"];
    let source;
    let newTag = null;
    if (provider === "caldav") {
      let creds;
      try {
        creds = await credsFor(deps2, accountId);
      } catch {
        const m = providerMsgs(String(row["source_kind"] ?? ""));
        await markRevoked(deps2.sb, accountId, nowIso(), m.revoked);
        return { status: "skipped", reason: "revoked" };
      }
      const msgs = providerMsgs(creds.server);
      try {
        newTag = await calendarTag(creds, link.calendarId, f);
      } catch (e) {
        if (e instanceof CalDavAuthError) {
          await markRevoked(deps2.sb, accountId, nowIso(), msgs.revoked);
          return { status: "skipped", reason: "revoked" };
        }
      }
      if (canSkip && newTag != null && newTag === row["remote_tag"]) {
        await upd({ last_synced_at: nowIso() });
        return { status: "skipped", reason: "unchanged" };
      }
      source = new FriendlySource(new CalDavCalendarSource(creds, link.calendarId, tz, f), msgs);
    } else {
      let access;
      try {
        access = await accessFor(deps2, accountId);
      } catch (e) {
        if (e instanceof GoogleAuthRevoked) {
          await markRevoked(deps2.sb, accountId, nowIso());
          return { status: "skipped", reason: "revoked" };
        }
        await upd({ last_error: MSG_GOOGLE_FAIL });
        return { status: "error", result: { created: 0, updated: 0, deleted: 0, unchanged: 0, more: false, error: MSG_GOOGLE_FAIL } };
      }
      if (canSkip) {
        try {
          const since = new Date(last - 5 * 6e4).toISOString();
          if (!await changedSince(access, link.calendarId, since, f)) {
            await upd({ last_synced_at: nowIso() });
            return { status: "skipped", reason: "unchanged" };
          }
        } catch (e) {
          if (e instanceof GoogleAuthRevoked) {
            await markRevoked(deps2.sb, accountId, nowIso());
            return { status: "skipped", reason: "revoked" };
          }
        }
      }
      source = new FriendlySource(new GoogleCalendarSource(access, link.calendarId, tz, f));
    }
    const db = new ServerExtDb(deps2.sb, owner, link.roomId, link.id, nowIso);
    const engine = new ExtSyncEngine({ db, source, userId: owner, now, utcToWall: zoneUtcToWall(tz), newId: deps2.newId });
    const color = row["calendar_color"] ?? null;
    const total = { created: 0, updated: 0, deleted: 0, unchanged: 0, more: false, error: null };
    for (let i = 0; i < 10; i++) {
      const r = await engine.run(link, { calendarColorHex: color });
      total.created += r.created;
      total.updated += r.updated;
      total.deleted += r.deleted;
      total.unchanged = r.unchanged;
      total.more = r.more;
      total.error = r.error ?? null;
      if (r.error || !r.more) break;
    }
    if (source.revoked) {
      await markRevoked(deps2.sb, accountId, nowIso(), provider === "caldav" ? providerMsgs(String(row["source_kind"] ?? "")).revoked : MSG_REVOKED);
      return { status: "skipped", reason: "revoked" };
    }
    if (total.error) return { status: "error", result: total };
    await upd(provider === "caldav" ? { full_read_on: today, remote_tag: newTag } : { full_read_on: today });
    return { status: "synced", result: total };
  } finally {
    try {
      await must2(deps2.sb.rpc("ext_release_lease", { p_link: link.id }));
    } catch {
    }
  }
}

// supabase/functions/_shared/ext_server/handlers.ts
var JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8" };
var json = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: JSON_HEADERS });
async function must3(p) {
  const { data, error } = await p;
  if (error) throw error;
  return data;
}
function bearer(req) {
  const h = req.headers.get("Authorization") ?? "";
  const m = /^Bearer\s+(.+)$/i.exec(h);
  return m ? m[1].trim() : null;
}
function safeEqual(a, b) {
  if (!a || !b) return false;
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function deps(env) {
  return { sb: env.sb, google: env.google, tokenKey: env.tokenKey, fetch: env.fetch, now: env.now, accessCache: /* @__PURE__ */ new Map() };
}
async function ownAccount(env, uid, accountId, provider = "google") {
  if (typeof accountId !== "string" || !UUID.test(accountId)) return null;
  const rows = await must3(
    env.sb.from("ext_accounts").select("id,email,status,server").eq("id", accountId).eq("user_id", uid).eq("provider", provider).limit(1)
  );
  return rows[0] ?? null;
}
async function syncAction(env, req, budgetMs = 5e4) {
  const started = Date.now();
  const xs = req.headers.get("x-cron-secret") ?? "";
  const cron = safeEqual(xs, env.cronSecret) || safeEqual(bearer(req) ?? "", env.serviceKey ?? "") || xs.length >= 32 && (await env.sb.rpc("ext_cron_check", { p_secret: xs })).data === true;
  let rows;
  let force = false;
  if (cron) {
    rows = await must3(
      env.sb.from("ext_cal_links").select("*").in("provider", env.google ? ["google", "caldav"] : ["caldav"]).eq("enabled", true).order("last_synced_at", { ascending: true, nullsFirst: true }).limit(200)
    );
  } else {
    const jwt = bearer(req);
    const uid = jwt ? await env.userFromJwt(jwt) : null;
    if (!uid) return json({ error: "auth" }, 401);
    let body = {};
    try {
      body = await req.json();
    } catch {
    }
    let q = env.sb.from("ext_cal_links").select("*").eq("user_id", uid).in("provider", env.google ? ["google", "caldav"] : ["caldav"]).eq("enabled", true);
    if (typeof body.link === "string") {
      if (!UUID.test(body.link)) return json({ error: "bad_request" }, 400);
      q = q.eq("id", body.link);
    }
    rows = await must3(q);
    force = true;
  }
  const d = deps(env);
  const sum = { links: rows.length, synced: 0, unchanged: 0, skipped: 0, errors: 0, totals: { created: 0, updated: 0, deleted: 0 } };
  const results = [];
  for (const row of rows) {
    if (Date.now() - started > budgetMs) break;
    let out;
    try {
      out = await syncServerLink(d, row, { force });
    } catch {
      sum.errors++;
      continue;
    }
    if (out.status === "synced") {
      sum.synced++;
      sum.totals.created += out.result.created;
      sum.totals.updated += out.result.updated;
      sum.totals.deleted += out.result.deleted;
    } else if (out.status === "error") sum.errors++;
    else if (out.reason === "unchanged") sum.unchanged++;
    else sum.skipped++;
    if (!cron) results.push({ link: row["id"], ...out });
  }
  return json(cron ? sum : { ...sum, results });
}

// supabase/functions/_shared/ext_server/caldav_handlers.ts
function caldavItems(cals, linked) {
  return cals.map((c, i) => ({
    id: c.href,
    name: c.name,
    color: c.color,
    primary: i === 0,
    timeZone: c.timeZone,
    linkedRooms: linked.filter((l) => l.calendar_id === c.href).map((l) => l.room_id)
  }));
}
function normalizeUsername(server, raw) {
  const t = raw.trim();
  if (server === "naver") return t.replace(/@naver\.com$/i, "");
  return t.toLowerCase();
}
var normalizePassword = (raw) => raw.replace(/^\s+|\s+$/g, "");
async function readCalendars(creds, env) {
  const f = env.fetch ?? fetch;
  const home = await discoverHome(creds, f);
  return await listCalendars(creds, home, f);
}
async function caldavAction(env, req) {
  const jwt = bearer(req);
  const uid = jwt ? await env.userFromJwt(jwt) : null;
  if (!uid) return json({ error: "auth" }, 401);
  let body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "body" }, 400);
  }
  const now = (env.now ?? (() => /* @__PURE__ */ new Date()))();
  const nowIso = now.toISOString();
  switch (body.action) {
    // 내 연결 계정 전부(구글·네이버·iCloud) — 구글 함수가 배포되지 않아도 앱이 목록을 받게
    case "accounts": {
      const rows = await must3(env.sb.from("ext_accounts").select("id,provider,server,email,status,last_error,created_at").eq("user_id", uid).order("created_at"));
      return json({ accounts: rows });
    }
    case "connect": {
      const server = body.server;
      if (!isCalDavServer(server) || typeof body.username !== "string" || typeof body.password !== "string") return json({ error: "bad_request" }, 400);
      const username = normalizeUsername(server, body.username);
      const password = normalizePassword(body.password);
      if (!username || username.length > 200 || !password || password.length > 200) return json({ error: "bad_request" }, 400);
      if (!await isPremium(env.sb, uid, now)) return json({ error: "premium" }, 403);
      const allowed = await must3(env.sb.rpc("ext_connect_try", { p_user: uid }));
      if (!allowed) return json({ error: "too_many" }, 429);
      const creds = { server, username, password };
      let cals;
      try {
        cals = await readCalendars(creds, env);
      } catch (e) {
        if (e instanceof CalDavAuthError) return json({ error: "login" }, 400);
        console.error("caldav connect", server, e instanceof Error ? e.message.slice(0, 60) : "error");
        return json({ error: "caldav" }, 502);
      }
      const acct = await must3(
        env.sb.from("ext_accounts").upsert(
          { user_id: uid, provider: "caldav", server, email: username, status: "ok", last_error: null, updated_at: nowIso },
          { onConflict: "user_id,server,email" }
        ).select("id").single()
      );
      const sealed = await sealToken(env.tokenKey, JSON.stringify({ s: server, u: username, p: password }), acct.id);
      await must3(env.sb.rpc("ext_token_put", { p_account: acct.id, p_enc: sealed.enc, p_iv: sealed.iv }));
      await must3(env.sb.from("ext_cal_links").update({ last_error: null, updated_at: nowIso }).eq("account_id", acct.id).eq("last_error", providerMsgs(server).revoked));
      const linked = await must3(env.sb.from("ext_cal_links").select("calendar_id,room_id").eq("user_id", uid).eq("account_id", acct.id));
      return json({ account: acct.id, email: username, server, calendars: caldavItems(cals, linked) });
    }
    case "calendars": {
      const acct = await ownAccount(env, uid, body.account, "caldav");
      if (!acct) return json({ error: "account" }, 404);
      try {
        const creds = await credsFor(env, acct.id);
        const cals = await readCalendars(creds, env);
        const linked = await must3(env.sb.from("ext_cal_links").select("calendar_id,room_id").eq("user_id", uid).eq("account_id", acct.id));
        return json({ email: acct.email, server: acct.server, calendars: caldavItems(cals, linked) });
      } catch (e) {
        if (e instanceof CalDavAuthError) {
          await markRevoked(env.sb, acct.id, nowIso, providerMsgs(acct.server).revoked);
          return json({ error: "revoked" }, 409);
        }
        return json({ error: "caldav" }, 502);
      }
    }
    case "link": {
      const acct = await ownAccount(env, uid, body.account, "caldav");
      const room = typeof body.room === "string" && UUID.test(body.room) ? body.room : null;
      const calId = typeof body.calendar === "string" && body.calendar.length < 1024 ? body.calendar : null;
      if (!acct || !room || !calId || !isCalDavServer(acct.server)) return json({ error: "bad_request" }, 400);
      if (!await isPremium(env.sb, uid, now)) return json({ error: "premium" }, 403);
      if (!await isRoomMember(env.sb, uid, room)) return json({ error: "room" }, 403);
      let cal;
      try {
        cal = (await readCalendars(await credsFor(env, acct.id), env)).find((c) => c.href === calId);
      } catch (e) {
        if (e instanceof CalDavAuthError) {
          await markRevoked(env.sb, acct.id, nowIso, providerMsgs(acct.server).revoked);
          return json({ error: "revoked" }, 409);
        }
        return json({ error: "caldav" }, 502);
      }
      if (!cal) return json({ error: "calendar" }, 404);
      const row = await must3(
        env.sb.from("ext_cal_links").upsert(
          {
            user_id: uid,
            room_id: room,
            device_id: `acct:${acct.id}`,
            platform: "server",
            provider: "caldav",
            account_id: acct.id,
            calendar_id: cal.href,
            calendar_name: cal.name,
            account_name: acct.email,
            source_kind: acct.server,
            mode: "sync",
            enabled: true,
            time_zone: safeZone(cal.timeZone),
            calendar_color: cal.color,
            remote_tag: null,
            last_error: null,
            full_read_on: null,
            updated_at: nowIso
          },
          { onConflict: "user_id,device_id,calendar_id,room_id" }
        ).select().single()
      );
      const dup = await must3(
        env.sb.from("ext_cal_links").select("id").eq("user_id", uid).eq("room_id", room).eq("provider", "device").eq("source_kind", acct.server).eq("calendar_name", cal.name).limit(1)
      );
      const out = await syncServerLink(deps(env), row, { force: true });
      return json({ link: row["id"], outcome: out, duplicateDeviceLink: dup.length > 0 });
    }
    case "disconnect": {
      const acct = await ownAccount(env, uid, body.account, "caldav");
      if (!acct) return json({ error: "account" }, 404);
      const deleteEvents = body.deleteEvents === true;
      const links = await must3(env.sb.from("ext_cal_links").select("id,room_id").eq("user_id", uid).eq("account_id", acct.id));
      if (deleteEvents) {
        for (const l of links) {
          const db = new ServerExtDb(env.sb, uid, l.room_id, l.id);
          const ids = (await db.mapRows(l.id)).flatMap((m) => (m["event_ids"] ?? []).map(String));
          await db.deleteEvents(ids);
          await must3(env.sb.from("events").delete().eq("ext_link_id", l.id).eq("user_id", uid).eq("room_id", l.room_id));
        }
      }
      await must3(env.sb.from("ext_accounts").delete().eq("id", acct.id).eq("user_id", uid));
      return json({ ok: true, links: links.length, deletedEvents: deleteEvents });
    }
    default:
      return json({ error: "action" }, 400);
  }
}

// supabase/functions/_shared/ext_server/deno_env.ts
import { createClient } from "jsr:@supabase/supabase-js@2";
var cached = null;
async function loadEnv() {
  if (cached) return cached;
  const url = Deno.env.get("SUPABASE_URL") ?? "";
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const clientId = Deno.env.get("GOOGLE_OAUTH_CLIENT_ID") ?? "";
  const clientSecret = Deno.env.get("GOOGLE_OAUTH_CLIENT_SECRET") ?? "";
  const tokenKeyB64 = Deno.env.get("EXT_TOKEN_KEY") ?? "";
  const cronSecret = Deno.env.get("EXT_CRON_SECRET") ?? "";
  if (!url || !service || !tokenKeyB64) return null;
  const sb = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  cached = {
    sb,
    google: clientId && clientSecret ? { clientId, clientSecret, redirectUri: `${url}/functions/v1/gcal-oauth/callback` } : null,
    tokenKey: await importTokenKey(tokenKeyB64),
    cronSecret,
    serviceKey: service,
    userFromJwt: async (jwt) => {
      const { data, error } = await sb.auth.getUser(jwt);
      return error || !data?.user ? null : data.user.id;
    }
  };
  return cached;
}

// supabase/functions/ext-account/index.ts
var CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const env = await loadEnv();
  if (!env) return json({ error: "not_configured" }, 500);
  try {
    const res = new URL(req.url).pathname.endsWith("/sync") ? await syncAction(env, req) : await caldavAction(env, req);
    for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v);
    return res;
  } catch (e) {
    console.error("ext-account", e instanceof Error ? e.name : "error");
    return json({ error: "server" }, 500);
  }
});
