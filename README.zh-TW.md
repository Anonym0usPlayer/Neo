# <span style="font-family: neo;">✦ Neo </span>精心打磨的介面，靈動自由的思維
- Neo 是專為思源筆記設計的第三方主題，以 Apple（macOS/iOS）設計語言為靈感，營造統一、精緻且賞心悅目的筆記空間
- Neo 主題大量參考了 [Asri 主題](https://github.com/mustakshif/Asri) 的設計和創意，非常感謝 [mustakshif](https://github.com/mustakshif)，沒有你超強的審美、技術力和令人驚嘆的創意，就不會有 Neo 的出現
> 說明：本版本已將 Neo+ 擴充整合進主題，無需再單獨安裝 Neo+ 外掛；擴展設定項目直接排在思源的「外觀模式」選單下方。
## 更新日誌
完整更新紀錄可於 [CHANGELOG](https://github.com/QYLexpired/Neo/blob/main/CHANGELOG.md) 查看
### <span style="font-family: neo;">1.8.9</span>
- 適配思源 3.9.1
- 為行動版側欄新增動態模糊效果
- 自由配色支援自訂 CSS 程式碼片段
- 支援快速切換緊湊模式，也可單獨設定編輯器的緊湊模式
- 匯出 PDF 時可啟用列印模式
- 適配資料庫圖表檢視
- 重新設計部分紋理，移除部分舊紋理並加入新紋理
- 改善多項介面細節
## 說明
- 主題的部分樣式和功能無法僅透過 CSS 實現，因此整合了 [Neo+](https://github.com/QYLexpired/Neo-Plus) 擴充。點擊思源頂欄的「外觀模式」，Neo+ 擴展設定的各項入口會直接附加在「明亮 / 暗黑 / 跟隨系統」下方（不再包一層父選單）；若同時啟用了獨立的 Neo+ 外掛，請停用其中一份，避免功能重複生效。
- Neo 主題與整合的擴充均不會對文件資料進行任何修改，可隨時啟用或停用，不存在遷移負擔
- 使用過程中有任何問題或建議，可透過 [Neo 主題介紹及回饋討論串](https://ld246.com/article/1783158376401) 或 [GitHub](https://github.com/QYLexpired/Neo/issues) 提出回饋
## 擴展設定與本地建置
- `plugin/` 以 Git 子模組固定上游 [Neo-Plus](https://github.com/QYLexpired/Neo-Plus) 的版本；主題端的相容適配與選單注入程式碼位於 `integration/`，不修改外掛原始碼，因此主題和外掛仍可分別同步上游。
- 擴展設定以格式化 JSON 儲存在工作空間的 `data/snippets/Neo-Plus.config.json`，可直接備份或手動編輯。首次讀取時若該檔案不存在，會自動遷移舊版 `data/storage/petal/Neo-Plus/config` 的設定，並保留舊檔案作為備份。
- 首次安裝相依套件與建置（需要 Node.js、npm 與 Git）：
  ```bash
  git submodule update --init --recursive
  npm install
  npm --prefix plugin install
  npm run package   # 建置 theme.css、plugin/index.js、theme.js，並產生 package.zip
  ```
- 只建置不打包用 `npm run build`；只改主題樣式用 `npm run build:theme`。
- 建置 `theme.js` 後，可執行 `npm run test:integration`，透過 jsdom 快速驗證外掛初始化、原生外觀模式選單中的擴展設定項目、設定持久化與重啟恢復、舊設定遷移，以及卸載清理是否正常。
- 同步主題上游：`git pull --ff-only`，接著視需要執行 `git submodule update --init --recursive` 以採用主題固定的外掛版本。
- 同步外掛上游：`npm run update:plugin`（將 `plugin/` 子模組更新到其上游追蹤分支的最新提交並重新建置；新複製後的游離 HEAD 狀態也可直接使用）。也可以進入 `plugin/` 自行拉取後執行 `npm run build:integration`。如果 `plugin/` 有未提交改動，請先提交或暫存；同步後如更新了外掛版本，請在主題倉提交子模組指標以便他人重現。
- 思源會在已選主題的安裝目錄存在 `theme.js` 時自動載入主題腳本，無需在 `theme.json` 中宣告或手動修改設定。若在思源執行期間新增或刪除 `theme.js`，請重新啟動思源（或重新套用外觀主題）讓核心重新偵測。`theme.js` 屬於本地建置產物，不納入版本控制，但 `npm run package` 產生的 `package.zip` 會包含它。
## 贊助我
Neo 主題完全免費，如果喜歡這個主題，歡迎在 [GitHub](https://github.com/QYLexpired/Neo) 幫我按顆星星，也可以[請我喝杯咖啡](https://icnmjy02sv9g.feishu.cn/wiki/FekNwrtB7ia1WckYelRckwzZnig?from=from_copylink)
## 特性
#### 始終如一的體驗
- 適配 macOS、Windows 與行動裝置，維持跨平台一致的視覺風格
#### 精緻考究的設計
- 採用 OKLCH 色彩空間建立色彩模型，讓配色更容易擴充，同時兼顧文字可讀性
- 引入超橢圓平滑圓角
- 全域使用毛玻璃效果，讓介面通透且富有層次感
- 引入溢出漸隱效果，讓捲動內容在邊緣自然淡出
- 彈性緩動讓介面切換與操作回饋更自然
#### 收放自如的配色
- 預設配色：內建數十套風格各異的預設配色方案及數百套經典配色的配色庫
- 自由配色：可完全自訂介面的關鍵色值
- 基色配色：透過選取基色、飽和度與亮度自訂介面顏色，支援基色跟隨題頭圖或跟隨系統強調色
- 額外引入新粗野主義風格配色
- 隨機配色：每次啟動思源，從主題的所有配色方案中隨機選擇
- 高對比：在淺色模式下，讓頂欄、停靠欄採用深色背景
- 反轉介面色：在深色模式下，讓側欄與正文區域的背景色反轉
#### 細膩多變的介面
- 超級融合：將頁籤欄、麵包屑、題頭圖和筆記正文無縫融合（源自 Asri 主題）
- IDE 風格：以線條劃分介面區域（源自 Asri 主題）
- 側欄靜音：凸顯編輯器區域，讓正文與側欄更具層次感
- 垂直頁籤：將頁籤欄垂直排列，方便查看與切換
- 內建多款紋理，也支援將自訂圖片設為紋理或背景
#### 自然流暢的互動
- 新增平滑游標與流體游標效果
- 支援聚焦區塊指示效果
- 為搜尋結果加入卡片式排列，提升閱讀效率
- 可將斜線選單展開為多欄，並可用鍵盤方向鍵導覽
#### 清晰舒適的排版
- 優化全域文字樣式，提升中英文內容的易讀性
- 可設定彩色標題，提升區分度
- 支援列表引導線，讓列表層級更加清晰
## 注意
主題的某些特性對思源原生樣式進行了大幅改造，因此存在**無法修復**的相容性問題，若影響使用請及時關閉；此外，部分特性對效能消耗較大，需謹慎開啟
- 超級融合
    - 文件動態載入的捲軸無法正確指示目前瀏覽位置
    - 無法透過方向鍵或區塊拖曳觸發編輯器向上捲動
    - 導致資料庫表頭吸頂失效或位置錯誤
    - 可能與部分外掛存在衝突
    - 該特性加入了部分模糊、折射效果，可能導致卡頓
- 多欄斜線選單
    - 分割畫面時，選單可能延伸到其他編輯器，導致被遮擋區域的游標無法透過方向鍵移動到其他區塊
- 毛玻璃
    - 導致渲染壓力增加，若感知卡頓需關閉或調整至輕量等級
- 流體游標
    - 游標拖尾動畫會導致效能顯著降低，需謹慎開啟
## 寫在最後
- Neo 的效能：全域樣式改造比預設主題需要更多資源，雖然已盡力最佳化（包括 Neo+ 的 `performancetuning` 模組），流暢度仍取決於裝置、外掛和程式碼片段等多種因素。若以預設主題的流暢度為 1，Neo 可能為 0.9；疊加複雜外掛或低效程式碼片段後，還可能降至 0.9 × 0.9 = 0.81，因此卡頓未必只由主題造成
- Neo 的彩蛋：Neo 主題有許多隱藏的小細節，期待你的探索（比如試試在區塊選單-外觀處改變引述區塊的整體文字顏色，看看會發生什麼）
- 再次感謝 [Asri 主題](https://github.com/mustakshif/Asri) 和其作者 [mustakshif](https://github.com/mustakshif)
## 致謝
製作 Neo 主題時，從以下專案獲得大量靈感，感謝這些專案的製作者
- [Asri](https://github.com/mustakshif/Asri)
- [Cupertino](https://github.com/aaaaalexis/obsidian-cupertino)
- [Border](https://github.com/akifyss/obsidian-border)
- [Rem Craft](https://github.com/svchord/Rem-Craft)
- [Savor](https://github.com/royc01/notion-theme)
- [Baseline](https://github.com/aaaaalexis/obsidian-baseline)
- [AnuPpuccin](https://github.com/anubisnekhet/AnuPpuccin)
