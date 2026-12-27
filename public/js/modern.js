/* Modern look: rearranges the page script.js builds. All file work stays in script.js.
   This runs after script.js's own ready handler, so its buttons already exist. */
$(function () {
  var lang = lfmModern.lang;
  var icon = function (name) { return $('<i class="lfm-i">').attr('data-i', name); };

  $('body').addClass('lfm-modern');
  sort_type = 'time_desc'; // newest first; the first list is asked for after this has run

  // one toolbar: breadcrumbs, then search, view, sort and Upload
  $('#breadcrumbs').insertBefore('#loading');
  var tools = $('<div id="lfm-tools">').appendTo('#nav');
  tools.append($('.action-bar .search-bar'), $('#nav-buttons'));
  $('<button type="button" id="lfm-upload" class="lfm-btn-primary">')
    .append(icon('up'), $('<span>').text(lang.upload))
    .appendTo(tools);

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
  // In a frame with no callback or editor to hand files to, the page around it reads the choice
  // from the click on Insert. script.js would also open the file in a new tab.
  var framed = lfmModern.picker && window.parent !== window && !window.opener && !usingWysiwygEditor() && !getUrlParam('callback');
  if (framed) window.use = function () {};
  var single = usingWysiwygEditor(); // an editor receives one file only

  $('<button type="button" id="lfm-select" class="lfm-btn">')
    .append(icon('select'), $('<span>').text(lang.select))
    .insertBefore('#lfm-upload')
    .on('click', function () {
      selecting = !selecting;
      multi_selection_enabled = selecting;
      if (!selecting) clearSelected();
      refresh();
    });
  if (single) $('#lfm-select').prop('hidden', true);
  $('<span id="lfm-count">').insertAfter('#cancel_selection');

  // script.js turns multi-selection off whenever a key is released
  $(document).on('keyup', function () {
    if (selecting) multi_selection_enabled = true;
  });

  function refresh() {
    if (single && selected.length > 1) {
      selected = [selected[selected.length - 1]];
      updateSelectedStyle(); // calls back here with one selected
      return;
    }
    $('#content > a[data-id]').not(':has(.lfm-tick)').prepend('<span class="lfm-tick"></span>');
    $('body').toggleClass('lfm-selecting', selecting || selected.length > 1);
    $('#lfm-select').toggleClass('on', selecting);
    $('#content > a[data-id] time').each(function () {
      var item = items[$(this).closest('a').data('id')];
      if (item && item.time) {
        $(this).text(new Date(item.time * 1000).toLocaleDateString(/^en/.test(document.documentElement.lang) ? 'en-GB' : document.documentElement.lang || undefined, {day: 'numeric', month: 'short', year: 'numeric'}));
      }
    });
    $('#lfm-count').text(lang.selected.replace(':count', selected.length));
    $('#actions [data-action="use"] span').text(lang.insert.replace(':count', selected.length));
  }

  // script.js calls this after it draws the items and after every change of selection
  var toggleActions = window.toggleActions;
  window.toggleActions = function () {
    toggleActions.apply(this, arguments);
    if (reselect) {
      var names = reselect;
      reselect = null;
      selected = [];
      items.forEach(function (item, index) {
        if (names.indexOf(item.name) !== -1) selected.push(index);
      });
      if (selected.length) {
        updateSelectedStyle(); // calls back here
        return;
      }
    }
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
    var link = $(e.target).closest('#content > a[data-id]');
    if (Date.now() < lockedUntil || $(e.target).hasClass('lfm-tick')) {
      e.stopPropagation();
    } else if (framed && link.length && items[link.data('id')].is_file) {
      // the page around the frame only hears Insert
      e.stopPropagation();
      $('#actions [data-action=use]')[0].click();
    }
  }, true);

  // --- upload and drop: files go through script.js's Dropzone, so its type and size rules apply ---
  var pending = 0;
  var failed = false;
  var dragDepth = 0;
  var hooked = false;
  var arrived = {};        // folders that received a file in this batch
  var reselect = null;     // names to select again once the list is redrawn

  var input = $('<input type="file" id="lfm-file" multiple hidden>').appendTo('body');
  var drop = $('<div id="lfm-drop" hidden>').append(icon('cloud'), $('<span>').text(lang.drop)).appendTo('body');
  var card = $('<div id="lfm-uploads" hidden>').appendTo('body');
  var title = $('<div class="lfm-up-title">').appendTo(card);
  var bar = $('<div class="lfm-bar"><i></i></div>').appendTo(card);
  var errors = $('<ul>').appendTo(card);
  var dismiss = $('<button type="button" class="lfm-btn" hidden>').text(lang.dismiss).appendTo(card);

  dismiss.on('click', function () {
    card.prop('hidden', true);
    errors.empty();
    failed = false;
  });

  function fail(file, message) {
    failed = true;
    var reason = $.isArray(message) ? message.join(' ') : (message && message.message) || String(message);
    errors.append($('<li>').text(file.name + ': ' + reason));
    dismiss.prop('hidden', false);
  }

  // show the new files, keeping the page number and selection; leave other folders and crop or resize alone
  function showArrivals() {
    var here = arrived[$('#working_dir').val()];
    arrived = {};
    if (!here || $('#nav-buttons > ul').hasClass('d-none')) return;
    reselect = getSelectedItems().map(function (item) { return item.name; });
    loadItems($('#pagination .page-item.active').attr('data-num'));
  }

  function dropzone() {
    var zone = Dropzone.forElement('#uploadForm');
    if (!hooked) {
      hooked = true;
      // the folder is chosen when a file is added: Dropzone would read the form only when the file's turn comes
      $('#uploadForm [name="working_dir"]').removeAttr('name');
      zone.on('sending', function (file, xhr, data) { data.append('working_dir', file.lfmDir); });
      // replaces the page's own handler, which reloads everything after each file
      zone.off('success');
      // a file the server refuses still counts as "success", with its messages as the response
      zone.on('success', function (file, response) {
        if (response === 'OK') arrived[file.lfmDir] = true; else fail(file, response);
      });
      zone.on('error', fail);
      zone.on('totaluploadprogress', function (percent) { bar.children().css('width', percent + '%'); });
      zone.on('complete', function () {
        pending = Math.max(0, pending - 1);
        if (pending) return;
        bar.prop('hidden', true);
        card.prop('hidden', !failed);
        showArrivals();
      });
    }
    return zone;
  }

  function upload(files) {
    if (!files.length) return;
    var zone = dropzone();
    pending += files.length;
    title.text(lang.uploading.replace(':count', files.length));
    bar.prop('hidden', false).children().css('width', 0);
    dismiss.prop('hidden', !failed);
    card.prop('hidden', false);
    var folder = $('#working_dir').val();
    Array.prototype.forEach.call(files, function (file) {
      file.lfmDir = folder;
      zone.addFile(file);
    });
  }

  $('#lfm-upload').on('click', function () { input.trigger('click'); });
  input.on('change', function () {
    upload(this.files);
    this.value = '';
  });

  // an empty folder says that files can be dropped on it, and opens the chooser on click
  $('#empty').append(
    $('<span class="lfm-hint lfm-hint-drag">').text(lang['drop-hint']),
    $('<span class="lfm-hint lfm-hint-tap">').text(lang['tap-hint'])
  ).on('click', function () { input.trigger('click'); });

  // script.js opens its upload window on any drag; drop straight onto the page instead
  $(window).off('dragenter');

  // only files from outside: dragging a thumbnail or some text is not an upload
  var ownDrag = false; // browsers list "Files" when an image of the page is dragged
  document.addEventListener('dragstart', function () { ownDrag = true; }, true);
  document.addEventListener('dragend', function () { ownDrag = false; }, true);
  document.addEventListener('mousemove', function () { ownDrag = false; }, true); // never fires during a drag
  function carriesFiles(e) {
    if (ownDrag) return false;
    var types = e.dataTransfer && e.dataTransfer.types;
    return !!types && Array.prototype.indexOf.call(types, 'Files') !== -1;
  }
  function endDrag() {
    dragDepth = 0;
    drop.prop('hidden', true);
  }
  document.addEventListener('dragenter', function (e) {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    dragDepth++;
    drop.prop('hidden', false);
  }, true);
  document.addEventListener('dragover', function (e) {
    if (carriesFiles(e)) e.preventDefault();
  }, true);
  document.addEventListener('dragleave', function (e) {
    if (carriesFiles(e) && --dragDepth <= 0) endDrag();
  }, true);
  document.addEventListener('drop', function (e) {
    if (!carriesFiles(e)) return;
    e.preventDefault();
    e.stopPropagation(); // Dropzone listens too; without this the file would go up twice
    endDrag();
    upload(e.dataTransfer.files);
  }, true);

  // --- search as you type, sort names, short dates ---
  var searchTimer;
  $('#keyword').on('input', function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { loadItems(); }, 300);
  });
  // any other reload (another folder, Enter) makes a waiting search stale
  var loadItems_ = window.loadItems;
  window.loadItems = function () {
    clearTimeout(searchTimer);
    return loadItems_.apply(this, arguments);
  };

  var goTo_ = window.goTo;
  window.goTo = function () {
    $('#keyword').val('');
    return goTo_.apply(this, arguments);
  };

  $.each({alphabetic: 'sort-az', alphabetic_desc: 'sort-za', time_desc: 'sort-newest', time: 'sort-oldest'}, function (by, label) {
    $('[data-sortby="' + by + '"] span').text(lang[label]);
  });

  $('html').removeClass('lfm-loading'); // head.blade.php hid the page until now
});
