// 插件收纳侧边栏
jQuery(() => {
  const $ = window.jQuery;

  $('body').append(`
    <button id="pd-handle" type="button" title="打开插件收纳">
      <i class="fa-solid fa-puzzle-piece"></i>
    </button>
    <div id="pd-mask"></div>
    <aside id="pd-panel">
      <header>
        <b>插件收纳</b>
        <button id="pd-close" type="button" title="关闭"><i class="fa-solid fa-xmark"></i></button>
      </header>
      <div id="pd-body">
        <h4>顶栏功能</h4>
        <div id="pd-top"></div>
        <label id="pd-hide-row"><input type="checkbox" id="pd-hide"> 隐藏原顶栏图标</label>
        <h4>快捷功能</h4>
        <div id="pd-actions"></div>
        <h4>插件设置</h4>
        <div id="pd-settings"></div>
      </div>
    </aside>
  `);

  // 记录设置区原来的位置，关闭时放回去
  const moved = [];

  // 顶栏按钮：只“遥控”原按钮，不搬动它们
  function buildTop() {
    const $box = $('#pd-top').empty();
    $('#top-settings-holder > .drawer').each(function () {
      const toggle = this.querySelector(':scope > .drawer-toggle');
      if (!toggle) return;
      const icon = toggle.querySelector('.drawer-icon') || toggle;
      const name = icon.getAttribute('title') || toggle.getAttribute('title') || this.id || '未命名';
      const fa = Array.from(icon.classList).filter(c => c.startsWith('fa-')).join(' ');

      const $btn = $('<button type="button" class="pd-action"></button>');
      if (fa) $btn.append($('<i></i>').attr('class', fa));
      $btn.append($('<span></span>').text(name));
      $btn.on('click', () => {
        close();
        setTimeout(() => toggle.click(), 80);
      });
      $box.append($btn);
    });
    if (!$box.children().length) $box.text('没有找到顶栏按钮');
  }

  // 隐藏顶栏图标的开关（会记住选择）
  function setHideTop(on) {
    $('body').toggleClass('pd-hide-top', on);
    $('#pd-hide').prop('checked', on);
    try { localStorage.setItem('pd-hide-top', on ? '1' : '0'); } catch (e) {}
  }
  let saved = false;
  try { saved = localStorage.getItem('pd-hide-top') === '1'; } catch (e) {}
  setHideTop(saved);
  $('#pd-hide').on('change', function () { setHideTop(this.checked); });

  // 魔棒菜单里的按钮：在侧边栏里做一份“遥控器”
  function buildActions() {
    const $box = $('#pd-actions').empty();
    const all = $('#extensionsMenu').find('.list-group-item, .interactable').toArray();
    // 去掉嵌套的重复项
    const items = all.filter(el => !all.some(other => other !== el && other.contains(el)));
    $(items).each(function () {
      const original = this;
      const text = $(original).text().trim();
      const hidden = $(original).parentsUntil('#extensionsMenu').addBack()
        .toArray().some(el => el.style.display === 'none');
      if (!text || hidden) return;

      const $btn = $('<button type="button" class="pd-action"></button>');
      const icon = $(original).find('[class*="fa-"]').addBack('[class*="fa-"]').first().attr('class');
      if (icon) $btn.append($('<i></i>').attr('class', icon));
      $btn.append($('<span></span>').text(text));
      $btn.on('click', () => {
        close();
        setTimeout(() => original.click(), 50);
      });
      $box.append($btn);
    });
    if (!$box.children().length) $box.text('暂时没有快捷功能');
  }

  // 把扩展页的设置抽屉整个搬进侧边栏（功能保持可用）
  function borrowSettings() {
    if (moved.length) return;
    ['#extensions_settings', '#extensions_settings2'].forEach(id => {
      const el = document.querySelector(id);
      if (!el) return;
      const mark = document.createComment('pd');
      el.before(mark);
      document.getElementById('pd-settings').append(el);
      moved.push({ el, mark });
    });
  }

  function returnSettings() {
    moved.splice(0).forEach(({ el, mark }) => mark.replaceWith(el));
  }

  function open() {
    buildTop();
    buildActions();
    borrowSettings();
    $('#pd-panel, #pd-mask').addClass('pd-open');
  }

  function close() {
    $('#pd-panel, #pd-mask').removeClass('pd-open');
    returnSettings();
  }

  $('#pd-handle').on('click', open);
  $('#pd-close, #pd-mask').on('click', close);
});
