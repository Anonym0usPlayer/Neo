# <span style="font-family: neo;">✦ Neo: A Refined Interface for Free-Flowing Ideas</span>
> **Neo+ extension settings are built into this theme.** No separate Neo+ plugin installation is required; the Neo+ extension items appear directly at the bottom of SiYuan's appearance-mode menu.
- Neo is a third-party theme designed for SiYuan Notes. Inspired by Apple’s design language for macOS and iOS, it gives your workspace a cohesive, polished look that’s easy on the eyes.
- Many of Neo’s design choices and ideas draw inspiration from the [Asri theme](https://github.com/mustakshif/Asri). Special thanks to [mustakshif](https://github.com/mustakshif).
> Neo is completely free. If you enjoy it, you’re welcome to give it a star on [GitHub](https://github.com/QYLexpired/Neo) or [buy me a coffee](https://icnmjy02sv9g.feishu.cn/wiki/FekNwrtB7ia1WckYelRckwzZnig?from=from_copylink).
## <span style="font-family: neo;">Changelog</span>
See the [CHANGELOG](https://github.com/Anonym0usPlayer/Neo/blob/main/CHANGELOG.md) for the full update history.
### <span style="font-family: neo;">2.0.0</span>
- Added Liquid Glass as a material option
- Added particle effects to snackbars
## <span style="font-family: neo;">Notes</span>
- [Neo+](https://github.com/QYLexpired/Neo-Plus) extension settings cover features that cannot be implemented with CSS alone. Open the appearance-mode menu in SiYuan's top bar; the Neo+ settings are appended directly below the built-in light/dark/system options, without an extra parent menu. If the standalone Neo+ plugin is also enabled, disable one copy to avoid applying the same features twice.
- Neither the Neo theme nor the integrated extension modifies document data. You can enable or disable them at any time without any migration.
- Have a question or suggestion? Post in the [Neo theme discussion thread](https://ld246.com/article/1783158376401) or open an issue on [GitHub](https://github.com/QYLexpired/Neo/issues)
## Extension Settings and Local Builds
- `plugin/` is a Git submodule pinned to upstream [Neo-Plus](https://github.com/QYLexpired/Neo-Plus), while the theme-side adapter and menu injection live in `integration/`. Plugin source files are left untouched, so both repositories can continue to follow their own upstream branches.
- Extension settings are stored as formatted JSON in the workspace at `data/snippets/Neo-Plus.config.json`, where you can back them up or edit them by hand. On first read, if this file is missing, the legacy `data/storage/petal/Neo-Plus/config` is migrated automatically and kept as a backup.
- Upgrading Neo+ 1.x configs to v2.0.0 automatically renames `frostedglass`, `frostedglass-luminous`, and `frostedglass-scope` to `glass`, `glass-luminous`, and `glass-scope`. Existing v2 keys take precedence, unrelated or unknown settings are preserved, and the deprecated keys are removed. New glass material and variant settings default to `frosted` and `light`.
- First-time dependency setup and build (requires Node.js, npm, and Git):
  ```bash
  git submodule update --init --recursive
  npm install
  npm --prefix plugin install
  npm run package   # builds theme.css, plugin/index.js, theme.js, then package.zip
  ```
- Use `npm run build` to build without packaging, or `npm run build:theme` for theme-only style changes.
- After building `theme.js`, run `npm run test:integration` to smoke-test plugin initialization, the extension-settings items in the native appearance-mode menu, configuration persistence and restart recovery, legacy migration, and cleanup using jsdom.
- Update the theme upstream with `git pull --ff-only`, then run `git submodule update --init --recursive` if needed to use the plugin revision pinned by the theme.
- Update the plugin upstream with `npm run update:plugin` (updates the `plugin/` submodule to the latest commit of its tracked upstream branch and rebuilds; this also works when the submodule is in detached HEAD state after a fresh clone). You can also pull inside `plugin/` yourself and then run `npm run build:integration`. If `plugin/` has uncommitted modifications, commit or stash them first. If the plugin revision changes, commit the updated submodule pointer in the theme repository so others can reproduce it.
- SiYuan loads a theme's `theme.js` automatically when the file exists in the selected theme's installed directory; no `theme.json` declaration or manual config edit is needed. If you add or remove `theme.js` while SiYuan is running, restart SiYuan (or re-apply the appearance theme) so the kernel re-detects it. `theme.js` is a local build artifact and is not tracked, while the `package.zip` produced by `npm run package` includes it.
## <span style="font-family: neo;">Features</span>
#### <span style="font-family: neo;">A Consistent Experience</span>
- Designed for macOS, Windows, Linux, and mobile devices, with a consistent visual style across platforms
#### <span style="font-family: neo;">Refined Design</span>
- Uses the OKLCH color space to support flexible palettes while keeping text readable
- Smooth, rounded corners follow the curve of a superellipse
- Glass adds translucency and depth across the interface
- Overflow fades soften the edges of scrollable content
- Spring animations give transitions and interaction feedback a more natural feel
#### <span style="font-family: neo;">A World of Color</span>
- Preset palettes: choose from dozens of distinctive presets or explore hundreds of classic color schemes in the palette library
- Freeform Palette: set the interface's main colors yourself
- Base Palette: choose a base color and adjust saturation and brightness, or match the base color to your banner image or system accent color
- Choose from a range of Neue Brutalism palettes
- Random Color: picks a palette at random from all of Neo’s color schemes each time SiYuan starts
- High Contrast: uses a dark background for the top bar and dock in light mode
- Invert: swaps the background colors of the sidebars and the content area in dark mode
#### <span style="font-family: neo;">An Interface You Can Make Your Own</span>
- Super Fusion: merges the tab bar, breadcrumbs, banner image, and note content into a continuous surface (inspired by the Asri theme)
- IDE Style: uses dividing lines to organize the interface (inspired by the Asri theme)
- Sidebar Mute: tones down the sidebars to draw attention to the editor
- Vertical Tabs: stack your tabs vertically for easier viewing and switching
- Choose from built-in textures or use your own images as textures or backgrounds
#### <span style="font-family: neo;">Fluid Interactions</span>
- Smooth Caret and Fluid Cursor animations
- Focus Block Indicator highlights the block you are editing
- Card Style Search List: displays search results as cards for easier scanning
- Multicolumn Slash Menu: expands into multiple columns, navigable with the arrow keys
#### <span style="font-family: neo;">Readable Typography</span>
- Text styling tuned for readability in Chinese and English
- Optional colors make headings easier to distinguish
- List Bullet Line: shows guide lines to make nested lists easier to follow
## <span style="font-family: neo;">Cautions</span>
Some features change SiYuan’s default styling extensively, which leads to compatibility issues that **cannot be fixed**. If a feature gets in your way, please turn it off. Some features can also have a significant impact on performance, so enable them with care.
- Super Fusion
    - In documents with dynamically loaded content, the scrollbar may not accurately show your position
    - Arrow keys and block dragging cannot trigger upward scrolling in the editor
    - Database table headers may fail to stay pinned or appear in the wrong position
    - May conflict with some plugins
    - Its blur and refraction effects may cause lag
- Multicolumn Slash Menu
    - In split view, the menu may extend over another editor, preventing the caret in the covered area from moving to other blocks with the arrow keys
- Glass Material
    - Glass effects increase rendering load. Enable Liquid Glass with particular care. If you notice lag, turn off glass effects or switch to Lightweight mode
- Fluid Cursor
    - The cursor trail can significantly slow down the interface. Enable it with care
## <span style="font-family: neo;">Acknowledgements</span>
The following projects were a major source of inspiration for Neo. Thank you to everyone who created them.
- [Asri](https://github.com/mustakshif/Asri)
- [Cupertino](https://github.com/svnaxis/obsidian-cupertino)
- [Border](https://github.com/Akifyss/obsidian-border)
- [Rem Craft](https://github.com/svchord/Rem-Craft)
- [Savor](https://github.com/royc01/notion-theme)
- [Baseline](https://github.com/svnaxis/obsidian-baseline)
- [AnuPpuccin](https://github.com/AnuPpuccin/AnuPpuccin)
