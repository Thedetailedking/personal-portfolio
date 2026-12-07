/**
 * Shared route guard for studio/admin paths where public first-visit intro overlays
 * must never lock vertical scrolling on fresh sessions.
 */
export function isStudioOrAdminPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return /^\/(dashboard|admin)(\/|$)/.test(pathname);
}

// Synchronously apply stored/OS theme and first-visit intro guard before hydration to prevent flicker.
export const LAYOUT_INIT_SCRIPT = `
(function(){
  try {
    var saved = localStorage.getItem('ae_theme_preference');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    }
    var path = (window.location && window.location.pathname) || '/';
    if (/^\\/(dashboard|admin)(\\/|$)/.test(path)) {
      delete document.documentElement.dataset.introPending;
      return;
    }
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && sessionStorage.getItem('ae_intro_revealed') !== '1') {
      document.documentElement.dataset.introPending = '1';
    }
  } catch (e) {}
})();
`;
