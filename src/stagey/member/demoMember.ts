import { useSyncExternalStore } from 'react';
import { DEMO_OWNER_ID, DEMO_OTHER_ID } from '../exchange/exchangeRules';
const key='stagey.demo.member.v1';
function valid(value:unknown):value is string {return value===DEMO_OWNER_ID||value===DEMO_OTHER_ID;}
function load():string {try{const value=localStorage.getItem(key);return valid(value)?value:DEMO_OWNER_ID;}catch{return DEMO_OWNER_ID;}}
let member=load();
const listeners=new Set<()=>void>();
function subscribe(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn);};}
export function setDemoMember(value:string){if(!valid(value)||value===member)return;try{localStorage.setItem(key,value);}catch{/* in-memory demo remains usable */}member=value;listeners.forEach(fn=>fn());}
window.addEventListener('storage',e=>{if(e.key===key||e.key===null){const next=load();if(next!==member){member=next;listeners.forEach(fn=>fn());}}});
export function useDemoMember(){return useSyncExternalStore(subscribe,()=>member);}
