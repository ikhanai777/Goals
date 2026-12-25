//@include earth
// Orbital sunrise over a night-side Earth: the sun is pinned just off the limb and slowly clears it.
void main(){float t=T;vec3 ro=vec3(-.55+.05*t,.30,3.45-.10*t);vec3 ta=vec3(0);vec3 rd=ray(gl_FragCoord.xy,ro,ta,-.22,2.05);
 vec3 cd=normalize(-ro),rt=normalize(cross(cd,vec3(0,1,0))),up=cross(rt,cd);vec3 od=normalize(rt*.40+up*.917);
 float a0=asin(1./length(ro))+mix(-.006,.017,ease(.0,3.2,t));
 Earth e;e.S=normalize(cd*cos(a0)+od*sin(a0));e.spin=-1.15+t*.05;e.tilt=.35;e.H=.0135;e.Q=vec3(0,1,0);e.wave=0.;e.waveAmp=0.;e.contours=0.;e.atm=1.1;e.sunp=2.6;
 vec3 c=earthRender(ro,rd,e);float a=acos(clamp(dot(rd,e.S),-1.,1.));vec2 g=isph(ro,rd,1.);bool hit=g.x<1e8&&g.x>0.;float b=length(ro-rd*dot(ro,rd));
 float rise=smoothstep(-.006,.010,a0-asin(1./length(ro)));
 c+=vec3(1.,.50,.20)*exp(-abs(b-1.004)/.0075)*(exp(-a*4.5)*1.6+exp(-a*18.)*4.);                    // forward-scattered limb
 c+=vec3(.25,.50,1.)*exp(-max(b-1.,0.)/.022)*(hit?0.:1.)*exp(-a*3.2)*.9;
 vec3 q=rd-e.S*dot(rd,e.S);float ph=atan(dot(q,up),dot(q,rt));float ray6=pow(abs(cos(ph*3.+.35)),60.)*exp(-a*15.)*.55;
 float sun=hit?0.:exp(-a*a/(2.*.0075*.0075))*70.;
 c+=vec3(1.,.93,.82)*(sun+(.25+.75*rise)*(exp(-a*55.)*5.+ray6))+vec3(1.,.66,.38)*(.35+.65*rise)*(exp(-a*13.)*.34);
 fragColor=vec4(c,1);}
