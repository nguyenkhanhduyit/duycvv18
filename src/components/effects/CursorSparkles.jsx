import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const THROTTLE_MS = 48;
const MAX_PARTICLES = 36;

function spawnSparkle(container, x, y) {
  const sparkle = document.createElement('span');
  sparkle.className = 'cursor-sparkle';
  sparkle.classList.add(Math.random() > 0.45 ? 'cursor-sparkle--gold' : 'cursor-sparkle--light');

  const size = 4 + Math.random() * 9;
  const angle = Math.random() * Math.PI * 2;
  const drift = 14 + Math.random() * 22;
  const jitter = (Math.random() - 0.5) * 18;

  sparkle.style.setProperty('--sparkle-size', `${size}px`);
  sparkle.style.setProperty('--sparkle-dx', `${Math.cos(angle) * drift}px`);
  sparkle.style.setProperty('--sparkle-dy', `${Math.sin(angle) * drift - 12}px`);
  sparkle.style.setProperty('--sparkle-rotate', `${Math.random() * 200}deg`);
  sparkle.style.left = `${x + jitter}px`;
  sparkle.style.top = `${y + jitter}px`;
  sparkle.style.animationDuration = `${0.55 + Math.random() * 0.45}s`;

  container.appendChild(sparkle);

  const cleanup = () => sparkle.remove();
  sparkle.addEventListener('animationend', cleanup, { once: true });
  setTimeout(cleanup, 1200);

  while (container.childElementCount > MAX_PARTICLES) {
    container.firstElementChild?.remove();
  }
}

export default function CursorSparkles() {
  const { pathname } = useLocation();
  const layerRef = useRef(null);
  const lastSpawnRef = useRef(0);

  useEffect(() => {
    if (pathname.startsWith('/admin')) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    const onPointerMove = (event) => {
      const now = Date.now();
      if (now - lastSpawnRef.current < THROTTLE_MS) return;
      lastSpawnRef.current = now;

      const layer = layerRef.current;
      if (!layer) return;

      const touch = event.touches?.[0];
      const x = touch?.clientX ?? event.clientX;
      const y = touch?.clientY ?? event.clientY;
      if (x == null || y == null) return;
      spawnSparkle(layer, x, y);
      if (Math.random() > 0.55) spawnSparkle(layer, x, y);
    };

    window.addEventListener('mousemove', onPointerMove, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });

    return () => {
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('touchmove', onPointerMove);
    };
  }, [pathname]);

  if (pathname.startsWith('/admin')) return null;

  return <div ref={layerRef} className="cursor-sparkles-layer" aria-hidden="true" />;
}
