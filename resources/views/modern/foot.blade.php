<script>
  window.lfmModern = {
    lang: {!! json_encode(trans('laravel-filemanager::modern')) !!},
    // a picker returns files to something else; the plain page only manages them
    picker: /[?&](type|editor|callback)=/i.test(window.location.search) || !!window.opener
  };
</script>
<script>{!! \File::get(base_path('vendor/unisharp/laravel-filemanager/public/js/modern.js')) !!}</script>
