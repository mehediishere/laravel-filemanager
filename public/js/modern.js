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
});
