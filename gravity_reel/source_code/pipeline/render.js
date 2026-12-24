// Headless WebGL2 shot renderer. Each frame = N jittered sub-frames spread over a 180-degree shutter (AA + motion blur).
// usage: node render.js <shot> [still=0,30] [scale=1] [n=4] [a=0 b=149]
let chromium;try{({chromium}=require('playwright'))}catch{({chromium}=require('playwright-core'))}const http=require('http'),fs=require('fs'),path=require('path'),{spawn,spawnSync}=require('child_process');
const W=process.env.REEL_WORK||'/opt/w',SH=path.join(__dirname,'../shaders');const shots=require('./shots.js');
const [,,shot,...rest]=process.argv;const o=Object.fromEntries(rest.map(x=>x.split('=')));const cfg={scale:1,n:4,g:[1,.5,.35,1.05],thr:.8,shutter:.5,...shots[shot]};
if(o.scale)cfg.scale=+o.scale;if(o.n)cfg.n=+o.n;
const src=f=>fs.readFileSync(`${SH}/${f}.glsl`,'utf8').replace(/\/\/@include (\w+)/g,(_,n)=>src(n));
const still=o.still&&o.still.split(',').map(Number);const a=+(o.a||0),b=+(o.b||cfg.frames-1);
const out=still?null:`${W}/plates/${o.out||shot}.mp4`;fs.mkdirSync(`${W}/plates`,{recursive:true});fs.mkdirSync(`${W}/still`,{recursive:true});
(async()=>{
 let ff,resolve;
 if(!still)ff=spawn('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-r','30','-i','-','-vf','vflip,scale=out_color_matrix=bt709:out_range=tv','-c:v','libx264','-preset','fast','-crf','13','-g','10','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',out],{stdio:['pipe','inherit','inherit']});
 let seen=0,t1=0;const srv=http.createServer((q,r)=>{
  if(q.method=='POST'){const c=[];q.on('data',d=>c.push(d));q.on('end',async()=>{const B=Buffer.concat(c);
    if(still)spawnSync('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-i','-','-vf','vflip','-frames:v','1',`${W}/still/${shot}_${q.url.slice(1).padStart(4,'0')}.png`],{input:B});
    else if(!ff.stdin.write(B))await new Promise(z=>ff.stdin.once('drain',z));if(!seen){seen=1;t1=Date.now()}r.end('ok')});return}
  if(q.url=='/'){r.setHeader('content-type','text/html');return r.end('<body>')}
  const f=path.join(W,decodeURIComponent(q.url));if(!fs.existsSync(f)){r.statusCode=404;return r.end()}fs.createReadStream(f).pipe(r)});
 await new Promise(z=>srv.listen(0,z));const port=srv.address().port;
 const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await br.newPage();p.on('console',m=>/GPU stall/.test(m.text())||console.log(m.text()));p.on('pageerror',e=>{console.log('PAGEERR',e.message);process.exit(1)});
 await p.goto(`http://localhost:${port}/`);let t0=Date.now();
 await p.evaluate(async({cfg,main,post,frames,seq})=>{
  const c=document.createElement('canvas');c.width=1080;c.height=1920;const g=c.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true});g.getExtension('EXT_color_buffer_float');g.getExtension('OES_texture_float_linear');
  const VS=`#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.,0,1);}`;
  const prog=fs=>{const q=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,fs]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)){const L=g.getShaderInfoLog(x);const n=+(L.match(/0:(\d+)/)||[])[1];throw Error(L.slice(0,500)+'\n'+s.split('\n').slice(n-2,n+1).join('\n'))}g.attachShader(q,x)}g.linkProgram(q);if(!g.getProgramParameter(q,g.LINK_STATUS))throw Error(g.getProgramInfoLog(q));const u={};return{q,u:n=>n in u?u[n]:u[n]=g.getUniformLocation(q,n)}};
  const M=prog(main),P=prog(post);
  const rt=(w,h)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA16F,w,h);for(const k of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR);for(const k of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);const f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{t,f,w,h}};
  const w=Math.round(1080*cfg.scale),h=Math.round(1920*cfg.scale);const A=rt(w,h),B=[[270,480],[135,240],[68,120]].map(s=>[rt(...s),rt(...s)]);
  const img=async(url,t)=>{const r=await fetch(url);if(!r.ok)throw Error('missing '+url);const im=await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});t=t||g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);return t};
  const tex={};let unit=0;for(const[n,url]of Object.entries(cfg.tex||{})){g.activeTexture(g.TEXTURE0+8+unit);const t=await img(url);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_NEAREST);tex[n]=8+unit++}
  const sq=8+unit;let sqT=null;
  const bind=(q,n,t,u)=>{g.activeTexture(g.TEXTURE0+u);g.bindTexture(g.TEXTURE_2D,t);g.uniform1i(q.u(n),u)};
  const buf=new Uint8Array(1080*1920*4);
  for(const f of frames){
   if(cfg.seq){g.activeTexture(g.TEXTURE0+sq);const i=Math.max(0,Math.min(cfg.seqN-1,f-(cfg.seqStart||0)));sqT=await img(cfg.seq.replace('%',String(i).padStart(4,'0')),sqT);for(const k of[g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR);for(const k of[g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)}
   g.useProgram(M.q);for(const n in tex)g.uniform1i(M.u(n),tex[n]);if(cfg.seq)g.uniform1i(M.u('tSeq'),sq);
   g.bindFramebuffer(g.FRAMEBUFFER,A.f);g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.BLEND);g.blendColor(1/cfg.n,1/cfg.n,1/cfg.n,1/cfg.n);g.blendFunc(g.CONSTANT_COLOR,g.ONE);
   g.uniform2f(M.u('R'),w,h);g.uniform1f(M.u('DT'),1/30);
   for(let i=0;i<cfg.n;i++){g.uniform1f(M.u('T'),(f+cfg.shutter*(i+.5)/cfg.n)/30);g.uniform1i(M.u('SUB'),i+f*cfg.n);g.uniform2f(M.u('J'),((i*.7548+.25)%1)-.5,((i*.5698+.25)%1)-.5);g.drawArrays(g.TRIANGLES,0,3);g.finish()}
   g.disable(g.BLEND);g.useProgram(P.q);
   const pass=(dst,src,mode,dx,dy)=>{g.bindFramebuffer(g.FRAMEBUFFER,dst.f);g.viewport(0,0,dst.w,dst.h);g.uniform2f(P.u('R'),dst.w,dst.h);g.uniform1i(P.u('MODE'),mode);g.uniform2f(P.u('D'),dx,dy);bind(P,'tA',src.t,0);g.drawArrays(g.TRIANGLES,0,3)};
   let s=A;B.forEach(([x,y],i)=>{pass(x,s,0,i?.5:1,i?0:cfg.thr);s=x});B.forEach(([x,y])=>{pass(y,x,1,1/x.w,0);pass(x,y,1,0,1/x.h)});
   g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,1080,1920);g.uniform2f(P.u('R'),1080,1920);g.uniform1i(P.u('MODE'),2);g.uniform1f(P.u('F'),f);g.uniform4f(P.u('G'),...cfg.g);
   bind(P,'tA',A.t,0);bind(P,'tB',B[0][0].t,1);bind(P,'tC',B[1][0].t,2);bind(P,'tD',B[2][0].t,3);g.drawArrays(g.TRIANGLES,0,3);
   for(let k=0;k<4;k++){g.activeTexture(g.TEXTURE0+k);g.bindTexture(g.TEXTURE_2D,null)}
   g.readPixels(0,0,1080,1920,g.RGBA,g.UNSIGNED_BYTE,buf);await fetch('/'+f,{method:'POST',body:buf});if(f%30==0)console.log('f',f)}
 },{cfg,main:src('common')+'\n'+src(cfg.shader||shot),post:src('post'),frames:still||Array.from({length:b-a+1},(_,i)=>a+i)});
 const n=still?still.length:b-a+1;console.log(shot,'s/frame',((Date.now()-t1)/1000/Math.max(1,n-1)).toFixed(2));
 await br.close();srv.close();if(ff){ff.stdin.end();await new Promise(z=>ff.on('close',z))}})();
