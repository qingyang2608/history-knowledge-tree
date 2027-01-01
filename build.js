/* 把 index.html + 各数据/脚本内联为离线单文件：初中历史知识树.html */
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const files = ['d1.js', 'd2.js', 'd3.js', 'd4.js', 'd5.js', 'wenda.js', 'judge.js', 'app.js'];
let h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const js = files.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n;\n');
const tags = files.map(f => '<script src="' + f + '"></script>').join('\n');
if (!h.includes(tags)) throw new Error('script tags block not found in index.html');
h = h.replace(tags, '<script>\n' + js + '\n</script>');
const out = path.join(dir, '初中历史知识树.html');
fs.writeFileSync(out, h, 'utf8');
console.log('built', path.basename(out), Math.round(fs.statSync(out).size / 1024) + 'KB');
