// 插件收纳侧边栏 v2
jQuery(() => {
  const $ = window.jQuery;
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  $('body').append(`
    <div id="pd-handle" title="插件收纳"><i class="fa-solid fa-puzzle-piece"></i></div>
    <div id="pd-mask"></div>
    <aside id="pd-panel">
      <header><b>插件收纳</b><button id="pd-close" type="button"><i class="fa-solid fa-xmark"></i></button></header>
      <div id="pd-body">
        <div id="pd-list"></div>
        <label><input type="checkbox" id="pd-hide"> 隐藏原顶栏图标</label>
        <label><input type="checkbox" id="pd-tt"> TT 顶部和底部适配</label>
        <label>填充方式 <select id="pd-fill"><option value="auto">自动取色</option><option value="color">手动纯色</option><option value="wall">壁纸</option></select></label>
        <label>顶部颜色 <input type="color" id="pd-c1"></label>
        <label>底部颜色 <input type="color" id="pd-c2"></label>
        <small id="pd-info"></small>
      </div>
    </aside>
    <div id="pd-topfill"></div>
  `);

  // ---------- 展开 / 收起 ----------
  let borrowed = null; // 当前借来的面板

  function collapse() {
    if (borrowed) {
      borrowed.el.className = borrowed.cls; // 还原原来的状态
      borrowed.mark.replaceWith(borrowed.el);
      borrowed = null;
    }
    $('.pd-row').removeClass('pd-expanded').find('.pd-slot').empty();
  }

  function quickActions(slot) {
    const all = $('#extensionsMenu').find('.list-group-item, .interactable').toArray();
    all.filter(el => !all.some(o => o !== el && o.contains(el))).forEach(original => {
      const text = $(original).text().trim();
      if (!text || original.style.display === 'none') return;
      const icon = $(original).find('[class*="fa-"]').addBack('[class*="fa-"]').first().attr('class');
      const $btn = $('<button type="button" class="pd-action"></button>');
      if (icon) $btn.append($('<i></i>').attr('class', icon));
      $btn.append($('<span></span>').text(text)).on('click', () => {
        close();
        setTimeout(() => original.click(), 50);
      });
      slot.append($btn[0]);
    });
    if (!slot.children.length) slot.textContent = '暂时没有快捷功能';
  }

  // ---------- 悬浮窗隐藏 ----------
  let hiddenFloats = load('pd-floats', {}); // { 选择器: 名字 }
  const floatStyle = $('<style id="pd-float-style"></style>').appendTo('head');
  function applyFloats() {
    floatStyle.text(Object.keys(hiddenFloats).map(s => `html ${s}:not(#pd_a):not(#pd_b):not(#pd_c){display:none !important;visibility:hidden !important;opacity:0 !important;pointer-events:none !important}`).join('\n'));
  }
  applyFloats();

  function selectorOf(el) {
    if (el.id) return '#' + CSS.escape(el.id);
    const first = el.classList[0];
    return first ? el.tagName.toLowerCase() + '.' + CSS.escape(first) : null;
  }

  function pick() {
    close();
    const $layer = $('<div id="pd-pick"><span>点一下要隐藏的悬浮窗（点空白处取消）</span></div>').appendTo('body');
    $layer.on('click', e => {
      $layer.remove();
      let el = document.elementFromPoint(e.clientX, e.clientY);
      if (!el || el === document.body || el.closest('#pd-handle')) return;
      while (el.parentElement && el.parentElement !== document.body) {
        const r = el.parentElement.getBoundingClientRect();
        if (!r.width || r.width > 160 || r.height > 160) break;
        el = el.parentElement;
      }
      const r = el.getBoundingClientRect();
      if (r.width > 220 || r.height > 220) return;
      let sel = selectorOf(el);
      if (!sel) {
        const parts = [];
        for (let n = el; n && n !== document.body; n = n.parentElement) {
          parts.unshift(`${n.tagName.toLowerCase()}:nth-child(${[...n.parentElement.children].indexOf(n) + 1})`);
        }
        sel = 'body > ' + parts.join(' > ');
      }
      hiddenFloats[sel] = el.title || el.textContent.trim().slice(0, 12) || el.id || '点选的悬浮窗';
      save('pd-floats', hiddenFloats);
      applyFloats();
    });
  }

  function floatList(slot) {
    $('<button type="button" class="pd-action">👆 手动点选要隐藏的悬浮窗</button>').on('click', pick).appendTo(slot);
    const found = { ...hiddenFloats };
    document.querySelectorAll('body *').forEach(el => {
      if (el.closest('#pd-panel, #pd-handle, #pd-mask, #top-settings-holder, #form_sheld')) return;
      const s = getComputedStyle(el);
      if (s.position !== 'fixed' || s.display === 'none' || s.visibility === 'hidden') return;
      const r = el.getBoundingClientRect();
      if (r.width < 20 || r.height < 20 || r.width > 140 || r.height > 140) return;
      const sel = selectorOf(el);
      if (!sel || found[sel]) return;
      const text = el.title || el.textContent.trim().slice(0, 12) || el.id || el.classList[0];
      found[sel] = text;
    });
    Object.entries(found).forEach(([sel, name]) => {
      const $label = $('<label class="pd-action"><input type="checkbox"><span></span></label>');
      $label.find('span').text('隐藏 ' + name);
      $label.find('input').prop('checked', sel in hiddenFloats).on('change', function () {
        if (this.checked) hiddenFloats[sel] = name;
        else delete hiddenFloats[sel];
        save('pd-floats', hiddenFloats);
        applyFloats();
      });
      slot.append($label[0]);
    });
    
  }

  function borrow(drawer, slot) {
    const el = drawer.querySelector(':scope > .drawer-content');
    if (!el) return;
    // 如果原面板开着，先关掉
    if (el.classList.contains('openDrawer')) drawer.querySelector('.drawer-toggle')?.click();
    const mark = document.createComment('pd');
    el.before(mark);
    borrowed = { el, mark, cls: el.className };
    slot.append(el);
    el.classList.remove('closedDrawer');
    el.classList.add('openDrawer', 'pinnedOpen');
  }

  function addRow(key, name, iconClass, fill) {
    const $row = $(`<div class="pd-row">
      <div class="pd-head">
        <i class="pd-icon"></i><span></span>
        <i class="fa-solid fa-chevron-right pd-arrow"></i>
        <i class="fa-solid fa-grip-vertical pd-grip" title="长按拖动排序"></i>
      </div>
      <div class="pd-slot"></div>
    </div>`).attr('data-key', key);
    $row.find('.pd-icon').addClass(iconClass);
    $row.find('span').text(name);
    $row.find('.pd-head').on('click', e => {
      if ($(e.target).hasClass('pd-grip')) return;
      const wasOpen = $row.hasClass('pd-expanded');
      collapse();
      if (wasOpen) return;
      $row.addClass('pd-expanded');
      fill($row.find('.pd-slot')[0]);
    });
    dragSort($row[0], $row.find('.pd-grip')[0]);
    $('#pd-list').append($row);
  }

  function buildList() {
    $('#pd-list').empty();
    addRow('quick', '快捷插件功能', 'fa-solid fa-bolt', quickActions);
    addRow('floats', '悬浮窗管理', 'fa-solid fa-eye-slash', floatList);
    $('#top-settings-holder > .drawer').each(function () {
      const drawer = this;
      const icon = drawer.querySelector('.drawer-icon');
      if (!icon) return;
      const name = icon.getAttribute('title') || drawer.id || '未命名';
      const fa = Array.from(icon.classList).filter(c => c.startsWith('fa-')).join(' ');
      addRow(drawer.id || name, name, fa, slot => borrow(drawer, slot));
    });
    const order = load('pd-order', []);
    const rank = el => { const i = order.indexOf(el.dataset.key); return i < 0 ? 999 : i; };
    $('#pd-list').append($('#pd-list > .pd-row').toArray().sort((a, b) => rank(a) - rank(b)));
  }

  // ---------- 长按排序 ----------
  function dragSort(row, grip) {
    let timer, active = false;
    grip.addEventListener('pointerdown', e => {
      grip.setPointerCapture(e.pointerId);
      timer = setTimeout(() => {
        collapse();
        active = true;
        row.classList.add('pd-dragging');
      }, 300);
    });
    grip.addEventListener('pointermove', e => {
      if (!active) return;
      const others = [...document.querySelectorAll('#pd-list > .pd-row')].filter(r => r !== row);
      const next = others.find(r => {
        const b = r.getBoundingClientRect();
        return e.clientY < b.top + b.height / 2;
      });
      const list = document.getElementById('pd-list');
      // 移动“别人”而不是自己，手指的捕获才不会丢
      others.forEach(r => list.insertBefore(r, row));
      const after = next ? others.slice(others.indexOf(next)) : [];
      after.forEach(r => list.append(r));
    });
    const end = () => {
      clearTimeout(timer);
      if (!active) return;
      active = false;
      row.classList.remove('pd-dragging');
      save('pd-order', [...document.querySelectorAll('#pd-list > .pd-row')].map(r => r.dataset.key));
    };
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
  }

  function open() {
    buildList();
    showInfo();
    $('#pd-panel, #pd-mask').addClass('pd-open');
  }
  function close() {
    collapse();
    $('#pd-panel, #pd-mask').removeClass('pd-open');
  }
  $('#pd-close, #pd-mask').on('click', close);

  // ---------- 可拖动的小把手 ----------
  const handle = document.getElementById('pd-handle');
  let pos = load('pd-pos', { side: 'right', y: 0.4 });
  let start = null, moved = false;

  function place() {
    handle.style.left = handle.style.right = '';
    handle.style.top = Math.min(Math.max(pos.y, 0.05), 0.88) * window.innerHeight + 'px';
    handle.classList.toggle('pd-left', pos.side === 'left');
    $('#pd-panel').toggleClass('pd-left', pos.side === 'left');
  }
  handle.addEventListener('pointerdown', e => {
    handle.setPointerCapture(e.pointerId);
    start = { x: e.clientX, y: e.clientY };
    moved = false;
  });
  handle.addEventListener('pointermove', e => {
    if (!start) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) moved = true;
    if (!moved) return;
    handle.style.right = 'auto';
    handle.style.left = e.clientX - 17 + 'px';
    handle.style.top = e.clientY - 26 + 'px';
  });
  handle.addEventListener('pointerup', e => {
    if (!start) return;
    start = null;
    if (!moved) return;
    pos = { side: e.clientX < window.innerWidth / 2 ? 'left' : 'right', y: (e.clientY - 26) / window.innerHeight };
    save('pd-pos', pos);
    place();
  });
  handle.addEventListener('pointercancel', () => { start = null; place(); });
  handle.addEventListener('click', () => { if (!moved) open(); });
  window.addEventListener('resize', place);
  place();

  // ---------- 开关 ----------
  // 把背景画到网页最底层 (html)，让它延伸进安全区
  function paintRoot(on) {
    const root = document.documentElement;
    ['background-image', 'background-color', 'background-size', 'background-position'].forEach(p => root.style.removeProperty(p));
    if (!on) return;
    const solid = c => c && c !== 'transparent' && !/,\s*0\)$/.test(c);
    const color = (...list) => {
      for (const sel of list) {
        const el = document.querySelector(sel);
        const c = el && getComputedStyle(el).backgroundColor;
        if (solid(c)) return c;
      }
      return getComputedStyle(root).getPropertyValue('--SmartThemeBlurTintColor').trim();
    };
    let image = 'none';
    for (const sel of ['#bg_custom', '#bg1', 'body']) {
      const el = document.querySelector(sel);
      const img = el && getComputedStyle(el).backgroundImage;
      if (img && img !== 'none') { image = img; break; }
    }
    const top = color('#top-bar', '#top-settings-holder', 'body');
    let base = top;
    const mode = load('pd-fill2', 'auto');
    if (mode === 'auto') {
      // 依次查看元素本身和装饰层，取第一个不透明的颜色
      const pickColor = sels => {
        for (const sel of sels) {
          const el = document.querySelector(sel);
          if (!el) continue;
          for (const pseudo of [null, '::before', '::after']) {
            const st = getComputedStyle(el, pseudo);
            const found = [st.backgroundColor, ...(st.backgroundImage.match(/rgba?\([^)]*\)/g) || [])];
            const c = found.find(v => {
              const n = v.match(/[\d.]+/g);
              return n && (n.length < 4 || Number(n[3]) > 0.3);
            });
            if (c) return c.replace(/rgba\(([^,]+,[^,]+,[^,]+),[^)]+\)/, 'rgb($1)');
          }
        }
        return getComputedStyle(document.body).backgroundColor;
      };
      base = pickColor(['#top-bar', '#top-settings-holder', '#chat', 'body']);
      image = `linear-gradient(${base} 50%, ${pickColor(['#form_sheld', '#send_form', '#chat', 'body'])} 50%)`;
    }
    if (mode === 'color') {
      base = load('pd-c1', '#f4f4f4');
      image = `linear-gradient(${base} 50%, ${load('pd-c2', '#808389')} 50%)`;
    }
    if (image === 'none') image = `linear-gradient(${top} 50%, ${color('#form_sheld', '#send_form', 'body')} 50%)`;
    const set = (p, v) => root.style.setProperty(p, v, 'important');
    set('background-color', base);
    set('background-image', image);
    set('background-size', 'cover');
    set('background-position', 'center');
  }
  [['#pd-fill', 'pd-fill2', 'auto'], ['#pd-c1', 'pd-c1', '#f4f4f4'], ['#pd-c2', 'pd-c2', '#808389']].forEach(([id, key, def]) => {
    $(id).val(load(key, def)).on('input change', function () {
      save(key, this.value);
      paintRoot($('body').hasClass('pd-tt-fit'));
    });
  });

  // 换美化或换壁纸后自动重新取色
  let repaintTimer;
  const repaint = () => {
    clearTimeout(repaintTimer);
    repaintTimer = setTimeout(() => {
      if ($('body').hasClass('pd-tt-fit')) paintRoot(true);
    }, 800);
  };
  const watcher = new MutationObserver(repaint);
  watcher.observe(document.head, { childList: true, subtree: true, characterData: true });
  ['#bg1', '#bg_custom'].forEach(sel => {
    const el = document.querySelector(sel);
    if (el) watcher.observe(el, { attributes: true });
  });
  $(document).on('change', '#themes', repaint);

  function showInfo() {
    const css = getComputedStyle(document.documentElement);
    const v = n => css.getPropertyValue(n).trim() || '无';
    $('#pd-info').text(`顶部留白 ${v('--tt-inset-top')}，底部 ${v('--tt-inset-bottom')}，页面高 ${window.innerHeight}，屏幕高 ${screen.height}`);
  }
  function toggle(id, cls, key) {
    const set = on => {
      $('body').toggleClass(cls, on);
      $(id).prop('checked', on);
      save(key, on);
      if (cls === 'pd-tt-fit') setTimeout(() => paintRoot(on), 800);
    };
    $(id).on('change', function () { set(this.checked); });
    set(load(key, false) === true);
  }
  toggle('#pd-hide', 'pd-hide-top', 'pd-hide-top2');
  toggle('#pd-tt', 'pd-tt-fit', 'pd-tt-fit');
});
