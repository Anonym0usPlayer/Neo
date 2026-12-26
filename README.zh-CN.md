# <span style="font-family: neo;">✦ Neo </span>精心打磨的界面，灵动自由的思维
- Neo是专为思源笔记设计的第三方主题，以 Apple（macOS/iOS）设计语言为灵感，营造统一、精致且赏心悦目的笔记空间
- Neo主题大量参考了[Asri主题](https://github.com/mustakshif/Asri)的设计和创意，非常感谢[mustakshif](https://github.com/mustakshif)，没有你超强的审美、技术力和让人惊叹的创意，就不会有Neo的出现
> 说明：本版本已将 Neo+ 扩展到主题中，无需再单独安装 Neo+ 插件；扩展设置项直接排在思源的「外观模式」菜单下方。
## 更新日志
完整更新历史可查看[CHANGELOG](https://github.com/QYLexpired/Neo/blob/main/CHANGELOG.md)
### <span style="font-family: neo;">1.8.9</span>
- 适配思源3.9.1
- 为移动端增加侧栏动态模糊效果
- 自由配色支持配置CSS代码片段
- 支持快速开关紧凑模式、支持单独配置编辑器紧凑模式
- 导出PDF时支持开启打印模式
- 适配数据库图表视图
- 重做、移除并新增部分纹理
- 优化大量细节
## 说明
- 主题的部分样式和功能无法仅通过 CSS 实现，因此集成了 [Neo+](https://github.com/QYLexpired/Neo-Plus) 扩展。点击思源顶栏的「外观模式」，Neo+ 设置的各项入口会直接追加在「明亮 / 暗黑 / 跟随系统」下方（不再套一层父菜单）；如果同时启用了独立的 Neo+ 插件，请停用其中一份，避免功能重复生效。
- Neo 主题与集成的扩展均不会对文档数据进行任何修改，可随时启用或停用，不存在迁移负担
- 使用过程中有任何问题或建议，可通过[Neo 主题介绍及反馈综合帖](https://ld246.com/article/1783158376401)或[GitHub](https://github.com/QYLexpired/Neo/issues)进行反馈
## 扩展设置与本地构建
- `plugin/` 以 Git 子模块固定上游 [Neo-Plus](https://github.com/QYLexpired/Neo-Plus) 的版本；主题侧的兼容适配与菜单注入代码位于 `integration/`，不修改插件源码，因此主题和插件仍可分别同步上游。
- 扩展配置以格式化 JSON 保存在工作空间的 `data/snippets/Neo-Plus.config.json`，可直接备份或手动编辑。首次读取时若该文件不存在，会自动迁移旧版 `data/storage/petal/Neo-Plus/config` 的配置，并保留旧文件作为备份。
- 首次安装依赖与构建（需要 Node.js、npm 和 Git）：
  ```bash
  git submodule update --init --recursive
  npm install
  npm --prefix plugin install
  npm run package   # 构建 theme.css、plugin/index.js、theme.js，并生成 package.zip
  ```
- 只构建不打包用 `npm run build`；只改主题样式用 `npm run build:theme`。
- 构建 `theme.js` 后，可运行 `npm run test:integration`，通过 jsdom 快速验证插件初始化、原生外观模式菜单中的扩展设置项、配置持久化与重启恢复、旧配置迁移以及卸载清理是否正常。
- 同步主题上游：`git pull --ff-only`，随后按需执行 `git submodule update --init --recursive` 以采用主题固定的插件版本。
- 同步插件上游：`npm run update:plugin`（将 `plugin/` 子模块更新到其上游跟踪分支的最新提交并重新构建；新克隆后的分离 HEAD 状态也可直接使用）。也可以进入 `plugin/` 自行拉取后执行 `npm run build:integration`。如果 `plugin/` 有未提交改动，请先提交或暂存；同步后如更新了插件版本，请在主题仓提交子模块指针以便他人复现。
- 思源会在已选主题的安装目录存在 `theme.js` 时自动加载主题脚本，无需在 `theme.json` 中声明或手动修改配置。若在思源运行期间新增或删除 `theme.js`，请重启思源（或重新应用外观主题）让内核重新检测。`theme.js` 属于本地构建产物，不纳入版本控制，但 `npm run package` 生成的 `package.zip` 会包含它。
## 支持我
Neo主题是完全免费的，如果喜欢这个主题，欢迎在[GitHub](https://github.com/QYLexpired/Neo)为我点亮小星星，也可以[请我喝杯咖啡](https://icnmjy02sv9g.feishu.cn/wiki/FekNwrtB7ia1WckYelRckwzZnig?from=from_copylink)
## 特性
#### 始终如一的体验
- 适配macOS、Windows及移动端，保持全平台视觉一致性
#### 精致考究的设计
- 采用OKLCH色彩空间构建色彩模型，实现灵活的配色扩展并兼顾文字可读性
- 引入超椭圆平滑圆角
- 全局使用毛玻璃效果，让界面通透且富有层次感
- 引入溢出渐隐效果，让滚动内容在边缘自然淡出
- 弹性缓动动效让界面切换与操作反馈更自然
#### 收放自如的配色
- 预设配色：内置数十套风格各异的预设配色方案及数百套经典配色的配色库
- 自由配色：完全自定义界面关键色值
- 基色配色：通过选取基色、饱和度和亮度自定义界面颜色，支持基色跟随题头图或跟随系统强调色
- 额外引入新粗野主义风格配色
- 随机配色：每次启动思源，从主题的所有配色方案中随机选择
- 高对比：在明亮模式下，让顶栏、停靠栏采用深色背景色
- 反转界面色：在暗黑模式下，让侧栏与正文区域的背景色反转
#### 细腻多变的界面
- 超级融合：将页签栏、面包屑、题头图和笔记正文无缝融合（源于Asri主题）
- IDE风格：以线条划分界面区域（源于Asri主题）
- 侧栏静音：突出编辑器区域，使正文、侧栏更具层次感
- 垂直页签：将页签栏垂直排列，方便查看与切换
- 内置大量纹理，也支持将自定义图片设为纹理或背景
#### 自然灵动的交互
- 添加平滑光标和流体光标效果
- 支持聚焦块指示效果
- 为搜索列表添加卡片排列效果，提升阅读效率
- 可将斜杠菜单展开为多列，并通过键盘方向键进行导航
#### 清晰舒适的排版
- 优化全局文字样式，让中英文内容更易读
- 可设置彩色标题，提升区分度
- 支持列表子弹线，让列表层级更加清晰
## 注意
主题的某些特性对思源原生样式进行了大幅改造，因此存在**无法修复**的兼容性问题，若影响使用请及时关闭；此外，部分特性对性能消耗较大，需谨慎开启
- 超级融合
    - 文档动态加载滚动条无法正确指示当前浏览位置
    - 无法通过方向键或块拖拽触发编辑器向上滚动
    - 导致数据库表头吸顶失效或位置错误
    - 可能与部分插件存在冲突
    - 该特性添加了部分模糊、折射效果，可能导致卡顿
- 多列斜杠菜单
    - 存在分屏时，菜单可能会延伸到其他编辑器，导致遮挡区域的光标无法通过方向键移动到其他块
- 毛玻璃
    - 导致渲染压力增加，若感知卡顿需关闭或调整至轻量档位
- 流体光标
    - 光标拖尾动画会导致性能显著降低，需谨慎开启
## 写在最后
- Neo的性能：全局样式改造比默认主题需要更多资源，虽然已尽力优化（包括Neo+的`performancetuning`模块），流畅度仍取决于设备、插件和代码片段等多种因素。若以默认主题的流畅度为1，Neo可能为0.9；叠加复杂插件或低效代码片段后，还可能降至0.9 × 0.9 = 0.81，因此卡顿未必只由主题引起
- Neo的彩蛋：Neo主题有很多隐藏的小细节，期待你的探索（比如试试在块菜单-外观处改变引述块的整体文字颜色，看看会发生什么）
- 再次感谢[Asri主题](https://github.com/mustakshif/Asri)和其作者[mustakshif](https://github.com/mustakshif)
## 致谢
制作Neo主题时，从以下项目汲取了大量灵感，感谢这些项目的制作者
- [Asri](https://github.com/mustakshif/Asri)
- [Cupertino](https://github.com/aaaaalexis/obsidian-cupertino)
- [Border](https://github.com/akifyss/obsidian-border)
- [Rem Craft](https://github.com/svchord/Rem-Craft)
- [Savor](https://github.com/royc01/notion-theme)
- [Baseline](https://github.com/aaaaalexis/obsidian-baseline)
- [AnuPpuccin](https://github.com/anubisnekhet/AnuPpuccin)
