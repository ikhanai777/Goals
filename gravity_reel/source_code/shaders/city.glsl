// Procedural dusk metropolis: grid-traversed towers with windows, setbacks, wet reflective ground, height fog
vec3 PLAZA=vec3(0);   // xy = direction from hero tower to camera, z = clear radius (0 = off)
vec3 SUN=normalize(vec3(-.55,.10,-.83));
float hgt(vec2 c){float h=hash(c+3.1);float core=exp(-dot(c-vec2(0,-9),c-vec2(0,-9))*.011);return .5+h*h*2.2+core*(1.+5.5*pow(hash(c+9.7),1.6));}
bool street(vec2 c){return mod(c.x,5.)==2.||mod(c.y,6.)==3.;}
vec3 sky(vec3 rd){float y=max(rd.y,.0);float s=max(dot(rd,SUN),0.);
 vec3 c=mix(vec3(.55,.25,.12),vec3(.045,.10,.22),smoothstep(0.,.20,y));c=mix(c,vec3(.006,.014,.045),smoothstep(.10,.75,y));
 c*=mix(.35,1.,pow(s*.5+.5,2.));c+=vec3(1.,.42,.14)*(pow(s,9.)*.55+pow(s,90.)*.8);
 float cl=fbm(vec2(rd.x/(y+.09),rd.z/(y+.09))*.9+4.,5);c+=mix(vec3(.02,.03,.06),vec3(.9,.36,.16),pow(s,2.))*smoothstep(.45,.85,cl)*smoothstep(.0,.12,y)*.5;return c;}
// box slab test
bool box(vec3 ro,vec3 ird,vec3 c,vec3 b,out float tn,out vec3 n){vec3 m=(c-ro)*ird,k=abs(ird)*b;vec3 a=m-k,z=m+k;tn=max(max(a.x,a.y),a.z);float tf=min(min(z.x,z.y),z.z);if(tn>tf||tf<0.||tn<0.)return false;n=-sign(ird)*step(a.yzx,a.xyz)*step(a.zxy,a.xyz);return true;}
struct Hit{float t;vec3 n;vec2 id;float h;float w;};
Hit city(vec3 ro,vec3 rd,int steps,vec2 skip){Hit H;H.t=1e9;H.n=vec3(0);H.id=vec2(0);H.h=0.;H.w=0.;vec3 ird=1./(rd+1e-6*vec3(equal(rd,vec3(0))));
 float t0=0.;if(ro.y>9.){if(rd.y>=0.)return H;t0=(9.-ro.y)/rd.y;}vec2 p=ro.xz+rd.xz*t0;vec2 c=floor(p),sg=sign(rd.xz),dl=abs(ird.xz),sd=(sg*(c-p)+sg*.5+.5)*dl+t0;
 for(int i=0;i<steps;i++){if(!street(c)&&c!=skip&&c.y<1.5&&!(PLAZA.z>0.&&(length(c-skip)<PLAZA.z||dot(c-skip,PLAZA.xy)>-.3))){float h=hgt(c);vec2 o=vec2(c.x+.5,c.y+.5);float w=.33+.11*hash(c+1.3);float tn;vec3 n;float tb=1e9;vec3 nb;
   if(box(ro,ird,vec3(o.x,h*.5,o.y),vec3(w,h*.5,w*.95),tn,n)){tb=tn;nb=n;}
   if(h>2.6){float h2=h*(1.12+.2*hash(c+5.));if(box(ro,ird,vec3(o.x,h2*.5,o.y),vec3(w*.62,h2*.5,w*.6),tn,n)&&tn<tb){tb=tn;nb=n;}}
   if(tb<1e8){H.t=tb;H.n=nb;H.id=c;H.h=h;H.w=w;return H;}}
  if(sd.x<sd.y){c.x+=sg.x;if(rd.y<0.&&sd.x*rd.y+ro.y<0.)break;sd.x+=dl.x;}else{c.y+=sg.y;if(rd.y<0.&&sd.y*rd.y+ro.y<0.)break;sd.y+=dl.y;}}
 return H;}
vec3 facade(vec3 p,vec3 rd,Hit H,float px){vec3 n=H.n;float s=hash(H.id+21.);
 vec3 base=mix(vec3(.030,.036,.048),vec3(.075,.07,.068),s);vec3 r=reflect(rd,n);r.y=abs(r.y);
 float F=.05+.95*pow(1.-abs(dot(n,rd)),5.);
 if(n.y>.5)return base*(sky(vec3(0,1,0))*2.+.02);
 vec2 uv=abs(n.x)>.5?p.zy:p.xy;float sty=hash(H.id+8.);vec2 g=vec2(mix(26.,44.,hash(H.id+2.)),mix(24.,34.,hash(H.id+4.)));vec2 q=uv*g,id=floor(q),f=fract(q);
 float aa=px*g.y;float mull=sty>.45?.07:.24;                       // curtain wall vs punched windows
 float wx=smoothstep(mull-aa,mull+aa,f.x)*smoothstep(mull-aa,mull+aa,1.-f.x),wy=smoothstep(.26-aa,.26+aa,f.y)*smoothstep(.10-aa,.10+aa,1.-f.y);
 float wm=mix(wx*wy,(1.-2.*mull)*.64,sat(aa*1.5-.2));
 vec2 bay=vec2(floor(id.x/(2.+floor(sty*5.))),id.y);float hb=hash(vec3(bay,dot(H.id,vec2(7,13)))),hw=hash(vec3(id,dot(H.id,vec2(5,3))));
 float flr=step(.90,hash(vec2(id.y,dot(H.id,vec2(3,19)))));float lit=max(step(.80,hb)*step(.25,hw),flr*step(.15,hw)*.7);lit=mix(lit,.20,sat(aa*1.8-.6));
 vec3 wc=mix(vec3(1.,.62,.30),vec3(.70,.84,1.),step(.78,hash(vec3(bay,s+9.))));
 float dif=max(dot(n,SUN),0.);vec3 c=base*(dif*vec3(2.2,.85,.32)+vec3(.05,.10,.20));
 vec3 gl=sky(normalize(r+(hash3(vec3(id,s))-.5)*.035))*(.16+F*1.3);c=mix(c,gl,wm*.92);
 float room=.35+.65*f.y;c+=wm*lit*wc*(.18+.85*hw*hw)*room*.95;
 float edge=smoothstep(.02,.0,H.h-p.y);c+=base*edge*.6;
 c*=mix(.35,1.,smoothstep(0.,.7,p.y));return c;}
vec3 fogc(vec3 rd){float s=max(dot(rd,SUN),0.);return mix(vec3(.045,.075,.14),vec3(.60,.27,.12),pow(s,3.)*.85);}
vec3 fogApply(vec3 c,vec3 ro,vec3 rd,float t){float b=.42;float a=.030*exp(-ro.y*b)*(1.-exp(-t*rd.y*b))/(rd.y*b+1e-5*step(abs(rd.y),1e-5));a+=t*.007;return mix(fogc(rd),c,exp(-max(a,0.)));}
vec3 ground(vec3 p,vec3 rd,float t){vec2 c=floor(p.xz);vec3 col=vec3(.010,.012,.016);vec2 f=fract(p.xz);
 // traffic streams
 if(mod(c.x,5.)==2.){float l=abs(f.x-.5);float car=smoothstep(.90,1.,hash(vec2(floor(p.z*7.+(f.x>.5?T*4.:-T*4.)),c.x)));col+=(f.x>.5?vec3(1.,.09,.03):vec3(1.,.85,.62))*smoothstep(.03,.0,abs(l-.14))*(car*5.+.25);col+=vec3(1.,.55,.22)*.05;}
 if(mod(c.y,6.)==3.){float l=abs(f.y-.5);float car=smoothstep(.90,1.,hash(vec2(floor(p.x*7.+(f.y>.5?T*4.:-T*4.)),c.y+50.)));col+=(f.y>.5?vec3(1.,.09,.03):vec3(1.,.85,.62))*smoothstep(.03,.0,abs(l-.14))*(car*5.+.25);col+=vec3(1.,.55,.22)*.05;}
 return col;}
