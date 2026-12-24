//@include earth
void main(){float t=T;vec3 ro=vec3(-.55+.05*t,.30,3.45-.10*t);vec3 ta=vec3(.0,.0,0);vec3 rd=ray(gl_FragCoord.xy,ro,ta,-.22,2.05);
 Earth e;e.S=normalize(vec3(.205+.012*t,.255,-.94));e.spin=-1.15+t*.05;e.tilt=.35;e.H=.0135;e.Q=vec3(0,1,0);e.wave=0.;e.waveAmp=0.;e.contours=0.;e.atm=1.1;e.sunp=2.6;
 vec3 c=earthRender(ro,rd,e);float a=acos(clamp(dot(rd,e.S),-1.,1.));vec2 g=isph(ro,rd,1.);float occ=g.x<1e8&&g.x>0.?.35:1.;
 c+=vec3(1.,.86,.70)*(exp(-a*9.)*.26+(exp(-a*170.)*60.+exp(-a*34.)*1.3)*step(.9,occ))*occ;fragColor=vec4(c,1);}
