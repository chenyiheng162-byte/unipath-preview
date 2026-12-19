// Client-side file reading only. Neither original office files nor PDFs are submitted.
(() => {
  "use strict";
  const MAX={files:6,preview:60000,bytes:8*1024*1024,total:30*1024*1024,pages:12,images:6,text:24000,perPage:12000};
  const types=["pdf","docx","xlsx","txt","csv","tsv","md","jpg","jpeg","png","webp"];
  const images=["jpg","jpeg","png","webp"];
  const bad=code=>{throw new Error(code);};
  function active(signal){ if(signal.aborted)bad("abort"); }
  const decode=bytes=>{
    const bom=bytes[0]===255&&bytes[1]===254?"utf-16le":bytes[0]===254&&bytes[1]===255?"utf-16be":"utf-8";
    try{return new TextDecoder(bom,{fatal:true}).decode(bytes);}
    catch{return new TextDecoder("gb18030",{fatal:true}).decode(bytes);}
  };
  const tidy=s=>s.replace(/\r\n?/g,"\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"").replace(/[\t ]{2,}/g," ").replace(/\n{3,}/g,"\n\n").trim();

  // Only known document parts are read. Never expand a ZIP onto a filesystem.
  function officeParts(buf){
    const view=new DataView(buf),u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
    let eoc=buf.byteLength-22;
    for(;eoc>=Math.max(0,buf.byteLength-65557)&&u32(eoc)!==0x06054b50;eoc--){}
    if(eoc<0 || u32(eoc)!==0x06054b50 || u16(eoc+10)>2000 || u16(eoc+4)!==0)bad("office");
    let pos=u32(eoc+16),remaining=12*1024*1024;
    const parts=new Map();
    for(let i=0;i<u16(eoc+10);i++){
      if(u32(pos)!==0x02014b50)bad("office");
      const len=u16(pos+28),path=new TextDecoder().decode(new Uint8Array(buf,pos+46,len));
      if(/^(?:word\/document|xl\/(?:sharedStrings|worksheets\/sheet\d+))\.xml$/.test(path)){
        if(parts.has(path) || u16(pos+8)&1)bad("office");
        parts.set(path,{method:u16(pos+10),packed:u32(pos+20),size:u32(pos+24),start:u32(pos+42)});
      }
      pos+=46+len+u16(pos+30)+u16(pos+32);
    }
    async function xml(name) {
      const item=parts.get(name);
      if(!item || item.size>6*1024*1024 || item.size>remaining)bad("office");
      if(u32(item.start)!==0x04034b50)bad("office");
      const at=item.start+30+u16(item.start+26)+u16(item.start+28);
      let bytes=new Uint8Array(buf,at,item.packed);
      if(item.method===8){
        const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        const reader=stream.getReader();
        const result=new Uint8Array(item.size);
        let used=0;
        for(;;){
          const {value,done}=await reader.read();
          if(done)break;
          if(used+value.length>result.length){await reader.cancel();bad("office");}
          result.set(value,used);used+=value.length;
        }
        if(used!==item.size)bad("office");
        bytes=result;
      } else if(item.method!==0||bytes.length!==item.size)bad("office");
      remaining-=bytes.length;
      const source=decode(bytes);
      if(/<!DOCTYPE|<!ENTITY/i.test(source))bad("office");
      const doc=new DOMParser().parseFromString(source,"application/xml");
      if(doc.getElementsByTagName("parsererror").length)bad("office");
      return doc;
    }
    return {parts,xml};
  }
  const children=(node,key)=>Array.from(node.getElementsByTagNameNS("*",key));
  async function office(bytes,format){
    const {parts,xml}=officeParts(bytes);
    if(format==="docx"){
      const doc=await xml("word/document.xml");
      let rows=[];
      for(const node of children(doc,"p")){
        const txt=children(node,"t").map(e=>e.textContent).join("");
        if(txt)rows.push(txt);
      }
      return rows.join("\n");
    }
    const sheets=[...parts.keys()].filter(k=>k.startsWith("xl/worksheets/")).sort();
    if(!sheets.length||sheets.length>12)bad("office");
    const strings=parts.has("xl/sharedStrings.xml")?children(await xml("xl/sharedStrings.xml"),"si").map(x=>x.textContent):[];
    let out=[],chars=0;
    for(const sheet of sheets) {
      const doc=await xml(sheet);
      for(const row of children(doc,"row")){
        let cols=children(row,"c").map(c=>{
          const v=children(c,"v")[0]?.textContent||"";
          return c.getAttribute("t")==="s"?strings[Number(v)]||"":c.getAttribute("t")==="inlineStr"?children(c,"t").map(x=>x.textContent).join(""):v;
        });
        for (const col of cols) {
          chars+=col.length+3;
          if(chars>MAX.preview)bad("text");
        }
        if(cols.some(Boolean))out.push(cols.join(" | "));
      }
    }
    return out.join("\n");
  }
  function bitmap(canvas) {
    for(let i=0;i<5;i++){
      const chunks=canvas.toDataURL("image/jpeg",.86-i*.09).split(",");
      if(chunks.length===2 && chunks[1].length<=295000)return chunks[1];
      const small=document.createElement("canvas");
      small.width=Math.round(canvas.width*.84);small.height=Math.round(canvas.height*.84);
      small.getContext("2d").drawImage(canvas,0,0,small.width,small.height);canvas=small;
    }
    bad("complex");
  }
  async function picture(file){
    const im=await createImageBitmap(file,{imageOrientation:"from-image"});
    try{
      const ratio=Math.min(1,1660/Math.max(im.width,im.height));
      if(im.width*im.height>40000000||im.width<24||im.height<24)bad("complex");
      const canvas=document.createElement("canvas");canvas.width=Math.round(im.width*ratio);canvas.height=Math.round(im.height*ratio);
      const ctx=canvas.getContext("2d",{alpha:false});ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(im,0,0,canvas.width,canvas.height);return bitmap(canvas);
    } finally { im.close(); }
  }
  function pdfLines(items){
    const lines=[];
    let row=null;
    for(const item of items){
      if(!item.str?.trim())continue;
      const [x,y]=item.transform.slice(-2);
      if(!row||Math.abs(row.y-y)>3){row={y,spans:[]};lines.push(row);}
      row.spans.push({x,text:item.str});
    }
    return tidy(lines.map(row=>row.spans.sort((a,b)=>a.x-b.x).map(v=>v.text).join(" ")).join("\n"));
  }
  async function pdf(buf,signal,asImages){
    if(!new TextDecoder().decode(new Uint8Array(buf,0,Math.min(buf.byteLength,1024))).includes("%PDF-"))bad("format");
    if(location.protocol==="file:" || document.documentElement.dataset.mode==="school")bad("file-mode");
    const reader=await import("./assets/reader/pdf.min.mjs");
    reader.GlobalWorkerOptions.workerSrc=new URL("./assets/reader/pdf.worker.min.mjs",location.href).href;
    const loading=reader.getDocument({data:new Uint8Array(buf),isEvalSupported:false,disableAutoFetch:true,
      disableRange:true,disableStream:true,useWorkerFetch:false,useWasm:false,enableXfa:false,maxImageSize:24000000});
    const stop=()=>void loading.destroy().catch(()=>{});
    signal.addEventListener("abort",stop,{once:true});
    const result=[];
    try {
      const doc=await loading.promise;
      if(doc.numPages>MAX.pages)bad("pages");
      for(let n=1;n<=doc.numPages;n++){
        active(signal);
        const page=await doc.getPage(n);
        try {
          const text=asImages?"":pdfLines((await page.getTextContent()).items);
          if(text.length>MAX.preview)bad("text");
          if(text.replace(/\s/g,"").length>=12)result.push({page:n,text});
          else{
            if(result.filter(r=>r.image).length>=MAX.images)bad("images");
            const size=page.getViewport({scale:1});
            const viewport=page.getViewport({scale:Math.min(3,1660/Math.max(size.width,size.height))});
            const canvas=document.createElement("canvas");
            canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
            await page.render({canvasContext:canvas.getContext("2d"),viewport,background:"#fff"}).promise;
            result.push({page:n,image:bitmap(canvas)});
          }
        } finally {page.cleanup();}
      }
      return result;
    } catch(e){if(e.name==="PasswordException")bad("password");throw e;}
    finally { signal.removeEventListener("abort",stop);await loading.destroy().catch(()=>{}); }
  }
  async function read(file,signal,asImages=false) {
    const format=file.name.split(".").pop().toLowerCase();
    if(!types.includes(format))bad("format");
    if(file.size>MAX.bytes)bad("size");
    if(!file.size)bad("empty");
    active(signal);
    const buf=await file.arrayBuffer();
    active(signal);
    if(format==="pdf")return pdf(buf,signal,asImages);
    if(images.includes(format)){
      const b=new Uint8Array(buf);
      if(!(b[0]===255&&b[1]===216&&b[2]===255 || b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71 ||
        b[0]===82&&b[1]===73&&b[2]===70&&b[3]===70&&b[8]===87&&b[9]===69&&b[10]===66&&b[11]===80))bad("format");
      return [{image:await picture(file)}];
    }
    const officeFile=["docx","xlsx"].includes(format);
    if(!officeFile && buf.byteLength>MAX.preview*4)bad("text");
    if(!officeFile && new Uint8Array(buf).slice(0,2).every((v,i)=>v===[80,75][i]))bad("format");
    let out=officeFile?await office(buf,format):decode(new Uint8Array(buf));
    if(!officeFile && /\u0000/.test(out))bad("format");
    out=tidy(out);
    if(!out)bad("empty");
    if(out.length>MAX.preview)bad("text");
    return [{text:out}];
  }
  const redact=s=>s.replace(/[A-Z0-9._%+-]{1,64}@[A-Z0-9.-]{1,255}\.[A-Z]{2,63}/gi,"[email]")
    .replace(/((?:student(?:\s+(?:id|number|no\.?))|candidate (?:number|id)|passport|phone|date of birth|birth date|学号|學號|护照|護照|身份证|身份證|电话|電話|手机|手機|出生日期)\s*[:：#]?\s*)[^\n|]{3,65}/ig,"$1[redacted]")
    .replace(/\b(?:\d[ _-]?){9,18}\b/g,"[number]");
  window.UniPathRecordFiles=Object.freeze({read,MAX,types,redact});
})();
