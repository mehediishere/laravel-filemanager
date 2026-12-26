/* Modern look: rearranges the page script.js builds. All file work stays in script.js.
   This runs after script.js's own ready handler, so its buttons already exist. */
$(function () {
  var lang = lfmModern.lang;
  var icon = function (name) { return $('<i class="lfm-i">').attr('data-i', name); };

  $('body').addClass('lfm-modern');

  // one toolbar: breadcrumbs, then search, view, sort and Upload
  $('#breadcrumbs').insertBefore('#loading');
  var tools = $('<div id="lfm-tools">').appendTo('#nav');
  tools.append($('.action-bar .search-bar'), $('#nav-buttons'));
  $('<button type="button" id="lfm-upload" class="lfm-btn-primary">')
    .append(icon('up'), $('<span>').text(lang.upload))
    .appendTo(tools);
  $('#lfm-upload').on('click', function () { $('#uploadModal').modal('show'); });

  // the actions script.js added to the top bar join the bottom bar
  $('#nav-buttons [data-action]').each(function () {
    var item = $(this).closest('li');
    $(this).removeClass('nav-link').appendTo('#actions');
    item.remove();
  });
  $('#actions > a').each(function () {
    // labels must be elements, so that small screens can hide them
    $(this).contents().filter(function () { return this.nodeType === 3 && this.textContent.trim(); }).wrap('<span>');
    $(this).attr('title', $(this).text().trim());
  });
  $('#cancel_selection').prependTo('#actions');

  // loadFolders() rewrites #tree, so "New folder" sits beside it
  $('#tree').wrap('<div id="lfm-side">');
  $('#add-folder').removeClass('fab-button fab-action').empty()
    .append(icon('newfolder'), $('<span>').text(lang['new-folder']))
    .appendTo('#lfm-side');

  // --- selection and folders ---
  var selecting = false;   // the Select button
  var lockedUntil = 0;     // swallows the second half of a double click that opened a folder

  if (!lfmModern.picker) $('body').addClass('lfm-manage');

  $('<button type="button" id="lfm-select" class="lfm-btn">')
    .append(icon('select'), $('<span>').text(lang.select))
    .insertBefore('#lfm-upload')
    .on('click', function () {
      selecting = !selecting;
      multi_selection_enabled = selecting;
      if (!selecting) clearSelected();
      refresh();
    });
  $('<span id="lfm-count">').insertAfter('#cancel_selection');

  // script.js turns multi-selection off whenever a key is released
  $(document).on('keyup', function () {
    if (selecting) multi_selection_enabled = true;
  });

  function refresh() {
    $('#content > a[data-id]').not(':has(.lfm-tick)').prepend('<span class="lfm-tick"></span>');
    $('body').toggleClass('lfm-selecting', selecting || selected.length > 1);
    $('#lfm-select').toggleClass('on', selecting);
    $('#lfm-count').text(lang.selected.replace(':count', selected.length));
    $('#actions [data-action="use"] span').text(lang.insert.replace(':count', selected.length));
  }

  // script.js calls this after it draws the items and after every change of selection
  var toggleActions = window.toggleActions;
  window.toggleActions = function () {
    toggleActions.apply(this, arguments);
    refresh();
  };

  // capture phase: decide before script.js's own handlers on each item
  var content = document.getElementById('content');
  content.addEventListener('click', function (e) {
    var link = $(e.target).closest('#content > a[data-id]');
    if (!link.length) return;
    var id = link.data('id');

    if (Date.now() < lockedUntil) {
      e.stopPropagation();
    } else if ($(e.target).hasClass('lfm-tick')) {
      e.stopPropagation();
      var at = selected.indexOf(id);
      if (at === -1) selected.push(id); else selected.splice(at, 1);
      updateSelectedStyle();
    } else if (!items[id].is_file && !multi_selection_enabled && !e.ctrlKey && !e.metaKey) {
      e.stopPropagation();
      lockedUntil = Date.now() + 400;
      goTo(items[id].url);
    }
  }, true);
  content.addEventListener('dblclick', function (e) {
    if (Date.now() < lockedUntil || $(e.target).hasClass('lfm-tick')) e.stopPropagation();
  }, true);
});
