/* 可直接替换为自己的作品数组，字段见 README。 */
window.collection = [
  ['暮色','ffbd88','e66257','292448'], ['薄荷','ecffbd','55b89f','09393c'],
  ['蓝调','effaff','6599ff','15285a'], ['琥珀','fff8df','f4aa24','793222'],
  ['葡萄','fff6d0','ab8bd4','2b1f54'], ['春分','ffebae','9daf54','223a35'],
  ['烟霞','ffe3dc','fa8b98','682c54'], ['霜降','fffcef','aac8cb','284459'],
  ['流萤','e5ff57','609785','141c32'], ['朱砂','ffe2c7','df4737','43181a'],
  ['深海','9ffaff','227a93','040e2c'], ['月光','fff8cd','9592cc','302e42']
].map(([title, light, mid, dark], index) => {
  const width = 600, height = [820,630,930,710,760][index % 5];
  const landscape = index % 3 !== 1;
  const x = 160 + (index * 127) % 300;
  const y = height * .36;
  let art = '<rect width="100%" height="100%" fill="#' + mid + '"/>';
  if (landscape) {
    art += `<circle cx="${x}" cy="${y}" r="84" fill="#${light}"/>`;
    for (let i=0; i<8; i++) {
      const h = height * (.46 + i*.07);
      const bend = Math.sin(index+i)*145;
      art += `<path d="M0 ${h} q150 ${bend} 300 0 t300 0 V${height} H0Z" fill="#${dark}" opacity=".34"/>`;
    }
  } else {
    for (let i=0; i<36; i++) {
      art += `<ellipse cx="300" cy="${height/2}" rx="245" ry="${60+i*2}" fill="none" stroke="#${i<18?light:dark}" stroke-width="3" transform="rotate(${i*5+index*11} 300 ${height/2})"/>`;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">${art}</svg>`;
  return {id:String(index+1), title, width, height, category:landscape?'山色':'几何',
    image:'data:image/svg+xml,'+encodeURIComponent(svg),
    prompt:title+'主题的极简丝网印刷画，'+(landscape?'圆日悬于远山之上，八层剪影由浅入深，山脊如潮水起伏。':'三十六道椭圆细线绕中心旋转，交叠成一枚轻盈的花环。')+
      `主色 #${mid}，亮部 #${light}，暗部 #${dark}。四周留白，无文字。`};
});
