(function(root){
  'use strict';
  const weights=Object.freeze([30,30,15,15,10]);
  function validReport(r){return !!r&&Array.isArray(r.scores)&&r.scores.length===5&&r.scores.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=100)&&['economic','sustainability','advice'].every(k=>typeof r[k]==='string'&&r[k].trim().length>0&&r[k].length<=3000);}
  function score(r){if(!validReport(r))throw new Error('Invalid report');return Math.round(r.scores.reduce((n,s,i)=>n+s*weights[i]/100,0));}
  function warning(r){return score(r)<40;}
  const api={weights,validReport,score,warning};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SobiV2Core=api;
})(typeof globalThis!=='undefined'?globalThis:this);
