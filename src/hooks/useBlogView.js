import { useEffect, useRef } from 'react';
// One logical article view per mounted article; StrictMode and network retries reuse the ID.
export function useBlogView(slug, enabled) {
  const event = useRef(null);
  useEffect(() => {
    if (!enabled || !slug || typeof window === 'undefined') return;
    if (!event.current || event.current.slug !== slug) {
      const id = globalThis.crypto?.randomUUID?.() || `view-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      event.current = {slug, id, complete:false};
    }
    const current = event.current;
    if (current.complete) return;
    let active=true, timer;
    const send=async(attempt=0)=>{
      try {
        const response=await fetch('/api/blog-view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug,eventId:current.id}),cache:'no-store'});
        if(response.ok) current.complete=true;
        else if(response.status>=500 && active && attempt<1) timer=setTimeout(()=>send(attempt+1),1500);
      } catch (error) { if(active && attempt<1) timer=setTimeout(()=>send(attempt+1),1500); }
    };
    send();
    return ()=>{active=false;clearTimeout(timer);};
  },[slug,enabled]);
}
