// Only the hosted build provides this manifest. Standalone and school
// editions already contain the complete data and never need this loader.
(() => {
  "use strict";
  if(typeof document==="undefined" || document.documentElement.dataset.mode!=="hosted")return;
  const manifest=document.getElementById("unipath-directory");
  if(!manifest)return;
  const {src,integrity,regions}=manifest.dataset;
  if(!/^world-[0-9a-f]{20}\.js$/.test(src)||!/^sha256-[A-Za-z0-9+/]{43}=$/.test(integrity))return;
  const counts=Object.fromEntries(regions.split(",").map(s=>s.split(":")).map(([cc,n])=>[cc,Number(n)]));
  if(!Object.keys(counts).length || Object.entries(counts).some(([cc,n])=>!/^[A-Z]{2}$/.test(cc)||!Number.isSafeInteger(n)||n<1))return;
  let pending=null;
  function load(){
    if(window.UniPathWorldData)return Promise.resolve(window.UniPathWorldData);
    if(pending)return pending;
    const script=document.createElement("script");
    script.async=true;
    script.src=src;
    script.integrity=integrity;
    script.referrerPolicy="no-referrer";
    pending=new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>finish(false),24000);
      function finish(ok){
        clearTimeout(timeout);
        script.onload=script.onerror=null;
        script.remove();
        const data=window.UniPathWorldData;
        if(ok && data?.rows && Object.entries(counts).every(([cc,n])=>data.rows[cc]?.length===n))resolve(data);
        else {
          pending=null;
          reject(new Error("directory-unavailable"));
        }
      }
      script.onload=()=>finish(true);
      script.onerror=()=>finish(false);
    });
    document.head.appendChild(script);
    return pending;
  }
  // A saved international school or region must exist before normalization.
  // Only read an aggregate condition. Nothing from storage enters a URL.
  const needsRecords=raw=>typeof raw==="string" && /"(?:w-|area:|state:)|\\u00(?:77|57)/i.test(raw);
  function storedRecords(){
    try{return needsRecords(localStorage.getItem("unipath-workspace-v2")??localStorage.getItem("unipath-workspace-v1"));}
    catch{return false;}
  }
  window.UniPathDirectoryLoad=Object.freeze({load,counts,storedRecords,needsRecords});
  if(location.hash==="#schools"||storedRecords())void load().catch(()=>{});
})();
