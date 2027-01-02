// Reproducible smoke test for theme.js against the real integrated menu payload.
// It mocks only the small SiYuan runtime surface the theme uses; no running SiYuan is required.
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const THEME_CODE = fs.readFileSync(path.resolve(__dirname, '..', 'theme.js'), 'utf8');
const CONFIG_PATH = '/data/snippets/Neo-Plus.config.json';
const LEGACY_PATH = '/data/storage/petal/Neo-Plus/config';
const TOKEN = 'smoke-test-token';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => JSON.parse(body),
    text: async () => body,
  };
}

function readBlob(window, blob) {
  return new Promise((resolve, reject) => {
    const reader = new window.FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
    reader.readAsText(blob);
  });
}

async function waitFor(check, message, timeout = 2000) {
  const deadline = Date.now() + timeout;
  for (;;) {
    if (await check()) return;
    if (Date.now() >= deadline) throw new Error(message);
    await new Promise(resolve => setTimeout(resolve, 10));
  }
}

function parseConfig(files, filePath = CONFIG_PATH) {
  const raw = files.get(filePath);
  assert(typeof raw === 'string', `missing config file ${filePath}`);
  return JSON.parse(raw);
}

function assertRequests(requests) {
  assert(requests.length > 0, 'the integration made no SiYuan file API requests');
  for (const request of requests) {
    assert(request.method === 'POST', `SiYuan file API must be called with POST, got ${request.method} ${request.url}`);
    assert(request.url === '/api/file/getFile' || request.url === '/api/file/putFile', `unexpected request URL: ${request.url}`);
    assert(request.authorization === `Token ${TOKEN}`, `API token header missing on ${request.method} ${request.url}`);
  }
  const writes = requests.filter(request => request.url === '/api/file/putFile');
  assert(writes.length > 0, 'settings were never written through /api/file/putFile');
  assert(writes.every(request => request.path === CONFIG_PATH), 'a config write escaped /data/snippets/Neo-Plus.config.json');
}

async function bootRuntime(files, { locale = 'zh-CN' } = {}) {
  const dom = new JSDOM('<!doctype html><html data-light-theme="Neo" data-dark-theme="Neo" data-theme-mode="light"><head></head><body><div id="toolbar"><div id="barMode" aria-label="外观模式"></div></div></body></html>', {
    url: 'http://localhost/', runScripts: 'dangerously', pretendToBeVisual: true,
  });
  const { window } = dom;
  const logs = [];
  const requests = [];
  window.console.error = (...args) => logs.push(['error', ...args.map(String)]);
  window.console.warn = (...args) => logs.push(['warn', ...args.map(String)]);
  window.console.info = () => {};
  window.matchMedia = () => ({ matches: false, media: '', onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; } });
  window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.DOMParser = window.DOMParser;
  window.alert = () => {};

  // File API mock faithful to SiYuan 3.9.1:
  //   POST /api/file/getFile  -> raw file body, or HTTP 202 + {code:404} when missing
  //   GET  /api/file/getFile  -> HTTP 404 (the bug that made settings disappear after restart)
  //   POST /api/file/putFile  -> FormData with path/isDir/modTime/file
  window.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = String(init.method || 'GET').toUpperCase();
    const headers = init.headers || {};
    const record = {
      url,
      method,
      path: null,
      authorization: headers.Authorization || headers.authorization || null,
    };
    if (url === '/api/file/getFile' && method === 'POST') {
      let payload;
      try {
        payload = JSON.parse(init.body);
      } catch {
        return jsonResponse(400, JSON.stringify({ code: 400, msg: 'invalid request body', data: null }));
      }
      record.path = payload.path;
      requests.push(record);
      if (!files.has(payload.path)) {
        return jsonResponse(202, JSON.stringify({
          code: 404,
          msg: `open ${payload.path}: file does not exist`,
          data: null,
        }));
      }
      return jsonResponse(200, files.get(payload.path));
    }
    if (url === '/api/file/putFile' && method === 'POST') {
      const body = init.body;
      record.path = body.get('path');
      record.isDir = body.get('isDir');
      record.hasModTime = Boolean(body.get('modTime'));
      requests.push(record);
      if (body.get('isDir') !== 'false' || !body.get('modTime')) {
        return jsonResponse(400, JSON.stringify({ code: 400, msg: 'invalid upload metadata', data: null }));
      }
      const uploaded = body.get('file');
      let text;
      try {
        text = await readBlob(window, uploaded);
        JSON.parse(text);
      } catch {
        return jsonResponse(400, JSON.stringify({ code: 400, msg: 'uploaded file is not JSON', data: null }));
      }
      files.set(record.path, text);
      return jsonResponse(200, JSON.stringify({ code: 0, msg: '', data: null }));
    }
    requests.push(record);
    return jsonResponse(404, '404 page not found');
  };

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
    config: { appearance: { lang: locale }, api: { token: TOKEN }, container: 'desktop' },
    ws: { app: { plugins: [] } },
    menus: { menu: root },
  };

  window.eval(THEME_CODE);

  if (window.document.documentElement.classList.contains('neo-enabled') === false) throw new Error('neo-enabled class missing');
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
  const countAfterFirstPopup = rootItems.length;
  root.popup();
  if (rootItems.length !== countAfterFirstPopup) throw new Error('duplicate injection on second popup');

  async function openElementDialog() {
    const appearanceItem = pluginItems.find(item => item.id === 'neo-appearance-button');
    const elementItem = appearanceItem && appearanceItem.submenu.find(item => item.id === 'neo-element-button');
    if (!elementItem) throw new Error('appearance settings submenu missing');
    const menuItemElement = window.document.createElement('div');
    menuItemElement.innerHTML = elementItem.label;
    elementItem.bind(menuItemElement);
    menuItemElement.querySelector('button').click();
    await waitFor(() => window.document.querySelector('.b3-dialog'), 'settings dialog did not open');
    const dialog = window.document.querySelector('.b3-dialog');
    if (!dialog.querySelector('.b3-dialog__content')) throw new Error('settings dialog content missing');
    if (!dialog.querySelector('.b3-dialog__body')) throw new Error('settings dialog body missing');
    if (dialog.textContent.includes('undefined')) throw new Error('settings dialog contains undefined i18n text');
    if (!dialog.querySelector('#neo-element-link-style')) throw new Error('settings dialog controls missing');
    return dialog;
  }

  return { dom, window, root, rootItems, pluginItems, originalPopup, logs, requests, openElementDialog };
}

function assertNoErrors(logs) {
  const errors = logs.filter(([level]) => level === 'error');
  if (errors.length) {
    console.log('LOGS', logs);
    throw new Error(`integration logged ${errors.length} error(s)`);
  }
  const warnings = logs.filter(([level]) => level === 'warn');
  if (warnings.length) {
    console.log('LOGS', logs);
    throw new Error(`integration logged ${warnings.length} warning(s)`);
  }
}

async function testFreshStartPersistence() {
  const files = new Map();
  const first = await bootRuntime(files);
  try {
    // The first load creates /data/snippets/Neo-Plus.config.json via putFile.
    await waitFor(() => files.has(CONFIG_PATH), 'first run did not create the snippets config file');
    assert(JSON.stringify(parseConfig(files)) === '{}', 'first run should initialize the snippets config to an empty object');
    assert(files.size === 1, 'fresh start should only have the new snippets config file');
    await waitFor(() => first.logs.filter(([level]) => level === 'warn').length === 0, 'unexpected warning during startup');

    // Open and cancel keeps the existing dialog flow intact.
    const dialogToCancel = await first.openElementDialog();
    dialogToCancel.querySelector('#neo-element-cancel').click();
    assert(!first.window.document.querySelector('.b3-dialog'), 'settings dialog did not close');

    // Change a real element setting and confirm: the plugin debounces through loadData/saveData.
    const dialog = await first.openElementDialog();
    const linkStyle = dialog.querySelector('#neo-element-link-style');
    linkStyle.value = 'icon';
    dialog.querySelector('#neo-element-confirm').click();
    await waitFor(() => {
      try {
        return parseConfig(files)['element-link-style'] === 'icon';
      } catch {
        return false;
      }
    }, 'changed setting was not persisted to /data/snippets/Neo-Plus.config.json');
    await new Promise(resolve => first.window.setTimeout(resolve, 30));
    const persisted = parseConfig(files);
    assert(persisted['element-link-style'] === 'icon', 'persisted config lost element-link-style');
    assert(files.get(CONFIG_PATH).includes('\n'), 'config file should be human-readable formatted JSON');
    assertNoErrors(first.logs);

    first.window.destroyTheme();
    if (first.root.popup !== first.originalPopup) throw new Error('native popup was not restored on cleanup');
    if (first.window.__neoPlusIntegration) throw new Error('integration handle was not removed');
    if (first.window.destroyTheme) throw new Error('destroyTheme was not removed');
    if (first.window.document.documentElement.classList.contains('neo-enabled')) throw new Error('neo-enabled class leaked after cleanup');
  } finally {
    if (first.window.destroyTheme) first.window.destroyTheme();
    first.window.close();
  }

  // Simulated restart: a brand-new JSDOM/window only shares the on-disk files map.
  const second = await bootRuntime(files);
  try {
    const restoredDialog = await second.openElementDialog();
    const restored = restoredDialog.querySelector('#neo-element-link-style').value;
    assert(restored === 'icon', `setting was not restored after restart (got ${restored})`);
    await new Promise(resolve => second.window.setTimeout(resolve, 30));
    assertNoErrors(second.logs);
    second.window.destroyTheme();
  } finally {
    if (second.window.destroyTheme) second.window.destroyTheme();
    second.window.close();
  }

  const allRequests = [...first.requests, ...second.requests];
  assertRequests(allRequests);
  assert(
    second.requests.some(request => request.url === '/api/file/getFile' && request.path === CONFIG_PATH),
    'reloaded runtime did not read from /data/snippets/Neo-Plus.config.json',
  );
  assert(
    allRequests.every(request => !request.url.includes('?')),
    'file API must use the POST body, never a GET query string',
  );
  console.log('PASS fresh start: config created in /data/snippets/Neo-Plus.config.json and restored after simulated restart.');
}

async function testLegacyMigration() {
  const legacyConfig = {
    frostedglass: true,
    'frostedglass-luminous': false,
    'frostedglass-scope': 'global',
    'element-link-style': 'icon',
    'custom-unknown-setting': 'keep-me',
  };
  const legacyText = JSON.stringify(legacyConfig);
  const files = new Map([[LEGACY_PATH, legacyText]]);
  const runtime = await bootRuntime(files);
  try {
    await waitFor(() => files.has(CONFIG_PATH), 'legacy petal config was not migrated to snippets');
    const migrated = parseConfig(files);
    assert(migrated.glass === true, 'v1 frostedglass=true was not migrated to glass');
    assert(migrated['glass-luminous'] === false, 'v1 frostedglass-luminous was not migrated');
    assert(migrated['glass-scope'] === 'global', 'v1 frostedglass-scope was not migrated');
    assert(migrated['element-link-style'] === 'icon', 'unrelated v1 setting was lost during migration');
    assert(migrated['custom-unknown-setting'] === 'keep-me', 'unrelated custom setting was lost during migration');
    for (const legacyKey of ['frostedglass', 'frostedglass-luminous', 'frostedglass-scope']) {
      assert(!(legacyKey in migrated), `deprecated config key ${legacyKey} was left in the v2 config`);
    }
    assert(files.get(LEGACY_PATH) === legacyText, 'legacy config backup must not be modified');
    assert(
      runtime.requests.some(request => request.url === '/api/file/getFile' && request.path === LEGACY_PATH),
      'legacy petal config was never read',
    );
    assert(
      runtime.requests.some(request => request.url === '/api/file/putFile' && request.path === CONFIG_PATH),
      'legacy migration did not write the snippets config',
    );
    await waitFor(() => runtime.logs.length === 0, 'unexpected warning during migration');
    await waitFor(
      () => runtime.window.document.documentElement.classList.contains('neo-glass'),
      'migrated glass=true was not applied by the v2 plugin',
    );
    const rootClasses = runtime.window.document.documentElement.classList;
    assert(rootClasses.contains('neo-glass-scope-global'), 'migrated glass scope was not applied by the v2 plugin');
    assert(!rootClasses.contains('neo-glass-luminous-on'), 'migrated glass-luminous=false was not applied');

    const dialog = await runtime.openElementDialog();
    assert(dialog.querySelector('#neo-element-link-style').value === 'icon', 'migrated setting was not applied to the dialog');
    dialog.querySelector('#neo-element-cancel').click();
    await new Promise(resolve => runtime.window.setTimeout(resolve, 30));
    assertNoErrors(runtime.logs);
    runtime.window.destroyTheme();
  } finally {
    if (runtime.window.destroyTheme) runtime.window.destroyTheme();
    runtime.window.close();
  }

  const restart = await bootRuntime(files);
  try {
    const dialog = await restart.openElementDialog();
    assert(dialog.querySelector('#neo-element-link-style').value === 'icon', 'migrated config was not retained after restart');
    dialog.querySelector('#neo-element-cancel').click();
    await new Promise(resolve => restart.window.setTimeout(resolve, 30));
    assertNoErrors(restart.logs);
    restart.window.destroyTheme();
  } finally {
    if (restart.window.destroyTheme) restart.window.destroyTheme();
    restart.window.close();
  }

  assertRequests([...runtime.requests, ...restart.requests]);
  console.log('PASS legacy migration: petal config copied to snippets without modifying the backup, then restored after restart.');
}

async function testNewGlassKeysWin() {
  // A mixed v1/v2 config can exist after a beta upgrade. New v2 keys must
  // win while deprecated v1 keys are cleaned up and unknown settings remain.
  const config = {
    frostedglass: true,
    'frostedglass-scope': 'global',
    glass: false,
    'glass-scope': 'light',
    'custom-unknown-setting': 'keep-me',
  };
  const files = new Map([[CONFIG_PATH, JSON.stringify(config)]]);
  const runtime = await bootRuntime(files);
  try {
    await waitFor(() => {
      try {
        const current = parseConfig(files);
        return !('frostedglass' in current) && !('frostedglass-scope' in current);
      } catch {
        return false;
      }
    }, 'mixed v1/v2 config was not cleaned up');
    const migrated = parseConfig(files);
    assert(migrated.glass === false, 'new v2 glass key must override v1 frostedglass');
    assert(migrated['glass-scope'] === 'light', 'new v2 glass-scope must override v1 frostedglass-scope');
    assert(migrated['custom-unknown-setting'] === 'keep-me', 'unknown setting was lost during key cleanup');
    await new Promise(resolve => runtime.window.setTimeout(resolve, 30));
    assert(!runtime.window.document.documentElement.classList.contains('neo-glass'), 'glass=false should not enable glass');
    assertNoErrors(runtime.logs);
    runtime.window.destroyTheme();
  } finally {
    if (runtime.window.destroyTheme) runtime.window.destroyTheme();
    runtime.window.close();
  }
  assertRequests(runtime.requests);
  console.log('PASS v2 precedence: new glass keys override migrated v1 keys and unknown settings survive.');
}

(async () => {
  await testFreshStartPersistence();
  await testLegacyMigration();
  await testNewGlassKeysWin();
  console.log('PASS: theme.js loaded; plugin initialized; native barmode menu received extension items directly; i18n applied; settings dialog opened and closed; persistence worked; cleanup restored native state.');
})().catch(error => { console.error('SMOKE FAILED:', error); process.exit(1); });
