// Reproducible smoke test for theme.js against the real integrated menu payload.
// It mocks only the small SiYuan runtime surface the theme uses; no running SiYuan is required.
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

(async () => {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'theme.js'), 'utf8');
  const dom = new JSDOM('<!doctype html><html data-light-theme="Neo" data-dark-theme="Neo" data-theme-mode="light"><head></head><body><div id="toolbar"><div id="barMode" aria-label="外观模式"></div></div></body></html>', {
    url: 'http://localhost/', runScripts: 'dangerously', pretendToBeVisual: true,
  });
  const { window } = dom;
  const logs = [];
  window.console.error = (...args) => logs.push(['error', ...args.map(String)]);
  window.console.warn = (...args) => logs.push(['warn', ...args.map(String)]);
  window.matchMedia = () => ({ matches: false, media: '', onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } });
  window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.fetch = async () => ({ ok: true, status: 200, json: async () => ({ code: 0, data: {} }), text: async () => '' });
  window.DOMParser = window.DOMParser;
  window.alert = () => {};

  const barMode = window.document.querySelector('#barMode');
  barMode.getBoundingClientRect = () => ({ left: 10, right: 40, top: 5, bottom: 35, width: 30, height: 30, x: 10, y: 5, toJSON() {} });

  const root = window.document.createElement('div');
  root.className = 'b3-menu';
  root.setAttribute('data-name', 'barmode');
  root.innerHTML = '<div class="b3-menu__items"></div>';
  root.element = root;
  const rootItems = [];
  root.addItem = function(item) {
    rootItems.push(item);
    const el = window.document.createElement('div');
    el.className = item.type === 'separator' ? 'b3-menu__separator' : 'b3-menu__item';
    if (item.id) el.setAttribute('data-id', item.id);
    root.element.querySelector('.b3-menu__items').append(el);
    return el;
  };
  let popupCalls = 0;
  root.popup = function() { popupCalls++; return 'native'; };
  root.remove = function() {};
  const originalPopup = root.popup;
  window.siyuan = {
    zIndex: 100,
    config: { appearance: { lang: 'zh-CN' }, api: { token: '' }, container: 'desktop' },
    ws: { app: { plugins: [] } },
    menus: { menu: root },
  };

  window.eval(code);

  const errors = logs.filter(([level]) => level === 'error');
  if (errors.length) console.log('LOGS', logs);
  if (!window.document.documentElement.classList.contains('neo-enabled')) throw new Error('neo-enabled class missing');
  if (typeof window.destroyTheme !== 'function') throw new Error('destroyTheme missing');
  if (!window.__neoPlusIntegration) throw new Error('integration handle missing');
  if (root.popup === originalPopup) throw new Error('native menu popup was not wrapped');

  // Mimic SiYuan's barMode click: add its three native items, then call popup().
  root.addItem({ id: 'themeLight', label: '明亮' });
  root.addItem({ id: 'themeDark', label: '暗黑' });
  root.addItem({ id: 'themeOS', label: '跟随系统' });
  const ret = root.popup();
  if (ret !== 'native' || popupCalls !== 1) throw new Error('native popup was not called');
  const markerIndex = rootItems.findIndex(item => item.id === 'neo-plus-extension-menu');
  if (markerIndex !== 3) throw new Error('extension items were not appended directly after the native appearance options');
  if (rootItems[markerIndex].type !== 'separator') throw new Error('extension separator marker missing');
  if (!root.element.querySelector('[data-id="neo-plus-extension-menu"]')) throw new Error('extension separator marker missing from the native menu DOM');
  const pluginItems = rootItems.slice(markerIndex + 1);
  if (pluginItems.length < 5) throw new Error('appended extension items look empty');
  if (rootItems.some(item => item.id === 'neo-plus-extension-settings')) throw new Error('extension settings are still wrapped in a parent menu');
  if (!pluginItems.some(item => item.id === 'neo-scheme-button') || !pluginItems.some(item => item.id === 'neo-appearance-button')) {
    throw new Error('extension settings were not appended as direct menu entries');
  }
  const firstGroup = pluginItems.find(item => item.type === 'empty');
  if (!firstGroup || !firstGroup.label || firstGroup.label.includes('undefined')) throw new Error('i18n was not applied to menu items');
  if (pluginItems.filter(item => item.label && item.label.includes('undefined')).length) throw new Error('undefined i18n label in injected items');
  if (rootItems.filter(item => item.id === 'neo-plus-extension-menu').length !== 1) throw new Error('duplicate injection');
  // popup again: should not append a second copy of the direct entries
  const countAfterFirstPopup = rootItems.length;
  root.popup();
  if (rootItems.length !== countAfterFirstPopup) throw new Error('duplicate injection on second popup');

  // Exercise the integrated menu item binding path: open a real settings dialog.
  const appearanceItem = pluginItems.find(item => item.id === 'neo-appearance-button');
  const elementItem = appearanceItem && appearanceItem.submenu.find(item => item.id === 'neo-element-button');
  if (!elementItem) throw new Error('appearance settings submenu missing');
  const menuItemElement = window.document.createElement('div');
  menuItemElement.innerHTML = elementItem.label;
  elementItem.bind(menuItemElement);
  menuItemElement.querySelector('button').click();
  await new Promise(resolve => window.setTimeout(resolve, 80));
  const dialog = window.document.querySelector('.b3-dialog');
  if (!dialog) throw new Error('settings dialog did not open');
  if (!dialog.querySelector('.b3-dialog__content')) throw new Error('settings dialog content missing');
  if (!dialog.querySelector('.b3-dialog__body')) throw new Error('settings dialog body missing');
  if (dialog.textContent.includes('undefined')) throw new Error('settings dialog contains undefined i18n text');
  const settingsBefore = window.document.querySelector('#neo-element-link-style');
  if (!settingsBefore) throw new Error('settings dialog controls missing');
  dialog.querySelector('#neo-element-cancel').click();
  if (window.document.querySelector('.b3-dialog')) throw new Error('settings dialog did not close');

  // Non-appearance menus must remain untouched.
  const countBeforeNonAppearance = rootItems.length;
  root.element.setAttribute('data-name', 'other-menu');
  root.popup();
  if (rootItems.length !== countBeforeNonAppearance) throw new Error('injected into a non-appearance menu');

  // Cleanup must restore the native method and remove global handles.
  window.destroyTheme();
  if (root.popup !== originalPopup) throw new Error('native popup was not restored on cleanup');
  if (window.__neoPlusIntegration) throw new Error('integration handle was not removed');
  if (window.destroyTheme) throw new Error('destroyTheme was not removed');
  if (window.document.documentElement.classList.contains('neo-enabled')) throw new Error('neo-enabled class leaked after cleanup');

  console.log('PASS: theme.js loaded; plugin initialized; native barmode menu received extension items directly; i18n applied; settings dialog opened and closed; cleanup restored native state.');
  console.log('direct plugin menu entries:', pluginItems.length, '| errors:', errors.length, '| warnings:', logs.length - errors.length);
  dom.window.close();
})().catch(error => { console.error('SMOKE FAILED:', error); process.exit(1); });
