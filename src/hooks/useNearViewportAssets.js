import { useEffect } from 'react';
import { observeNearbyAssets } from '../utils/nearViewportAssets.js';
import { observeViewportBlocks } from '../utils/viewportBlocks.js';

export function useNearViewportAssets(enabled, revision) {
  useEffect(() => {
    if (!enabled) return undefined;
    const connection = navigator.connection;
    const constrained = connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '');
    const roots = [document.getElementById('main-content'), document.getElementById('footer')].filter(Boolean);
    const cleanups = roots.flatMap(root => [observeNearbyAssets(root, { constrained }), observeViewportBlocks(root)]);
    return () => cleanups.forEach(cleanup => cleanup());
  }, [enabled, revision]);
}
