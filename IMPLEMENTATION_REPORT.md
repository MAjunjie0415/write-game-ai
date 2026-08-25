# 第三阶段绘本视觉实现报告

## 结果

“打字旅行”已经从被否定的微缩实景/3D 摄影感改为原创 2D 手绘旅行绘本：水彩晕染、彩铅细节、暖纸底色和珊瑚红手绘路线。核心交互是同一目标城市先呈现灰蓝线稿，每个正确字母从左向右唤醒一部分水彩，小高铁同步沿全程路线前进。

项目目录不是 Git 仓库，没有 commit、推送、PR 或部署。本阶段只修改本地文件。

## 实际修改

- `assets/scenes/desktop/*.webp`：六张 1600×700 绘本运行时图。
- `assets/scenes/mobile/*.webp`：六张 900×720 独立移动构图。
- `assets/scenes/originals/*.png`：六张桌面 PNG 母版，仅随源码保留，不进入 `dist/`。
- `styles.css`：暖纸、水彩色、墨蓝手绘边框、亲子邀请函车票、绘本观察窗、合并式打字/键盘跨页和旅行图鉴。
- `src/app.js`：当前目标城灰蓝稿铺底，彩色层由 `charIndex / pinyin.length` 从 0% 逐字揭开。
- `src/city-scenes.js`：六城本地资产、焦点、地标文案与降级色的唯一映射。
- `tests/ui.test.js`：移动到站胶囊与 reduced-motion 回归合同。
- `artifacts/redesign/image2/phase3-storybook/`：Image2 提示词、视觉报告、清单、联系表、交付校验和浏览器截图。

## 不变边界

`src/engine.js`、`src/storage.js` 和 `src/ui.js` 的产品语义不变：五个目标共 33 个正确字符，错误不推进；大小写等价；组合输入、粘贴与修饰键忽略；暂停时间不计入成绩；指法映射、成绩公式、本地最佳、印章、图鉴和隐私边界保持。

总进度只由 `game.correct / 33` 派生，城市上色只由当前城市的 `charIndex / pinyin.length` 派生。没有动画队列或计时器；快速输入只覆盖最新 CSS 变量。

## 独立纠错

Codex 在最终验收中发现 `prefers-reduced-motion: reduce` 把小高铁的 `transform` 清零，导致进度位置完全不更新。现已改为只取消高铁的 transition；速度线和到站装饰仍取消位移，并增加合同测试保证 reduced-motion 下高铁保持位置反馈。

## 已知限制

- 没有进行真实儿童/家长可用性测试。
- 没有在真实 Safari、Edge、实体触屏设备或不同 DPR 设备矩阵上验证。
- reduced-motion 的规则和合同已验证，但本轮未通过操作系统偏好做真实浏览器截图。
- 没有生产部署、线上监控或真实用户数据验证。
