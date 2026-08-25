# 第三阶段视觉 QA

状态：`passed`（本地 Chromium 与自动门禁）

## 视觉真源与证据

- Image2 六城桌面联系表：`artifacts/redesign/image2/phase3-storybook/previews/desktop-contact-sheet.jpg`
- Image2 六城手机联系表：`artifacts/redesign/image2/phase3-storybook/previews/mobile-contact-sheet.jpg`
- 设计计划：`artifacts/redesign/image2/phase3-storybook/CODEX_DESIGN_PLAN.md`
- 交付核验：`artifacts/redesign/image2/phase3-storybook/DELIVERY_RECORD.md`
- 实现截图：`artifacts/redesign/image2/phase3-storybook/qa/screenshots/`

验收视口为 1280×800 与 360×800。源码资产、联系表和最终页面均由 Codex 独立目检。

## 视觉判断

- 六城使用统一的原创 2D 水彩和彩铅语言，未沿用旧版摄影、3D、模型或微缩实景感。
- 北京宫墙飞檐、天津之眼/海河、济南泉水、南京城墙、苏州水巷、上海黄浦江天际线可独立辨认。
- 图片中未见文字、拼音、数字、标牌、商标、水印或 UI；所有信息层由 HTML/CSS 渲染。
- 视觉签名“灰蓝线稿逐字苏醒为水彩”在第一键 1/7 与城市切换 0% 状态均实测生效。
- 欢迎页像夹着车票的旅行邀请，游戏页是一扇绘本观察窗，完成页是印章旅行图鉴；没有深蓝工业车厢或通用数据看板感。

## 响应式与交互

- 360×800 无横向溢出，核心交互完整处于首屏；屏幕键高度 44px。
- 1280×800 无横向溢出；场景和路线完整可见，打字/键盘区可继续向下滚动查看。
- 错误键不改变列车或水彩揭开进度；正确键同时改变拼音、下一键、手指、场景与全程路线。
- 到站胶囊保持单行，不遮挡城市主体。
- reduced-motion 最终只取消过渡和装饰位移，小高铁仍根据 33 字符进度更新位置。

## 迭代中关闭的问题

- 天津初稿混入济南泉水、锦鲤与园林石桥语汇：已独立重做。
- 手机概念稿指法区像第四排键盘、到站胶囊被拉伸：生产图改为纯环境背景，真实 UI 由代码绘制并修复定位。
- 上海手机首稿含疑似伪文字且偏写实：已淘汰并独立重做，最终包不含该稿。
- reduced-motion 清空高铁位置：Codex 在最终代码审查中发现并修复，新增回归合同。

## 未替代的外部验收

本结论不代表真实儿童/家长可用性、Safari/Edge/实体设备矩阵、生产部署或线上数据验证。
