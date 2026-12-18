import { chromium } from 'playwright-core';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
fs.mkdirSync('dist',{recursive:true});
const js=fs.readFileSync('.temp/view.js','utf8');
fs.writeFileSync('dist/Silver.html',`<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>Silver · Three.js</title><style>body{margin:0;overflow:hidden}nav{position:fixed;bottom:3%;left:50%;transform:translateX(-50%);display:flex;gap:4px}button{border:none;background:#fff8e9;color:#20383a;padding:10px 14px;border-radius:20px;cursor:pointer}</style><nav><button>Portrait</button><button>Front</button><button>Game</button><button>Back</button></nav><script type=module>${js}</script>`);
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
const page=await browser.newPage({viewport:{width:1100,height:1100}});
page.on('pageerror',e=>console.error(e));page.on('console',e=>console.log(e.text().slice(0,180)));
await page.goto(pathToFileURL('dist/Silver.html').href);
await page.waitForFunction(()=>window.pose!==undefined,null,{timeout:6000});
for(const [name,a,b] of [['portrait',27,12],['front',0,5],['game',-32,39],['back',145,16]]){
 const png=await page.evaluate(([a,b])=>{window.pose(a,b);return document.querySelector('canvas').toDataURL()},[a,b]);
 fs.writeFileSync('design/renders/three-'+name+'.png',Buffer.from(png.split(',')[1],'base64'));
}
}finally{await browser.close()}
