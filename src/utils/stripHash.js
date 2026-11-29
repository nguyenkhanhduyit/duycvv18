/** Remove hash fragment from URL without reload (legacy HTML bookmarks). */
export function stripHashFromUrl() {
  if (typeof window === 'undefined' || !window.location.hash) return;
  const clean = window.location.pathname + window.location.search;
  window.history.replaceState(window.history.state, '', clean);
}
