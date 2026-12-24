//@include earth
void main(){float t=T;
 float k=ease(.35,5.2,t);vec3 ro=mix(vec3(.95,.45,3.55),vec3(.35,.42,1.95),k*.75+.25*lin(0.,5.,t));
 float imp=exp(-max(t-.45,0.)*1.7)*step(.45,t);
 ro+=shakeN(t,17.)*.10*imp;vec3 ta=mix(vec3(.0,.10,0),vec3(.05,.26,0),k)+shakeN(t+9.,19.)*.05*imp;
 vec3 rd=ray(gl_FragCoord.xy,ro,ta,.16-.10*k,1.75);
 Earth e;e.S=normalize(vec3(-.86,.34,.38));e.spin=-1.42+t*.022;e.tilt=.32;e.H=.017;e.Q=normalize(vec3(.38,.52,.85));
 e.wave=.02+2.9*pow(max(t-.45,0.)/3.6,.82);e.waveAmp=step(.45,t)*mix(1.25,.4,lin(.6,4.,t));e.contours=0.;e.atm=1.;e.sunp=2.4;
 vec3 c=earthRender(ro,rd,e);
 // impact flash at the epicentre
 vec3 p=e.Q-ro;float a=acos(clamp(dot(rd,normalize(p)),-1.,1.));c+=vec3(.35,.7,1.)*exp(-a*26.)*exp(-max(t-.42,0.)*7.)*step(.42,t)*9.;
 fragColor=vec4(c,1);}
