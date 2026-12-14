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
  const rows = await readJSON('library/index.json');
  return rows.map(([id,title,tag,width,height],i) => {
    const folder = 'library/' + String(Math.floor(i/200)).padStart(3,'0');
    return {id,title,width,height,category:names[tag],image:folder+'/'+id+'.webp',folder};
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

function openItem() {
  const index = list.findIndex(item => '#' + encodeURIComponent(item.id) === location.hash);
  if (index === -1) {
    dialog.close();
    return;
  }
  selected = index;
  const item = list[index];
  $('#preview').src = item.full || item.image;
  $('#preview').alt = $('#title').textContent = item.title;
  $('details').open = true;
  $('p').textContent = '正在加载提示词…';
  $('#copy').hidden = true;
  promptFor(item).then(text => {
    if (list[selected] !== item) return;
    $('p').textContent = text || '暂无中文提示词';
    $('#copy').hidden = !text;
  }).catch(() => {
    if (list[selected] === item) $('p').textContent = '加载失败，请重新打开作品';
  });
  $('#copy').textContent = '复制提示词';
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
    await navigator.clipboard.writeText($('p').textContent);
    $('#copy').textContent = '已复制';
  } catch {
    $('details').open = true;
    getSelection().selectAllChildren($('p'));
    $('#copy').textContent = '已选中，请手动复制';
  }
};
addEventListener('hashchange', openItem);
openItem();
