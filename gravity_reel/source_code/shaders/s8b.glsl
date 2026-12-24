// Speculative 2g world: dense hazy air, low eroded relief, a low sun. tSeq = Blender morph pass (ortho, ground y=1525).
const float GY=1525.;
vec4 hum(vec2 px){vec4 a=texture(tSeq,vec2(px.x/1080.,px.y/1920.));vec3 c=pow(a.rgb,vec3(2.2))*2.;return vec4(c*a.a,a.a);}
vec3 S=normalize(vec3(.42,.17,-1.));
float ter(vec2 p,int o){float h=fbm(p*.30+vec2(3.,8.),o)*1.55;float far=smoothstep(2.,14.,-p.y);h=h*(.10+1.9*far)-.62*far;float n=vn(p*3.1);return h*.62+(1.-abs(n*2.-1.))*.035*(1.-far*.6);}
vec3 sky(vec3 d){float y=max(d.y,0.);float s=max(dot(d,S),0.);vec3 c=mix(vec3(.46,.21,.11),vec3(.035,.085,.19),smoothstep(0.,.30,y));c=mix(c,vec3(.010,.024,.065),smoothstep(.18,.75,y));
 c+=vec3(1.,.50,.20)*(pow(s,10.)*.42+pow(s,60.)*.7)+vec3(1.,.82,.6)*smoothstep(.9982,.9988,s)*7.;
 float cl=fbm(vec2(d.x/(y+.05)*.9,1.4/(y+.05)*.45+T*.03),5);c+=mix(vec3(.05,.07,.11),vec3(.95,.42,.18),pow(s,2.5))*smoothstep(.48,.80,cl)*.55*smoothstep(.0,.06,y);
 vec3 mc=normalize(vec3(-.30,.52,-1.));float a=acos(dot(d,mc));if(a<.085){vec3 u=normalize(cross(mc,vec3(0,1,0))),v=cross(u,mc);vec2 q=vec2(dot(d,u),dot(d,v))/.085;float z=sqrt(max(1.-dot(q,q),0.));vec3 n=q.x*u+q.y*v-mc*z*-1.*-1.;float l=max(dot(normalize(vec3(q,z)),normalize(vec3(.85,-.35,.42))),0.);c=mix(c,c*.85+vec3(.42,.40,.42)*l*(.55+.7*fbm(q*4.+3.,5)),smoothstep(.085,.082,a));}
 return c;}
void main(){float t=T;vec2 px=vec2((gl_FragCoord.x+J.x)/R.x*1080.,(1.-(gl_FragCoord.y+J.y)/R.y)*1920.);
 vec3 ro=vec3(-.35+.10*t,.62,3.2);float g0=ter(vec2(.0,.0),3);ro.y+=g0*.6;vec3 rd=ray(gl_FragCoord.xy,ro,ro+vec3(.008*t-.02,.085,-1.),0.,1.55);
 float s=.4;bool h=false;for(int i=0;i<90;i++){vec3 p=ro+rd*s;float d=p.y-ter(p.xz,4);if(d<.0015*s){h=true;break;}s+=max(d*.50,.003*s);if(s>42.)break;}
 vec3 c=sky(rd);if(h){vec3 p=ro+rd*s;float e=.0015*s+.002;float h0=ter(p.xz,7);vec3 n=normalize(vec3(h0-ter(p.xz+vec2(e,0),7),e,h0-ter(p.xz+vec2(0,e),7)));
  vec3 al=mix(vec3(.085,.065,.055),vec3(.20,.135,.095),fbm(p.xz*2.5,4));float dif=max(dot(n,S),0.);float sh=1.;{float u=.05;for(int i=0;i<14;i++){vec3 q=p+S*u;float d=q.y-ter(q.xz,3);sh=min(sh,.5+9.*d/u);u+=max(d*.8,.06);if(sh<0.)break;}sh=sat(sh);}
  c=al*(dif*sh*vec3(4.2,2.1,1.05)+vec3(.12,.18,.30)*(.5+.5*n.y));float fg=1.-exp(-pow(s*.105,1.35));c=mix(c,sky(normalize(vec3(rd.x,.035,rd.z)))*.92,fg);}
 // ground-hugging mist
 c+=vec3(.55,.30,.17)*.07*smoothstep(1700.,1420.,px.y)*smoothstep(1150.,1420.,px.y)*(fbm(vec3(px*.004,t*.25),4)*1.6);
 vec2 e2=vec2((px.x-540.)/210.,(px.y-GY-4.)/26.);c*=1.-.75*exp(-dot(e2,e2));
 // long cast shadow toward camera
 vec2 q=px-vec2(540.,GY);if(q.y>0.){vec4 k=hum(vec2(540.+(q.x+q.y*1.15)*1.0,GY-q.y*2.1));c*=1.-.5*k.a*exp(-q.y*.004);}
 vec4 m=hum(px);c=c*(1.-m.a)+m.rgb*.72;
 // scan line of the morph
 float k=ease(1.35,3.05,t);float sy=mix(465.,GY,k);if(k>.001&&k<.999)c+=vec3(.25,.65,1.)*(exp(-abs(px.y-sy)*.35)*.9+exp(-abs(px.y-sy)*.03)*.10)*exp(-pow((px.x-540.)/260.,2.))*(.35+m.a);
 fragColor=vec4(c,1);}
