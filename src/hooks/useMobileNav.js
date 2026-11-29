import { useEffect, useState } from 'react';

const MOBILE_NAV_MQ = '(max-width: 1100px)';

export function useMobileNav() {
  const [isMobileNav, setIsMobileNav] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia(MOBILE_NAV_MQ).matches;
  });

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_NAV_MQ);
    const onChange = (event) => setIsMobileNav(event.matches);
    onChange(mq);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isMobileNav;
}
