// Drop-test chamber. tSeq = Blender human pass (orthographic, 400 px/m, ground line y=1400).
const float GY=1400.;
vec4 hum(vec2 px){vec4 a=texture(tSeq,vec2(px.x/1080.,px.y/1920.));vec3 c=pow(a.rgb,vec3(2.2))*2.;return vec4(c*a.a,a.a);}
void main(){vec2 q=(gl_FragCoord.xy+J)/R;vec2 p=vec2(q.x*1080.,(1.-q.y)*1920.);float t=T;
 float side=step(540.,p.x);float cx=mix(270.,810.,side);float dx=p.x-cx;float g2=ease(.8,1.7,t)*side;
 vec3 tint=mix(vec3(.20,.50,1.),vec3(1.,.42,.12),g2);
 float up=lin(GY,120.,p.y);
 // concrete back wall with panel seams, lit by a ceiling spot
 vec2 w=vec2(p.x-540.,p.y)/vec2(270.,233.);vec2 f=abs(fract(w+vec2(0.,.01))-.5);float seam=smoothstep(.492,.4985,max(f.x*step(.5,abs(w.x)+.01),f.y));
 float tex=fbm(p*.012,5)*.6+fbm(p*.09,3)*.4;vec3 c=vec3(.050,.066,.092)*(.55+.9*tex)*(1.-.55*seam);
 float cone=exp(-pow(dx/(95.+(p.y)*.15),2.))*(.50+.6*up);
 c*=.30+2.6*cone;c+=tint*cone*.050*(.7+.5*fbm(vec3(p*.004,t*.18),4));
 c+=tint*.06*exp(-abs(dx)/160.)*exp(-abs(p.y-GY)/260.);
 if(p.y>GY){ // polished floor: mirrored wall glow + mirrored figure
  float d=(p.y-GY);float per=d/520.;c=vec3(.016,.021,.030)*(1.+tex*.8);c+=vec3(.11,.15,.21)*cone*exp(-per*2.4)*.8;
  vec4 h=vec4(0);for(int i=0;i<4;i++){float s=float(i)-1.5;h+=hum(vec2(p.x+s*(1.+d*.022)+ (vn(p*vec2(.05,.35))-.5)*d*.05,GY-d*1.0-s*d*.02));}h*=.25;
  c=c*(1.-h.a*.8*exp(-per*1.8))+h.rgb*.34*exp(-per*2.6);}
 // emissive launch pad ring (thin ellipse) and contact shadow
 vec2 e=vec2(dx/215.,(p.y-GY)/30.);float r=length(e);c*=1.-.65*exp(-dot(vec2(dx/120.,(p.y-GY-3.)/12.),vec2(dx/120.,(p.y-GY-3.)/12.)));
 c+=tint*(exp(-pow((r-1.)*26.,2.))*1.6+exp(-abs(r-1.)*5.)*.09);
 float td=sin(t*0.)*0.;
 vec4 h=hum(p);c=c*(1.-h.a)+h.rgb*.70;
 // falling motes: acceleration-scaled fall speed on each side
 for(int k=0;k<2;k++){float sc=.013+.008*float(k);float sp=mix(1.,2.,g2);float fall=side<.5?t*1.:t*1.+max(t-1.2,0.)*1.;vec2 m=vec2(p.x*sc+float(k)*9.,p.y*sc*.55-fall*(1.3+float(k)*.5));vec2 id=floor(m),u=fract(m)-.2-.6*hash2(id+side*40.);float b=exp(-dot(u*vec2(1.,mix(.9,.55,g2)),u)*420.);c+=tint*b*step(.72,hash(id+7.))*.55*cone*step(p.y,GY);}
 // divider
 float dv=abs(p.x-540.);c*=smoothstep(0.,14.,dv)*.6+.4;c+=vec3(.35,.70,1.)*(smoothstep(1.8,.6,dv)*1.3+exp(-dv*.09)*.10)*smoothstep(330.,520.,p.y)*smoothstep(1640.,1400.,p.y);
 fragColor=vec4(c,1);}
