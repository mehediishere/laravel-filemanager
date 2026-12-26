@php
  $lfmTheme = array_merge(
      ['accent' => '#2563eb', 'background' => '#ffffff', 'text' => '#1c2030', 'radius' => '10px'],
      (array) config('lfm.theme', [])
  );
  // dark mode: the page follows the choice the project keeps in the browser, unless 'mode' fixes it
  $lfmDark = array_merge(
      ['background' => '#0c1427', 'text' => '#d0d6e1', 'accent' => "color-mix(in srgb, {$lfmTheme['accent']} 70%, #fff)"],
      (array) ($lfmTheme['dark'] ?? [])
  );
@endphp
<style>
  :root {
    --fm-accent: {{ $lfmTheme['accent'] }};
    --fm-bg: {{ $lfmTheme['background'] }};
    --fm-text: {{ $lfmTheme['text'] }};
    --fm-radius: {{ $lfmTheme['radius'] }};
  }
  :root[data-lfm-mode="dark"] {
    --fm-accent: {!! $lfmDark['accent'] !!};
    --fm-bg: {{ $lfmDark['background'] }};
    --fm-text: {{ $lfmDark['text'] }};
    color-scheme: dark;
    background: var(--fm-bg);
  }
</style>
<script>
  (function () {
    var fixed = {!! json_encode($lfmTheme['mode'] ?? null) !!};
    var key = {!! json_encode($lfmTheme['dark_key'] ?? 'theme') !!};
    var system = window.matchMedia('(prefers-color-scheme: dark)');
    function apply() {
      var mode = fixed;
      if (!mode) {
        try { mode = window.localStorage.getItem(key); } catch (e) {} // storage can be blocked
        if (mode === 'auto' || mode === 'system') mode = system.matches ? 'dark' : 'light';
      }
      document.documentElement.setAttribute('data-lfm-mode', mode === 'dark' ? 'dark' : 'light');
    }
    apply(); // before the first paint
    window.addEventListener('storage', apply); // the project's own switch, flipped in another frame or tab
    if (system.addEventListener) system.addEventListener('change', apply);
  })();
</script>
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
