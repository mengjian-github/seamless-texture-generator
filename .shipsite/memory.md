# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-28 · Seamless Texture Generator 的设计方向是"石墨样本台"：冷灰绿石墨场 #dde3df、象牙实验台 #f6f8f6、深薄荷主色 #0d6b54，Gantari 字族；签名母题是薄荷缝线基准记号（标志四贴片在薄荷菱点相遇＝预览边界参考线＝收尾带端点共用同一几何）。 why: 站长指定中性石墨+薄荷+触感样块；工作区近期站点已大量使用暗色控制台，本站需与之区分；薄荷缝线直接来自工具自身的平铺边界参考线，是只有这个产品 (from run_204ca504-c41-design)

## Open issues
- 2026-12-31 · Home sections' alternating tint was applied with `.home-section:nth-of-type(even) { background-image: linear-gradient(var(--surface-alt), var(--surface-alt)) }`; it is now a plain background-color on the same rule in app — why: Post-launch finding said section#examples started at x=172, 52px in from x=120; measured on built dist with Playwright: all 7 home-section boxes left=120 w=1200, h2=172. (from run_950be9f3-519)
- 2026-12-28 · 本站设计阶段 render_draft 因站长未开通 Cloudflare 浏览器（owner_browser_held）始终不可用；处理路径是改用 self_check_draft 推进并在交接时如实说明渲染缺失，不得谎称渲染完成。 why: 首屏草稿三次 self_check 通过但从未经过浏览器测量；构建与 QA 阶段会实测，设计文档中的对比度与控件状态值是源码级背书而非渲染背书。 (from run_204ca504-c41-design)

## Lessons
_(none yet)_
