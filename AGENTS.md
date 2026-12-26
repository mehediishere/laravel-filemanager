# Notes for coding agents

This is a fork of [UniSharp/laravel-filemanager](https://github.com/UniSharp/laravel-filemanager). Upstream is still merged in, so keep the difference from it small.

## Rule for new changes

Put new work in new files. Edit an upstream file only when there is no other way, and add it to the list below in the same commit.

A new setting of the look also gets a commented line, with its default and what it does, in the "Look" block of `config/lfm.php`: that file is what a project gets from `vendor:publish`.

## What the fork adds

New files (upstream has none of these, so they never conflict):

| File | Job |
|---|---|
| `public/css/modern.css` | The modern look, including icons (Phosphor, MIT, as SVG masks) |
| `public/js/modern.js` | Rearranges the page and adds ticks, Select, one-click folders, upload, drop and search as you type |
| `resources/views/modern/head.blade.php`, `foot.blade.php` | Print the colour variables and labels, inline the two files above |
| `resources/lang/en/modern.php` | Labels of the modern look |
| `public/js/clipboard.min.js` | Used by "copy URL" in the preview |
| `AGENTS.md`, `CLAUDE.md` | These notes |

Edits inside upstream files:

| File | Edit |
|---|---|
| `resources/views/index.blade.php` | The two `@includeWhen(config('lfm.modern_ui', true), ...)` lines; loads `clipboard.min.js` and starts `ClipboardJS`; adds the "Z to A" and "newest first" sort entries |
| `public/js/script.js` | Sorting, Ctrl / Cmd multi-select, copy URL in the preview, and `[data-action=openfolder]` in `toggleActions` (upstream renamed the button and missed that line) |
| `src/LfmPath.php` | `files()` also sorts newest first and Z to A, so those orders hold across pages (upstream only sorts ascending) |
| `src/Lfm.php` | Default type and folder are `image` / `images`; `translateFromUtf8` accepts `null` |
| `config/lfm.php` | Fork defaults: package routes off, `images` folder, 5 MB size limits; the commented "Look" block |

## Settings of the modern look

In the project's `config/lfm.php`; every key is optional.

```php
'modern_ui' => true,   // false shows the upstream look
'theme' => [
    'accent' => '#2563eb',
    'background' => '#ffffff',
    'text' => '#1c2030',
    'radius' => '10px',

    // dark mode, every key optional
    'dark_key' => 'theme',   // localStorage key holding 'dark', 'light', 'auto' or 'system'
    'mode' => null,          // 'light' or 'dark' fixes it and ignores the browser
    'dark' => [              // colours in dark mode; accent defaults to a lighter `accent`
        'background' => '#0c1427',
        'text' => '#d0d6e1',
    ],
],
```

### Dark mode

- `head.blade.php` sets `data-lfm-mode` on `<html>` before the first paint, and again on the `storage` event, so a project's own switch applies at once. With nothing saved, the page is light.
- localStorage is per origin. A project that keeps the choice on the server sets `config(['lfm.theme.mode' => ...])` in a middleware.
- Colours come from `--fm-*` variables; Bootstrap's white parts are overridden in the "Dark" block of `modern.css`. A new hard-coded light colour needs a line there.

## Merging from UniSharp

```bash
git remote add upstream https://github.com/UniSharp/laravel-filemanager   # once
git fetch upstream
git switch -c sync-upstream master
git merge upstream/master
```

- Conflicts seen before: `composer.json` (take upstream's), `resources/views/index.blade.php` (keep both the `ClipboardJS` line and upstream's token block), `src/Lfm.php` (upstream's loop plus our `null` check).
- Run the browser checks below before merging the branch into `master`.
- Never use GitHub's "discard commits" when syncing: it deletes the fork's work.

## Updating a project that uses the fork

```bash
composer clear-cache
composer update unisharp/laravel-filemanager
php artisan view:clear
```

- Clear the cache first: Composer has installed a stale `master` before. Confirm the commit in `composer.lock`.
- The page reads `script.js`, `lfm.css`, `clipboard.min.js`, `modern.js` and `modern.css` straight from `vendor/`, so publishing is not needed for those.

## Must not break

Projects read the file manager's page from outside it (their image pickers), and `modern.js` depends on upstream's names. A rename upstream causes no Git conflict but breaks this.

- A selected thumbnail is `#content .square.selected`, with the image as `background-image` on its first child `div`. Nothing else goes inside `.square`.
- The confirm control is `<a data-action="use">` and is itself the click target (its children have `pointer-events: none`).
- `getSelectedItems()` stays callable and `#content` stays the items container.
- `modern.js` uses these globals: `sort_type` (it makes newest first the default), `items`, `selected`, `multi_selection_enabled`, `updateSelectedStyle`, `toggleActions`, `loadItems`, `loadFolders`, `goTo`, `clearSelected`, `getSelectedItems`, `usingWysiwygEditor`.
- `modern.js` replaces the Dropzone `success` handler set in `index.blade.php`, and sends `working_dir` itself (the folder a file was added in). If upstream changes that handler, carry the change over.
- And these elements: `#nav`, `#nav-buttons`, `#breadcrumbs`, `.action-bar .search-bar`, `#keyword`, `#actions`, `#cancel_selection`, `#tree`, `#add-folder`, `#content`, `#uploadForm`, `[data-sortby]`, `[data-display]`.

## Browser checks

After a merge or a change to the look, try in a real browser, at about 332px wide and on a desktop:

- Create a folder, open it with one click, upload by button and by drop, a file type that is refused, rename, move, download, resize, crop, delete.
- Sort all four ways, search, grid and list, checkboxes, Select, Ctrl multi-select, preview and copy URL.
- From a project's forms: a single image, several images, a non-image file, the editor's image button.
- Dark mode: every screen, dialog, resize and crop; the project's switch changes it live.
- With `modern_ui => false`, the upstream look still works.

## Known limit

The crop box does not start when images are served from a different domain than the page (check `APP_URL`).
