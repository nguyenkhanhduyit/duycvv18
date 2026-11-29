import {useState} from 'react';
import {languageFlagRegion} from '../../../lib/languageFlags.js';
export default function FlagIcon({locale,className=''}){
 const region=languageFlagRegion(locale);const [failed,setFailed]=useState(null);const cls=`flag-icon ${className}`.trim();
 if(region&&failed!==region)return <img className={cls} src={`/img/flags/${region.toLowerCase()}.png`} alt="" width="60" height="45" decoding="async" onError={()=>setFailed(region)}/>;
 return <svg className={cls} viewBox="0 0 60 40" aria-hidden="true" focusable="false"><rect width="60" height="40" rx="4" fill="#eef0f3"/><circle cx="30" cy="20" r="14" fill="none" stroke="#526479" strokeWidth="2"/><ellipse cx="30" cy="20" rx="6" ry="14" fill="none" stroke="#526479" strokeWidth="1.5"/><path d="M16 20h28M19 13h22M19 27h22" stroke="#526479" strokeWidth="1.5"/></svg>;
}
