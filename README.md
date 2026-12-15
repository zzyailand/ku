# 尖塔实战工具箱 · STS2 Companion

一个面向《杀戮尖塔 2》（Slay the Spire 2）的**纯前端实战辅助工具**，移动端优先，无需后端、无构建依赖，打开浏览器即可使用；所有计数与牌组数据保存在本地 `localStorage`。

> 玩家自制的非商业练习项目，与 Mega Crit 无官方关联。游戏数值处于抢先体验阶段，最终以游戏内显示为准。

**在线体验（GitHub Pages）**：<https://zzyailand.github.io/ku/>

## 功能特性

- **战斗计算**
  - 攻击斩杀线：力量加算、虚弱 ×0.75、目标易伤 ×1.5，多段攻击逐段结算，计算格挡抵消、实际扣血与是否可击杀。
  - 承伤估算：根据敌人意图伤害、段数、虚弱与自身易伤/格挡，判断剩余生命与致死风险。
  - 格挡折算：敏捷加算与脆弱 ×0.75 后的实际格挡值。
- **稀有奖励计数器**
  - 内置 StS2 普通战 / 高进阶（A7+）普通与精英、StS1 普通与精英等概率规则。
  - 维护保底偏移（pity offset），实时计算下一张稀有牌概率，并用蒙特卡洛估算一次三选一至少出现一张稀有牌的概率。
- **牌组曲线分析**
  - 按费用、类型（攻击/技能/能力）、是否提供格挡快速录入。
  - 输出总牌数、平均费用、0 费与高费占比、能力/防御牌数量、费用曲线与类型分布图，并给出精简的曲线诊断建议。
- **数值速查**
  - 状态效果与伤害公式、经典经济节奏、进阶难度设计一览。

## 技术栈

- 原生 HTML5 / CSS3 / JavaScript（ES6+，无框架、无 npm 依赖）
- CSS 自定义属性（低饱和配色）、响应式移动优先布局、`position: sticky` 标签导航
- `localStorage` 本地持久化
- 概率分布使用轻量蒙特卡洛模拟（40,000 次采样），图表为纯 CSS 绘制

## 快速开始

直接用浏览器打开 `index.html` 即可，也可以启动一个本地静态服务器：

```bash
# 任选其一
python3 -m http.server 8000
npx serve .
```

然后访问 `http://localhost:8000`。

## 目录结构

```
sts2-companion/
├── index.html          # 页面结构与四个功能标签
├── styles.css          # 全部样式与响应式规则
├── app.js              # 计算、概率模拟、牌组状态与渲染逻辑
├── .github/
│   └── workflows/
│       └── deploy.yml  # 推送到 main 后自动部署 GitHub Pages
├── .gitignore
├── LICENSE
└── README.md
```

## 部署到 GitHub Pages

仓库已内置 GitHub Actions 工作流，并已将 Pages 来源设为 **GitHub Actions**。推送到 `main` 分支后会自动构建部署，线上地址：

<https://zzyailand.github.io/ku/>

Fork 到自己的仓库后，如未自动开启，可手动操作：

1. 打开仓库 **Settings → Pages**。
2. **Build and deployment → Source** 选择 **GitHub Actions**。
3. 等待 Actions 运行完成即可。

也可以使用任意静态托管（Vercel、Netlify、Cloudflare Pages），将根目录作为发布目录即可。

## 数值依据

伤害与格挡公式参考了社区对游戏机制的整理与解包说明，包括力量/敏捷的加算时机、易伤/虚弱/脆弱的乘区、多段攻击逐段结算以及最终生命损失向下取整等：

- Spire Codex — Combat Mechanics
- Game Design Lab — Combat, damage and Block
- Spire Handbook — Keywords and timing rules

奖励概率与保底机制综合自社区 Wiki 与玩家实测；不同进阶等级与版本可能调整，代码中的参数集中在 `app.js` 的 `PRESETS` 对象中，便于随版本更新。

## 后续计划

- [ ] 接入可搜索的卡牌 / 遗物数据库（需稳定数据源与版本管理）
- [ ] 敌人攻击模式与伤害速查
- [ ] 牌组导入 / 导出（JSON）与多牌组管理
- [ ] 伤害计算支持更多增伤来源（力量之外的遗物、药水、易伤层数等）
- [ ] PWA 离线安装与桌面端布局优化

## 作者

郑中一 · 智能建造工程本科，正在求职游戏策划 / 技术招聘方向。

- Email：1910537598@qq.com
- GitHub：[@zzyailand](https://github.com/zzyailand)，欢迎通过 Issue 或 PR 交流

## 许可证

[MIT License](LICENSE)
