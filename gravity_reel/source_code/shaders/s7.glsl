// Night launch at 2g: ignition t=.35, held to the pad (T/W<1) until thrust is raised, slow lift-off at t=4.3
const float TL=4.3;
float ign(){return smoothstep(.35,.7,T);} float thr(){return ign()*mix(.62,1.,ease(3.2,4.3,T));}
float alt(){return T<TL?.012*sin(T*61.)*ign():.42*pow(T-TL,2.);}
float rocket(vec3 p,out float m){m=0.;p.y-=alt()+1.05;float y=p.y;float r=.42;float d;
 if(y<6.2)d=max(length(p.xz)-r,-y);else{float u=sat((y-6.2)/1.9);d=(length(p.xz)-(r+.05)*sqrt(max(1.-u*u,0.))-0.)*.75;d=max(d,y-8.1);d=max(d,6.2-y);}
 if(y>4.9&&y<6.25)d=min(d,length(p.xz)-mix(r,r+.05,smoothstep(5.8,6.1,y)));
 float a=atan(p.z,p.x);float s=PI/2.;a=mod(a+s*.5,s)-s*.5;vec3 q=vec3(cos(a)*length(p.xz),y,sin(a)*length(p.xz));
 float bo=max(length(q.xz-vec2(.66,0))-.225*(y<3.4?1.:sqrt(max(1.-pow((y-3.4)/.8,2.),0.))),max(-y,y-4.2))*.85;if(bo<d){d=bo;m=1.;}
 float nz=max(length(q.xz-vec2(.66,0))-mix(.21,.12,sat((y+.42)/.42)),abs(y+.21)-.21);if(nz<d){d=nz;m=2.;}
 float nc=max(length(p.xz)-mix(.36,.2,sat((y+.42)/.42)),abs(y+.21)-.21);if(nc<d){d=nc;m=2.;}return d;}
float tower(vec3 p){p-=vec3(-1.95,0,-.5);vec2 q=abs(p.xz);if(p.y>9.4)return p.y-9.3;float g=max(q.x,q.y)-.42;if(g>.12)return g;
 float leg=length(q-vec2(.38))-.035;float ey=mod(p.y,.8)-.4;float ex=q.x>q.y?p.z:p.x;float dg=max(min(abs(ex-ey),abs(ex+ey))*.7-.016,abs(max(q.x,q.y)-.38)-.016);float fl=max(abs(mod(p.y+.4,.8)-.4)-.018,g);
 return min(min(leg,dg),fl);}
float arms(vec3 p){float d=1e9;float op=ease(.2,1.4,T);for(int i=0;i<2;i++){float y=3.4+float(i)*2.8;vec3 q=p-vec3(-1.55,y,-.4);q.xz=rot(-op*.9)*q.xz;d=min(d,sdBox(q-vec3(.52,0,0),vec3(.55,.06,.07)));}return d;}
float map(vec3 p,out float m){float d=rocket(p,m);float k=tower(p);if(k<d){d=k;m=3.;}k=arms(p);if(k<d){d=k;m=3.;}
 k=sdBox(p-vec3(0,.12,0),vec3(1.9,.14,1.5));k=max(k,-sdBox(p-vec3(0,.2,0),vec3(.95,.4,.95)));if(k<d){d=k;m=4.;}
 // launch mount: open square table on four legs, with hold-down arms gripping the core
 vec3 a=vec3(abs(p.x),p.y,abs(p.z));k=max(sdBox(p-vec3(0,.96,0),vec3(1.16,.08,1.16)),-sdBox(p-vec3(0,.96,0),vec3(.94,.3,.94)));k=min(k,sdBox(a-vec3(1.05,.55,1.05),vec3(.085,.42,.085)));
 k=min(k,sdCap(a,vec3(.95,1.0,.95),vec3(.33+.25*smoothstep(TL-.15,TL+.15,T),1.13,.33+.25*smoothstep(TL-.15,TL+.15,T)),.045));if(k<d){d=k;m=3.;}return d;}
vec3 fp(){return vec3(0,alt()+.55,0);}
float smokeD(vec3 p,int o){float t=max(T-.45,0.);float R0=1.15+3.6*(1.-exp(-t*.55))+.25*t;float r=length(p.xz*vec2(.85,1.));r+=(vn(p.xz*.95+2.)-.5)*1.5+(vn(p*2.3+vec3(0,-t*.5,0))-.5)*.55;
 float top=smoothstep(R0+.2,R0-1.9,r)*(.55+.95*(1.-exp(-t*.7))*(.5+.8*smoothstep(1.,3.2,r))+.10*t)*(.45+1.15*vn(p.xz*.62*rot(.6)-p.xz/(r+.2)*t*.45+3.));float hole=smoothstep(.75,1.7,r+p.y*.12);
 float sh=smoothstep(R0,R0-1.4,r)*smoothstep(top,top*.35,p.y)*hole;if(sh<=.01)return 0.;
 vec3 q=p*1.75;vec2 dn=p.xz/(r+.2);q.xz-=dn*t*1.5;q.y-=t*.6;float n=smoothstep(.27,.66,fbm(q,o));return sat(sh*1.5-1.30+n*1.05)*5.5;}
vec3 flame(vec3 ro,vec3 rd,float tmax){vec3 c=vec3(0);float P=thr();if(P<.01)return c;
 for(int k=0;k<5;k++){vec2 o=k==0?vec2(0):.66*vec2(cos(float(k)*PI/2.),sin(float(k)*PI/2.));float r0=k==0?.30:.18;vec2 a=ro.xz-o;float A=dot(rd.xz,rd.xz),B=dot(a,rd.xz);float tm=-B/A;if(tm>tmax||tm<0.)continue;vec3 p=ro+rd*tm;float d=length(p.xz-o);
  float y=alt()+.62-p.y;float len=(2.0+2.2*P)*(k==0?1.15:1.);if(y<-.02||y>len+1.)continue;float u=y/len;float w=r0*(1.+u*1.5)*(1.+.12*sin(T*70.+y*9.+float(k)));
  float n=.7+.6*vn(vec3(p.xz*6.,y*3.2-T*26.));float core=exp(-pow(d/(w*.52),2.)),hal=exp(-pow(d/(w*1.25),2.));float fade=smoothstep(1.15,.25,u)*smoothstep(.10,1.0,p.y);
  float dia=1.+.9*pow(.5+.5*cos(y*11./(.7+P*.5)),6.)*exp(-u*2.6);
  vec3 hot=mix(vec3(1.,.80,.52),vec3(.75,.87,1.),(1.-u)*.6*P);c+=(hot*core*9.*dia+vec3(1.,.36,.08)*hal*2.2)*fade*n*P*(k==0?1.:.7);}
 return c;}
void main(){float t=T,P=thr(),A=alt();
 float sk=ign()*(.018+.03*P)*(1.-.5*lin(5.,8.,t));vec3 ro=vec3(2.7-.10*t,.80+.06*t+A*.10,11.8-.28*t);ro+=shakeN(t,23.)*sk*3.;vec3 ta=vec3(.02,3.55+A*.55,0)+shakeN(t+5.,27.)*sk*4.;
 vec3 rd=ray(gl_FragCoord.xy,ro,ta,.0,1.9);
 vec3 sky=mix(vec3(.035,.055,.10),vec3(.004,.009,.026),smoothstep(-.02,.45,rd.y));sky+=pow(max(1.-abs(rd.y+.0)*3.,0.),3.)*vec3(.09,.06,.045);
 {vec3 sq=rd*160.,si=floor(sq);vec3 h3=hash3(si);vec3 sd=sq-si-.25-.5*h3.yzx;sky+=step(.985,h3.x)*h3.z*.7*exp(-dot(sd,sd)*140.)*smoothstep(.05,.3,rd.y);}
 float cl=fbm(rd.xy*vec2(3.,7.)+vec2(t*.01,1.),5);vec3 warm=vec3(1.,.47,.16)*P;sky=mix(sky,sky*1.5+warm*.05+vec3(.012,.016,.026),smoothstep(.45,.8,cl));sky+=warm*.10*exp(-length(rd.xy-normalize(fp()-ro).xy)*3.2);
 vec3 L=fp()+vec3(0,-.5,0);float fl=.88+.24*vn(vec2(t*34.,2.));
 float s=max(ro.z-3.4,0.);float m=0.;bool hit=false;for(int i=0;i<80;i++){vec3 p=ro+rd*s;float d=map(p,m);if(d<.0016*s*.6){hit=true;break;}s+=d*.86;if(s>24.||p.y>17.||p.z<-3.)break;}
 float tg=rd.y<0.?-ro.y/rd.y:1e9;float te=1e9;vec3 c=sky;
 vec3 key=normalize(vec3(.75,.35,.6)),key2=normalize(vec3(-.8,.5,.35));
 if(hit&&s<tg){te=s;vec3 p=ro+rd*s;vec2 e=vec2(.004,0);float k;vec3 n=normalize(vec3(map(p+e.xyy,k)-map(p-e.xyy,k),map(p+e.yxy,k)-map(p-e.yxy,k),map(p+e.yyx,k)-map(p-e.yyx,k)));
  float y=p.y-A-1.05;vec3 al;float sp=.25;
  if(m<.5){al=vec3(.70,.71,.73);if((y>4.65&&y<5.0)||(y>1.2&&y<1.32))al=vec3(.03);float a=atan(p.z,p.x);al*=.92+.08*step(.03,abs(fract(y*1.25)-.5)*2.-.0);sp=.5;}
  else if(m<1.5){al=vec3(.62,.63,.66)*(.9+.1*step(.04,fract(y*1.6)));if(y>3.3&&y<3.42)al=vec3(.03);sp=.5;}
  else if(m<2.5){al=vec3(.10,.09,.085);sp=1.;}else if(m<3.5)al=vec3(.17,.10,.075);else al=vec3(.12);
  vec3 l=L-p;float d2=dot(l,l);l/=sqrt(d2);
  c=al*(max(dot(n,key),0.)*vec3(.80,.90,1.10)*1.0+max(dot(n,key2),0.)*vec3(.30,.48,.95)*.75+vec3(.018,.028,.05));
  c+=al*warm*fl*(max(dot(n,l)*.7+.3,0.)*14./(1.+d2*1.1));c+=sp*vec3(.8,.9,1.)*(pow(max(dot(reflect(rd,n),key),0.),30.)*.6+pow(1.-abs(dot(n,rd)),4.)*.20);
  if(m>1.5&&m<2.5)c+=warm*2.*smoothstep(-.2,-.42,y);}
 else if(tg<60.){te=tg;vec3 p=ro+rd*tg;float d=length(p.xz);vec3 l=L-p;float d2=dot(l,l);c=vec3(.045,.045,.05)*(.7+.6*fbm(p.xz*3.,4))*(vec3(.20,.28,.42)+warm*fl*26.*max(l.y/sqrt(d2),.08)/(1.+d2));c=mix(c,sky,1.-exp(-tg*.03));}
 // condensation venting before ignition / gravity load
 vec3 fc=flame(ro,rd,te);
 // --- ground-hugging exhaust cloud, lit from inside by the flame ---
 vec3 sc=vec3(0);float tr=1.;if(ign()>0.){float t0=1e9,t1=-1.;float top=.9+.9+.10*t+.5;vec2 bb=isph((ro-vec3(0,.2,0))*vec3(1,2.0,1),normalize(rd*vec3(1,2.0,1)),6.4);float sc0=1./length(rd*vec3(1,2.0,1));
   if(bb.y>0.&&bb.x<1e8){t0=max(bb.x*sc0,0.);t1=min(bb.y*sc0,te);float N=30.;float dt=(t1-t0)/N;float j=hash(vec3(gl_FragCoord.xy,float(SUB)));
   if(dt>0.)for(int i=0;i<30;i++){float u=t0+(float(i)+j)*dt;vec3 p=ro+rd*u;if(p.y<0.||p.y>top+.8)continue;float d=smokeD(p,5);if(d>.01){vec3 l=L-p;float ld=length(l);l/=ld;float sdw=exp(-smokeD(p+l*.32,3)*.75);float am=exp(-smokeD(p+vec3(.18,.32,.15),3)*.55);
     vec3 lig=warm*fl*(sdw*15./(1.+ld*ld*.9)+.05)+mix(vec3(.025,.045,.085),vec3(.13,.18,.28),am);float a=1.-exp(-d*dt*2.6);sc+=tr*a*lig*.80;tr*=1.-a;if(tr<.02)break;}}}}
 float fm=.07+.93*tr;c=c*tr+sc+fc*fm;
 // heat glow
 vec3 pf=normalize(L-ro);float g=acos(clamp(dot(rd,pf),-1.,1.));c+=warm*fl*(exp(-g*9.)*.55+exp(-g*28.)*1.1);
 c+=vec3(1.,.9,.75)*exp(-abs(t-.52)*9.)*step(.35,t)*exp(-g*4.)*1.6;
 fragColor=vec4(c,1);}
