// Turns spoken words into use-by dates. findDates("milk january ninth", new Date()) -> [{iso, end}]
(function (root) {
  const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const ONES = { zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50 };
  const ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17, eighteenth: 18, nineteenth: 19, twentieth: 20, thirtieth: 30 };
  const PASSED_DAYS = 45; // "December 20" said on December 27 means last week, not next year

  const monthOf = w => {
    const i = MONTHS.indexOf(w);
    if (i >= 0) return i;
    return /^(jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)$/.test(w) ? MONTHS.findIndex(m => m.startsWith(w.slice(0, 3))) : -1;
  };

  // Words and digits -> tokens: {n, ord} for numbers, {m} for months, {s: '/'} for date slashes, {w} for the rest.
  function tokens(text) {
    const raw = String(text).toLowerCase().replace(/[’']/g, '').replace(/(\d)(st|nd|rd|th)\b/g, '$1 #ord ')
      .replace(/(\d)\s*[\/\-.]\s*(?=\d)/g, '$1 / ').replace(/[^a-z0-9\/# ]+/g, ' ').trim().split(/\s+/).filter(Boolean);
    const out = [];
    for (let i = 0; i < raw.length; i++) {
      const w = raw[i], next = raw[i + 1];
      if (w === '#ord') { const p = out[out.length - 1]; if (p) p.ord = true; continue; }
      if (/^\d+$/.test(w)) { out.push({ n: +w, len: w.length, str: w }); continue; }
      if (w === '/') { out.push({ s: '/' }); continue; }
      if (w in TENS) {
        if (next in ONES && ONES[next] > 0 && ONES[next] < 10) { out.push({ n: TENS[w] + ONES[next] }); i++; }
        else if (next in ORD && ORD[next] < 10) { out.push({ n: TENS[w] + ORD[next], ord: true }); i++; }
        else out.push({ n: TENS[w] });
        continue;
      }
      if (w === 'oh' || w === 'zero') { // "oh nine"
        if (next in ONES && ONES[next] < 10) { out.push({ n: ONES[next] }); i++; }
        continue;
      }
      if (w in ONES) {
        if (w === 'two' && next === 'thousand') {
          i++; if (raw[i + 1] === 'and') i++;
          const a = raw[i + 1], b = raw[i + 2]; let y = 2000;
          if (a in TENS) { y += TENS[a]; i++; if (b in ONES && ONES[b] < 10) { y += ONES[b]; i++; } }
          out.push({ n: y }); continue;
        }
        out.push({ n: ONES[w] }); continue;
      }
      if (w in ORD) { out.push({ n: ORD[w], ord: true }); continue; }
      const m = monthOf(w);
      out.push(m >= 0 ? { m, w } : { w });
    }
    // "one two twenty seven" can be written down as "1 to 27"
    const SOUNDS = { to: 2, too: 2, for: 4, ate: 8 };
    out.forEach((t, i) => { if (t.w in SOUNDS && i && out[i - 1].n !== undefined && out[i + 1] && out[i + 1].n !== undefined) out[i] = { n: SOUNDS[t.w] }; });
    return out;
  }

  const lastDay = (y, m) => new Date(y, m + 1, 0).getDate();
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  function findDates(text, now, final) {
    now = now || new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisYear = today.getFullYear();
    const T = tokens(text), found = [];

    const okYear = n => n >= thisYear - 1 && n <= thisYear + 20;
    const add = (y, m, d, end, monthOnly) => {
      const noYear = y === null;
      if (y === null) {
        y = thisYear - 1;
        const oldest = new Date(today); oldest.setDate(oldest.getDate() - PASSED_DAYS);
        for (; ; y++) { // the first year where the date is real and not long past
          const dd = d === null ? lastDay(y, m) : d;
          if (dd <= lastDay(y, m) && new Date(y, m, dd) >= (d === null ? today : oldest)) break;
          if (y > thisYear + 8) return false;
        }
      }
      if (d === null) d = lastDay(y, m);
      if (m < 0 || m > 11 || d < 1 || d > lastDay(y, m)) return false;
      found.push({ iso: iso(new Date(y, m, d)), end, monthOnly: !!monthOnly, noYear });
      return true;
    };
    // A year at position i: 2027, "twenty twenty seven" (20, 27) or, when allowed, a plain 27.
    const yearAt = (i, short) => {
      const t = T[i]; if (!t || t.n === undefined || t.ord) return null;
      if (okYear(t.n)) return { y: t.n, used: 1 };
      const u = T[i + 1];
      if (t.n === 20 && u && u.n !== undefined && !u.ord && okYear(2000 + u.n)) return { y: 2000 + u.n, used: 2 };
      if (short && okYear(2000 + t.n)) return { y: 2000 + t.n, used: 1 };
      return null;
    };

    const real = (y, m, d) => m >= 1 && m <= 12 && d >= 1 && d <= lastDay(y, m - 1);
    const numbersOnly = i => {
      const t = T[i], a = T[i + 1], plain = x => x && x.n !== undefined && !x.ord;
      const slashAt = k => T[k] && T[k].s;
      if (a && a.n !== undefined && a.n <= 31 && (!a.len || a.len <= 2)) {
        const y = yearAt(i + 2, true);
        if (y && !slashAt(i + 2 + y.used) && real(y.y, t.n, a.n)) return { y: y.y, m: t.n, d: a.n, end: i + 2 + y.used };
      }
      if (t.len === 4 && !okYear(t.n)) {
        const y = yearAt(i + 1, true), m = +t.str.slice(0, 2), d = +t.str.slice(2);
        if (y && !slashAt(i + 1 + y.used) && real(y.y, m, d)) return { y: y.y, m, d, end: i + 1 + y.used };
      }
      if (plain(a) && (a.len === 3 || a.len === 4) && !okYear(a.n)) {
        const y = 2000 + a.n % 100, d = Math.floor(a.n / 100);
        if (okYear(y) && real(y, t.n, d)) return { y, m: t.n, d, end: i + 2 };
      }
      // "3 2027": three twenty, twenty seven. The same words can mean March 2027.
      if (t.n >= 1 && t.n <= 12 && (!t.len || t.len <= 2) && a && a.len === 4 && okYear(a.n) && Math.floor(a.n / 100) === 20) {
        return { y: a.n, m: t.n, d: 20, end: i + 2, alt: iso(new Date(a.n, t.n, 0)) };
      }
      // "115 27" and "11527": cut the digits into month, day and year.
      const cuts = (digits, y, end) => {
        const ways = [];
        for (const ml of [1, 2]) {
          const dl = digits.length - ml; if (dl < 1 || dl > 2 || (dl === 1 && digits[ml] === '0')) continue;
          const m = +digits.slice(0, ml), d = +digits.slice(ml);
          if (okYear(y) && real(y, m, d)) ways.push({ y, m, d, end });
        }
        return ways;
      };
      const best = ways => {
        if (ways.length < 2) return ways[0] || null;
        // 11527 is January 15 or November 5. Take the soonest one still ahead, and say what else it could be.
        const day = w => new Date(w.y, w.m - 1, w.d);
        ways.sort((p, q) => (day(p) < today) - (day(q) < today) || day(p) - day(q));
        return { ...ways[0], alt: iso(day(ways[1])) };
      };
      if (t.len === 3) {
        const y = yearAt(i + 1, true);
        if (y && !slashAt(i + 1 + y.used)) return best(cuts(t.str, y.y, i + 1 + y.used));
      }
      // Four digits could be the start of a longer date, so wait until the phrase is finished.
      if (t.len >= 4 && t.len <= 8 && !okYear(t.n) && (t.len > 4 || final)) {
        return best([2, 4].flatMap(yl => cuts(t.str.slice(0, -yl), +t.str.slice(-yl) + (yl === 2 ? 2000 : 0), i + 1)));
      }
      // Split in an odd place, like "3-2727": put the digits back together and cut them again.
      if (final) {
        let k = i, digits = '';
        while (T[k] && (T[k].s || (T[k].n !== undefined && !T[k].ord))) { if (!T[k].s) digits += T[k].str || T[k].n; k++; }
        if (k > i + 1 && digits.length >= 5 && digits.length <= 8) {
          return best([2, 4].flatMap(yl => cuts(digits.slice(0, -yl), +digits.slice(-yl) + (yl === 2 ? 2000 : 0), k)));
        }
      }
      return null;
    };

    for (let i = 0; i < T.length;) {
      const t = T[i], a = T[i + 1], b = T[i + 2];

      if (t.m !== undefined) {
        let j = i + 1;
        if (T[j] && T[j].w === 'the') j++;
        const d = T[j];
        const y1 = yearAt(j, false);
        // "June 2027" is a month and year, but "June 20 27" written apart is the 20th.
        const apart = y1 && y1.used === 2 && (d.len || yearAt(j + 1, false));
        if (y1 && !apart && add(y1.y, t.m, null, j + y1.used, true)) {
          // Said out loud, "June 2027" and "June 20, 27" are the same words.
          if (Math.floor(y1.y / 100) === 20) found[found.length - 1].alt = iso(new Date(y1.y, t.m, 20));
          i = j + y1.used; continue;
        }
        if (d && d.n >= 1 && d.n <= 31) {
          const k = T[j + 1] && /^(of|in|and|year)$/.test(T[j + 1].w || '') ? j + 2 : j + 1;
          const y = T[k] && T[k].s ? null : yearAt(k, true);
          const monthNext = y && T[k + y.used] && T[k + y.used].s; // "January 9 1/20": the 1 isn't a year
          const end = (y && !monthNext ? k : j + 1) + (y && !monthNext ? y.used : 0);
          if (add(y && !monthNext ? y.y : null, t.m, d.n, end)) { i = end; continue; }
        }
        // "January 927" is how "January 9, 27" is sometimes written down
        if (d && (d.len === 3 || d.len === 4)) {
          const yy = 2000 + d.n % 100, dd = Math.floor(d.n / 100);
          if (okYear(yy) && add(yy, t.m, dd, j + 1)) { i = j + 1; continue; }
        }
        // A bare month counts only when that's all that was said ("may" and "march" are ordinary words)
        if (final && (!d || d.n === undefined) && T.filter(x => !/^(best|by|use|used|expires?|expiration|date|end|of|in|before|sell)$/.test(x.w || '')).length <= 1) add(null, t.m, null, i + 1, true);
        i++; continue;
      }

      // "9 January", "the 9th of January 2027"
      if (t.n >= 1 && t.n <= 31) {
        const k = a && a.w === 'of' ? i + 2 : i + 1;
        const mt = T[k];
        const nextDay = T[k + 1] && T[k + 1].n <= 31 && !yearAt(k + 1, false); // "...9 January 20" is a day then a new date
        if (mt && mt.m !== undefined && (t.ord || !nextDay)) {
          const y = yearAt(k + 1, false), end = k + 1 + (y ? y.used : 0);
          if (add(y ? y.y : null, mt.m, t.n, end)) { i = end; continue; }
        }
      }

      // 1/9, 1/9/27, 1/9/2027, 6/2027
      if (t.n >= 1 && t.n <= 12 && a && a.s && b && b.n !== undefined) {
        if (okYear(b.n)) { // 3/2027 is a month and year, or three twenty, twenty seven
          add(b.n, t.n - 1, null, i + 3, true);
          if (Math.floor(b.n / 100) === 20) found[found.length - 1].alt = iso(new Date(b.n, t.n - 1, 20));
          i += 3; continue;
        }
        if ((b.len === 3 || b.len === 4) && okYear(2000 + b.n % 100) && add(2000 + b.n % 100, t.n - 1, Math.floor(b.n / 100), i + 3)) { i += 3; continue; } // "3-2727"
        const y = T[i + 3] && T[i + 3].s ? yearAt(i + 4, true) : null;
        const loose = !y && !(T[i + 3] && T[i + 3].s) && !(T[i + 4] && T[i + 4].s) ? yearAt(i + 3, true) : null; // "12/31 26"
        if (loose && add(loose.y, t.n - 1, b.n, i + 3 + loose.used)) { i += 3 + loose.used; continue; }
        const end = i + 3 + (y ? 1 + y.used : 0);
        if (add(y ? y.y : null, t.n - 1, b.n, end)) { i = end; continue; }
      }

      // Numbers only, always with a year: "12 31 26". Phones may also write it 1231 26, 12 3126 or 123126.
      if (t.n !== undefined && !t.ord) {
        const num = numbersOnly(i);
        if (num && add(num.y, num.m - 1, num.d, num.end)) { if (num.alt) found[found.length - 1].alt = num.alt; i = num.end; continue; }
      }

      const ahead = (n, unit) => {
        const d = new Date(today);
        if (unit === 'day') d.setDate(d.getDate() + n);
        else if (unit === 'week') d.setDate(d.getDate() + n * 7);
        else { const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n * (unit === 'year' ? 12 : 1)); d.setDate(Math.min(day, lastDay(d.getFullYear(), d.getMonth()))); }
        return d;
      };
      const put = (d, end) => { found.push({ iso: iso(d), end }); i = end; };
      const unit = x => { const m = x && /^(day|week|month|year)s?$/.exec(x.w || ''); return m && m[1]; };
      if (t.n >= 1 && t.n <= 60 && unit(a)) { put(ahead(t.n, unit(a)), i + 2); continue; }
      if (t.w === 'next' && unit(a)) { put(ahead(1, unit(a)), i + 2); continue; }
      if (t.w === 'a' && unit(a)) { put(ahead(1, unit(a)), i + 2); continue; }
      if (t.w === 'today') { put(today, i + 1); continue; }
      if (t.w === 'tomorrow') { put(ahead(1, 'day'), i + 1); continue; }
      const wd = DAYS.indexOf(t.w);
      if (wd >= 0) { // skip the weekday in "Saturday January 9"
        if (!(a && (a.m !== undefined || a.w === 'the' || a.n !== undefined))) { put(ahead(((wd - today.getDay() + 7) % 7) || 7, 'day'), i + 1); continue; }
      }
      i++;
    }
    return found;
  }

  root.findDates = findDates;
  if (typeof module !== 'undefined') module.exports = { findDates };
})(typeof window !== 'undefined' ? window : globalThis);
