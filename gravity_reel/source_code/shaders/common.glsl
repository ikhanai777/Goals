#version 300 es
precision highp float; precision highp int;
out vec4 fragColor;
uniform vec2 R; uniform float T; uniform float DT; uniform vec2 J; uniform int SUB;
uniform sampler2D tDay, tNight, tCloud, tStars, tSeq;
#define PI 3.14159265
float sat(float x){return clamp(x,0.,1.);} vec3 sat(vec3 x){return clamp(x,0.,1.);}
float hash1(float n){return fract(sin(n*127.1)*43758.5453);}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 hash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat3 M3=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fbm(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*vn(p);p=M3*p*2.02+7.1;a*=.5;}return s;}
float fbm(vec2 p,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*vn(p);p=mat2(.8,.6,-.6,.8)*p*2.03+3.7;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float ease(float a,float b,float x){x=sat((x-a)/(b-a));return x*x*x*(x*(x*6.-15.)+10.);}
float lin(float a,float b,float x){return sat((x-a)/(b-a));}
float outc(float a,float b,float x){x=1.-sat((x-a)/(b-a));return 1.-x*x*x;}
vec3 shakeN(float t,float f){return vec3(vn(vec2(t*f,1.)),vn(vec2(t*f,7.)),vn(vec2(t*f,13.)))-.5;}
// Camera: vertical fov given by focal length f (image height = 2 units)
vec3 ray(vec2 frag,vec3 ro,vec3 ta,float roll,float f){vec2 p=(2.*(frag+J)-R)/R.y;
 vec3 w=normalize(ta-ro),u=normalize(cross(w,vec3(sin(roll),cos(roll),0))),v=cross(u,w);return normalize(p.x*u+p.y*v+f*w);}
float sdBox(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;return length(pa-ba*sat(dot(pa,ba)/dot(ba,ba)))-r;}
float sdCyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec2 isph(vec3 ro,vec3 rd,float r){float b=dot(ro,rd),c=dot(ro,ro)-r*r,h=b*b-c;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
