#version 300 es
precision highp float;out vec4 o;uniform sampler2D tA,tB,tC,tD;uniform vec2 R;uniform int MODE;uniform float F;
uniform vec4 G; // exposure, bloom, vignette, saturation
uniform vec2 D;
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 uv=gl_FragCoord.xy/R;
 if(MODE==0){vec2 px=1./vec2(textureSize(tA,0));vec3 s=vec3(0);for(int i=0;i<16;i++){vec2 k=(vec2(i%4,i/4)-1.5)*D.x;vec3 c=min(texture(tA,uv+k*px).rgb,vec3(14));s+=D.y>0.?max(c-D.y,0.):c;}o=vec4(s/16.,1);return;}
 if(MODE==1){vec3 s=vec3(0);float w=0.;for(int i=-10;i<=10;i++){float g=exp(-float(i*i)/38.);s+=g*texture(tA,uv+float(i)*D).rgb;w+=g;}o=vec4(s/w,1);return;}
 vec2 q=uv-.5;vec2 ca=q*dot(q,q)*.0035;
 vec3 c=vec3(texture(tA,uv+ca).r,texture(tA,uv).g,texture(tA,uv-ca).b);
 c+=G.y*(texture(tB,uv).rgb*.45+texture(tC,uv).rgb*.32+texture(tD,uv).rgb*.23);
 c=pow(aces(c*G.x),vec3(1./2.2));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,G.w);
 c+=pow(1.-l,3.)*vec3(.000,.005,.014);c*=1.-G.z*smoothstep(.25,1.1,length(q*vec2(1.,1.25))*1.5);
 float g=h(gl_FragCoord.xy+mod(F,61.)*vec2(37.,17.))+h(gl_FragCoord.yx+mod(F,53.)*vec2(11.,71.))-1.;c+=g*.020*(1.-.5*l);
 o=vec4(c,1);}
