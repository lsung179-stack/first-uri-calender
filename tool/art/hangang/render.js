// node render.js <svg 폴더> <png 폴더> — SVG 를 960px 투명 PNG 로
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const d=process.argv[2],o=process.argv[3];fs.mkdirSync(o,{recursive:true});
const b=await chromium.launch();const pg=await b.newPage({viewport:{width:960,height:960}});
for(const f of fs.readdirSync(d).filter(x=>x.endsWith('.svg'))){
  await pg.setContent('<html><body style="margin:0;background:transparent">'+fs.readFileSync(path.join(d,f),'utf8')+'</body></html>');
  await pg.screenshot({path:path.join(o,f.replace('.svg','.png')),omitBackground:true,clip:{x:0,y:0,width:960,height:960}});}
await b.close();})();
