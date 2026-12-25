// One continuous take: skim the surface, break through it (t~1.25), fall into a trench behind a submersible.
const float TW=1.25;
float dep(){return T<TW?0.:2.2*(T-TW)+1.9*pow(T-TW,1.75);}               // scene-units below the surface
float wave(vec2 p,int o){float a=.16,h=0.,f=.9;mat2 m=mat2(.8,.6,-.6,.8);float tt=T*1.5;for(int i=0;i<o;i++){vec2 q=p*f+tt*(.6+.25*float(i))*vec2(1.,.35);float n=vn(q)*2.-1.;h+=a*(1.-abs(n)*1.5);a*=.46;f*=2.07;p=m*p;}return h;}
vec3 skyo(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(.30,.42,.52),vec3(.02,.06,.15),pow(y,.45));vec3 s=normalize(vec3(.25,.22,-1.));float k=max(dot(d,s),0.);c+=vec3(1.,.68,.38)*(pow(k,7.)*.30+pow(k,220.)*7.);
 float cl=fbm(d.xz/(y+.08)*.7+2.,5);c=mix(c,mix(vec3(.05,.07,.11),vec3(.75,.55,.42),pow(k,3.)),smoothstep(.38,.75,cl)*.8*smoothstep(0.,.08,y));return c;}
float ridge(vec3 p){float n=vn(p);return 1.-abs(n*2.-1.);}
float wall(vec3 p){ // canyon walls close in with depth
 float dp=-p.y;float w=mix(4.6,3.05,smoothstep(3.,16.,dp));float c=sin(p.y*.21)*.22;
 float x=abs(p.x-c);float n=fbm(p*vec3(.55,.32,.55),3)*2.0;float r=ridge(p*vec3(1.5,.75,1.5))*.42+ridge(M3*p*3.7+4.)*.20+ridge(M3*p*8.3+9.)*.085;
 float led=.16*smoothstep(.35,.5,abs(fract(p.y*.45+n*.6)-.5));
 return (w-x-n-r+led+.75);}
vec3 subP(){float t=T;return vec3(.22*sin(t*.8),-dep()-2.25-.25*sin(t*.5),-2.1+.15*sin(t*1.1));}
// deep-submergence vehicle: white pressure fairing, orange stripe, viewport, skids, thrusters, lamp bar (faces +x)
float sub(vec3 p,out float m){m=0.;p.xz=rot(.42+.12*sin(T*.5))*p.xz;p.xy=rot(.10)*p.xy;p*=1.15;vec3 q=p/vec3(.62,.30,.27);float k=pow(pow(abs(q.x),2.8)+pow(abs(q.y),2.4)+pow(abs(q.z),2.4),1./2.5);float d=(k-1.)*.25;
 float vp=length(p-vec3(.47,-.10,0))-.185;if(vp<d){d=vp;m=1.;}
 float az=abs(p.z);float sk=min(sdCap(vec3(p.xy,az),vec3(-.42,-.42,.20),vec3(.50,-.42,.20),.026),min(sdCap(vec3(p.xy,az),vec3(-.28,-.42,.20),vec3(-.24,-.15,.15),.018),sdCap(vec3(p.xy,az),vec3(.30,-.42,.20),vec3(.26,-.15,.15),.018)));if(sk<d){d=sk;m=2.;}
 float th=sdCyl((vec3(p.xy,az)-vec3(-.50,.05,.30)).yxz,.085,.09);th=max(th,.058-length(vec2(p.y-.05,az-.30)));if(th<d){d=th;m=2.;}
 float fn=sdBox(p-vec3(-.46,.34,0),vec3(.12,.14,.014))-.01;if(fn<d){d=fn;m=0.;}
 float bar=sdBox(p-vec3(.40,.25,0),vec3(.02,.02,.26));if(bar<d){d=bar;m=2.;}
 float lp=length(vec3(p.x,p.y,abs(az-.13))-vec3(.44,.25,.10))-.042;if(lp<d){d=lp;m=3.;}return d/1.15;}
void main(){float t=T,D=dep();
 float cy=mix(1.7,-.05,pow(sat(t/TW),1.5));if(t>=TW)cy=-D;
 vec3 ro=vec3(.15*sin(t*.6),cy,2.6);float pit=mix(-.10,-.62,ease(.35,2.6,t));vec3 ta=ro+vec3(0,pit*1.15,-1.+.10*pit);
 ro+=shakeN(t,9.)*.10*exp(-abs(t-TW)*2.)+shakeN(t,2.)*.10;vec3 rd=ray(gl_FragCoord.xy,ro,ta,.05*sin(t*.7),1.45);vec3 c;
 bool under=t>=TW;
 if(!under){ // ----- surface -----
  float s=0.;bool h=false;float px=1./R.y;if(rd.y<.12){s=max((ro.y-.32)/max(-rd.y,.02),0.);s=min(s,60.);for(int i=0;i<44;i++){vec3 p=ro+rd*s;float d=p.y-wave(p.xz,4);if(d<.002*s){h=true;break;}s+=max(d*.62,.004*s);if(s>70.)break;}}
  c=skyo(rd);if(h){vec3 p=ro+rd*s;float e=.002+s*.0012;float h0=wave(p.xz,7);vec3 n=normalize(vec3(h0-wave(p.xz+vec2(e,0),7),e,h0-wave(p.xz+vec2(0,e),7)));
   float F=.02+.98*pow(1.-max(dot(-rd,n),0.),5.);vec3 r=reflect(rd,n);r.y=abs(r.y);vec3 w=vec3(.006,.045,.065)+vec3(.03,.20,.20)*smoothstep(.02,.30,p.y)*.55;
   c=mix(w,skyo(r),F);c+=vec3(.6,.7,.75)*smoothstep(.24,.36,p.y)*fbm(p.xz*9.,4)*.45;c=mix(c,skyo(normalize(vec3(rd.x,.02,rd.z))),1.-exp(-s*.030));}
 }else{ // ----- below -----
  float amb=exp(-D*.115);vec3 wc=mix(vec3(.0015,.006,.016),vec3(.010,.17,.24),amb);
  vec3 L=subP();float s=.05;bool h=false;float m,mm=0.;bool issub=false;
  for(int i=0;i<62;i++){vec3 p=ro+rd*s;float a=wall(p)*.52,b=sub(p-L,m);if(b<a){a=b;if(b<.004){h=true;issub=true;mm=m;break;}}else if(a<.006*s){h=true;break;}s+=a;if(s>26.)break;}
  vec3 bg=wc*(1.+max(rd.y,-.4)*1.2);c=bg;vec3 dir=normalize(vec3(.45+.15*sin(t*.5),-.75,.18));
  if(h){vec3 p=ro+rd*s;vec3 n;vec2 e=vec2(.012,0);
   if(issub){float k;e.x=.004;vec3 q=p-L;n=normalize(vec3(sub(q+e.xyy,k)-sub(q-e.xyy,k),sub(q+e.yxy,k)-sub(q-e.yxy,k),sub(q+e.yyx,k)-sub(q-e.yyx,k)));
    vec3 lq=q;lq.xz=rot(.42+.12*sin(T*.5))*lq.xz;lq.xy=rot(.10)*lq.xy;lq*=1.15;vec3 al=mm<.5?(abs(lq.y-.02)<.045||lq.y>.32?vec3(.80,.22,.03):vec3(.62,.65,.67)):mm<1.5?vec3(.02,.05,.07):vec3(.12);if(mm<.5)al*=.9+.1*smoothstep(.0,.02,abs(abs(lq.x)-.22));vec3 key=normalize(vec3(-.4,.8,.5));
    c=al*(max(dot(n,key),0.)*(.75+amb*1.6)*vec3(.55,.85,1.)+.05)+pow(max(dot(reflect(rd,n),key),0.),40.)*vec3(.6,.8,1.)*(mm==1.?1.6:.5)+al*vec3(.2,.5,.9)*pow(1.+dot(rd,n),3.)*1.2;if(mm==3.)c=vec3(5.,6.,7.);}
   else{n=normalize(vec3(wall(p+e.xyy)-wall(p-e.xyy),wall(p+e.yxy)-wall(p-e.yxy),wall(p+e.yyx)-wall(p-e.yyx)));
    vec3 al=mix(vec3(.035,.036,.036),vec3(.17,.145,.12),fbm(p*5.,4)*fbm(p*17.,3)*2.4);{vec3 bp=p*24.;float b0=vn(bp);n=normalize(n+.42*vec3(vn(bp+vec3(.4,0,0))-b0,vn(bp+vec3(0,.4,0))-b0,vn(bp+vec3(0,0,.4))-b0)*2.);};vec3 l=L+vec3(0,-.2,0)-p;float ld=length(l);l/=ld;
    float cone=smoothstep(.25,.75,dot(-l,dir));float att=exp(-ld*.16)/(1.+ld*ld*.09);
    float ao=sat(.35+.65*wall(p+n*.35)/.35);
    c=al*ao*(vec3(.85,.95,1.)*max(dot(n,l),0.)*att*(cone*9.+2.2)+wc*(3.5+4.*max(n.y,0.)));
    float cau=pow(1.-abs(vn(vec3(p.xz*2.2,t*1.2))*2.-1.),5.);c+=al*cau*amb*amb*vec3(.4,.9,1.)*1.6*max(n.y+.4,0.);}
   c=mix(bg,c,exp(-s*mix(.13,.085,1.-amb)));}
  // light shafts + lamp cones + pressure fronts closing on the hull
  float sh=0.,lc=0.,pr=0.;float jt=hash(vec3(gl_FragCoord.xy,float(SUB)));for(int i=0;i<18;i++){float u=(float(i)+jt)*.62;if(u>s)break;vec3 p=ro+rd*u;
   if(amb>.03)sh+=smoothstep(.52,.85,vn(vec3((p.xz+p.y*.22)*1.15,t*.35)))*exp(p.y*.16);
   vec3 q=p-L;float ql=length(q);lc+=smoothstep(.55,.95,dot(q/ql,dir))*exp(-ql*.32)/(.5+ql*.35);}
  c+=sh*vec3(.03,.16,.19)*.9*sqrt(amb)+lc*vec3(.22,.38,.48)*.10*(1.-amb*.6);
  float bq=dot(L-ro,rd);float bd=length(ro+rd*bq-L);for(int i=0;i<3;i++){float ph=fract(t*.55+float(i)/3.);float rr=mix(1.7,.52,ph*ph*(3.-2.*ph));float on=smoothstep(0.,.3,ph)*smoothstep(1.,.86,ph)*lin(2.2,3.0,t);
   if(bq<s+1.5)c+=vec3(.25,.68,1.)*exp(-pow((bd-rr)*80.,2.))*on*.62;}
  // marine snow: soft drifting flakes; most of the descent speed is cancelled so they do not read as rain
  for(int k=0;k<3;k++){float z=1.2+float(k)*1.6;if(z>s)break;vec3 p=ro+rd*z;vec2 g=vec2(p.x+.05*sin(t*.9+p.y*1.7),p.y+D*.92-p.z*.7)*(3.6-float(k)*.6);g.y+=7.3*hash1(floor(g.x)+float(k)*5.);vec2 id=floor(g);vec2 h2=hash2(id+float(k)*31.);vec2 pq=hash2(id.yx*1.7+float(k)*13.+4.);vec2 f=g-id-vec2(.1+.8*pq.x,.38+.24*pq.y);float ln=min((2.2+3.3*pow(max(t-TW,0.),.75))/1500.*(3.6-float(k)*.6),.05);f.y=max(abs(f.y)-ln,0.);float b=(.10+.24*h2.y)*exp(-dot(f,f)*(1500.+3800.*pq.x-float(k)*300.));c+=b*vec3(.45,.65,.75)*(.25+amb*.6+exp(-length(p-L)*.55)*2.2)*step(.35,h2.x)*.8;}
 }
 // breakthrough: rush of aerated water
 float x=(t-TW);float bb=exp(-abs(x)*(x<0.?22.:3.6));vec2 uv=(gl_FragCoord.xy/R.y-vec2(.28,.5));
 float bub=fbm(vec3(uv*vec2(7.,4.5)+vec2(0.,-t*7.),t*2.5),5);float cells=0.;for(int k=0;k<3;k++){vec2 g=uv*(11.+9.*float(k))+vec2(0.,-t*(9.+4.*float(k)));vec2 id=floor(g),h2=hash2(id+float(k)*9.);float r=length(g-id-.3-.4*h2)-.02-.10*h2.y*h2.y;cells+=smoothstep(.02,-.05,r)*.35;}
 // torn sheets of foam racing upward over dark water, not a flat white-out
 float sheet=smoothstep(.40,.66,bub+.10*bb),fine=fbm(vec3(uv*vec2(26.,9.)+vec2(0.,-t*17.),t*4.),4);
 vec3 fo=mix(vec3(.010,.13,.17),vec3(.62,.86,.92),sheet*(.30+1.05*smoothstep(.30,.72,fine)))+cells*.30*vec3(.8,1.,1.);
 c=mix(c,fo,sat(bb*1.35)*mix(.55*bb+.1,1.,sheet));
 fragColor=vec4(c,1);}
