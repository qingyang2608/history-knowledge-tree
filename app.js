/* 初中历史知识树 · 交互逻辑 v2（闯关 + 成长值 + 成就） */
(function () {
  'use strict';

  var ROOT = [
    { id: 'cn-ancient', t: '中国古代史', era: '约170万年前—1840年', icon: '🐉', children: window.__D1.concat(window.__D2) },
    { id: 'cn-modern', t: '中国近代史', era: '1840年—1949年', icon: '🚂', children: window.__D3 },
    { id: 'cn-contemp', t: '中国现代史', era: '1949年至今', icon: '🌟', children: window.__D4 },
    { id: 'world', t: '世界史', era: '约前3500年—至今', icon: '🌍', children: window.__D5 }
  ];

  var WENDA = window.__WD || [];

  var GROUP_ICON = {
    __g1: '🦴', __g2: '🏺', __g3: '🏯', __g4: '⚔️', __g5: '🏛️', __g6: '🧭', __g7: '👑', __g8: '🚢',
    __g9: '🔥', __g10: '🚩', __g11: '🌅', __g12: '🔧', __g13: '🚀', __g14: '🗿', __g15: '⚗️', __g16: '🛰️'
  };

  var STORE_KEY = 'histree_state_v2';
  var LEGACY_KEY = 'histree_progress_v1';

  var LEVELS = [
    { xp: 0, icon: '🌱', name: '蒙学童生' },
    { xp: 120, icon: '📖', name: '秀才' },
    { xp: 300, icon: '🖋️', name: '举人' },
    { xp: 520, icon: '🎓', name: '贡士' },
    { xp: 800, icon: '🏅', name: '进士' },
    { xp: 1150, icon: '🌸', name: '探花' },
    { xp: 1500, icon: '🥈', name: '榜眼' },
    { xp: 1900, icon: '👑', name: '状元' }
  ];

  var BADGES = [
    { id: 'first', icon: '🐣', name: '初试啼声', desc: '答对第一道题', chk: function (s) { return s.correct >= 1; } },
    { id: 'streak3', icon: '🔥', name: '三连击', desc: '连续答对 3 题', chk: function (s) { return s.bestStreak >= 3; } },
    { id: 'streak5', icon: '⚡', name: '五连绝世', desc: '连续答对 5 题', chk: function (s) { return s.bestStreak >= 5; } },
    { id: 'explorer', icon: '🧭', name: '行者无疆', desc: '浏览 30 个知识点', chk: function (s, c) { return c.seen >= 30; } },
    { id: 'lvl1', icon: '🚩', name: '首战告捷', desc: '通关任意一个时期', chk: function (s, c) { return c.cleared >= 1; } },
    { id: 'lvl5', icon: '🗺️', name: '五关连破', desc: '通关 5 个时期', chk: function (s, c) { return c.cleared >= 5; } },
    { id: 'master10', icon: '🌿', name: '小有所成', desc: '熟练掌握 10 个知识点', chk: function (s, c) { return c.good >= 10; } },
    { id: 'master30', icon: '📚', name: '学富五车', desc: '熟练掌握 30 个知识点', chk: function (s, c) { return c.good >= 30; } },
    { id: 'perfect', icon: '📜', name: '满分卷', desc: '一次 5 题以上的测试全部答对', chk: function (s) { return (s.perfectRuns || 0) >= 1; } },
    { id: 'fifty', icon: '⚒️', name: '五十题斩', desc: '累计答对 50 题', chk: function (s) { return s.correct >= 50; } },
    { id: 'hundred', icon: '🗡️', name: '百题斩', desc: '累计答对 100 题', chk: function (s) { return s.correct >= 100; } },
    { id: 'xueba', icon: '👑', name: '状元及第', desc: '成长值达到 1900 XP', chk: function (s) { return s.xp >= 1900; } },
    { id: 'mk3', icon: '🩹', name: '错题终结者', desc: '攻克 3 道错题（连对 3 次）', chk: function (s, c) { return c.masteredMistakes >= 3; } },
    { id: 'mk10', icon: '🧹', name: '错题清道夫', desc: '攻克 10 道错题', chk: function (s, c) { return c.masteredMistakes >= 10; } },
    { id: 'qa1', icon: '✍️', name: '笔下有神', desc: '一道问答题自评得分率达 80%', chk: function (s, c) { return c.qaGood >= 1; } },
    { id: 'qa5', icon: '📜', name: '答题圣手', desc: '5 道问答题拿到满分', chk: function (s, c) { return c.qaPerfect >= 5; } }
  ];

  var S = {
    view: 'map',
    sel: null,
    filter: 'all',
    query: '',
    collapsed: {},
    state: null,
    quiz: null,
    nodeMap: {},
    groupMap: {},
    leaves: [],
    groups: [],
    qas: [],
    qaById: {},
    qaByLeaf: {}
  };

  /* ---------- 工具 ---------- */
  function $(sel, el) { return (el || document).querySelector(sel); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* 书名、年份、引号词自动加粗着色，扫读更快 */
  function rich(text) {
    var s = esc(text);
    s = s.replace(/《([^》]{1,26})》/g, '<b class="k-book">《$1》</b>');
    s = s.replace(/(公元前?\d+年(?:代)?|公元前?\d+世纪(?:[七八九]十年代)?|\d{1,4}年)/g, '<b class="k-num">$1</b>');
    s = s.replace(/“([^”]{1,26})”/g, '<b class="k-term">“$1”</b>');
    return s;
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function levelInfo(xp) {
    var i = 0;
    for (var k = 0; k < LEVELS.length; k++) if (xp >= LEVELS[k].xp) i = k;
    var cur = LEVELS[i], next = LEVELS[i + 1] || null;
    var pct = next ? Math.min(100, Math.round((xp - cur.xp) / (next.xp - cur.xp) * 100)) : 100;
    return { i: i, cur: cur, next: next, pct: pct };
  }

  /* ---------- 存档 ---------- */
  function freshState() {
    return { v: 2, nodes: {}, xp: 0, streak: 0, bestStreak: 0, correct: 0, answered: 0, perfectRuns: 0, badges: {}, levels: {}, mistakes: {}, qa: {} };
  }
  function loadProgress() {
    var st = null;
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) st = JSON.parse(raw);
    } catch (e) { st = null; }
    if (!st) {
      st = freshState();
      try {
        var old = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null');
        if (old && typeof old === 'object') {
          Object.keys(old).forEach(function (k) {
            if (old[k] && typeof old[k] === 'object' && ('r' in old[k] || 'w' in old[k])) st.nodes[k] = old[k];
          });
        }
      } catch (e2) { }
    }
    var base = freshState();
    Object.keys(base).forEach(function (k) { if (!(k in st)) st[k] = base[k]; });
    S.state = st;
  }
  function saveProgress() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S.state)); } catch (e) { }
  }
  function pget(id) {
    if (!S.state.nodes[id]) S.state.nodes[id] = { r: 0, w: 0, seen: false };
    return S.state.nodes[id];
  }
  function mastery(id) {
    var p = S.state.nodes[id];
    var tot = p ? p.r + p.w : 0;
    if (!tot) return { level: 'new', label: '未测', acc: 0, tot: 0 };
    var acc = p.r / tot;
    if (acc >= 0.8 && tot >= 2) return { level: 'good', label: '熟练', acc: acc, tot: tot };
    if (acc >= 0.6) return { level: 'ok', label: '掌握', acc: acc, tot: tot };
    return { level: 'bad', label: '薄弱', acc: acc, tot: tot };
  }
  function counts() {
    var s = S.state, good = 0, seen = 0, cleared = 0;
    S.leaves.forEach(function (l) {
      if (mastery(l.id).level === 'good') good++;
      var p = s.nodes[l.id];
      if (p && p.seen) seen++;
    });
    Object.keys(s.levels).forEach(function (k) { if (s.levels[k] && s.levels[k].stars > 0) cleared++; });
    var pendingMistakes = 0, masteredMistakes = 0;
    Object.keys(s.mistakes || {}).forEach(function (k) { var m = s.mistakes[k]; if (!m) return; if (m.mastered) masteredMistakes++; else pendingMistakes++; });
    var qaGood = 0, qaPerfect = 0, qaDone = 0;
    Object.keys(s.qa || {}).forEach(function (k) {
      var r = s.qa[k]; if (!r || !r.tries) return;
      qaDone++;
      if (r.best >= 80) qaGood++;
      if (r.best >= 100) qaPerfect++;
    });
    return { good: good, seen: seen, cleared: cleared, pendingMistakes: pendingMistakes, masteredMistakes: masteredMistakes, qaGood: qaGood, qaPerfect: qaPerfect, qaDone: qaDone };
  }
  function stars(n) {
    var s = '';
    for (var i = 0; i < 3; i++) s += i < n ? '★' : '☆';
    return s;
  }
  function starLabel(n) { return n >= 3 ? '高频必考' : n === 2 ? '常考重点' : '了解识记'; }
  function levelStars(starsN) {
    var s = '';
    for (var i = 0; i < 3; i++) s += i < starsN ? '<b>★</b>' : '☆';
    return s;
  }

  /* ---------- 构建模型 ---------- */
  function build() {
    S.leaves = []; S.groups = []; S.groupMap = {};
    var gi = 0;
    ROOT.forEach(function (block) {
      S.nodeMap[block.id] = { data: block, type: 'block' };
      block.children.forEach(function (g) {
        gi++;
        var entry = { data: g, block: block, index: gi, icon: GROUP_ICON[g.id] || '📌', leaves: g.children };
        S.groups.push(entry);
        S.groupMap[g.id] = entry;
        S.nodeMap[g.id] = { data: g, type: 'group', block: block };
        g.children.forEach(function (leaf) {
          leaf._block = block;
          leaf._group = g;
          leaf._idx = S.leaves.length;
          S.leaves.push(leaf);
          S.nodeMap[leaf.id] = { data: leaf, type: 'leaf', block: block, group: g };
        });
      });
    });
    S.qas = []; S.qaById = {}; S.qaByLeaf = {};
    WENDA.forEach(function (w) {
      var ent = S.nodeMap[w.leaf];
      if (!ent || ent.type !== 'leaf') return;
      w._leaf = ent.data;
      S.qas.push(w);
      S.qaById[w.id] = w;
      (S.qaByLeaf[w.leaf] = S.qaByLeaf[w.leaf] || []).push(w);
    });
  }

  /* ---------- 筛选 ---------- */
  function matchFilter(leaf) {
    var m = mastery(leaf.id);
    if (S.filter === 'star3') return leaf.star >= 3;
    if (S.filter === 'weak') return m.level !== 'good';
    if (S.filter === 'mastered') return m.level === 'good';
    return true;
  }
  function matchQuery(leaf) {
    var q = S.query.trim().toLowerCase();
    if (!q) return true;
    var qaText = (S.qaByLeaf[leaf.id] || []).map(function (w) {
      return [w.type || '', w.mat || '', w.q, w.ans, w.pts.map(function (p) { return p[0]; }).join(' ')].join(' ');
    }).join(' ');
    var hay = [leaf.t, leaf.era, leaf.sum, leaf.tip || '', leaf.pts.join(' '), leaf.qs.map(function (x) { return x.q; }).join(' '), qaText].join(' ').toLowerCase();
    return hay.indexOf(q) >= 0;
  }
  function visibleGroups() {
    var out = [];
    ROOT.forEach(function (block) {
      var gs = [];
      block.children.forEach(function (g) {
        var ls = g.children.filter(function (l) { return matchFilter(l) && matchQuery(l); });
        if (ls.length) gs.push({ group: g, leaves: ls });
      });
      if (gs.length) out.push({ block: block, groups: gs });
    });
    return out;
  }

  /* ---------- 渲染：顶栏 ---------- */
  function renderStats() {
    var c = counts();
    var tot = S.state.answered;
    var acc = tot ? Math.round(S.state.correct / tot * 100) : 0;
    $('#stats').innerHTML = '' +
      '<div class="stat"><b>' + S.leaves.length + '</b><span>知识点</span></div>' +
      '<div class="stat"><b>' + c.seen + '</b><span>已浏览</span></div>' +
      '<div class="stat"><b>' + (tot ? acc + '%' : '—') + '</b><span>答题正确率</span></div>' +
      '<div class="stat"><b>' + c.good + '</b><span>熟练掌握</span></div>';
    var mc = $('#mcount');
    if (mc) { mc.textContent = c.pendingMistakes; mc.style.display = c.pendingMistakes ? 'inline-flex' : 'none'; }
  }
  function renderLevel() {
    var lv = levelInfo(S.state.xp);
    $('#levelbox').innerHTML = '' +
      '<div class="lvl-top"><span class="lvl-icon">' + lv.cur.icon + '</span><b>' + lv.cur.name + '</b>' +
      '<span class="lvl-xp">' + S.state.xp + (lv.next ? ' / ' + lv.next.xp : '') + ' XP</span></div>' +
      '<div class="lvl-bar"><i style="width:' + lv.pct + '%"></i></div>';
  }
  function renderTabs() {
    document.querySelectorAll('.vtab').forEach(function (b) { b.classList.toggle('on', b.dataset.view === S.view || (S.view === 'node' && b.dataset.view === 'tree')); });
  }

  /* ---------- 渲染：知识树 ---------- */
  function renderTree() {
    var data = visibleGroups();
    var host = $('#tree');
    var keepTop = host.scrollTop;
    if (!data.length) {
      host.innerHTML = '<div class="empty-tree">没有匹配的知识点。<br>换个关键词，或把筛选调回“全部”。</div>';
      return;
    }
    var html = '';
    data.forEach(function (b) {
      var blockOpen = !S.collapsed['B:' + b.block.id];
      var leafCount = 0;
      b.groups.forEach(function (x) { leafCount += x.leaves.length; });
      html += '<div class="t-block' + (blockOpen ? '' : ' closed') + '">';
      html += '<button class="t-blockhead" data-toggle="B:' + b.block.id + '">' +
        '<span class="caret">▾</span><span class="t-blockname">' + b.block.icon + ' ' + esc(b.block.t) + '</span>' +
        '<span class="t-count">' + leafCount + '</span></button>';
      html += '<div class="t-blockbody">';
      b.groups.forEach(function (x) {
        var gOpen = !S.collapsed['G:' + x.group.id];
        var gEntry = S.groupMap[x.group.id];
        html += '<div class="t-group' + (gOpen ? '' : ' closed') + '">';
        html += '<button class="t-grouphead" data-toggle="G:' + x.group.id + '">' +
          '<span class="caret">▾</span><span class="t-groupname">' + (gEntry ? gEntry.icon : '📌') + ' ' + esc(x.group.t) + '</span>' +
          '<span class="t-era">' + esc(x.group.era) + '</span></button>';
        html += '<ul class="t-leaves">';
        x.leaves.forEach(function (l) {
          var m = mastery(l.id);
          var active = S.sel === l.id ? ' active' : '';
          html += '<li class="t-leaf' + active + '" data-id="' + l.id + '">' +
            '<span class="dot dot-' + m.level + '"></span>' +
            '<span class="t-name">' + esc(l.t) + '</span>' +
            '<span class="t-star s' + l.star + '" title="' + starLabel(l.star) + '">' + stars(l.star) + '</span>' +
            '</li>';
        });
        html += '</ul></div>';
      });
      html += '</div></div>';
    });
    host.innerHTML = html;
    host.scrollTop = keepTop;
  }

  /* ---------- 渲染：闯关地图 ---------- */
  function nextLevelEntry() {
    for (var i = 0; i < S.groups.length; i++) {
      var rec = S.state.levels[S.groups[i].data.id];
      if (!rec || !rec.stars) return S.groups[i];
    }
    for (var j = 0; j < S.groups.length; j++) {
      var r2 = S.state.levels[S.groups[j].data.id];
      if (r2 && r2.stars < 3) return S.groups[j];
    }
    return S.groups[0];
  }
  function renderMap() {
    var host = $('#detail');
    var c = counts();
    var lv = levelInfo(S.state.xp);
    var tot = S.state.answered;
    var acc = tot ? Math.round(S.state.correct / tot * 100) : 0;
    var nextG = nextLevelEntry();

    var html = '' +
      '<div class="map-hero">' +
      '<div>' +
      '<p class="map-kicker">闯关模式 · 共 16 关</p>' +
      '<h1>从元谋人打到世界多极化，一关一关啃下来</h1>' +
      '<p class="map-sub">每关抽 6 道题：正确率 ≥80% 得 ★★★，≥60% 得 ★★，≥40% 得 ★。答对加成长值，连对还有额外加成；答错当场给解析，并把该知识点自动标成“薄弱”。另有 ' + S.qas.length + ' 道材料问答题，写完后对照参考答案、逐个勾选得分点自评。</p>' +
      '<div class="hero-actions">' +
      '<button class="btn primary big" data-act="continue">▶ 继续闯关：' + esc(nextG.data.t) + '</button>' +
      '<button class="btn big" data-act="open-qa">✍️ 问答题（' + S.qas.length + ' 题 · 带得分点）</button>' +
      '<button class="btn big" data-act="random-node">🎲 随机抽个考点</button>' +
      '</div></div>' +
      '<div class="map-stats">' +
      '<div class="mstat"><b>' + c.cleared + '/16</b><span>已通关</span></div>' +
      '<div class="mstat"><b>' + acc + '%</b><span>答题正确率</span></div>' +
      '<div class="mstat"><b>' + S.state.bestStreak + '</b><span>最佳连击</span></div>' +
      '<div class="mstat"><b>' + lv.cur.icon + '</b><span>' + lv.cur.name + '</span></div>' +
      '</div></div>';

    ROOT.forEach(function (block) {
      var gs = S.groups.filter(function (g) { return g.block.id === block.id; });
      var cleared = 0, good = 0, total = 0;
      gs.forEach(function (g) {
        var rec = S.state.levels[g.data.id];
        if (rec && rec.stars > 0) cleared++;
        g.leaves.forEach(function (l) { total++; if (mastery(l.id).level === 'good') good++; });
      });
      html += '<section class="map-block">' +
        '<div class="mb-head"><span class="mb-icon">' + block.icon + '</span><h3>' + esc(block.t) + '</h3>' +
        '<span class="mb-era">' + esc(block.era) + '</span>' +
        '<span class="mb-prog">通关 ' + cleared + '/' + gs.length + ' · 熟练 ' + good + '/' + total + '</span></div>' +
        '<div class="lv-grid">';
      gs.forEach(function (g) {
        var rec = S.state.levels[g.data.id] || { stars: 0, acc: 0, plays: 0 };
        var goodN = 0;
        g.leaves.forEach(function (l) { if (mastery(l.id).level === 'good') goodN++; });
        var pct = Math.round(goodN / g.leaves.length * 100);
        html += '<div class="lv-card' + (rec.stars > 0 ? ' done' : '') + '">' +
          '<div class="lv-top"><span class="lv-no">第 ' + g.index + ' 关</span><span class="lv-icon">' + g.icon + '</span>' +
          '<span class="lv-stars" title="闯关评级">' + levelStars(rec.stars) + '</span></div>' +
          '<h4>' + esc(g.data.t) + '</h4>' +
          '<div class="lv-era">' + esc(g.data.era) + '</div>' +
          '<div class="lv-meta">' + g.leaves.length + ' 个知识点 · 熟练 ' + goodN + (rec.plays ? ' · 最高 ' + rec.acc + '%' : '') + '</div>' +
          '<div class="lv-prog"><i style="width:' + pct + '%"></i></div>' +
          '<div class="lv-btns">' +
          '<button class="btn primary sm" data-act="level-quiz" data-group="' + g.data.id + '">开始闯关</button>' +
          '<button class="btn ghost sm" data-act="level-open" data-group="' + g.data.id + '">看考点</button>' +
          '</div></div>';
      });
      html += '</div></section>';
    });
    host.innerHTML = html;
  }

  /* ---------- 渲染：节点详情 ---------- */
  function qaTotal(w) { var t = 0; w.pts.forEach(function (p) { t += p[1]; }); return t; }
  function qaScoreLabel(pct) { return pct >= 100 ? '满分' : pct >= 80 ? '优秀' : pct >= 60 ? '及格' : '待补'; }
  function qaAnswerHtml(w) {
    return '<div class="qa-ans" hidden>' +
      '<div class="qa-ans-label">参考答案</div>' +
      '<div class="qa-ans-text">' + rich(w.ans) + '</div>' +
      '<div class="qa-ans-label">得分点（共 ' + qaTotal(w) + ' 分）</div>' +
      '<ul class="qa-pts">' + w.pts.map(function (p, i) {
        return '<li><span class="qa-pt-no">' + (i + 1) + '</span><span class="qa-pt-txt">' + rich(p[0]) + '</span><span class="qa-pt-sc">' + p[1] + ' 分</span></li>';
      }).join('') + '</ul>' +
      (w.tip ? '<div class="qa-tip">💡 ' + rich(w.tip) + '</div>' : '') +
      '</div>';
  }
  function renderNodeQa(leaf) {
    var list = S.qaByLeaf[leaf.id] || [];
    if (!list.length) return '';
    return '<div class="sec"><h3>问答题 · 参考答案与得分点</h3>' +
      list.map(function (w) {
        var rec = S.state.qa[w.id];
        var best = rec && rec.tries ? '<span class="qa-best">最佳 ' + Math.round(rec.best / 100 * qaTotal(w)) + '/' + qaTotal(w) + ' 分</span>' : '';
        return '<div class="qa-card" data-qa="' + w.id + '">' +
          '<div class="qa-top"><span class="qa-type">' + esc(w.type || '简答题') + '</span>' + best + '</div>' +
          (w.mat ? '<div class="qa-mat">' + rich(w.mat) + '</div>' : '') +
          '<div class="qa-q">' + rich(w.q) + '</div>' +
          '<button class="btn ghost sm qa-toggle" data-act="toggle-qa-ans">查看参考答案与得分点 ▾</button>' +
          qaAnswerHtml(w) + '</div>';
      }).join('') + '</div>';
  }
  function renderDetail() {
    if (S.view === 'map') { renderMap(); return; }
    if (!S.sel) S.sel = S.leaves[0].id;
    var host = $('#detail');
    var n = S.nodeMap[S.sel];
    if (!n || n.type !== 'leaf') { S.sel = S.leaves[0].id; n = S.nodeMap[S.sel]; }
    var leaf = n.data;
    var m = mastery(leaf.id);
    var idx = leaf._idx;
    var prev = idx > 0 ? S.leaves[idx - 1] : null;
    var next = idx < S.leaves.length - 1 ? S.leaves[idx + 1] : null;

    var ptsHtml = leaf.pts.map(function (p) {
      var isExam = p.charAt(0) === '★';
      var text = isExam ? p.slice(1) : p;
      return '<li class="' + (isExam ? 'exam' : '') + '">' + (isExam ? '<span class="badge-exam">中考重点</span>' : '') + rich(text) + '</li>';
    }).join('');

    var relHtml = '';
    if (leaf.rel && leaf.rel.length) {
      relHtml = '<div class="sec"><h3>关联知识点</h3><div class="rels">' +
        leaf.rel.map(function (r) {
          return '<button class="rel-chip" data-jump="' + r[0] + '"><span class="rel-title">' + esc(S.nodeMap[r[0]].data.t) + '</span><span class="rel-why">' + esc(r[1]) + '</span></button>';
        }).join('') + '</div></div>';
    }

    var nodeQas = S.qaByLeaf[leaf.id] || [];
    host.innerHTML = '' +
      '<div class="crumb"><button class="backmap" data-act="view" data-view="map">← 闯关地图</button><i>/</i><span>' + leaf._block.icon + ' ' + esc(leaf._block.t) + '</span><i>/</i><span>' + esc(leaf._group.t) + '</span><i>/</i><span class="crumb-cur">第 ' + (idx + 1) + ' 节</span></div>' +
      '<div class="detail-head">' +
      '<div>' +
      '<h2>' + esc(leaf.t) + '</h2>' +
      '<div class="meta"><span class="era">🕰 ' + esc(leaf.era) + '</span>' +
      '<span class="star-tag s' + leaf.star + '">' + stars(leaf.star) + ' ' + starLabel(leaf.star) + '</span>' +
      '<span class="mastery-tag m-' + m.level + '">' + m.label + (m.tot ? '（' + Math.round(m.acc * 100) + '% · ' + m.tot + '题）' : '') + '</span>' +
      '</div></div>' +
      '<div class="detail-actions">' +
      (nodeQas.length ? '<button class="btn" data-act="qa-node">✍️ 练本节问答（' + nodeQas.length + '题）</button>' : '') +
      '<button class="btn primary" data-act="practice-node">⚔️ 随堂练习（' + leaf.qs.length + '题）</button>' +
      '</div></div>' +
      '<p class="summary">' + rich(leaf.sum) + '</p>' +
      '<div class="sec"><h3>核心考点</h3><ul class="points">' + ptsHtml + '</ul></div>' +
      (leaf.tip ? '<div class="tipbox"><b>💡 易错点拨</b><p>' + rich(leaf.tip) + '</p></div>' : '') +
      relHtml +
      renderNodeQa(leaf) +
      '<div class="pager">' +
      (prev ? '<button class="btn ghost" data-jump="' + prev.id + '">← ' + esc(prev.t) + '</button>' : '<span></span>') +
      (next ? '<button class="btn ghost right" data-jump="' + next.id + '">' + esc(next.t) + ' →</button>' : '<span></span>') +
      '</div>';
  }

  /* ---------- 选中节点 ---------- */
  function selectNode(id, opts) {
    var n = S.nodeMap[id];
    if (!n || n.type === 'block') return;
    if (n.type === 'group') { toggleGroup('G:' + id); return; }
    S.view = 'node';
    S.sel = id;
    pget(id).seen = true;
    saveProgress();
    delete S.collapsed['B:' + n.block.id];
    delete S.collapsed['G:' + n.group.id];
    checkBadges();
    renderAll();
    if (!opts || !opts.noScroll) {
      var el = $('#detail'); if (el) el.scrollTop = 0;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    var li = document.querySelector('.t-leaf[data-id="' + id + '"]');
    if (li && li.scrollIntoView) li.scrollIntoView({ block: 'nearest' });
  }
  function toggleGroup(key) { S.collapsed[key] = !S.collapsed[key]; renderTree(); }
  function renderAll() { renderStats(); renderLevel(); renderTabs(); renderTree(); renderDetail(); }

  /* ---------- 成就 / 提示 ---------- */
  function toast(icon, title, desc) {
    var box = $('#toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.className = 'toasts'; document.body.appendChild(box); }
    var d = document.createElement('div');
    d.className = 'toast';
    d.innerHTML = '<span class="ti">' + icon + '</span><div><b>' + esc(title) + '</b><span>' + esc(desc || '') + '</span></div>';
    while (box.children.length >= 3) box.removeChild(box.firstChild);
    box.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 4000);
  }
  function checkBadges() {
    var s = S.state, c = counts(), got = false;
    BADGES.forEach(function (b) {
      if (!s.badges[b.id] && b.chk(s, c)) {
        s.badges[b.id] = 1;
        got = true;
        toast(b.icon, '解锁成就 · ' + b.name, b.desc);
      }
    });
    if (got) saveProgress();
  }

  /* ---------- 测试引擎 ---------- */
  function poolFor(scope) {
    var pool = [];
    if (scope === 'mistakes') {
      Object.keys(S.state.mistakes || {}).forEach(function (k) {
        var m = S.state.mistakes[k];
        if (!m || m.mastered) return;
        var ent = S.nodeMap[m.leaf];
        if (!ent || ent.type !== 'leaf' || !ent.data.qs[m.qi]) return;
        pool.push({ leaf: ent.data, q: ent.data.qs[m.qi], qi: m.qi });
      });
      return pool;
    }
    S.leaves.forEach(function (l) {
      if (!matchScope(l, scope)) return;
      l.qs.forEach(function (q, i) { pool.push({ leaf: l, q: q, qi: i }); });
    });
    return pool;
  }
  function matchScope(l, scope) {
    if (scope === 'all' || scope === 'retry') return true;
    if (scope === 'cna') return l._block.id === 'cn-ancient';
    if (scope === 'cnm') return l._block.id === 'cn-modern';
    if (scope === 'cnc') return l._block.id === 'cn-contemp';
    if (scope === 'world') return l._block.id === 'world';
    if (scope === 'star3') return l.star >= 3;
    if (scope === 'weak') return mastery(l.id).level !== 'good';
    if (scope === 'node') return l.id === S.sel;
    if (scope.indexOf('node:') === 0) return l.id === scope.slice(5);
    if (scope.indexOf('group:') === 0) return l._group.id === scope.slice(6);
    return true;
  }
  function scopeLabel(scope) {
    var map = { all: '全部知识点', cna: '中国古代史', cnm: '中国近代史', cnc: '中国现代史', world: '世界史', star3: '仅中考高频（★★★）', weak: '未掌握知识点', node: '本节知识点', retry: '错题重练', mistakes: '错题本（待攻克）' };
    if (scope.indexOf('node:') === 0) return S.nodeMap[scope.slice(5)].data.t;
    if (scope.indexOf('group:') === 0) {
      var g = S.groupMap[scope.slice(6)];
      return g ? '第 ' + g.index + ' 关 · ' + g.data.t : '闯关';
    }
    return map[scope] || '全部知识点';
  }

  function openQuizSetup(scope) {
    scope = scope || 'all';
    S.quiz = { view: 'setup', scope: scope, count: 10 };
    renderQuiz();
    showMask();
  }
  function openBadges() {
    S.quiz = { view: 'badges' };
    renderQuiz();
    showMask();
  }
  function openMistakes() {
    S.quiz = { view: 'mistakes' };
    renderQuiz();
    showMask();
  }
  function collectMistakes() {
    var st = S.state, pending = [], mastered = [];
    Object.keys(st.mistakes || {}).forEach(function (k) {
      var m = st.mistakes[k]; if (!m) return;
      var ent = S.nodeMap[m.leaf];
      if (!ent || ent.type !== 'leaf' || !ent.data.qs[m.qi]) return;
      (m.mastered ? mastered : pending).push({ k: k, m: m, leaf: ent.data, q: ent.data.qs[m.qi] });
    });
    pending.sort(function (a, b) { return b.m.t - a.m.t; });
    mastered.sort(function (a, b) { return b.m.t - a.m.t; });
    return { pending: pending, mastered: mastered };
  }
  function renderMistakes(box) {
    var col = collectMistakes();
    var pending = col.pending, mastered = col.mastered;
    var tab = S.mistakeFilter || 'pending';
    var list = tab === 'pending' ? pending : mastered;
    var rows = list.map(function (x) {
      var right = 'ABCD'.charAt(x.q.a) + '. ' + x.q.o[x.q.a];
      var mark;
      if (x.m.mastered) mark = '<span class="mk-tag">✓ 已掌握</span>';
      else {
        var dots = '';
        for (var i = 0; i < 3; i++) dots += i < x.m.streak ? '●' : '○';
        mark = '<span class="mk-dots" title="连续答对次数">' + dots + ' ' + x.m.streak + '/3</span>';
      }
      return '<div class="mk-item' + (x.m.mastered ? ' done' : '') + '">' +
        '<div class="mk-top"><button class="link" data-jump="' + x.leaf.id + '">' + esc(x.leaf.t) + '</button>' +
        '<span class="mk-meta">错 ' + (x.m.w || 1) + ' 次</span>' + mark + '</div>' +
        '<div class="mk-q">' + rich(x.q.q) + '</div>' +
        '<div class="mk-a">正确答案：' + rich(right) + '</div>' +
        '<div class="mk-ex">' + rich(x.q.ex) + '</div>' +
        '</div>';
    }).join('');
    var emptyText = tab === 'pending'
      ? '没有待攻克的错题。做几套题试试，答错的题会自动收进来。'
      : '还没有攻克的错题。同一道错题连续答对 3 次，就会出现在这里。';
    box.innerHTML = '<div class="qz-head"><h2>📕 错题本</h2><button class="icon-btn" data-act="close-quiz">✕</button></div>' +
      '<div class="qz-body">' +
      '<div class="mk-stats">' +
      '<div class="bstat"><b>' + pending.length + '</b><span>待攻克</span></div>' +
      '<div class="bstat"><b>' + mastered.length + '</b><span>已掌握</span></div>' +
      '<div class="bstat"><b>' + (pending.length + mastered.length) + '</b><span>错题总数</span></div>' +
      '</div>' +
      '<p class="qz-pool">规则：同一道错题<b>连续答对 3 次</b>自动标为“已掌握”，每次攻克再奖励 +20 XP；中途答错一次，连对次数清零重来。先看解析再刷题，比蒙答案快得多。</p>' +
      '<div class="mk-tabs">' +
      '<button class="scope-btn' + (tab === 'pending' ? ' on' : '') + '" data-act="mistake-tab" data-tab="pending">待攻克 ' + pending.length + '</button>' +
      '<button class="scope-btn' + (tab === 'mastered' ? ' on' : '') + '" data-act="mistake-tab" data-tab="mastered">已掌握 ' + mastered.length + '</button>' +
      '</div>' +
      '<div class="mk-list">' + (rows || '<div class="mk-empty">' + emptyText + '</div>') + '</div>' +
      '<div class="qz-foot">' +
      '<button class="btn ghost" data-act="clear-mistakes">清空错题本</button>' +
      '<button class="btn primary" data-act="quiz-mistakes"' + (pending.length ? '' : ' disabled') + '>🎯 刷错题（' + pending.length + ' 题）</button>' +
      '</div></div>';
  }
  function startLevelQuiz(gid) {
    showMask();
    beginQuiz('group:' + gid, 6);
  }
  function beginQuiz(scope, count) {
    var pool = poolFor(scope);
    if (!pool.length) { alert('该范围内暂时没有题目。'); return; }
    var picked = shuffle(pool);
    if (count && count < picked.length) picked = picked.slice(0, count);
    S.quiz = {
      view: 'run', scope: scope, items: picked, i: 0,
      picked: null, answered: false, wrong: [], rightCount: 0, startAt: Date.now(),
      record: /^group:/.test(scope), finished: false
    };
    renderQuiz();
  }
  function prepareQuestion(item) {
    var order = shuffle(item.q.o.map(function (_, i) { return i; }));
    var opts = order.map(function (oi) { return item.q.o[oi]; });
    var ans = order.indexOf(item.q.a);
    return { opts: opts, ans: ans };
  }

  function renderQuiz() {
    var q = S.quiz;
    var box = $('#quizbox');
    if (!q) { box.innerHTML = ''; return; }
    if (q.view.indexOf('qa-') === 0) { renderQa(box, q); return; }

    if (q.view === 'setup') {
      var pal = poolFor(q.scope).length;
      box.innerHTML = '<div class="qz-head"><h2>🎯 测试熟练程度</h2><button class="icon-btn" data-act="close-quiz">✕</button></div>' +
        '<div class="qz-body">' +
        '<p class="qz-label">测试范围</p>' +
        '<div class="scope-grid">' +
        [['all', '全部'], ['cna', '中国古代史'], ['cnm', '中国近代史'], ['cnc', '中国现代史'], ['world', '世界史'], ['star3', '仅三星高频'], ['weak', '未掌握']].map(function (s) {
          return '<button class="scope-btn' + (q.scope === s[0] ? ' on' : '') + '" data-act="pick-scope" data-scope="' + s[0] + '">' + s[1] + '</button>';
        }).join('') + '</div>' +
        '<p class="qz-label">题目数量</p>' +
        '<div class="scope-grid">' +
        [10, 20, 30, 0].map(function (c) {
          return '<button class="scope-btn' + (q.count === c ? ' on' : '') + '" data-act="pick-count" data-count="' + c + '">' + (c === 0 ? '全部' : c + ' 题') + '</button>';
        }).join('') + '</div>' +
        '<p class="qz-pool">当前范围可用题目：<b>' + pal + '</b> 道。答对一题 +10 XP，三星高频题再 +5，连对 3 题起还有连击奖励。</p>' +
        '<button class="btn primary big block" data-act="go-quiz">开始测试</button></div>';
      return;
    }

    if (q.view === 'mistakes') { renderMistakes(box); return; }

    if (q.view === 'badges') {
      var s = S.state, c = counts();
      var got = BADGES.filter(function (b) { return s.badges[b.id]; }).length;
      var tot2 = s.answered, acc0 = tot2 ? Math.round(s.correct / tot2 * 100) : 0;
      box.innerHTML = '<div class="qz-head"><h2>🏅 成就与战绩</h2><button class="icon-btn" data-act="close-quiz">✕</button></div>' +
        '<div class="qz-body">' +
        '<div class="bstats">' +
        '<div class="bstat"><b>' + s.xp + '</b><span>成长值 XP</span></div>' +
        '<div class="bstat"><b>' + c.good + '</b><span>熟练掌握</span></div>' +
        '<div class="bstat"><b>' + c.cleared + '/16</b><span>通关时期</span></div>' +
        '<div class="bstat"><b>' + (tot2 ? acc0 + '%' : '—') + '</b><span>正确率</span></div>' +
        '<div class="bstat"><b>' + s.bestStreak + '</b><span>最佳连击</span></div>' +
        '<div class="bstat"><b>' + c.qaGood + '/' + S.qas.length + '</b><span>问答掌握</span></div>' +
        '</div>' +
        '<p class="qz-label">成就 ' + got + ' / ' + BADGES.length + '</p>' +
        '<div class="badge-grid">' + BADGES.map(function (b) {
          var ok = !!s.badges[b.id];
          return '<div class="bg-item' + (ok ? ' got' : '') + '"><span class="bg-ic">' + b.icon + '</span><div><b>' + b.name + '</b><span>' + b.desc + (ok ? ' · 已解锁' : '') + '</span></div></div>';
        }).join('') + '</div></div>';
      return;
    }

    if (q.view === 'run') {
      var item = q.items[q.i];
      if (q.picked === null) q.picked = prepareQuestion(item);
      var pk = q.picked;
      var prog = Math.round(q.i / q.items.length * 100);
      var optsHtml = pk.opts.map(function (o, k) {
        var cls = '';
        if (q.answered) {
          if (k === pk.ans) cls = ' correct';
          else if (k === q.choose) cls = ' wrong';
        }
        return '<button class="opt' + cls + '" data-act="answer" data-k="' + k + '"' + (q.answered ? ' disabled' : '') + '>' +
          '<span class="opt-key">' + 'ABCD'.charAt(k) + '</span><span class="opt-text">' + rich(o) + '</span></button>';
      }).join('');

      var fb = '';
      if (q.answered) {
        var ok = q.choose === pk.ans;
        fb = '<div class="feedback ' + (ok ? 'ok' : 'no') + '">' +
          '<div class="fb-title">' + (ok ? '✓ 答对了' + (q._combo >= 3 ? '　🔥 连对 ' + q._combo + ' 题！' : '') : '✗ 答错了，正确答案是 ' + 'ABCD'.charAt(pk.ans)) + '</div>' +
          '<div class="fb-ex"><b>解析：</b>' + rich(item.q.ex) + '</div>' +
          '<div class="fb-src">出处：<button class="link" data-jump="' + item.leaf.id + '">' + esc(item.leaf.t) + '</button> · ' + esc(item.leaf.era) + '</div>' +
          '</div>';
      }
      var comboTag = (!q.answered && S.state.streak >= 2) ? '<span class="qz-combo">🔥 连对 ' + S.state.streak + '</span>' : '';
      var pop = (q.answered && q._gain > 0) ? '<div class="xp-pop">+' + q._gain + ' XP</div>' : '';

      box.innerHTML = '' +
        '<div class="qz-head"><div class="qz-title">' + esc(scopeLabel(q.scope)) + ' · 第 ' + (q.i + 1) + '/' + q.items.length + ' 题' + comboTag + '</div>' +
        '<div class="qz-tools"><span class="qz-score">答对 ' + q.rightCount + '</span><button class="icon-btn" data-act="close-quiz">✕</button></div></div>' +
        '<div class="qz-bar"><i style="width:' + prog + '%"></i></div>' +
        pop +
        '<div class="qz-body">' +
        '<div class="qz-q">' + rich(item.q.q) + '</div>' +
        '<div class="opts">' + optsHtml + '</div>' +
        fb +
        '<div class="qz-foot">' +
        '<span class="qz-hint">' + (q.answered ? '按 Enter 进入下一题' : '点击选项，或按 1–4 / A–D') + '</span>' +
        '<button class="btn primary" data-act="next-q"' + (q.answered ? '' : ' disabled') + '>' + (q.i === q.items.length - 1 ? '查看结果' : '下一题 →') + '</button>' +
        '</div></div>';
      return;
    }

    if (q.view === 'result') {
      var total = q.items.length;
      var acc2 = Math.round(q.rightCount / total * 100);
      var dur = Math.max(1, Math.round((Date.now() - q.startAt) / 1000));
      var ringColor = acc2 >= 80 ? 'var(--good)' : acc2 >= 60 ? 'var(--warn)' : 'var(--bad)';
      var wrongHtml;
      if (q.wrong.length) {
        wrongHtml = '<p class="qz-label">错题回顾（已存入错题本，连续答对 3 次即掌握；点击标题回看知识点）</p><div class="wrong-list">' +
          q.wrong.map(function (w) {
            return '<div class="wrong-item"><button class="link" data-jump="' + w.leaf.id + '">' + esc(w.leaf.t) + '</button>' +
              '<div class="wq">' + rich(w.q.q) + '</div>' +
              '<div class="wa">正确答案：' + 'ABCD'.charAt(w.ans) + '. ' + rich(w.opts[w.ans]) + '</div>' +
              '<div class="we">' + rich(w.q.ex) + '</div></div>';
          }).join('') + '</div>';
      } else {
        wrongHtml = '<div class="allright">🎉 全部答对！这组知识点可以放心标成“熟练”。</div>';
      }
      var advice = acc2 >= 80 ? '稳。下一个目标：把范围切到“未掌握”，清理前面的欠账。' : acc2 >= 60 ? '框架有了，细节还松。把错题涉及的知识点重读一遍，再原范围刷一次。' : '地基不稳。先回知识树，把三星考点的“中考重点”条目逐条读一遍，再回来打。';
      var gEntry = q.record ? S.groupMap[q.scope.slice(6)] : null;
      var lvHtml = '';
      if (gEntry) {
        var rec = S.state.levels[gEntry.data.id] || { stars: 0, acc: 0 };
        lvHtml = '<div class="lv-result">' + (q.newStars > 0 ? '🎊 新评级！' : '本关评级：') +
          '<span class="rstars">' + levelStars(q.resultStars || 0) + '</span>　历史最高 <span class="rstars">' + levelStars(rec.stars) + '</span>' +
          (q.newStars > 0 ? '　第 ' + gEntry.index + ' 关已记入战绩' : '') + '</div>';
      }

      box.innerHTML = '' +
        '<div class="qz-head"><h2>' + (gEntry ? '第 ' + gEntry.index + ' 关 · ' : '') + '测试结果</h2><button class="icon-btn" data-act="close-quiz">✕</button></div>' +
        '<div class="qz-body">' +
        '<div class="result-top">' +
        '<div class="ring" style="background:conic-gradient(' + ringColor + ' ' + acc2 + '%, var(--line) 0)"><div class="ring-in"><b>' + acc2 + '%</b><span>' + q.rightCount + '/' + total + '</span></div></div>' +
        '<div class="result-txt"><h3>' + (acc2 >= 80 ? '表现优秀' : acc2 >= 60 ? '基本过关' : '需要补强') + '</h3>' +
        '<p>范围：' + esc(scopeLabel(q.scope)) + '　用时约 ' + dur + ' 秒</p><p>' + advice + '</p>' + lvHtml + '</div>' +
        '</div>' +
        wrongHtml +
        '<div class="qz-foot center">' +
        (q.wrong.length ? '<button class="btn" data-act="retry-wrong">只重做错题（' + q.wrong.length + '）</button>' : '') +
        '<button class="btn" data-act="requiz">同范围再来一次</button>' +
        (q.scope === 'mistakes' && collectMistakes().pending.length ? '<button class="btn" data-act="quiz-mistakes">再刷一轮错题（' + collectMistakes().pending.length + '）</button>' : '') +
        (q.record ? '<button class="btn" data-act="next-level">挑战下一关 →</button>' : '') +
        '<button class="btn primary" data-act="close-quiz">返回</button>' +
        '</div></div>';
      return;
    }
  }

  /* ---------- 问答题引擎 ---------- */
  function qaScopeLabel(scope) {
    var map = { all: '全部问答题', cna: '中国古代史', cnm: '中国近代史', cnc: '中国现代史', world: '世界史', star3: '仅三星高频', qaweak: '未掌握问答', 'qa-retry': '失分题重做' };
    if (scope.indexOf('node:') === 0) {
      var e = S.nodeMap[scope.slice(5)];
      return (e ? e.data.t : '本节') + ' · 问答';
    }
    return map[scope] || '全部问答题';
  }
  function matchQaScope(w, scope) {
    var l = w._leaf;
    if (scope === 'all' || scope === 'qa-retry') return true;
    if (scope === 'cna') return l._block.id === 'cn-ancient';
    if (scope === 'cnm') return l._block.id === 'cn-modern';
    if (scope === 'cnc') return l._block.id === 'cn-contemp';
    if (scope === 'world') return l._block.id === 'world';
    if (scope === 'star3') return l.star >= 3;
    if (scope === 'qaweak') { var r = S.state.qa[w.id]; return !r || !r.tries || r.best < 80; }
    if (scope === 'node') return l.id === S.sel;
    if (scope.indexOf('node:') === 0) return l.id === scope.slice(5);
    return true;
  }
  function poolQa(scope) {
    var out = [];
    S.qas.forEach(function (w) { if (matchQaScope(w, scope)) out.push({ qa: w, leaf: w._leaf }); });
    return out;
  }
  function openQa(scope) {
    S.quiz = { view: 'qa-setup', scope: scope || 'all', count: 5 };
    renderQuiz();
    showMask();
  }
  function beginQa(scope, count) {
    var pool = poolQa(scope);
    if (!pool.length) { toast('📭', '没有可用的问答题', '换一个范围试试。'); return; }
    var picked = shuffle(pool);
    if (count && count < picked.length) picked = picked.slice(0, count);
    S.quiz = { view: 'qa-run', scope: scope, items: picked, i: 0, revealed: false, hits: [], results: [], draft: {}, startAt: Date.now(), finished: false };
    renderQuiz();
  }
  function qaPointGain(p, st) { return st === 2 ? p[1] : st === 1 ? Math.floor(p[1] / 2) : 0; }
  function qaJudge() {
    var q = S.quiz;
    if (!q || q.view !== 'qa-run' || q.revealed) return;
    var it = q.items[q.i], w = it.qa;
    var draft = q.draft[q.i] || '';
    var J = window.__JUDGE;
    var res = J ? J.judgeQa(w, draft) : null;
    q.revealed = true;
    q.judged = true;
    q.manual = {};
    q.autoEmpty = res ? res.empty : true;
    q.hits = w.pts.map(function (p, i) { return res && res.points[i] ? res.points[i].state : 0; });
    q.autoHits = q.hits.slice();
    renderQuiz();
  }
  function qaRejudge() {
    var q = S.quiz;
    if (!q || q.view !== 'qa-run' || !q.revealed) return;
    q.revealed = false; q.judged = false; q.manual = {}; q.hits = []; q.autoHits = null;
    renderQuiz();
  }
  function qaReveal() { qaJudge(); }
  function qaHit(i) {
    var q = S.quiz;
    if (!q || q.view !== 'qa-run' || !q.revealed) return;
    if (i < 0 || i >= q.hits.length) return;
    var cur = q.hits[i] || 0;
    q.hits[i] = cur === 0 ? 2 : cur === 2 ? 1 : 0;
    q.manual[i] = true;
    renderQuiz();
  }
  function applyQaResult(w, leaf, got, total, pct) {
    var st = S.state, before = levelInfo(st.xp).i;
    var base = 12 + (leaf.star === 3 ? 3 : 0);
    var gain = Math.round(base * pct / 100) + (pct >= 100 ? 4 : 0);
    var rec = st.qa[w.id] || (st.qa[w.id] = { tries: 0, best: 0, last: 0, at: 0 });
    rec.tries++; rec.last = pct; rec.at = Date.now();
    if (pct > rec.best) rec.best = pct;
    st.answered++;
    if (pct >= 80) {
      st.correct++;
      st.streak = (st.streak || 0) + 1;
      if (st.streak > st.bestStreak) st.bestStreak = st.streak;
      if (st.streak >= 5) gain += 10; else if (st.streak >= 3) gain += 5;
      pget(leaf.id).r++;
    } else {
      st.streak = 0;
      pget(leaf.id).w++;
    }
    st.xp += gain;
    pget(leaf.id).seen = true;
    var after = levelInfo(st.xp);
    if (after.i > before) toast('🎉', '升级！' + after.cur.icon + ' ' + after.cur.name, '当前成长值 ' + st.xp + ' XP');
    saveProgress();
    checkBadges();
    return gain;
  }
  function qaNext() {
    var q = S.quiz;
    if (!q || q.view !== 'qa-run' || !q.revealed) return;
    var it = q.items[q.i], w = it.qa;
    var total = qaTotal(w), got = 0;
    w.pts.forEach(function (p, i) { got += qaPointGain(p, q.hits[i] || 0); });
    var pct = total ? Math.round(got / total * 100) : 0;
    var gain = applyQaResult(w, it.leaf, got, total, pct);
    q.results.push({
      id: w.id, got: got, total: total, pct: pct, gain: gain,
      missed: w.pts.map(function (p, i) { return (q.hits[i] || 0) === 0 ? i : -1; }).filter(function (x) { return x >= 0; }),
      partial: w.pts.map(function (p, i) { return (q.hits[i] || 0) === 1 ? i : -1; }).filter(function (x) { return x >= 0; })
    });
    if (q.i === q.items.length - 1) {
      q.view = 'qa-result';
      q.finished = true;
      q.endAt = Date.now();
      renderQuiz();
      renderStats(); renderLevel(); renderTree();
      if (S.view === 'node') renderDetail();
      return;
    }
    q.i++; q.revealed = false; q.judged = false; q.hits = []; q.manual = {}; q.autoHits = null;
    renderQuiz();
  }
  function qaRetryMissed() {
    var q = S.quiz;
    if (!q || !q.results) return;
    var items = [];
    q.results.forEach(function (r) {
      if (r.pct >= 80) return;
      var w = S.qaById[r.id];
      if (w) items.push({ qa: w, leaf: w._leaf });
    });
    if (!items.length) return;
    S.quiz = { view: 'qa-run', scope: 'qa-retry', items: items, i: 0, revealed: false, hits: [], results: [], draft: {}, startAt: Date.now(), finished: false };
    renderQuiz();
  }
  function qaAgain() {
    var q = S.quiz;
    if (!q) return;
    var sc = q.scope === 'qa-retry' ? 'all' : q.scope;
    var cnt = q.items && q.items.length > 5 ? 10 : 5;
    S.quiz = { view: 'qa-setup', scope: sc, count: cnt };
    renderQuiz();
  }
  function renderQa(box, q) {
    if (q.view === 'qa-setup') {
      var pal = poolQa(q.scope).length;
      var c = counts();
      var scopes = [['all', '全部'], ['cna', '中国古代史'], ['cnm', '中国近代史'], ['cnc', '中国现代史'], ['world', '世界史'], ['star3', '仅三星高频'], ['qaweak', '未掌握问答']];
      box.innerHTML = '<div class="qz-head"><h2>✍️ 问答题 · 参考答案与得分点</h2><button class="icon-btn" data-act="close-quiz">✕</button></div>' +
        '<div class="qz-body">' +
        '<p class="qz-pool">共 <b>' + S.qas.length + '</b> 道材料/简答题，覆盖全部 <b>★★★</b> 高频考点。作答流程：先自己写要点 → 看参考答案 → 逐个勾选你答到的<b>得分点</b>自评。得分率 ≥80% 记为掌握，满分额外奖励 XP。</p>' +
        '<div class="bstats">' +
        '<div class="bstat"><b>' + S.qas.length + '</b><span>问答题总数</span></div>' +
        '<div class="bstat"><b>' + c.qaGood + '</b><span>已掌握 ≥80%</span></div>' +
        '<div class="bstat"><b>' + c.qaPerfect + '</b><span>满分题</span></div>' +
        '<div class="bstat"><b>' + c.qaDone + '</b><span>已练过</span></div>' +
        '</div>' +
        '<p class="qz-label">练习范围</p>' +
        '<div class="scope-grid">' +
        scopes.map(function (s) {
          return '<button class="scope-btn' + (q.scope === s[0] ? ' on' : '') + '" data-act="qa-scope" data-scope="' + s[0] + '">' + s[1] + '</button>';
        }).join('') + '</div>' +
        '<p class="qz-label">题量</p>' +
        '<div class="scope-grid">' +
        [3, 5, 10, 0].map(function (n) {
          return '<button class="scope-btn' + (q.count === n ? ' on' : '') + '" data-act="qa-count" data-count="' + n + '">' + (n === 0 ? '全部' : n + ' 题') + '</button>';
        }).join('') + '</div>' +
        '<p class="qz-pool">当前范围可用：<b>' + pal + '</b> 题。</p>' +
        '<button class="btn primary big block" data-act="qa-go"' + (pal ? '' : ' disabled') + '>开始作答</button></div>';
      return;
    }

    if (q.view === 'qa-run') {
      var it = q.items[q.i], w = it.qa, leaf = it.leaf;
      var total = qaTotal(w);
      var got = 0;
      if (q.revealed) w.pts.forEach(function (p, i) { got += qaPointGain(p, q.hits[i] || 0); });
      var prog = Math.round(q.i / q.items.length * 100);
      var draft = q.draft[q.i] || '';
      var manualN = q.revealed && q.manual ? Object.keys(q.manual).length : 0;
      var ptsHtml = w.pts.map(function (p, i) {
        var st = q.revealed ? (q.hits[i] || 0) : 0;
        var gain = qaPointGain(p, st);
        var tag = st === 2 ? '<span class="qa-pt-state hit">✓ 命中</span>'
          : st === 1 ? '<span class="qa-pt-state part">◐ 半对</span>'
            : '<span class="qa-pt-state miss">✗ 未答到</span>';
        return '<button class="qa-pt' + (st === 2 ? ' on' : st === 1 ? ' half' : '') + '" data-act="qa-hit" data-i="' + i + '" title="点击可手动改判：命中 / 半对 / 未答到">' +
          '<span class="qa-check">' + (st === 2 ? '✓' : st === 1 ? '◐' : '') + '</span>' +
          '<span class="qa-pt-txt">' + (i + 1) + '. ' + rich(p[0]) + '</span>' +
          tag +
          '<span class="qa-pt-sc">' + (q.revealed ? gain + ' / ' + p[1] + ' 分' : p[1] + ' 分') + '</span></button>';
      }).join('');
      var pctNow = total ? Math.round(got / total * 100) : 0;
      var jres = '';
      if (q.revealed) {
        var hitN = 0, partN = 0, missN = 0;
        w.pts.forEach(function (p, i) { var s = q.hits[i] || 0; if (s === 2) hitN++; else if (s === 1) partN++; else missN++; });
        jres = '<div class="qa-jres">' +
          '<div class="qa-jres-main"><span class="qa-jres-tag">' + (manualN ? '手动改判' : '自动判分') + '</span>' +
          '<b>' + got + '</b><span class="qa-jres-of">/ ' + total + ' 分</span>' +
          '<span class="qa-jres-pct">' + pctNow + '% · ' + qaScoreLabel(pctNow) + '</span>' +
          '<span class="qa-jres-detail">命中 ' + hitN + ' 点' + (partN ? ' · 半对 ' + partN + ' 点' : '') + ' · 未答到 ' + missN + ' 点</span></div>' +
          '<div class="qa-jres-sub">' + (q.autoEmpty ? '未检测到作答内容，判 0 分。' : '按得分点对应的知识点比对给分：命中得满分、半对得一半、未答到不得分。') + '点下方得分点可手动改判（命中 / 半对 / 未答到）。</div>' +
          '</div>';
      }
      var refHtml = q.revealed ? '<div class="qa-ref">' +
        jres +
        '<div class="qa-ref-label">参考答案</div>' +
        '<div class="qa-ref-ans">' + rich(w.ans) + '</div>' +
        '<div class="qa-ref-label">得分点与判分（按知识点）' +
        '<span class="qa-total">' + (manualN ? '手动改判 ' : '自动判分 ') + '<b>' + got + '</b> / ' + total + ' 分 · ' + qaScoreLabel(pctNow) + '</span></div>' +
        '<div class="qa-pt-list">' + ptsHtml + '</div>' +
        (w.tip ? '<div class="qa-tip">💡 ' + rich(w.tip) + '</div>' : '') +
        '</div>' : '';
      box.innerHTML = '' +
        '<div class="qz-head"><div class="qz-title">✍️ ' + esc(qaScopeLabel(q.scope)) + ' · 第 ' + (q.i + 1) + '/' + q.items.length + ' 题</div>' +
        '<div class="qz-tools"><span class="qz-score">≥80% 掌握</span><button class="icon-btn" data-act="close-quiz">✕</button></div></div>' +
        '<div class="qz-bar"><i style="width:' + prog + '%"></i></div>' +
        '<div class="qz-body">' +
        '<div class="qa-meta"><span class="qa-type">' + esc(w.type || '简答题') + '</span>' +
        '<button class="link" data-jump="' + leaf.id + '">' + esc(leaf.t) + '</button>' +
        '<span class="qa-star s' + leaf.star + '">' + stars(leaf.star) + ' ' + starLabel(leaf.star) + '</span>' +
        '<span class="qa-full">满分 ' + total + ' 分</span></div>' +
        (w.mat ? '<div class="qa-mat">' + rich(w.mat) + '</div>' : '') +
        '<div class="qa-q">' + rich(w.q) + '</div>' +
        '<textarea id="qa-draft" class="qa-draft" rows="5" placeholder="先写下要点（列关键词也行），写完点【提交判分】，系统按知识点给出得分情况。">' + esc(draft) + '</textarea>' +
        '<p class="qa-strategy">答题模板：审设问（问什么答什么）→ 按“时间 + 人物 + 事件 + 内容 + 影响”分点作答 → 每点写成一句完整的话，标上 ①②③。</p>' +
        refHtml +
        '<div class="qz-foot">' +
        '<span class="qz-hint">' + (q.revealed ? '看判分结果，点得分点可改判，确认后记录成绩' : '先写下要点，提交后按知识点自动判分') + '</span>' +
        (q.revealed
          ? '<button class="btn ghost" data-act="qa-rejudge">改答案重判</button><button class="btn primary" data-act="qa-next">' + (q.i === q.items.length - 1 ? '确认并查看结果' : '确认，下一题 →') + '</button>'
          : '<button class="btn primary" data-act="qa-judge">提交判分</button>') +
        '</div></div>';
      return;
    }

    if (q.view === 'qa-result') {
      var totGot = 0, totAll = 0;
      q.results.forEach(function (r) { totGot += r.got; totAll += r.total; });
      var rate = totAll ? Math.round(totGot / totAll * 100) : 0;
      var dur = Math.max(1, Math.round(((q.endAt || Date.now()) - q.startAt) / 1000));
      var ringColor = rate >= 80 ? 'var(--good)' : rate >= 60 ? 'var(--warn)' : 'var(--bad)';
      var missedN = q.results.filter(function (r) { return r.pct < 80; }).length;
      var advice = rate >= 85
        ? '得分点抓得很准。下一步换“未掌握问答”范围清尾，或直接去刷三星选择题。'
        : rate >= 65
          ? '大题骨架有了，但得分点常漏一两个。看看下面漏掉的点属于哪一板块，再练一组。'
          : '先把参考答案当“背诵模板”读两遍，记住“时间 + 人物 + 事件 + 影响”的结构，再重做这批题。';
      var rows = q.results.map(function (r) {
        var w = S.qaById[r.id];
        if (!w) return '';
        return '<div class="qa-res-item qa-card ' + (r.pct >= 80 ? 'ok' : r.pct >= 60 ? 'mid' : 'bad') + '">' +
          '<div class="qa-res-top"><button class="link" data-jump="' + w._leaf.id + '">' + esc(w._leaf.t) + '</button>' +
          '<span class="qa-res-score">' + r.got + ' / ' + r.total + ' 分 · ' + r.pct + '%' + (r.pct >= 100 ? ' 🎉' : '') + '</span></div>' +
          '<div class="qa-res-q">' + rich(w.q) + '</div>' +
          ((r.missed.length || (r.partial && r.partial.length))
            ? '<div class="qa-missed">' +
              (r.missed.length ? '<b>未答到：</b>' + r.missed.map(function (i) { return rich(w.pts[i][0]) + '（' + w.pts[i][1] + '分）'; }).join('；') : '') +
              (r.partial && r.partial.length ? (r.missed.length ? '<br>' : '') + '<b>半对：</b>' + r.partial.map(function (i) { return rich(w.pts[i][0]) + '（+' + Math.floor(w.pts[i][1] / 2) + '分）'; }).join('；') : '') +
              '</div>'
            : '<div class="qa-allpts">✓ 得分点全部命中</div>') +
          '<button class="btn ghost sm" data-act="toggle-qa-ans">查看参考答案与得分点 ▾</button>' +
          qaAnswerHtml(w) +
          '</div>';
      }).join('');
      box.innerHTML = '' +
        '<div class="qz-head"><h2>✍️ 问答自评结果</h2><button class="icon-btn" data-act="close-quiz">✕</button></div>' +
        '<div class="qz-body">' +
        '<div class="result-top">' +
        '<div class="ring" style="background:conic-gradient(' + ringColor + ' ' + rate + '%, var(--line) 0)"><div class="ring-in"><b>' + rate + '%</b><span>' + totGot + '/' + totAll + ' 分</span></div></div>' +
        '<div class="result-txt"><h3>' + (rate >= 85 ? '得分点抓得准' : rate >= 65 ? '基本答全' : '要点缺口大') + '</h3>' +
        '<p>范围：' + esc(qaScopeLabel(q.scope)) + '　共 ' + q.items.length + ' 题　用时约 ' + dur + ' 秒</p><p>' + advice + '</p></div>' +
        '</div>' +
        '<p class="qz-label">逐题回顾</p><div class="qa-res-list">' + rows + '</div>' +
        '<div class="qz-foot center">' +
        (missedN ? '<button class="btn" data-act="qa-missed">只重做失分题（' + missedN + '）</button>' : '') +
        '<button class="btn" data-act="qa-again">同范围再来一组</button>' +
        '<button class="btn primary" data-act="close-quiz">返回</button>' +
        '</div></div>';
      return;
    }
  }

  function finishQuiz(q) {
    if (q.finished) return;
    q.finished = true;
    var total = q.items.length;
    var acc = Math.round(q.rightCount / total * 100);
    if (q.record) {
      var gid = q.scope.slice(6);
      var starsN = acc >= 80 ? 3 : acc >= 60 ? 2 : acc >= 40 ? 1 : 0;
      var rec = S.state.levels[gid] || (S.state.levels[gid] = { stars: 0, acc: 0, plays: 0 });
      rec.plays++;
      if (acc > rec.acc) rec.acc = acc;
      q.resultStars = starsN;
      q.newStars = 0;
      if (starsN > rec.stars) { q.newStars = starsN; rec.stars = starsN; }
    }
    if (total >= 5 && acc === 100) S.state.perfectRuns = (S.state.perfectRuns || 0) + 1;
    saveProgress();
    checkBadges();
  }

  function answer(k) {
    var q = S.quiz;
    if (!q || q.view !== 'run' || q.answered) return;
    var item = q.items[q.i];
    q.choose = k;
    q.answered = true;
    if (k === q.picked.ans) {
      var st = S.state;
      var before = levelInfo(st.xp).i;
      var base = 10 + (item.leaf.star === 3 ? 5 : 0);
      var combo = st.streak + 1;
      var comboBonus = combo >= 5 ? 10 : combo >= 3 ? 5 : 0;
      var gain = base + comboBonus;
      st.xp += gain;
      st.streak = combo;
      if (combo > st.bestStreak) st.bestStreak = combo;
      st.correct++;
      st.answered++;
      pget(item.leaf.id).r++;
      q.rightCount++;
      var mm = S.state.mistakes[item.leaf.id + '#' + item.qi];
      if (mm && !mm.mastered) {
        mm.streak++;
        mm.t = Date.now();
        if (mm.streak >= 3) {
          mm.mastered = true;
          S.state.xp += 20;
          gain += 20;
          toast('✅', '错题已攻克', '「' + item.leaf.t + '」这道题连对 3 次，已移入“已掌握”，+20 XP');
        }
      }
      q._gain = gain; q._combo = combo;
      if (levelInfo(st.xp).i > before) {
        var nl = levelInfo(st.xp).cur;
        toast('🎉', '升级！' + nl.icon + ' ' + nl.name, '当前成长值 ' + st.xp + ' XP');
      }
    } else {
      S.state.answered++;
      S.state.streak = 0;
      pget(item.leaf.id).w++;
      q._gain = 0; q._combo = 0;
      q.wrong.push({ leaf: item.leaf, q: item.q, qi: item.qi, opts: q.picked.opts, ans: q.picked.ans });
      var mkKey = item.leaf.id + '#' + item.qi;
      var mk = S.state.mistakes[mkKey];
      if (!mk) mk = S.state.mistakes[mkKey] = { leaf: item.leaf.id, qi: item.qi, w: 0, streak: 0, mastered: false, t: 0 };
      mk.w++; mk.streak = 0; mk.mastered = false; mk.t = Date.now();
    }
    pget(item.leaf.id).seen = true;
    saveProgress();
    checkBadges();
    renderQuiz();
    renderStats();
    renderLevel();
    renderTree();
    if (S.view === 'node') renderDetail();
  }

  function nextQuestion() {
    var q = S.quiz;
    if (!q || q.view !== 'run' || !q.answered) return;
    if (q.i === q.items.length - 1) {
      q.view = 'result';
      finishQuiz(q);
      renderQuiz();
      return;
    }
    q.i++;
    q.answered = false;
    q.choose = null;
    q._gain = 0;
    q.picked = prepareQuestion(q.items[q.i]);
    renderQuiz();
  }

  function retryWrong() {
    var q = S.quiz;
    if (!q || !q.wrong || !q.wrong.length) return;
    var items = q.wrong.map(function (w) { return { leaf: w.leaf, q: w.q, qi: w.qi || 0 }; });
    S.quiz = { view: 'run', scope: 'retry', items: items, i: 0, picked: null, answered: false, wrong: [], rightCount: 0, startAt: Date.now(), record: false, finished: false };
    renderQuiz();
  }

  function showMask() { $('#mask').classList.add('show'); document.body.classList.add('no-scroll'); }
  function closeQuiz() { S.quiz = null; hideMask(); renderAll(); }
  function hideMask() { $('#mask').classList.remove('show'); document.body.classList.remove('no-scroll'); }

  /* ---------- 事件 ---------- */
  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-act],[data-toggle],[data-id],[data-jump]');
      if (!t) {
        if (e.target.id === 'mask') { closeQuiz(); }
        return;
      }
      if (t.dataset.toggle) { toggleGroup(t.dataset.toggle); return; }
      if (t.dataset.jump) {
        var jid = t.dataset.jump;
        if (t.closest('#mask')) { S.quiz = null; hideMask(); }
        selectNode(jid);
        renderAll();
        return;
      }
      if (t.dataset.id && t.classList.contains('t-leaf')) { selectNode(t.dataset.id); return; }
      var act = t.dataset.act;
      if (!act) return;

      if (act === 'view') {
        S.view = t.dataset.view;
        if (S.view === 'tree' && !S.sel) S.sel = S.leaves[0].id;
        renderAll();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      else if (act === 'level-quiz') { startLevelQuiz(t.dataset.group); }
      else if (act === 'level-open') {
        var ge = S.groupMap[t.dataset.group];
        if (ge) selectNode(ge.leaves[0].id);
      }
      else if (act === 'continue') { startLevelQuiz(nextLevelEntry().data.id); }
      else if (act === 'next-level') {
        var cur = S.quiz && S.quiz.scope.indexOf('group:') === 0 ? S.quiz.scope.slice(6) : null;
        var g = nextLevelEntry();
        if (cur && S.groupMap[cur]) {
          var idx = S.groupMap[cur].index;
          var after = S.groups.filter(function (x) { return x.index > idx; })[0];
          if (after) g = after;
        }
        S.quiz = null; hideMask();
        startLevelQuiz(g.data.id);
      }
      else if (act === 'random-node') {
        var cands = S.leaves.filter(function (l) { return mastery(l.id).level !== 'good'; });
        if (!cands.length) cands = S.leaves;
        selectNode(cands[Math.floor(Math.random() * cands.length)].id);
      }
      else if (act === 'open-quiz') { openQuizSetup(t.dataset.scope || 'all'); }
      else if (act === 'open-badges') { openBadges(); }
      else if (act === 'open-mistakes') { openMistakes(); }
      else if (act === 'mistake-tab') { S.mistakeFilter = t.dataset.tab; renderQuiz(); }
      else if (act === 'quiz-mistakes') { beginQuiz('mistakes', 0); }
      else if (act === 'clear-mistakes') {
        if (confirm('清空错题本？已掌握的记录也会一并清除。')) {
          S.state.mistakes = {};
          saveProgress();
          renderStats();
          renderQuiz();
        }
      }
      else if (act === 'close-quiz') { closeQuiz(); }
      else if (act === 'pick-scope') { S.quiz.scope = t.dataset.scope; renderQuiz(); }
      else if (act === 'pick-count') { S.quiz.count = parseInt(t.dataset.count, 10); renderQuiz(); }
      else if (act === 'go-quiz') { beginQuiz(S.quiz.scope, S.quiz.count || 10); }
      else if (act === 'practice-node') {
        if (!S.sel) return;
        S.quiz = { view: 'setup', scope: 'node:' + S.sel, count: 0 };
        showMask();
        beginQuiz('node:' + S.sel, 0);
      }
      else if (act === 'answer') { answer(parseInt(t.dataset.k, 10)); }
      else if (act === 'next-q') { nextQuestion(); }
      else if (act === 'requiz') {
        var sc = S.quiz.scope;
        if (/^group:/.test(sc)) { startLevelQuiz(sc.slice(6)); }
        else {
          var c = S.quiz.items.length >= 30 ? 30 : Math.max(10, S.quiz.items.length);
          S.quiz = { view: 'setup', scope: sc, count: c };
          renderQuiz();
        }
      }
      else if (act === 'retry-wrong') { retryWrong(); }
      else if (act === 'open-qa') { openQa('all'); }
      else if (act === 'qa-node') { if (!S.sel) return; showMask(); beginQa('node:' + S.sel, 0); }
      else if (act === 'qa-scope') { S.quiz.scope = t.dataset.scope; renderQuiz(); }
      else if (act === 'qa-count') { S.quiz.count = parseInt(t.dataset.count, 10); renderQuiz(); }
      else if (act === 'qa-go') { beginQa(S.quiz.scope, S.quiz.count || 0); }
      else if (act === 'qa-judge') { qaJudge(); }
      else if (act === 'qa-rejudge') { qaRejudge(); }
      else if (act === 'qa-reveal') { qaReveal(); }
      else if (act === 'qa-hit') { qaHit(parseInt(t.dataset.i, 10)); }
      else if (act === 'qa-next') { qaNext(); }
      else if (act === 'qa-missed') { qaRetryMissed(); }
      else if (act === 'qa-again') { qaAgain(); }
      else if (act === 'toggle-qa-ans') {
        var card = t.closest('.qa-card');
        var ansEl = card && card.querySelector('.qa-ans');
        if (ansEl) {
          ansEl.hidden = !ansEl.hidden;
          t.textContent = ansEl.hidden ? '查看参考答案与得分点 ▾' : '收起参考答案 ▴';
        }
      }
    });

    document.addEventListener('keydown', function (e) {
      var q = S.quiz;
      if (!q) return;
      if (q.view !== 'run') { if (e.key === 'Escape') { closeQuiz(); } return; }
      var k = -1;
      if (['1', '2', '3', '4'].indexOf(e.key) >= 0) k = parseInt(e.key, 10) - 1;
      var low = e.key.toLowerCase();
      if (['a', 'b', 'c', 'd'].indexOf(low) >= 0) k = ['a', 'b', 'c', 'd'].indexOf(low);
      if (k >= 0 && !q.answered && k < q.items[q.i].q.o.length) { e.preventDefault(); answer(k); }
      if (e.key === 'Enter' && q.answered) { e.preventDefault(); nextQuestion(); }
    });

    $('#search').addEventListener('input', function () { S.query = this.value; renderTree(); });
    document.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'qa-draft' && S.quiz && S.quiz.view === 'qa-run') S.quiz.draft[S.quiz.i] = e.target.value;
    });
    document.querySelectorAll('.fchip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.fchip').forEach(function (b) { b.classList.remove('on'); });
        btn.classList.add('on');
        S.filter = btn.dataset.filter;
        renderTree();
      });
    });
    $('#btn-test').addEventListener('click', function () { openQuizSetup('all'); });
    var bw = $('#btn-wenda'); if (bw) bw.addEventListener('click', function () { openQa('all'); });
    $('#btn-badges').addEventListener('click', function () { openBadges(); });
    $('#btn-mistakes').addEventListener('click', function () { openMistakes(); });
    $('#btn-reset').addEventListener('click', function () {
      if (!confirm('确定清空本机的全部进度（成长值、成就、闯关评级、答题记录）？不可恢复。')) return;
      S.state = freshState();
      saveProgress();
      renderAll();
    });
    $('#btn-expand').addEventListener('click', function () {
      var anyClosed = Object.keys(S.collapsed).some(function (k) { return S.collapsed[k] && k.charAt(0) === 'G'; });
      S.collapsed = {};
      if (!anyClosed) S.groups.forEach(function (g) { S.collapsed['G:' + g.data.id] = true; });
      renderTree();
    });
  }

  function init() {
    loadProgress();
    build();
    renderAll();
    bind();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
