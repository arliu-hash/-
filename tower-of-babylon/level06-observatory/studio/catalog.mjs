import fs from 'node:fs'
const read = (key) => JSON.parse(fs.readFileSync('docs/' + key + '.json'))
const title = read('names'),
  stats = read('forma-report')
const part = (id) =>
  '<article><a class="thumb" href="Observatory.html#' +
  id +
  '"><img alt="' +
  id +
  '" loading="lazy" width="560" height="480" src="previews/kit/' +
  id +
  '.jpg"></a><div><b>' +
  id +
  '</b>　' +
  title[id] +
  '<p>' +
  stats[id].expanded.toLocaleString('en-US') +
  ' 三角面　·　' +
  stats[id].parts +
  ' 个实体</p><a href="src/models/' +
  id +
  '.glb" download>GLB</a>　<a href="models/' +
  id +
  '.forma" download>Forma 源文件</a></div></article>'
const section = (prefix, name) =>
  '<section id="' +
  prefix +
  '"><h2>' +
  name +
  '</h2><main>' +
  Object.keys(title)
    .filter((id) => id.startsWith(prefix))
    .map(part)
    .join('') +
  '</main></section>'
const shots = [
  '初见天球仪',
  '三桥俯瞰',
  '西侧回廊',
  '回望观星门',
  '悬拱与垂锤',
  '齿轮轴组',
  '微缩世界',
  '塔外阶梯',
]
  .map(
    (s, i) =>
      '<a class="shot" href="Observatory.html#' +
      i +
      '"><img src="previews/' +
      i +
      '.jpg" width="1560" height="975" alt="' +
      s +
      '">' +
      s +
      '</a>',
  )
  .join('')
fs.writeFileSync(
  'Catalog.html',
  `<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><title>观星台 · 模型图录</title><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{margin:0;background:#f6f1e6;color:#273552;font:16px/1.7 system-ui}a{color:inherit;text-underline-offset:5px}header{background:linear-gradient(90deg,#121d3fec,transparent),url(previews/6.jpg) 50% 42%/cover;color:#ffebc9;padding:7vw 6vw}h1{font:600 clamp(35px,5vw,73px) serif;margin:10px 0}small{letter-spacing:.18em}nav{padding:15px 6vw;position:sticky;top:0;display:flex;gap:22px;overflow:auto;white-space:nowrap;background:#223250;color:#fff2d2}nav a,.shot{text-decoration:none}img{width:100%;height:auto;display:block}.shot img{margin-bottom:8px}section{margin:3em 6vw;scroll-margin-top:85px}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(225px,100%),1fr));gap:20px}.wide{grid-template-columns:repeat(2,1fr)}article{background:#fffcf6;border:1px solid #e2d4bd}article div{padding:14px}article a{font-size:14px}article p{color:#766250;font-size:13px;margin:5px 0}b{font-family:monospace;color:#995f30}img:hover{filter:brightness(1.045)}@media(max-width:670px){.wide{grid-template-columns:1fr}}</style>
<header><small>THE CELESTIAL MECHANISM　/　VI</small><h1>观星台 · 实模图录</h1>52 项设计与环廊地坪　 /　 点击图片查看三维模型<br><br><a href="Observatory.html">打开 360° 场景</a>　　 <a href="models/Babylon-VI.blend">Blender 工程</a></header>
<nav><a href="#views">场景</a><a href="#A">建筑</a><a href="#B">天球仪</a><a href="#C">微缩世界与天体</a><a href="#D">陈设</a><a href="#G">地坪</a></nav>
<section id="views"><h2>八个视角</h2><p>入口含翼牛的组合件见 <a href="models/Portal.glb">Portal.glb</a>。A02 是门墙，D08 是浮雕。星环 B07 配合 24 块 B13 使用。<br>初始状态见 <a href="models/Arrival.glb">Arrival.glb</a>，完整显现状态见 <a href="models/Babylon-VI.glb">Babylon-VI.glb</a>。</p><main class="wide">${shots}</main></section>
${section('A', '01　建筑模块')}${section('B', '02　天球仪')}${section('C', '03　微缩世界与天体')}${section('D', '04　观测器具与陈设')}${section('G', '05　附加地坪')}</html>`,
)
