// node stills.mjs <publicDir> <outDir> f1,f2,...   — preview individual reel frames
import {bundle} from '@remotion/bundler';import {renderStill,selectComposition,openBrowser} from '@remotion/renderer';import path from 'path';
const [,,pub,out,fr]=process.argv;const exe=process.env.CHROME||'/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl=await bundle({entryPoint:path.resolve('src/index.ts'),publicDir:pub,symlinkPublicDir:true});
const b=await openBrowser('chrome',{browserExecutable:exe});const composition=await selectComposition({serveUrl,id:'GravityReel',puppeteerInstance:b,browserExecutable:exe});
for(const f of fr.split(',').map(Number))await renderStill({serveUrl,composition,frame:f,output:`${out}/r_${String(f).padStart(4,'0')}.jpeg`,imageFormat:'jpeg',jpegQuality:90,puppeteerInstance:b,browserExecutable:exe});
await b.close({silent:true});process.exit(0);
