//@include city
// River approach to the skyline; suspension bridge in the foreground carries tension colours; load pulses run down the towers.
float load(){return ease(.7,1.7,T);}
float bz=3.4;                    // bridge z
vec3 heat(float x){return mix(mix(vec3(.10,.42,1.),vec3(.25,.85,1.),sat(x*2.)),vec3(1.,.42,.08),sat(x*2.-1.));}
void main(){float t=T,L=load();
 vec3 ro=vec3(-1.3+.36*t,1.15+.10*t,9.2-.62*t);ro+=shakeN(t,14.)*.05*exp(-max(t-1.1,0.)*2.4)*step(1.1,t);vec3 ta=vec3(.15,2.35,-6.);
 vec3 rd=ray(gl_FragCoord.xy,ro,ta,.02,1.75);vec3 col=vec3(0);float px=1.1/R.y/1.75;
 vec3 o=ro,d=rd;float att=1.;vec3 acc=vec3(0);float tt=0.;
 for(int b=0;b<2;b++){
  float tg=d.y<0.?-o.y/d.y:1e9;Hit H=city(o,d,b==0?64:34,vec2(999));bool water=tg<H.t&&(o.z+d.z*tg)>1.55;
  float T0=min(H.t,tg);vec3 p=o+d*T0;vec3 c;
  if(T0>200.)c=sky(d);
  else if(H.t<tg){c=facade(p,d,H,px*(T0+tt));
   // gravitational load made visible: bands descending the tall towers + base strain
   if(H.h>2.4){float y=p.y/H.h;float bnd=pow(sat(sin((y*2.2+T*.85+hash(H.id))*2.*PI)*.5+.5),14.);float edge=smoothstep(H.w-.03,H.w-.005,max(abs(fract(p.x)-.5)*step(.5,abs(H.n.z)),abs(fract(p.z)-.5)*step(.5,abs(H.n.x))));
    c+=heat((1.-y)*L*.95)*(bnd*.035+edge*(.16+bnd*1.5))*L*(H.n.y>.5?0.:1.)*1.1;}
   c=fogApply(c,o,d,T0+tt);}
  else if(!water){c=ground(p,d,T0);c=fogApply(c,o,d,T0+tt);}
  else c=vec3(0);
  // --- bridge (analytic slabs + cable sampling on plane z=bz) ---
  float bt=(bz-o.z)/d.z;if(bt>0.&&bt<T0){vec3 q=o+d*bt;float sag=.035*L;float w=.012+px*(bt+tt);
   float span=3.6;float xm=mod(q.x+span-1.72,2.*span)-span;                      // towers at x=±3.6 (periodic)
   float deck=.62-sag*(1.-pow(xm/span,2.));float cab=deck+.10+1.75*pow(xm/span,2.);
   float tw=abs(abs(xm)-span);float m=0.;vec3 bc=vec3(.018,.021,.028);
   float tower=step(tw,.11)*step(q.y,2.55)*(1.-step(tw,.055)*step(fract(q.y*1.4),.78)*step(.8,q.y));
   float dk=smoothstep(w,0.,abs(q.y-deck)-.035);
   float cb=smoothstep(w,0.,abs(q.y-cab)/sqrt(1.+pow(2.*1.75*xm/span/span,2.))-.012);
   float hx=abs(fract(xm*4.)-.5)/4.;float hang=smoothstep(w,0.,abs(hx)-.0025)*step(deck,q.y)*step(q.y,cab)*.8;
   if(max(max(tower,dk),max(cb,hang))>0.){vec3 lit=bc*(1.+fogc(d)*2.);
    vec3 s=lit*tower+heat(.35+.4*L)*tower*L*.10;c=mix(c,s,tower);
    c=mix(c,bc+vec3(1.,.55,.25)*step(.72,fract(q.x*5.))*smoothstep(.02,.0,abs(q.y-deck-.03))*2.,dk);
    c=mix(c,bc+heat(.45+.5*L)*(.12+1.5*L)*.8,hang*.8);c=mix(c,bc+heat(.55+.45*L)*(.15+2.1*L)*.8,cb);}
   c=mix(c,fogApply(c,o,d,bt+tt),.6);}
  acc+=att*c;
  if(b==0&&water){vec3 n=normalize(vec3((fbm(vec2(p.x*16.,p.z*9.-T*.7)+vec2(T*.5,0),4)-.47)*.10,1.,(fbm(vec2(p.x*9.+9.,p.z*14.+T*.9),4)-.47)*.34));
   float F=.03+.97*pow(1.-max(dot(-d,n),0.),5.);acc+=att*vec3(.004,.010,.020);att*=mix(F,1.,.34);o=p+vec3(0,.002,0);d=reflect(d,n);d.y=abs(d.y);tt=T0;}
  else break;}
 col=acc;fragColor=vec4(col,1);}
