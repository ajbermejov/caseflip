// Standalone files keep the language chosen in the CLI. Links on Pages
// carry the selected language without cookies or a remote translation service.
const caseflipLanguage = {
  count(value, total, lang) {
    return value + (lang === 'es' ? ' de ' : ' of ') + total;
  },
  initial(fallback = document.documentElement.lang) {
    const lang = new URLSearchParams(location.search).get('lang');
    if (lang === 'es' || lang === 'en') return lang;
    if (location.protocol === 'file:' && fallback) return fallback;
    return /^es(?:-|$)/i.test(navigator.language) ? 'es' : 'en';
  },
  select(lang) {
    document.documentElement.lang = lang;
    if (!/^https?:$/.test(location.protocol)) return;
    const url = new URL(location.href);
    url.searchParams.set('lang', lang);
    history.replaceState(history.state, '', url);
  }
};
