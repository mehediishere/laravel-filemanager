@php
  $lfmTheme = array_merge(
      ['accent' => '#2563eb', 'background' => '#ffffff', 'text' => '#1c2030', 'radius' => '10px'],
      (array) config('lfm.theme', [])
  );
@endphp
<style>
  :root {
    --fm-accent: {{ $lfmTheme['accent'] }};
    --fm-bg: {{ $lfmTheme['background'] }};
    --fm-text: {{ $lfmTheme['text'] }};
    --fm-radius: {{ $lfmTheme['radius'] }};
  }
</style>
<style>{!! \File::get(base_path('vendor/unisharp/laravel-filemanager/public/css/modern.css')) !!}</style>
