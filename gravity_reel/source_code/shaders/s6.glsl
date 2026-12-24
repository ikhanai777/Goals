//@include earth
// Limb close-up. Scale height H is exaggerated for visibility but its ratio (1 -> 1/2) is exact; lines mark 1H, 2H, 3H.
void main(){float t=T;float k=ease(2.0,4.3,t);
 Earth e;e.H=mix(.064,.032,k);e.S=normalize(vec3(-.70,.62,.42));e.spin=1.95+t*.018;e.tilt=.25;e.Q=vec3(0,1,0);e.wave=0.;e.waveAmp=0.;e.contours=ease(.7,1.6,t)*1.7;e.atm=1.0;e.sunp=2.3;
 vec3 ro=vec3(.10-.05*t*.4,1.02+.012*t,1.85);ro+=shakeN(t,12.)*.018*exp(-max(t-4.1,0.)*2.5)*step(4.1,t);vec3 ta=vec3(.02,1.035,0.);
 vec3 rd=ray(gl_FragCoord.xy,ro,ta,.13,3.5);vec3 c=earthRender(ro,rd,e);
 // stratified tint by altitude in units of H, plus compression pulse travelling downward
 float tc=-dot(ro,rd);vec3 pc=ro+rd*tc;float h=length(pc)-1.;
 if(h>0.){float x=h/e.H;float l=smoothstep(-.35,.3,dot(normalize(pc),e.S))*.8+.2;
  c+=vec3(.05,.30,.75)*exp(-pow((x-1.5)/.7,2.))*.10*l+vec3(.22,.12,.85)*exp(-pow((x-2.6)/.7,2.))*.09*l;
  float w=mix(.30,.02,sat((t-2.0)/2.1));c+=vec3(.25,.65,1.)*exp(-pow((h-w)/.006,2.))*.55*smoothstep(2.0,2.2,t)*smoothstep(4.3,3.7,t);}
 fragColor=vec4(c,1);}
