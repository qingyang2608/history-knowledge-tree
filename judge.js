/* 问答题自动判分：离线关键词匹配（不联网、不调用外部服务）
   用法：window.__JUDGE.judgeQa(题目对象, 用户答案文本) -> { got, total, pct, points:[{i,state(2满/1半/0无),ratio,gain,full}], empty }
   说明：结果用于自评参考，学生可在界面上点击得分点手动改判。 */
window.__JUDGE = (function () {
  /* 常见同义表达归一：把不同说法映射到同一“标准词”，减少措辞差异导致的误判 */
  var SYN = [
    [/以人民为中心的发展思想|以人民为中心|人民至上|人民为中心/g, '以人民为中心'],
    [/中国共产党领导|党的领导/g, '党的领导'],
    [/依法治国|法治国家|法治社会/g, '法治'],
    [/创新驱动发展战略|科技创新|自主创新/g, '科技创新'],
    [/绿水青山就是金山银山|生态文明建设/g, '生态文明'],
    [/中华民族共同体意识|中华民族共同体/g, '民族共同体'],
    [/人类命运共同体|命运共同体/g, '命运共同体'],
    [/全过程人民民主/g, '人民民主'],
    [/人民代表大会制度/g, '人大制度'],
    [/基层群众自治制度/g, '基层自治'],
    [/社会主义核心价值观/g, '核心价值观'],
    [/中华优秀传统文化|优秀传统文化/g, '传统文化'],
    [/总体国家安全观/g, '国家安全'],
    [/尊重和保障人权/g, '人权'],
    [/从严治党/g, '从严治党'],
    [/不但|不仅|不只/g, '不仅'],
    [/抗日战争|全民族抗战|抗战/g, '抗日战争'],
    [/甲午中日战争|甲午战争/g, '甲午战争'],
    [/社会主义改造|三大改造/g, '三大改造'],
    [/第一个五年计划|一五计划/g, '一五计划'],
    [/家庭联产承包责任制|包产到户/g, '家庭联产承包责任制'],
    [/中共十一届三中全会|十一届三中全会/g, '十一届三中全会'],
    [/丝绸之路经济带|一带一路/g, '一带一路'],
    [/中华人民共和国成立|新中国成立/g, '新中国成立']
  ];

  function norm(s) {
    s = String(s == null ? '' : s);
    s = s.replace(/[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳]/g, '');
    s = s.replace(/[（(]\s*[0-9一二三四五六七八九十]+\s*[)）]/g, '');
    s = s.replace(/[，。、；：？！“”‘’"'（）()【】\[\]《》〈〉<>—–\-…·.,;:?!~～\s\u3000]/g, '');
    for (var i = 0; i < SYN.length; i++) s = s.replace(SYN[i][0], SYN[i][1]);
    return s;
  }

  /* 把一个得分点拆成若干“匹配单元”（短语） */
  function unitsOf(pt) {
    var t = String(pt || '');
    t = t.replace(/^[^：:，。；]{1,10}[：:]\s*/, '');
    t = t.replace(/[（(]\s*/g, '').replace(/\s*[）)]/g, '');
    t = t.replace(/[“”"‘’']/g, '');
    var raw = t.split(/[、，,；;+＋\/／]|以及|并且|同时|而且|还有/);
    var out = [];
    raw.forEach(function (u) {
      u = norm(u);
      if (u.length >= 2) out.push(u);
    });
    if (!out.length) {
      var f = norm(t);
      if (f) out.push(f);
    }
    return out;
  }

  /* 单元在用户答案中的覆盖率：短词要求原样出现；长短语按 2-gram 命中比例 */
  function cover(unit, user) {
    if (!unit || !user) return 0;
    if (user.indexOf(unit) >= 0) return 1;
    if (unit.length <= 3) return 0;
    var hit = 0, tot = 0, seen = {};
    for (var i = 0; i < unit.length - 1; i++) {
      var b = unit.slice(i, i + 2);
      if (seen[b]) continue;
      seen[b] = 1; tot++;
      if (user.indexOf(b) >= 0) hit++;
    }
    return tot ? hit / tot : 0;
  }

  /* 参考文本被用户覆盖的比例（bigram 覆盖率） */
  function refCover(refNorm, user) {
    if (!refNorm || !user) return 0;
    if (user.indexOf(refNorm) >= 0) return 1;
    if (refNorm.length <= 3) return 0;
    var hit = 0, tot = 0, seen = {};
    for (var i = 0; i < refNorm.length - 1; i++) {
      var b = refNorm.slice(i, i + 2);
      if (seen[b]) continue;
      seen[b] = 1; tot++;
      if (user.indexOf(b) >= 0) hit++;
    }
    return tot ? hit / tot : 0;
  }

  /* ---------- 参考答案分句 + 与得分点对齐（DP 顺序分组） ---------- */
  function splitRef(ans) {
    var s = String(ans || '').trim();
    if (!s) return [];
    var marks = s.match(/[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯]/g);
    var parts;
    if (marks && marks.length >= 2) {
      parts = s.split(/(?=[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯])/);
    } else {
      parts = s.split(/[。；;！？!?]/);
    }
    parts = parts.map(function (x) { return x.replace(/^[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯]\s*/, '').trim(); })
      .filter(function (x) { return norm(x).length >= 2; });
    return parts;
  }
  function refine(parts) {
    var out = [];
    parts.forEach(function (p) {
      p.split(/[，,。；;！？!?]/).forEach(function (x) { x = x.trim(); if (norm(x).length >= 2) out.push(x); });
    });
    return out;
  }
  function alignRef(pts, ans) {
    var parts = splitRef(ans);
    if (!parts.length || !pts.length) return pts.map(function () { return ''; });
    var k = pts.length;
    if (parts.length < k) parts = refine(parts);
    var n = parts.length;
    if (n < k) return pts.map(function () { return ''; });
    var np = parts.map(norm), npPts = pts.map(function (p) { return norm(p); });
    var NEG = -1e9;
    var dp = [], cut = [], i, j, t;
    for (i = 0; i <= k; i++) { dp.push(new Array(n + 1).fill(NEG)); cut.push(new Array(n + 1).fill(-1)); }
    dp[0][0] = 0;
    for (i = 1; i <= k; i++) {
      for (j = i; j <= n; j++) {
        for (t = i - 1; t < j; t++) {
          if (dp[i - 1][t] <= NEG / 2) continue;
          var seg = np.slice(t, j).join('');
          var c = refCover(npPts[i - 1], seg);
          var want = (i - 0.5) / k, have = ((t + j - 1) / 2 + 0.5) / n;
          var sc = dp[i - 1][t] + c + 0.12 * (1 - Math.abs(want - have));
          if (sc > dp[i][j]) { dp[i][j] = sc; cut[i][j] = t; }
        }
      }
    }
    var out = new Array(k), end = n;
    for (i = k; i >= 1; i--) {
      var st = cut[i][end];
      out[i - 1] = parts.slice(st, end).join('；');
      end = st;
    }
    return out;
  }

  function judgePoint(pt, refText, user) {
    var units = unitsOf(pt);
    var totalW = 0, hitW = 0;
    units.forEach(function (u) {
      var w = u.length <= 3 ? 0.7 : 1;
      totalW += w; hitW += w * cover(u, user);
    });
    var r1 = totalW ? hitW / totalW : 0;
    var r2 = refText ? refCover(norm(refText), user) : 0;
    return Math.max(r1, r2);
  }

  function stateOf(ratio) { return ratio >= 0.62 ? 2 : ratio >= 0.34 ? 1 : 0; }

  function judgeQa(w, userText) {
    var user = norm(userText);
    var pts = (w.pts || []).map(function (p) { return p[0]; });
    var refs = alignRef(pts, w.ans || '');
    var total = 0, got = 0, points = [];
    (w.pts || []).forEach(function (p, i) {
      var full = p[1] || 0;
      var ratio = user ? judgePoint(p[0], refs[i] || '', user) : 0;
      var st = stateOf(ratio);
      var gain = st === 2 ? full : st === 1 ? Math.floor(full / 2) : 0;
      total += full; got += gain;
      points.push({ i: i, state: st, ratio: Math.round(ratio * 100), gain: gain, full: full, ref: refs[i] || '' });
    });
    return { got: got, total: total, pct: total ? Math.round(got / total * 100) : 0, points: points, empty: !user };
  }

  return { judgeQa: judgeQa, _norm: norm, _units: unitsOf, _align: alignRef };
})();
