//@include earth
// Earth in a deepening gravity well; inward arrows double in length as g doubles. Transform at t=2.2..3.6
float A(){return mix(1.,2.,ease(2.2,3.5,T));}
float wellY(float r,float a){return -1.15-a*1.05/(sqrt(r*r+.55))+.0;}
void main(){float t=T,a=A();float an=.35+t*.055;
 vec3 ro=vec3(sin(an)*6.6,2.05-.25*t*.1,cos(an)*6.6);ro+=shakeN(t,15.)*.09*exp(-max(t-3.3,0.)*3.)*step(3.3,t);vec3 ta=vec3(0,-.12,0);
 vec3 rd=ray(gl_FragCoord.xy,ro,ta,.0,2.15);
 Earth e;e.S=normalize(vec3(sin(an-1.0),.38,cos(an-1.0)));e.spin=-1.0+t*.03;e.tilt=.3;e.H=.016;e.Q=vec3(0,1,0);e.wave=0.;e.waveAmp=0.;e.contours=0.;e.atm=1.;e.sunp=2.3;
 vec3 c=earthRender(ro,rd,e);vec2 g=isph(ro,rd,1.);float te=g.x>0.&&g.x<1e8?g.x:1e9;
 // spacetime-style grid (visual metaphor), solved by marching a height field
 float s=.0;float h0=1.,sp=0.;bool hit=false;float s0=max((ro.y+1.1)/-rd.y,0.);
 if(rd.y<0.){s=s0;for(int i=0;i<60;i++){vec3 p=ro+rd*s;float dh=p.y-wellY(length(p.xz),a);if(dh<.0006){hit=true;break;}s+=max(dh*.55,.0008);if(s>30.)break;}}
 if(hit&&s<te){vec3 p=ro+rd*s;float r=length(p.xz);float px=s*.00055/max(abs(rd.y),.25);
  vec2 q=p.xz*2.2;vec2 l=abs(fract(q-.5)-.5)/2.2;float w=.004+px*1.5;
  float ln=max(smoothstep(w,0.,l.x),smoothstep(w,0.,l.y));float gl=exp(-min(l.x,l.y)*26.)*.12;
  float pulse=exp(-pow((r-mod(4.6-t*1.5,1.6)*3.)*2.2,2.))*.6;
  float fall=exp(-r*.27);vec3 lc=mix(vec3(.05,.22,.75),vec3(.35,.75,1.),exp(-r*.75)*(a-.35));
  c=c*.55+lc*(ln*(1.1+pulse*2.)+gl)*fall*1.5*a;}
 // force arrows: radial capsules + cones in the camera-facing plane, glowing solids
 vec3 f=normalize(ro),u=normalize(cross(vec3(0,1,0),f)),v=cross(f,u);
 float tp=-dot(ro,f)/dot(rd,f);vec3 p=ro+rd*tp;vec2 q=vec2(dot(p,u),dot(p,v));
 float th=atan(q.y,q.x),N=10.,sec=2.*PI/N;float k=floor(th/sec+.5);float la=th-k*sec;float r=length(q);
 vec2 w2=vec2(r*cos(la),abs(r*sin(la)));
 float ap=outc(.15+hash1(k)*.5,1.+hash1(k)*.5,t);float tip=1.13,len=.30*a*ap,tail=tip+len+.10;
 float sh=max(max(w2.y-.014,tip+.10-w2.x),w2.x-tail);float hd=max(w2.y-(w2.x-tip)*.48,w2.x-(tip+.13));
 float ds=min(sh,hd);float flow=.65+.35*sin((r*9.+t*9.));
 if(ap>.02){vec3 ac=mix(vec3(.25,.62,1.),vec3(1.,.55,.18),smoothstep(1.15,2.,a));float fade=smoothstep(tail,tail-.22,w2.x);
  c=mix(c,ac*2.4*flow*(.35+.65*fade),smoothstep(.006,-.006,ds)*ap);c+=ac*exp(-max(ds,0.)*30.)*.22*ap*fade;}
 fragColor=vec4(c,1);}
