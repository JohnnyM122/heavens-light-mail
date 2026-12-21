/*
 * Heaven's Light Mail — Email Profile Picture + Accessibility Controls
 * (Sender Avatars, Self-Service Picture Upload, Font Size, High Contrast, Reading Mode, Motion, Focus)
 * Licensed under GNU AGPL-3.0-or-later
 * Source: https://github.com/JohnnyM122/heavens-light-mail
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'hl_mail_a11y_v1';
  var MAIL_DOMAIN = 'heavenslight.online';
  var DEFAULTS = {
    fontScale: 100, // 85 to 160 (%)
    colorScheme: 'dark', // 'dark' | 'light' | 'auto'
    autoRefreshInbox: true, // automatically check for new mail every 60 seconds
    highContrast: false,
    dyslexicReading: false,
    underlineLinks: false,
    reducedMotion: false,
    focusRing: false
  };

  var avatarVersion = Date.now();
  var currentAccountEmail = '';
  var pendingAvatarDataUrl = '';
  var sessionCanEdit = false;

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
          if (typeof parsed.autoRefreshInbox === 'boolean') {
            out.autoRefreshInbox = parsed.autoRefreshInbox;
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

  function extractHlEmail(text) {
    if (!text) return '';
    var m = String(text).toLowerCase().match(/[a-z0-9._%+-]+@heavenslight\.online/);
    return m ? m[0] : '';
  }

  function detectLoggedInEmail() {
    var sysBtn = document.getElementById('V-SystemDropDown');
    if (sysBtn) {
      var found = extractHlEmail(sysBtn.textContent || '');
      if (found) return found;
    }
    var titleMatch = extractHlEmail(document.title || '');
    if (titleMatch) return titleMatch;
    return '';
  }

  function avatarUrlFor(email) {
    return '/hl-avatar/' + encodeURIComponent(email) + '?v=' + avatarVersion;
  }

  function cropFileToSquareDataUrl(file, size, cb) {
    var reader = new FileReader();
    reader.onerror = function () {
      cb(new Error('Could not read the selected image file.'));
    };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () {
        cb(new Error('Unsupported or corrupted image file.'));
      };
      img.onload = function () {
        try {
          var canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          var ctx = canvas.getContext('2d');
          var minSide = Math.min(img.width, img.height);
          var sx = Math.floor((img.width - minSide) / 2);
          var sy = Math.floor((img.height - minSide) / 2);
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          cb(null, canvas.toDataURL('image/jpeg', 0.88));
        } catch (err) {
          cb(err);
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  function setAvatarStatus(text, isError) {
    var el = document.getElementById('hl-avatar-status');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'hl-avatar-status' + (isError ? ' is-error' : text ? ' is-ok' : '');
  }

  function refreshAvatarPreview(email) {
    var section = document.getElementById('hl-avatar-section');
    var emailInput = document.getElementById('hl-avatar-email');
    var imgEl = document.getElementById('hl-avatar-preview-img');
    var fallbackEl = document.getElementById('hl-avatar-preview-fallback');
    var embedCheck = document.getElementById('hl-avatar-embed');
    var passWrap = document.getElementById('hl-avatar-pass-wrap');
    var removeBtn = document.getElementById('hl-avatar-remove');

    if (!section) return;
    var addr = email || currentAccountEmail || (emailInput ? emailInput.value.trim().toLowerCase() : '');
    if (!addr) {
      section.hidden = true;
      return;
    }
    section.hidden = false;
    if (emailInput && !emailInput.value) emailInput.value = addr;
    if (fallbackEl) fallbackEl.textContent = addr.slice(0, 1).toUpperCase();

    fetch('/hl-avatar/' + encodeURIComponent(addr) + '/meta?v=' + avatarVersion, { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (meta) {
        if (!meta) return;
        sessionCanEdit = Boolean(meta.can_edit_with_session);
        if (passWrap) passWrap.hidden = sessionCanEdit;
        if (embedCheck) embedCheck.checked = meta.auto_embed !== false;
        if (removeBtn) removeBtn.hidden = !meta.has_avatar;
        if (!pendingAvatarDataUrl && imgEl && fallbackEl) {
          if (meta.has_avatar) {
            imgEl.src = avatarUrlFor(addr);
            imgEl.hidden = false;
            fallbackEl.hidden = true;
          } else {
            imgEl.hidden = true;
            fallbackEl.hidden = false;
          }
        }
      })
      .catch(function () {});
  }

  function injectHeaderAvatars() {
    var acct = detectLoggedInEmail();
    if (acct && acct !== currentAccountEmail) {
      currentAccountEmail = acct;
      refreshAvatarPreview(acct);
    }

    // 1. Account avatar inside SnappyMail top-right dropdown button
    if (currentAccountEmail) {
      var sysBtn = document.getElementById('V-SystemDropDown');
      if (sysBtn) {
        var existingAcct = sysBtn.querySelector('.hl-acct-avatar');
        var wantUrl = avatarUrlFor(currentAccountEmail);
        if (!existingAcct) {
          var acctImg = document.createElement('img');
          acctImg.className = 'hl-acct-avatar';
          acctImg.alt = '';
          acctImg.src = wantUrl;
          acctImg.addEventListener('error', function () {
            acctImg.style.display = 'none';
          });
          acctImg.addEventListener('load', function () {
            acctImg.style.display = 'inline-block';
          });
          sysBtn.insertBefore(acctImg, sysBtn.firstChild);
        } else if (existingAcct.getAttribute('data-v') !== String(avatarVersion)) {
          existingAcct.setAttribute('data-v', String(avatarVersion));
          existingAcct.src = wantUrl;
        }
      }
    }

    // 2. Sender avatar inside the currently opened email header
    var msgRoot = document.getElementById('messageItem');
    if (msgRoot) {
      var headerBox =
        msgRoot.querySelector('.messageHeader') ||
        msgRoot.querySelector('.b-message-header') ||
        msgRoot.querySelector('header') ||
        msgRoot.querySelector('.from');
      if (headerBox) {
        var fromEl =
          headerBox.querySelector('.from') ||
          headerBox.querySelector('[data-bind*="from"]') ||
          headerBox.querySelector('a[href^="mailto:"]') ||
          headerBox;
        var senderAddr = extractHlEmail(
          (fromEl && (fromEl.getAttribute('title') || fromEl.getAttribute('href') || fromEl.textContent)) ||
            headerBox.textContent ||
            ''
        );
        var existingMsgAv = headerBox.querySelector('.hl-msg-sender-avatar');
        if (senderAddr) {
          var msgUrl = avatarUrlFor(senderAddr);
          if (!existingMsgAv) {
            var av = document.createElement('img');
            av.className = 'hl-msg-sender-avatar';
            av.alt = senderAddr;
            av.setAttribute('data-addr', senderAddr);
            av.setAttribute('data-v', String(avatarVersion));
            av.src = msgUrl;
            av.addEventListener('error', function () {
              av.style.display = 'none';
            });
            av.addEventListener('load', function () {
              av.style.display = 'inline-block';
            });
            var target = fromEl && fromEl.parentElement ? fromEl : headerBox;
            target.insertBefore(av, target.firstChild);
          } else if (
            existingMsgAv.getAttribute('data-addr') !== senderAddr ||
            existingMsgAv.getAttribute('data-v') !== String(avatarVersion)
          ) {
            existingMsgAv.setAttribute('data-addr', senderAddr);
            existingMsgAv.setAttribute('data-v', String(avatarVersion));
            existingMsgAv.alt = senderAddr;
            existingMsgAv.style.display = '';
            existingMsgAv.src = msgUrl;
          }
        } else if (existingMsgAv) {
          existingMsgAv.remove();
        }
      }
    }
  }

  function applyPrefs(announceText) {
    var root = document.documentElement;
    var app = document.getElementById('rl-app') || document.body;
    var basePx = Math.round(((14 * state.fontScale) / 100) * 10) / 10;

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

    var valEl = document.getElementById('hl-a11y-font-val');
    if (valEl) valEl.textContent = state.fontScale + '% (' + basePx + 'px)';
    var slider = document.getElementById('hl-a11y-font-slider');
    if (slider) slider.value = String(state.fontScale);

    var map = {
      'hl-a11y-autorefresh': state.autoRefreshInbox,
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
      '<button id="hl-a11y-trigger" type="button" class="hl-a11y-trigger" aria-haspopup="dialog" aria-controls="hl-a11y-panel" title="Profile Picture & Accessibility Options (Alt+A)" aria-label="Profile picture and accessibility options">',
      '  <span class="hl-a11y-icon" aria-hidden="true">Aa</span>',
      '  <span class="hl-a11y-label">Profile &amp; Display</span>',
      '</button>',
      '<section id="hl-a11y-panel" class="hl-a11y-panel" role="dialog" aria-labelledby="hl-a11y-heading" hidden>',
      '  <div class="hl-a11y-head">',
      '    <div>',
      '      <h2 id="hl-a11y-heading">Profile &amp; Accessibility</h2>',
      '      <p class="hl-a11y-sub">Email picture &amp; display preferences (Alt+A)</p>',
      '    </div>',
      '    <button type="button" id="hl-a11y-close" class="hl-a11y-close" aria-label="Close panel">&times;</button>',
      '  </div>',
      '  <div id="hl-avatar-section" class="hl-a11y-section hl-avatar-card" hidden>',
      '    <div class="hl-a11y-row">',
      '      <span class="hl-a11y-title">My Email Profile Picture</span>',
      '    </div>',
      '    <div class="hl-avatar-row">',
      '      <div class="hl-avatar-preview-wrap">',
      '        <img id="hl-avatar-preview-img" class="hl-avatar-preview-img" alt="Email profile picture" hidden />',
      '        <span id="hl-avatar-preview-fallback" class="hl-avatar-preview-fallback">?</span>',
      '      </div>',
      '      <div class="hl-avatar-controls">',
      '        <input type="text" id="hl-avatar-email" class="hl-avatar-input" readonly aria-label="Email address" />',
      '        <label class="hl-avatar-file-btn">',
      '          Choose New Photo',
      '          <input type="file" id="hl-avatar-file" accept="image/jpeg,image/png,image/webp" hidden />',
      '        </label>',
      '      </div>',
      '    </div>',
      '    <label class="hl-avatar-check">',
      '      <input type="checkbox" id="hl-avatar-embed" checked />',
      '      <span>Show my photo card on outgoing emails (Gmail, Outlook, Apple Mail, Yahoo)</span>',
      '    </label>',
      '    <div id="hl-avatar-pass-wrap" class="hl-avatar-pass-wrap" hidden>',
      '      <input type="password" id="hl-avatar-password" class="hl-avatar-input" placeholder="Confirm with your email password" autocomplete="current-password" />',
      '    </div>',
      '    <div class="hl-avatar-actions">',
      '      <button type="button" id="hl-avatar-save" class="hl-avatar-save">Save Picture</button>',
      '      <button type="button" id="hl-avatar-remove" class="hl-avatar-remove" hidden>Remove</button>',
      '    </div>',
      '    <div id="hl-avatar-status" class="hl-avatar-status" role="status" aria-live="polite"></div>',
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
      '    <button type="button" id="hl-a11y-autorefresh" class="hl-a11y-toggle" aria-pressed="true">',
      '      <span><strong>Auto-Refresh Inbox (Every 1 min)</strong><small>Checks for new messages automatically</small></span>',
      '      <span class="hl-a11y-pill" aria-hidden="true"></span>',
      '    </button>',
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
      '    <button type="button" id="hl-a11y-reset" class="hl-a11y-reset">Reset Display Defaults</button>',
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
        var acct = detectLoggedInEmail();
        if (acct) {
          currentAccountEmail = acct;
          refreshAvatarPreview(acct);
        }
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

    // Avatar file picker
    var fileInput = document.getElementById('hl-avatar-file');
    var saveAvatarBtn = document.getElementById('hl-avatar-save');
    var removeAvatarBtn = document.getElementById('hl-avatar-remove');

    if (fileInput) {
      fileInput.addEventListener('change', function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file) return;
        setAvatarStatus('Preparing photo...', false);
        cropFileToSquareDataUrl(file, 256, function (err, dataUrl) {
          if (err) {
            setAvatarStatus(err.message || 'Invalid image.', true);
            return;
          }
          pendingAvatarDataUrl = dataUrl;
          var imgEl = document.getElementById('hl-avatar-preview-img');
          var fallbackEl = document.getElementById('hl-avatar-preview-fallback');
          if (imgEl && fallbackEl) {
            imgEl.src = dataUrl;
            imgEl.hidden = false;
            fallbackEl.hidden = true;
          }
          setAvatarStatus('Ready — click Save Picture to apply.', false);
        });
      });
    }

    function submitAvatarChange(removeMode) {
      var addr = currentAccountEmail || (document.getElementById('hl-avatar-email') || {}).value || '';
      var passEl = document.getElementById('hl-avatar-password');
      var passWrap = document.getElementById('hl-avatar-pass-wrap');
      var embedCheck = document.getElementById('hl-avatar-embed');
      if (!addr) {
        setAvatarStatus('Sign in to your @' + MAIL_DOMAIN + ' mailbox first.', true);
        return;
      }
      if (saveAvatarBtn) saveAvatarBtn.disabled = true;
      setAvatarStatus(removeMode ? 'Removing picture...' : 'Saving picture...', false);

      var payload = {
        email: addr,
        password: passEl ? passEl.value : '',
        auto_embed: embedCheck ? Boolean(embedCheck.checked) : true
      };
      if (removeMode) {
        payload.remove = true;
      } else if (pendingAvatarDataUrl) {
        payload.image_data_url = pendingAvatarDataUrl;
      }

      fetch('/hl-avatar/self-upload', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (r) {
          return r.json().then(function (data) {
            return { ok: r.ok, status: r.status, data: data };
          });
        })
        .then(function (res) {
          if (!res.ok) {
            if (res.status === 401 && passWrap) {
              passWrap.hidden = false;
              if (passEl) passEl.focus();
            }
            setAvatarStatus((res.data && res.data.error) || 'Could not update picture.', true);
            return;
          }
          pendingAvatarDataUrl = '';
          if (fileInput) fileInput.value = '';
          if (passEl) passEl.value = '';
          avatarVersion = Date.now();
          refreshAvatarPreview(addr);
          injectHeaderAvatars();
          setAvatarStatus(removeMode ? 'Picture removed.' : 'Email picture saved! Active on new emails immediately.', false);
        })
        .catch(function () {
          setAvatarStatus('Network error while saving picture.', true);
        })
        .finally(function () {
          if (saveAvatarBtn) saveAvatarBtn.disabled = false;
        });
    }

    if (saveAvatarBtn) {
      saveAvatarBtn.addEventListener('click', function () {
        submitAvatarChange(false);
      });
    }
    if (removeAvatarBtn) {
      removeAvatarBtn.addEventListener('click', function () {
        submitAvatarChange(true);
      });
    }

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

    bindToggle('hl-a11y-autorefresh', 'autoRefreshInbox', 'Auto-refresh inbox every 1 minute');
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

    // Automatic 1-minute inbox refresh when signed in and viewing mailbox
    var lastAutoRefreshAt = Date.now();
    function triggerInboxRefresh() {
      if (!state.autoRefreshInbox) return;
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      if (!detectLoggedInEmail()) return;
      // Avoid interrupting active compose modal, settings screen, or typing in an input
      if (document.querySelector('#V-PopupsCompose.show, .b-compose.show, #V-Login:not([hidden])')) return;
      var activeTag = document.activeElement ? document.activeElement.tagName : '';
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || (document.activeElement && document.activeElement.isContentEditable)) {
        return;
      }
      var reloadBtn =
        document.querySelector('[data-i18n="[title]MESSAGE_LIST/BUTTON_RELOAD"]') ||
        document.querySelector('a[data-bind*="click: reload"]');
      if (reloadBtn && reloadBtn.offsetParent !== null) {
        lastAutoRefreshAt = Date.now();
        reloadBtn.click();
      }
    }

    setInterval(triggerInboxRefresh, 60000);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && Date.now() - lastAutoRefreshAt >= 60000) {
        setTimeout(triggerInboxRefresh, 1200);
      }
    });

    // Observe SnappyMail SPA views so avatars appear as soon as login completes or messages open
    var debounceTimer = null;
    var scheduleInject = function () {
      if (debounceTimer) return;
      debounceTimer = setTimeout(function () {
        debounceTimer = null;
        injectHeaderAvatars();
      }, 220);
    };
    scheduleInject();
    if (window.MutationObserver && document.body) {
      var obs = new MutationObserver(scheduleInject);
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  applyPrefs('');
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildPanel);
  } else {
    buildPanel();
  }
})();
