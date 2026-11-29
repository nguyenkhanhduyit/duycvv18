import { useEffect, useState } from 'react';
import { getCachedWebsiteData, isWebsiteDataFromApi, loadWebsiteData, WEBSITE_DATA_CHANGED } from '../utils/dataService.js';

export function useWebsiteData() {
  const [data, setData] = useState(getCachedWebsiteData);
  const [loading, setLoading] = useState(() => !getCachedWebsiteData());
  const [error, setError] = useState(null);
  const [fromApi, setFromApi] = useState(isWebsiteDataFromApi);

  useEffect(() => {
    let cancelled=false, generation=0;
    const refresh=()=>{
      const current=++generation;
      setError(null);
      loadWebsiteData().then(result=>{
        if(cancelled||current!==generation)return;
        setData(result);
        setFromApi(isWebsiteDataFromApi(result));
        setLoading(false);
      }).catch(err=>{
        if(cancelled||current!==generation)return;
        setError(err);setLoading(false);
      });
    };
    refresh();
    window.addEventListener(WEBSITE_DATA_CHANGED,refresh);
    return ()=>{cancelled=true;window.removeEventListener(WEBSITE_DATA_CHANGED,refresh);};
  }, []);

  return { data, loading, error, fromApi };
}
