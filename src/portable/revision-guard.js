(function(){
'use strict';
const repository='JadanPoll/Frontier.Engineers_Workshop';
const version='v__APP_VERSION__';
const storageKey='frontier-engineers-workshop.latest-commit';
const shaPattern=/^[a-f0-9]{40}$/i;
function sourcePath(){
 if(location.hostname==='htmlpreview.github.io'){
  try{return new URL(decodeURIComponent(location.search.slice(1))).pathname;}catch{}
 }
 return location.pathname;
}
function pathParts(){return sourcePath().split('/').filter(Boolean);}
function entryName(){
 const name=pathParts().at(-1);
 return ['index.html','engines.html','portable.html'].includes(name)?name:'portable.html';
}
function currentCommit(){
 const parts=pathParts(),index=parts.findIndex((part,i)=>part==='JadanPoll'&&parts[i+1]==='Frontier.Engineers_Workshop');
 const candidate=index>=0?parts[index+2]:null;
 return shaPattern.test(candidate||'')?candidate:null;
}
function rememberedCommit(){
 try{const value=localStorage.getItem(storageKey);return shaPattern.test(value||'')?value:null;}catch{return null;}
}
function pinnedUrl(sha,name=entryName()){return 'https://rawcdn.githack.com/'+repository+'/'+sha+'/'+name;}
function mutableUrl(name=entryName()){return 'https://raw.githack.com/'+repository+'/refs/heads/main/'+name;}
function hosted(){return location.hostname==='htmlpreview.github.io'||location.hostname.endsWith('githack.com');}
function navigate(sha,name){
 window.__FRONTIER_WORKSHOP_RELEASE_REDIRECTING__=true;
 location.replace(pinnedUrl(sha,name));
}
function paint(state,known){
 window.__FRONTIER_WORKSHOP_RELEASE_STATE__=state;
 const render=()=>{
  const currentState=window.__FRONTIER_WORKSHOP_RELEASE_STATE__||state;
  const badge=document.getElementById('appVersion')||document.getElementById('workshopVersion');
  if(!badge)return;
  const sha=currentState.sha||known,suffix=sha?' · '+sha.slice(0,7):'';
  badge.href=sha?pinnedUrl(sha):mutableUrl();
  badge.textContent=currentState.error?version+(sha?' · offline'+suffix:' · update check unavailable'):version+suffix;
  badge.title=currentState.error
   ?'Frontier Engineers Workshop '+version+' · latest commit check unavailable'+(sha?' · using known build '+sha:'')
   :'Frontier Engineers Workshop '+version+' · latest main '+currentState.sha+' · open this immutable build';
  badge.setAttribute('aria-label',badge.title);
  badge.dataset.state=currentState.error?'offline':'current';
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});
 else render();
}
const current=currentCommit(),known=rememberedCommit()||current,entry=entryName();
const controller=new AbortController();
let settled=false,deadline;
function finish(state){
 if(settled)return state;
 settled=true;
 clearTimeout(deadline);
 paint(state,state.sha||known);
 if(hosted()&&state.sha&&current!==state.sha)navigate(state.sha,entry);
 return state;
}
const timeout=new Promise(resolve=>{
 deadline=setTimeout(()=>{
  controller.abort();
  resolve(finish({sha:known,error:Error('GitHub check timed out')}));
 },6000);
});
const network=fetch('https://api.github.com/repos/'+repository+'/commits/main',{
 cache:'no-store',
 signal:controller.signal,
 headers:{Accept:'application/vnd.github+json'}
}).then(response=>{
 if(!response.ok)throw Error('GitHub API '+response.status);
 return response.json();
}).then(({sha})=>{
 if(!shaPattern.test(sha||''))throw Error('GitHub returned an invalid commit SHA');
 try{localStorage.setItem(storageKey,sha);}catch{}
 return finish({sha});
}).catch(error=>finish({sha:known,error}));
const check=Promise.race([network,timeout]);
window.__FRONTIER_WORKSHOP_RELEASE_CHECK__=check;
})();