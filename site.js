const $ = selector => document.querySelector(selector);
const main = $('main'), dialog = $('dialog');
const names = {Portrait:'人像', Anime:'动漫', Art:'插画', Poster:'海报', Product:'产品',
  Design:'平面设计', Scene:'风景建筑', Food:'美食', Animal:'动物', Creative:'创意'};
async function readJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}
$('#total').textContent = '正在加载图库…';
async function collection() {
  const [rows, metadata] = await Promise.all([readJSON('library/index.json'),readJSON('library/details.json')]);
  return rows.map(([id,title,tag,width,height],i) => {
    const folder = 'library/' + String(Math.floor(i/200)).padStart(3,'0');
    return {id,title,width,height,number:i+1,meta:metadata[i],category:names[tag],image:folder+'/'+id+'.webp',folder};
  });
}
const all = await collection().catch(error => {
  $('#total').textContent = '图库加载失败，请刷新';
  throw error;
});
const cache = new Map();
async function promptFor(item) {
  if (!item.folder) return item.prompt;
  const key = item.folder;
  if (!cache.has(key)) {
    if (cache.size >= 12) cache.delete(cache.keys().next().value);
    cache.set(key, readJSON(key+'/text.json').catch(error => {
      cache.delete(key);
      throw error;
    }));
  }
  return (await cache.get(key))[item.id];
}
const categories = ['全部', ...new Set(all.map(item => item.category))];
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
let list = all, offset = 0, columns = [], heights = [], selected = 0;

function appendBatch() {
  const fragment = list.slice(offset, offset + 60);
  for (const item of fragment) {
    const col = heights.indexOf(Math.min(...heights));
    const link = document.createElement('a');
    link.href = '#' + encodeURIComponent(item.id);
    link.setAttribute('aria-label', item.title);
    const image = new Image(item.width, item.height);
    image.loading = 'lazy';
    image.alt = item.title;
    image.src = item.image;
    link.append(image);
    columns[col].append(link);
    heights[col] += item.height / item.width + .04;
    reveal.observe(link);
  }
  offset += fragment.length;
}

const reveal = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    reveal.unobserve(entry.target);
    if (motion.matches) entry.target.animate([
      {opacity:0, transform:'translateY(20px)', clipPath:'inset(0 0 36% 0)'},
      {opacity:1, transform:'none', clipPath:'inset(0)'}
    ], {duration:520, delay:140 * entry.boundingClientRect.left / innerWidth,
        easing:'cubic-bezier(.2,.7,.2,1)', fill:'backwards'});
  }
});

function layout() {
  reveal.disconnect();
  const count = Math.max(2, Math.min(6, Math.floor(innerWidth / 290)));
  columns = Array.from({length:count}, () => document.createElement('article'));
  heights = columns.map(() => 0);
  main.replaceChildren(...columns);
  offset = 0;
  appendBatch();
}

function filter(category) {
  for (const button of $('nav').children)
    button.setAttribute('aria-pressed', button.dataset.name === category);
  list = category === '全部' ? all : all.filter(item => item.category === category);
  scrollTo(0,0);
  layout();
}

$('#total').textContent = '共 ' + all.length.toLocaleString('zh-CN') + ' 件作品';
for (const category of categories) {
  const button = document.createElement('button');
  button.dataset.name = category;
  button.textContent = category;
  button.onclick = () => filter(category);
  $('nav').append(button);
}
filter('全部');
new IntersectionObserver(entries => {
  if (entries[0].isIntersecting && offset < list.length) appendBatch();
}, {rootMargin:'800px'}).observe($('#end'));

addEventListener('resize', () => {
  const count = Math.max(2, Math.min(6, Math.floor(innerWidth / 290)));
  if (count !== columns.length) {
    const previous = offset;
    layout();
    while (offset < previous) appendBatch();
  }
});

let rawText = '';
function openItem() {
  const index = list.findIndex(item => '#' + encodeURIComponent(item.id) === location.hash);
  if (index === -1) {
    dialog.close();
    return;
  }
  selected = index;
  const item = list[index];
  dimensions(item);
  rawText = '';
  $('summary').hidden = false;
  $('#preview').src = item.full || item.image;
  if (motion.matches) $('#preview').animate([{opacity:.3, transform:'scale(.985)'},{opacity:1,transform:'none'}],{duration:320});
  $('#preview').alt = $('#title').textContent = item.title;
  $('details').open = true;
  labelSummary();
  $('p').textContent = '正在加载提示词…';
  $('#copy').hidden = true;
  promptFor(item).then(text => {
    if (list[selected] !== item) return;
    rawText = text || '';
    renderText(rawText);
    $('#copy').hidden = !text;
  }).catch(() => {
    if (list[selected] === item) $('p').textContent = '加载失败，请重新打开作品';
  });
  $('#copy span').textContent = '复制提示词';
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = $('section').scrollTop = 0;
}
function step(delta) {
  const next = list[(selected + delta + list.length) % list.length];
  history.replaceState(null, '', '#' + encodeURIComponent(next.id));
  openItem();
}
$('#prev').onclick = () => step(-1);
$('#next').onclick = () => step(1);
$('#close').onclick = () => dialog.close();
dialog.onclose = () => history.replaceState(null,'',location.pathname + location.search);
dialog.onkeydown = event => {
  if (event.key === 'ArrowRight') step(1);
  if (event.key === 'ArrowLeft') step(-1);
};
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(rawText);
    $('#copy span').textContent = '已复制';
  } catch {
    $('details').open = true;
    $('p').textContent = rawText;
    getSelection().selectAllChildren($('p'));
    $('#copy span').textContent = '已选中，请手动复制';
  }
};
const numericRows = [
  [14,17,17,17,17,17,14], [4,12,4,4,4,4,14],
  [14,17,1,2,4,8,31], [30,1,1,14,1,1,30],
  [2,6,10,18,31,2,2], [31,16,30,1,1,17,14],
  [6,8,16,30,17,17,14], [31,1,2,4,8,8,8],
  [14,17,17,14,17,17,14], [14,17,17,15,1,2,12]
];
function drawNumber(value) {
  const canvas = $('#number');
  const digits = String(value).padStart(3,'0');
  canvas.width = (digits.length*42 - 7)*2;
  canvas.height = 98;
  canvas.style.width = canvas.width/2+'px';
  canvas.setAttribute('aria-label','作品编号 '+digits);
  const pen = canvas.getContext('2d');
  [...digits].forEach((digit,i) => {
    numericRows[digit].forEach((mask,row) => {
      for (let column=0;column<5;column++) {
        pen.fillStyle = mask & (16 >> column) ? '#ececea' : '#1f1f1e';
        for(let y=0;y<3;y++) for(let x=0;x<3;x++) {
          pen.fillRect(i*84+column*14+x*4.67,row*14+y*4.67,3.7,3.7);
        }
      }
    });
  });
}

function dimensions(item) {
  const [model,w,h] = item.meta || ['',item.width,item.height];
  $('#model-row').hidden = !model;
  $('#model').textContent = model;
  const ratios = [[9,16],[2,3],[3,4],[1,1],[4,3],[3,2],[16,9]];
  const distance = ([x,y]) => Math.abs(y/x-h/w);
  const best = ratios.sort((a,b) => distance(a)-distance(b))[0];
  $('#size').textContent = best.join(':')+' · '+w+' × '+h;
  $('#preview').style.setProperty('--aspect',w/h);
  drawNumber(item.number);
}
function labelSummary() {
  $('summary').textContent = $('details').open ? '收起提示词' : '显示提示词';
}
$('details').ontoggle = labelSummary;
$('#stage').onclick = event => {
  if (event.target === $('#stage')) dialog.close();
};
function renderText(text) {
  const output = $('p');
  output.replaceChildren();
  for (const paragraph of (text || '暂无中文提示词').split(/\n{2,}/)) {
    const block = document.createElement('span');
    const heading = /^([^：\n]{1,6})：/.exec(paragraph);
    if (heading) {
      const label = document.createElement('strong');
      label.textContent = heading[1];
      block.append(label);
    }
    block.append(paragraph.slice(heading?.[0].length || 0));
    output.append(block);
  }
  $('summary').hidden = !text;
}

addEventListener('hashchange', openItem);
openItem();
