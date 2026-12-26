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
{{-- modern.js runs only after every script has loaded: paint nothing until it has, or the upstream look flashes --}}
<style>
  html.lfm-loading { background: var(--fm-bg); }
  html.lfm-loading body { opacity: 0; }
</style>
<script>
  document.documentElement.classList.add('lfm-loading');
  // never leave the page blank if a script fails to arrive
  setTimeout(function () { document.documentElement.classList.remove('lfm-loading'); }, 5000);
</script>
