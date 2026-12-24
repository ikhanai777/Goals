// Unit-radius Earth (y up) lit by direction S. H = atmospheric scale height in Earth radii (exaggerated for visibility).
struct Earth{vec3 S;float spin;float tilt;float H;vec3 Q;float wave;float waveAmp;float contours;float atm;float sunp;};
vec2 sphUV(vec3 n){return vec2(atan(n.z,-n.x)/(2.*PI)+.5,acos(clamp(n.y,-1.,1.))/PI);}
vec4 texS(sampler2D s,vec3 n){vec2 uv=sphUV(n);vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=round(dx.x);dy.x-=round(dy.x);return textureGrad(s,uv,dx*.8,dy*.8);}
vec3 toTex(vec3 n,Earth e){n.xy=rot(e.tilt)*n.xy;n.xz=rot(e.spin)*n.xz;return n;}
vec3 starField(vec3 rd){vec3 c=pow(texture(tStars,sphUV(rd)).rgb,vec3(2.2))*.55;
 // crisp procedural stars over the milky-way photo
 for(int k=0;k<2;k++){vec3 q=rd*(k==0?90.:170.);vec3 i=floor(q);vec3 h=hash3(i+float(k)*17.);if(h.x>.955){vec3 d=q-i-(.25+.5*hash3(i+3.));float b=exp(-dot(d,d)*(k==0?260.:130.));c+=b*mix(vec3(.6,.75,1),vec3(1,.85,.65),h.y)*pow(h.z,4.)*6.;}}
 return c;}
vec3 earthRender(vec3 ro,vec3 rd,Earth e){
 vec3 col=starField(rd);vec2 g=isph(ro,rd,1.);bool hit=g.x<1e8&&g.x>0.;
 float tc=-dot(ro,rd);vec3 pc=ro+rd*tc;float b=length(pc);
 vec3 n=normalize(hit?ro+rd*g.x:pc);           // derivative-safe outside the disk
 float ang=acos(clamp(dot(n,e.Q),-1.,1.)),d=ang-e.wave;
 vec3 nn=n+e.Q*sin(d*60.)*exp(-abs(d)*7.)*.014*e.waveAmp;
 vec3 q=toTex(normalize(nn),e);
 vec3 day=pow(texS(tDay,q).rgb,vec3(2.2)),nt=pow(texS(tNight,q).rgb,vec3(2.2));float cl=texS(tCloud,q).r;
 if(hit){
  float mu=dot(n,e.S);float oc=smoothstep(.0,.035,day.b-day.r*1.25);
  day=mix(day*1.75,vec3(.006,.026,.075)+day*.35,oc);
  float L=dot(day,vec3(.3,.6,.1));day=mix(vec3(L),day,1.25);
  // cloud relief + ground shadows: sample toward the sun
  vec3 st=normalize(e.S-n*mu+1e-4);
  float c1=texS(tCloud,toTex(normalize(nn+st*.0045),e)).r,csh=texS(tCloud,toTex(normalize(nn+st*.009),e)).r;
  float df=smoothstep(-.10,.30,mu)*max(mu*.92+.08,0.);
  vec3 warm=mix(vec3(1.,.42,.16),vec3(1.,.97,.92),smoothstep(-.02,.34,mu));
  float ca=smoothstep(.10,.85,cl);
  vec3 h=normalize(e.S-rd);float nh=max(dot(n,h),0.);float fr=.02+.98*pow(1.-max(dot(-rd,h),0.),5.);
  vec3 surf=day*df*warm*(1.-.65*smoothstep(.15,.8,csh))*e.sunp;
  surf+=oc*warm*e.sunp*df*fr*(pow(nh,90.)*9.+pow(nh,14.)*.9)*(1.-ca);
  float rel=clamp(1.+(cl-c1)*2.6,.35,1.7);
  vec3 cc=vec3(.86,.90,.96)*df*warm*rel*e.sunp*.62;
  float nightm=smoothstep(.06,-.16,mu);
  float nl=pow(max(dot(nt,vec3(.45,.4,.15))-.034,0.),1.1);
  surf+=vec3(1.,.62,.28)*nl*30.*nightm*(1.-.75*ca)+vec3(.003,.007,.018)*(.4+day);
  cc+=vec3(.0035,.007,.016)*nightm;
  col=mix(surf,cc,ca*.94);
  float vz=max(dot(n,-rd),0.);float haze=exp(-vz*vz*7.)*.85+.045;    // air mass grows to the limb
  float hl=smoothstep(-.22,.45,mu);
  vec3 hc=mix(vec3(.75,.30,.12),vec3(.16,.42,1.),smoothstep(-.12,.22,mu));
  col=mix(col,hc*hl*1.05*e.atm,sat(haze*e.atm*clamp(e.H/.014,.55,1.3))*.8);
 }
 float ls=dot(n,e.S);
 if(!hit){float h=max(b-1.,0.);if(tc<0.)h=1e3;
  float tau=exp(-h/e.H);float lt=smoothstep(-.30,.42,ls);
  vec3 ac=mix(vec3(.02,.12,.85),vec3(.32,.66,1.),pow(tau,.7));
  float dusk=smoothstep(-.30,-.08,ls)*smoothstep(.28,.0,ls);ac=mix(ac,vec3(1.,.42,.14),dusk*.7*tau);
  col=col*(1.-.9*tau)+ac*tau*(lt*2.0+.02)*e.atm;
  if(e.contours>0.){float w=.0011;for(int i=1;i<=3;i++){float x=(h-float(i)*e.H)/w;col+=vec3(.5,.82,1.)*exp(-x*x)*e.contours*(lt*.9+.25)/sqrt(float(i));}}
 }
 if(e.waveAmp>0.){float tau=hit?1.:exp(-max(b-1.,0.)/(e.H*1.1));
  float wm=d<.02&&d>-.9?1.:0.;float fil=wm>0.?smoothstep(.35,.8,fbm(n*13.,4)):0.;
  float core=exp(-pow(d/.0075,2.)),halo=exp(-abs(d)*22.),wake=exp(-max(-d,0.)*6.5)*smoothstep(.012,-.01,d);
  col+=vec3(.14,.48,1.)*e.waveAmp*tau*(core*9.+halo*.55+wake*(.05+fil*.55));}
 return col;}
