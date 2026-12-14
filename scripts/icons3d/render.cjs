const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{const I=JSON.parse(fs.readFileSync('icons.json'));const b=await chromium.launch();const p=await b.newPage({viewport:{width:512,height:512}});
for(const [k,s] of Object.entries(I)){await p.setContent(`<html><body style="margin:0;background:transparent">${s}</body></html>`);await p.screenshot({path:`raw-${k}.png`,omitBackground:true});}
await b.close();})();
