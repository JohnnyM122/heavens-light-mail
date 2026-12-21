/*
 * Heaven's Light Mail — Accessibility Controls (Font Size, High Contrast, Reading Mode, Motion, Focus)
 * Licensed under GNU AGPL-3.0-or-later
 * Source: https://github.com/JohnnyM122/heavens-light-mail
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'hl_mail_a11y_v1';
  var DEFAULTS = {
    fontScale: 100, // 85 to 160 (%)
    colorScheme: 'dark', // 'dark' | 'light' | 'auto'
    highContrast: false,
    dyslexicReading: false,
    underlineLinks: false,
    reducedMotion: false,
    focusRing: false
  };

  function loadPrefs() {
    var out = Object.assign({}, DEFAULTS);
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        out.reducedMotion = true;
      }
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          if (typeof parsed.fontScale === 'number') {
            out.fontScale = Math.max(85, Math.min(160, Math.round(parsed.fontScale)));
          }
          if (parsed.colorScheme === 'dark' || parsed.colorScheme === 'light' || parsed.colorScheme === 'auto') {
            out.colorScheme = parsed.colorScheme;
          }
          out.highContrast = Boolean(parsed.highContrast);
          out.dyslexicReading = Boolean(parsed.dyslexicReading);
          out.underlineLinks = Boolean(parsed.underlineLinks);
          out.reducedMotion = Boolean(parsed.reducedMotion);
          out.focusRing = Boolean(parsed.focusRing);
        }
      }
    } catch (_err) {}
    return out;
  }

  function savePrefs(prefs) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (_err) {}
  }

  var state = loadPrefs();

  function applyPrefs(announceText) {
    var root = document.documentElement;
    var app = document.getElementById('rl-app') || document.body;
    var basePx = Math.round((14 * state.fontScale) / 100 * 10) / 10;

    root.style.setProperty('--main-font-size', basePx + 'px');
    root.style.setProperty('--hl-font-scale', String(state.fontScale / 100));
    if (app) {
      app.style.setProperty('--main-font-size', basePx + 'px');
      if (state.colorScheme === 'auto') {
        app.removeAttribute('data-color-scheme');
      } else {
        app.setAttribute('data-color-scheme', state.colorScheme);
      }
    }

    root.setAttribute('data-hl-contrast', state.highContrast ? 'high' : 'normal');
    root.setAttribute('data-hl-dyslexic', state.dyslexicReading ? 'on' : 'off');
    root.setAttribute('data-hl-underline-links', state.underlineLinks ? 'on' : 'off');
    root.setAttribute('data-hl-reduced-motion', state.reducedMotion ? 'on' : 'off');
    root.setAttribute('data-hl-focus-ring', state.focusRing ? 'on' : 'off');

    // Sync UI controls if rendered
    var valEl = document.getElementById('hl-a11y-font-val');
    if (valEl) valEl.textContent = state.fontScale + '% (' + basePx + 'px)';
    var slider = document.getElementById('hl-a11y-font-slider');
    if (slider) slider.value = String(state.fontScale);

    var map = {
      'hl-a11y-contrast': state.highContrast,
      'hl-a11y-dyslexic': state.dyslexicReading,
      'hl-a11y-links': state.underlineLinks,
      'hl-a11y-motion': state.reducedMotion,
      'hl-a11y-focus': state.focusRing
    };
    Object.keys(map).forEach(function (id) {
      var btn = document.getElementById(id);
      if (btn) btn.setAttribute('aria-pressed', map[id] ? 'true' : 'false');
    });

    ['dark', 'light', 'auto'].forEach(function (mode) {
      var mBtn = document.getElementById('hl-a11y-scheme-' + mode);
      if (mBtn) mBtn.setAttribute('aria-pressed', state.colorScheme === mode ? 'true' : 'false');
    });

    if (announceText) {
      var live = document.getElementById('hl-a11y-live');
      if (live) live.textContent = announceText;
    }
  }

  function buildPanel() {
    if (document.getElementById('hl-a11y-trigger')) return;

    var wrap = document.createElement('div');
    wrap.id = 'hl-a11y-root';
    wrap.innerHTML = [
      '<button id="hl-a11y-trigger" type="button" class="hl-a11y-trigger" aria-haspopup="dialog" aria-controls="hl-a11y-panel" title="Accessibility & Display Options (Alt+A)" aria-label="Accessibility and text size options">',
      '  <span class="hl-a11y-icon" aria-hidden="true">Aa</span>',
      '  <span class="hl-a11y-label">Accessibility</span>',
      '</button>',
      '<section id="hl-a11y-panel" class="hl-a11y-panel" role="dialog" aria-labelledby="hl-a11y-heading" hidden>',
      '  <div class="hl-a11y-head">',
      '    <div>',
      '      <h2 id="hl-a11y-heading">Display &amp; Accessibility</h2>',
      '      <p class="hl-a11y-sub">Saved automatically for this browser (Alt+A)</p>',
      '    </div>',
      '    <button type="button" id="hl-a11y-close" class="hl-a11y-close" aria-label="Close accessibility menu">&times;</button>',
      '  </div>',
      '  <div class="hl-a11y-section">',
      '    <div class="hl-a11y-row">',
      '      <label for="hl-a11y-font-slider" class="hl-a11y-title">Text Size</label>',
      '      <span id="hl-a11y-font-val" class="hl-a11y-val">100%</span>',
      '    </div>',
      '    <div class="hl-a11y-font-controls">',
      '      <button type="button" id="hl-a11y-dec" class="hl-a11y-step" aria-label="Decrease text size">A&minus;</button>',
      '      <input type="range" id="hl-a11y-font-slider" min="85" max="160" step="5" value="100" aria-label="Text size percentage" />',
      '      <button type="button" id="hl-a11y-inc" class="hl-a11y-step" aria-label="Increase text size">A+</button>',
      '    </div>',
      '  </div>',
      '  <div class="hl-a11y-section">',
      '    <div class="hl-a11y-title" style="margin-bottom:6px">Theme Appearance</div>',
      '    <div class="hl-a11y-seg" role="group" aria-label="Theme color scheme">',
      '      <button type="button" id="hl-a11y-scheme-dark" aria-pressed="true">Dark</button>',
      '      <button type="button" id="hl-a11y-scheme-light" aria-pressed="false">Light</button>',
      '      <button type="button" id="hl-a11y-scheme-auto" aria-pressed="false">System</button>',
      '    </div>',
      '  </div>',
      '  <div class="hl-a11y-section hl-a11y-toggles">',
      '    <button type="button" id="hl-a11y-contrast" class="hl-a11y-toggle" aria-pressed="false">',
      '      <span><strong>High Contrast Mode</strong><small>Maximum text &amp; border visibility</small></span>',
      '      <span class="hl-a11y-pill" aria-hidden="true"></span>',
      '    </button>',
      '    <button type="button" id="hl-a11y-dyslexic" class="hl-a11y-toggle" aria-pressed="false">',
      '      <span><strong>Readable Font &amp; Wide Spacing</strong><small>Easier-to-scan letter &amp; line spacing</small></span>',
      '      <span class="hl-a11y-pill" aria-hidden="true"></span>',
      '    </button>',
      '    <button type="button" id="hl-a11y-links" class="hl-a11y-toggle" aria-pressed="false">',
      '      <span><strong>Underline All Links</strong><small>Always highlight clickable links</small></span>',
      '      <span class="hl-a11y-pill" aria-hidden="true"></span>',
      '    </button>',
      '    <button type="button" id="hl-a11y-focus" class="hl-a11y-toggle" aria-pressed="false">',
      '      <span><strong>Strong Keyboard Focus Rings</strong><small>High-visibility gold focus outlines</small></span>',
      '      <span class="hl-a11y-pill" aria-hidden="true"></span>',
      '    </button>',
      '    <button type="button" id="hl-a11y-motion" class="hl-a11y-toggle" aria-pressed="false">',
      '      <span><strong>Reduce Motion</strong><small>Disable animations and transitions</small></span>',
      '      <span class="hl-a11y-pill" aria-hidden="true"></span>',
      '    </button>',
      '  </div>',
      '  <div class="hl-a11y-foot">',
      '    <button type="button" id="hl-a11y-reset" class="hl-a11y-reset">Reset to Defaults</button>',
      '  </div>',
      '  <div id="hl-a11y-live" class="hl-sr-only" role="status" aria-live="polite"></div>',
      '</section>'
    ].join('\n');

    document.body.appendChild(wrap);

    var trigger = document.getElementById('hl-a11y-trigger');
    var panel = document.getElementById('hl-a11y-panel');
    var closeBtn = document.getElementById('hl-a11y-close');

    function setOpen(open) {
      if (!panel || !trigger) return;
      panel.hidden = !open;
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        var slider = document.getElementById('hl-a11y-font-slider');
        if (slider) slider.focus();
      } else {
        trigger.focus();
      }
    }

    trigger.addEventListener('click', function () {
      setOpen(panel.hidden);
    });
    closeBtn.addEventListener('click', function () {
      setOpen(false);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.altKey && (ev.key === 'a' || ev.key === 'A')) {
        ev.preventDefault();
        setOpen(panel.hidden);
      } else if (ev.key === 'Escape' && !panel.hidden) {
        setOpen(false);
      }
    });
    document.addEventListener('click', function (ev) {
      if (!panel.hidden && !wrap.contains(ev.target)) {
        panel.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
      }
    });

    function updateFont(next) {
      state.fontScale = Math.max(85, Math.min(160, Math.round(next)));
      savePrefs(state);
      applyPrefs('Text size set to ' + state.fontScale + ' percent');
    }

    document.getElementById('hl-a11y-dec').addEventListener('click', function () {
      updateFont(state.fontScale - 10);
    });
    document.getElementById('hl-a11y-inc').addEventListener('click', function () {
      updateFont(state.fontScale + 10);
    });
    document.getElementById('hl-a11y-font-slider').addEventListener('input', function (ev) {
      updateFont(Number(ev.target.value));
    });

    ['dark', 'light', 'auto'].forEach(function (mode) {
      document.getElementById('hl-a11y-scheme-' + mode).addEventListener('click', function () {
        state.colorScheme = mode;
        savePrefs(state);
        applyPrefs('Theme switched to ' + mode);
      });
    });

    function bindToggle(id, prop, label) {
      document.getElementById(id).addEventListener('click', function () {
        state[prop] = !state[prop];
        savePrefs(state);
        applyPrefs(label + (state[prop] ? ' enabled' : ' disabled'));
      });
    }

    bindToggle('hl-a11y-contrast', 'highContrast', 'High contrast mode');
    bindToggle('hl-a11y-dyslexic', 'dyslexicReading', 'Readable font and spacing');
    bindToggle('hl-a11y-links', 'underlineLinks', 'Underline all links');
    bindToggle('hl-a11y-focus', 'focusRing', 'Strong keyboard focus rings');
    bindToggle('hl-a11y-motion', 'reducedMotion', 'Reduce motion');

    document.getElementById('hl-a11y-reset').addEventListener('click', function () {
      state = Object.assign({}, DEFAULTS);
      savePrefs(state);
      applyPrefs('Accessibility settings reset to defaults');
    });

    applyPrefs('');
  }

  // Apply saved settings immediately before full render to avoid flicker
  applyPrefs('');
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildPanel);
  } else {
    buildPanel();
  }
})();
