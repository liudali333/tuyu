# 图语 Tuyu

[在线访问图语](https://liudali333.github.io/tuyu/)

中文提示词图库，使用原生 HTML、CSS 和 JavaScript。无需构建、数据库或第三方服务。

![图语桌面预览](preview.png)

## 本地预览

在项目根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，浏览器打开 http://127.0.0.1:8000/ 。也可以直接部署到静态托管服务。剪贴板写入通常需要 HTTPS 或 localhost。

## 添加作品

线上版展示 20,609 张 WebP 预览图，按需加载中文提示词。图库内容的使用范围见 [图库说明](library/NOTICE.md)。

仓库还提供 12 幅原创 SVG 示例，保存在 art 目录。如需切换为自有图库，可将 site.js 中的 collection 函数替换为以下内容。请使用有权发布的内容。

```js
async function collection() {
  return [{
  id: "mountain", // 唯一标识，用于详情页链接
  title: "山色",
  category: "风景",
  image: "images/mountain.jpg",
  width: 900,
  height: 1200,
  prompt: "山谷中的第一束晨光，远处群峰被雾气分成层次。"
  }];
}
```

宽高用于计算瀑布流位置。可选字段 full 指定高清图。分类根据数据生成。支持按批渲染、键盘方向键切图、Esc 关闭、复制提示词和减少动态效果。

## 许可

MIT。许可适用于本仓库代码及随附示例，library 目录下的图片和提示词不在 MIT 许可范围内。

