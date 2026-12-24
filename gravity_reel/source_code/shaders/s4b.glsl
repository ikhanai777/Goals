//@include city
// Engineering cutaway: one tower turns translucent, revealing columns whose colour shows axial load building toward the base.
float cut(){return ease(.25,1.3,T);} float ld(){return mix(.5,1.,ease(1.3,2.5,T));}
vec3 heat(float x){vec3 a=vec3(.06,.30,1.),b=vec3(.15,.85,.95),c=vec3(1.,.62,.10),d=vec3(1.,.13,.05);x=sat(x);return x<.33?mix(a,b,x*3.):x<.66?mix(b,c,x*3.-1.):mix(c,d,x*3.-2.);}
const float HB=6.4,WB=1.02;
float frame(vec3 p,out float kind){ // columns every .51, floors every .4, core with X bracing
 vec2 q=p.xz;vec2 g=abs(mod(q+.255,.51)-.255);float r=.030+.018*(1.-p.y/HB);
 float col=max(max(g.x,g.y)-r,max(max(abs(q.x),abs(q.y))-WB,p.y-HB));
 float fy=abs(mod(p.y+.2,.4)-.2);float fl=max(max(max(abs(q.x),abs(q.y))-WB-.02,fy-.014),p.y-HB);
 vec2 e=abs(q);float ey=mod(p.y,.8)-.4;float ex=e.x>e.y?q.y:q.x;float dg=min(abs(ex-ey*2.55),abs(ex+ey*2.55))*.37;float br=max(max(dg-.016,abs(max(e.x,e.y)-WB)-.016),p.y-HB);
 kind=0.;float d=col;if(br<d){d=br;kind=1.;}if(fl<d){d=fl;kind=2.;}return d;}
void main(){float t=T;float an=.62+t*.13;vec3 c0=vec3(.5,0,-7.5);float ry=mix(3.2,1.7,ease(.4,2.7,t));
 vec3 ro=c0+vec3(sin(an)*8.4,ry+.7,cos(an)*8.4);ro+=shakeN(t,13.)*.05*step(1.9,t)*exp(-max(t-1.9,0.)*2.5);vec3 ta=c0+vec3(0,mix(3.6,2.75,ease(.4,2.7,t)),0);
 vec3 rd=ray(gl_FragCoord.xy,ro,ta,0.,1.75);float px=1.1/R.y/1.75;float C=cut(),L=ld();
 Hit H=city(ro,rd,60,vec2(0,-8));float tg=rd.y<0.?-ro.y/rd.y:1e9;
 // clear a plaza: ignore neighbours in front of the hero tower
 vec3 ird=1./rd;float tn;vec3 n;vec3 hb=vec3(WB+.05,HB*.5+.05,WB+.05);bool hit=box(ro,ird,c0+vec3(0,HB*.5+.05,0),hb,tn,n);
 float T0=min(H.t,tg);if(T0<tn+3.&&H.t<tn+1.5&&hit){H.t=1e9;T0=tg;}
 if(H.t<7.2){Hit H2=city(ro+rd*7.4,rd,50,vec2(0,-8));H2.t+=7.4;H=H2;T0=min(H.t,tg);}
 vec3 p=ro+rd*T0;vec3 col=T0>200.?sky(rd):H.t<tg?facade(p,rd,H,px*T0):ground(p,rd,T0);if(T0<200.)col=fogApply(col,ro,rd,T0);
 col*=mix(1.,.34,C);
 if(hit&&tn<T0){vec3 pf=ro+rd*tn;float scan=mix(HB+.6,-.3,C);float open=smoothstep(scan-.05,scan+.05,pf.y);
  Hit h;h.n=n;h.id=vec2(0,-8);h.h=HB;h.w=WB;vec3 solid=fogApply(facade(pf*vec3(1,1,1),rd,h,px*tn),ro,rd,tn);
  vec3 x=col*.75;if(open>0.){float s=tn;float k;vec3 gl=vec3(0);bool f=false;for(int i=0;i<64;i++){vec3 q=ro+rd*s-c0;float d=frame(q,k);if(d<.004){f=true;break;}if(d<.09)gl+=heat((1.-q.y/HB)*L*1.02)*.004;s+=max(d*.8,.006);if(s>tn+4.4)break;}
   if(f){vec3 q=ro+rd*s-c0;float dep=exp(-(s-tn)*.55);float ax=(1.-q.y/HB);float pulse=.75+.6*pow(.5+.5*sin((q.y*1.5+T*3.4)*2.),6.);
    vec3 e=heat(ax*L*1.02+(k==1.?.06:0.));vec2 en=vec2(.001,0);float kk;vec3 nn=normalize(vec3(frame(q+en.xyy,kk)-frame(q-en.xyy,kk),frame(q+en.yxy,kk)-frame(q-en.yxy,kk),frame(q+en.yyx,kk)-frame(q-en.yyx,kk)));
    float sh=.35+.65*max(dot(nn,normalize(vec3(.5,.6,.8))),0.);
    x=k==2.?mix(vec3(.05,.09,.15),e*.35,.35)*sh*dep*1.3:e*(k==1.?.75:1.25)*sh*pulse*dep*1.7;}
   x+=gl*1.6;float F=pow(1.-abs(dot(n,rd)),3.);x+=vec3(.06,.13,.24)*(.10+F);}
  col=mix(solid,x,open);col+=vec3(.3,.7,1.)*exp(-abs(pf.y-scan)*26.)*2.2*step(.01,C)*step(C,.99);}
 fragColor=vec4(col,1);}
