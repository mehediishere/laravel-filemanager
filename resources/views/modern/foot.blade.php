@php
  // English underneath, so that a locale without (all of) these labels still has a working page
  $lfmLang = trans('laravel-filemanager::modern', [], 'en');
  $lfmLocal = trans('laravel-filemanager::modern');
  $lfmLang = is_array($lfmLocal) ? array_merge($lfmLang, $lfmLocal) : $lfmLang;
@endphp
<script>
  window.lfmModern = {
    lang: {!! json_encode($lfmLang) !!},
    // a picker returns files to something else; the plain page only manages them
    picker: /[?&](type|editor|callback)=/i.test(window.location.search) || !!window.opener
  };
</script>
<script>{!! \File::get(base_path('vendor/unisharp/laravel-filemanager/public/js/modern.js')) !!}</script>
