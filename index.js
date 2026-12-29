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
        <h4>快捷功能</h4>
        <div id="pd-actions"></div>
        <h4>插件设置</h4>
        <div id="pd-settings"></div>
      </div>
    </aside>
  `);

  // 记录设置区原来的位置，关闭时放回去
  const moved = [];

  // 魔棒菜单里的按钮：在侧边栏里做一份“遥控器”
  function buildActions() {
    const $box = $('#pd-actions').empty();
    $('#extensionsMenu .list-group-item').each(function () {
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
