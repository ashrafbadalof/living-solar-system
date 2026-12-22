// All GLSL. Three groups:
//   BAKE_*   paint planet surfaces, clouds and the Milky Way into textures once, at load
//   planet, ring, sun, line... draw the scene
//   LENS, BLOOM, FINAL turn the scene into the final picture (LENS bends light around the black hole)

// Smooth noise is read from one precomputed 3D texture (see noiseTex in scene.js): far quicker to compile and to run than hashing per pixel
const NOISE = `
precision highp sampler3D;uniform sampler3D tN;
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(ivec3 i){return vec3(pcg(uvec3(i)))*2.3283064e-10;}
float gn(vec3 p){return textureLod(tN,p*.0625,0.).r;}
float fbm(vec3 p,int n){float a=.5,s=0.;for(int i=0;i<9;i++){if(i>=n)break;s+=a*gn(p);p=p*2.03+17.13;a*=.5;}return s;}
float rid(vec3 p,int n){float a=.5,s=0.;for(int i=0;i<9;i++){if(i>=n)break;float v=1.-abs(gn(p));s+=a*v*v;p=p*2.07+11.7;a*=.5;}return s;}
vec3 fbm3(vec3 p,int n){return vec3(fbm(p,n),fbm(p+31.4,n),fbm(p+67.9,n));}
`;

const FULL_VS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

// ---------- surface painters: vec4 bake(p) returns colour (sRGB) and height ----------
const BAKE_HEAD = NOISE + `
varying vec2 vUv;
uniform vec4 uB[18];uniform float uW[18];uniform int uN;
uniform vec4 uRay[4];uniform vec3 uC[4];uniform vec4 uP;
const float PI=3.14159265;
float blobs(vec3 p){float s=0.;for(int i=0;i<18;i++){if(i>=uN)break;float d=distance(p,uB[i].xyz)/uB[i].w;s+=uW[i]*exp(-d*d*1.4);}return s;}
// craters: x height, y brightness
vec2 crater(vec3 p,float dens){
  ivec3 b=ivec3(floor(p-.5));vec2 o=vec2(0.);
  for(int i=0;i<8;i++){
    ivec3 c=b+ivec3(i&1,(i>>1)&1,i>>2);vec3 r=h3(c);
    if(r.x<dens){
      vec3 k=vec3(c)+.5+(h3(c+ivec3(77))-.5)*.4;float R=mix(.1,.42,r.y*r.y),d=length(p-k)/R;
      float bowl=max(min(d*d-1.,0.),-.75)*.75,rim=.42*exp(-14.*(d-1.)*(d-1.));
      o.x+=(bowl+rim)*R*2.;o.y+=(r.z-.35)*smoothstep(1.5,.6,d)*.5;
    }
  }return o;}
float rays(vec3 p){
  float s=0.;
  for(int i=0;i<4;i++){
    if(uRay[i].w<=0.)continue;
    vec3 n=uRay[i].xyz,t=normalize(cross(abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.),n)),b=cross(n,t);
    vec2 q=vec2(dot(p,t),dot(p,b));float d=distance(p,n)/uRay[i].w,a=atan(q.y,q.x);
    float f=pow(max(0.,.35+gn(vec3(cos(a)*7.,sin(a)*7.,float(i)*9.))),2.)+.4*pow(max(0.,gn(vec3(cos(a)*22.,sin(a)*22.,d*1.5+float(i)))),1.5);
    s+=f*exp(-d*1.6)*smoothstep(.03,.09,d)*1.5+.9*exp(-pow(d/.09,2.));
  }return min(s,1.4);}
vec4 bake(vec3 p);
void main(){float lon=(vUv.x-.5)*2.*PI,lat=(vUv.y-.5)*PI;gl_FragColor=bake(vec3(cos(lat)*cos(lon),sin(lat),-cos(lat)*sin(lon)));}
`;

const BAKE = {
  ROCK: `vec4 bake(vec3 p){
    vec3 w=p+.13*fbm3(p*2.2+3.,5);
    float big=fbm(w*uP.x+uP.y,7),fine=fbm(p*uP.x*9.,6),bl=blobs(w)+big*.3;
    float m=smoothstep(.22,.78,bl+fine*.12),br=smoothstep(.28,.55,-bl+big*.3);
    float h=big*.35+fine*.1-m*.12,fr=0.,f=2.6,a=.5;
    for(int i=0;i<7;i++){vec2 c=crater(p*f+float(i)*7.31,uP.y*(i<3?1.-.85*max(m,br):1.-.4*br));h+=c.x*a;fr+=c.y*mix(.5,1.,a);f*=1.87;a*=.6;}
    vec3 c=mix(uC[1],uC[2],smoothstep(-.45,.5,big*1.3+fine*.7));
    c=mix(c,uC[0]*(1.+.35*fine),m*.8);c=mix(c,uC[3],br);
    c*=1.+fr*.2+fine*.16+clamp(h*.5,-.2,.2);
    c=mix(c,uC[3],clamp(rays(p)*uP.z,0.,1.)*.75);
    return vec4(c,clamp(.5+h*.3,0.,1.));}`,

  ICE: `vec4 bake(vec3 p){
    vec3 w=p+.2*fbm3(p*1.7,4);float big=fbm(w*2.,6),fine=fbm(p*17.,5),l=0.,f=1.6*uP.x;
    for(int i=0;i<5;i++){float g=abs(gn(w*f+float(i)*13.7));l=max(l,smoothstep(.026/(1.+float(i)*.3),.004,g)*(1.-float(i)*.13));f*=1.55;}
    l*=uP.y*smoothstep(-.35,.25,gn(p*2.3+5.)+.15);
    vec3 c=mix(uC[1],uC[2],smoothstep(-.35,.35,big+fine*.3));
    c=mix(c,uC[0],l*.75);c=mix(c,mix(uC[0],uC[1],.45),smoothstep(.12,.5,gn(w*3.1+9.))*.45*uP.y);
    c*=1.+fine*.12;
    return vec4(c,clamp(.5+big*.12+fine*.12+l*.12,0.,1.));}`,

  IO: `vec4 bake(vec3 p){
    vec3 w=p+.16*fbm3(p*2.5,5);float big=fbm(w*2.4,6),fine=fbm(p*14.,5);
    vec3 c=mix(vec3(.86,.76,.45),vec3(.93,.90,.74),smoothstep(-.3,.35,big));
    c=mix(c,vec3(.80,.55,.25),smoothstep(.55,.95,abs(p.y)+big*.3)*.85);
    c=mix(c,vec3(.75,.42,.20),smoothstep(.15,.45,gn(w*4.+8.))*.5);
    float s=0.,ring=0.;
    for(int k=0;k<3;k++){float f=4.+float(k)*3.5;vec3 q=p*f+float(k)*5.;ivec3 b=ivec3(floor(q-.5));
      for(int i=0;i<8;i++){ivec3 g=b+ivec3(i&1,(i>>1)&1,i>>2);vec3 r=h3(g);if(r.x<.3){vec3 o=vec3(g)+.5+(h3(g+ivec3(9))-.5)*.4;float d=length(q-o+.12*gn(q*4.));s=max(s,smoothstep(.15+.1*r.y,.05,d));ring=max(ring,exp(-pow((d-.34)*9.,2.))*step(.62,r.z));}}}
    c=mix(c,vec3(.82,.36,.16),ring*.6);c=mix(c,vec3(.15,.10,.07),s*.92);
    return vec4(c*(1.+fine*.14),clamp(.5+fine*.12-s*.12,0.,1.));}`,

  HAZE: `vec4 bake(vec3 p){
    float lat=asin(p.y);vec3 q=p;float t=.9*cos(lat*2.);q.xz=mat2(cos(t),-sin(t),sin(t),cos(t))*q.xz;
    q+=.35*fbm3(q*vec3(1.2,2.4,1.2)*uP.x,5);
    float a=fbm(q*vec3(1.1,3.6,1.1)*uP.x+4.,7),b=fbm(q*vec3(2.,9.,2.)*uP.x+a*2.,6);
    float v=.52+(a*.9+b*.5)*uP.y;v-=.12*uP.y*smoothstep(.7,1.4,abs(lat));
    vec3 c=v<.5?mix(uC[0],uC[1],smoothstep(0.,.5,v)):mix(uC[1],uC[2],smoothstep(.5,1.,v));
    return vec4(c,.5);}`,

  MARS: `vec4 bake(vec3 p){
    float lat=asin(p.y),lon=atan(-p.z,p.x);
    vec3 w=p+.17*fbm3(p*2.9,7);float big=fbm(w*2.1,7),fine=fbm(p*15.,7),str=fbm(w*vec3(5.,9.,5.)+big*2.,7);
    float bl=blobs(w)*1.2+big*.8+str*.8,d=smoothstep(.26,.86,bl),br=smoothstep(.3,.8,-bl);
    vec3 c=mix(vec3(.60,.38,.27),vec3(.77,.56,.42),smoothstep(-.45,.5,big*1.1+fine*.16+str*.45));
    c=mix(c,vec3(.30,.21,.18),d*.85);c=mix(c,vec3(.86,.69,.54),br*.7);
    float h=big*.25+fine*.12+br*-.12,f=3.4,a=.4;
    float south=smoothstep(.35,-.25,p.y+big*.4);
    for(int i=0;i<6;i++){vec2 k=crater(p*f+float(i)*5.7,.62*mix(.25,1.,south));h+=k.x*a;c*=1.+k.y*.09;f*=1.9;a*=.6;}
    for(int i=0;i<4;i++){float dd=distance(p,uRay[i].xyz)/uRay[i].w;h+=.55*exp(-dd*dd*3.)-.3*exp(-dd*dd*160.);c=mix(c,vec3(.68,.47,.35),exp(-dd*dd*3.)*.6);}
    float L=degrees(lon),B=degrees(lat),vx=smoothstep(-96.,-82.,L)*smoothstep(-34.,-48.,L);
    float vy=B+7.+(L+65.)*.13+gn(vec3(L*.13,2.,0.))*3.5+fine*2.;float cut=vx*(smoothstep(2.6,1.,abs(vy))+.5*smoothstep(1.4,.5,abs(vy-3.8+gn(vec3(L*.2,7.,0.))*2.)));
    h-=cut*.45;c=mix(c,vec3(.27,.13,.09),min(cut,1.)*.72);
    float n=smoothstep(1.36,1.42,lat+big*.07+.02*gn(vec3(lat*90.,lon*2.,1.))),s=smoothstep(-1.42,-1.47,lat+big*.06);
    c=mix(c,vec3(.95,.94,.93),max(n,s));
    c*=1.+fine*.18;
    return vec4(c,clamp(.5+h*.35,0.,1.));}`,

  GAS: `uniform sampler2D tLut;uniform vec4 uG;uniform vec4 uSp[9];uniform vec4 uSc[9];uniform float uHex;
  vec4 bake(vec3 p){
    float lat=asin(p.y),lon=atan(-p.z,p.x),cl=cos(lat),push=0.;
    float t=gn(vec3(0.,lat*13.,uG.w))*3.+gn(vec3(4.,lat*31.,uG.w))*1.2;
    vec3 col0=vec3(0.);float mk=0.,turb=1.;
    vec3 q=p;q.xz=mat2(cos(t),-sin(t),sin(t),cos(t))*q.xz;
    vec3 s1=q*vec3(3.2,13.,3.2)+uG.w;float n1=fbm(s1,5);
    vec3 s2=q*vec3(7.,24.,7.)+n1*2.2;float n2=fbm(s2,6);
    vec3 s3=q*vec3(15.,60.,15.)+vec3(n2*3.,n1*3.,n2*2.);float n3=fbm(s3,6);
    for(int i=0;i<9;i++){
      if(uSp[i].z<=0.)continue;
      float dx=mod(lon-uSp[i].x+PI,2.*PI)-PI;dx*=cl;float dy=lat-uSp[i].y;vec2 e=vec2(dx/uSp[i].z,dy/uSp[i].w);float d=length(e);
      push-=dy*exp(-d*d*.45)*.75*step(.6,uSc[i].w+.2);
      float an=atan(e.y,e.x)+4.5*exp(-d*1.1);vec3 sw=vec3(d*cos(an),d*sin(an),float(i)*3.);
      float sn=fbm(sw*2.6,5);float in_=smoothstep(1.12,.72,d+sn*.16)*uSc[i].w;
      vec3 k=uSc[i].rgb*(1.+sn*.42);k=mix(k*1.12,k*.86,smoothstep(.0,.9,sin(d*11.+sn*5.)*.5+.5)*.55);
      col0=mix(col0,k,in_);mk=max(mk,in_);
      // bright collar around the storm and a churned wake to its west
      float col=exp(-pow((d-1.28)*3.6,2.))*uSc[i].w*step(.09,uSp[i].z);mk=max(mk,col*.55);col0=mix(col0,vec3(.95,.89,.78),col*(1.-in_));
      if(uSp[i].z>.09)turb+=2.3*smoothstep(0.,.25,-dx)*smoothstep(1.3,.3,-dx)*exp(-pow((dy-.10)/.075,2.));
    }
    float band=1.+.9*exp(-pow((lat-.13)/.07,2.))+.7*exp(-pow((lat+.3)/.1,2.));
    float L=lat+push+uG.x*cl*band*turb*(n1*.42+n2*.34+n3*.2);
    vec3 c=texture(tLut,vec2(L/PI+.5,.5)).rgb;
    c*=1.+uG.z*(n2*.55+n3*.5)*(.7+.3*turb);
    // blue-grey festoons hanging off the equatorial belt
    c=mix(c,c*vec3(.66,.72,.82),uG.z*1.4*smoothstep(.12,.42,n1+n2*.4)*exp(-pow((lat-.095)/.045,2.)));
    c=mix(c,col0,mk);
    if(uHex>0.){float a=mod(lon,PI/3.)-PI/6.,r=(PI*.5-lat)*cos(a)/cos(PI/6.);c=mix(c,c*vec3(.72,.84,.92),smoothstep(.215,.2,r));c*=1.-.3*exp(-pow((r-.21)/.008,2.));c=mix(c,vec3(.20,.24,.27),smoothstep(.05,.015,r)*.8);}
    return vec4(c,.5);}`,

  EARTH: `uniform sampler2D tLand,tSoft;
  vec4 bake(vec3 p){
    float lat=asin(p.y),al=abs(lat);vec2 uv=vUv+vec2(gn(p*60.),gn(p*60.+9.))*vec2(.0009,.0011)+vec2(gn(p*170.),gn(p*170.+5.))*vec2(.0004,.0005);
    float land=smoothstep(.42,.58,texture(tLand,uv).r),soft=texture(tSoft,vUv).r;
    vec3 w=p+.06*fbm3(p*5.,6);float n=fbm(w*4.,7),fine=fbm(p*26.,7);
    float mt=0.;for(int i=0;i<4;i++)mt=max(mt,exp(-pow(distance(p,uRay[i].xyz)/uRay[i].w,2.)));
    float ridge=rid(w*11.,7);float hh=land*(.10+.28*max(0.,n)+mt*.55*ridge+.12*ridge*ridge);
    float bl=blobs(w)+n*.38,dr=smoothstep(.32,.75,bl),wet=smoothstep(.3,.7,-bl);
    vec3 grass=mix(vec3(.34,.38,.19),vec3(.46,.45,.26),smoothstep(-.3,.3,n+fine*.4));
    vec3 forest=mix(vec3(.13,.21,.10),vec3(.21,.29,.14),smoothstep(-.3,.3,fine));
    vec3 desert=mix(vec3(.72,.55,.36),vec3(.86,.73,.53),smoothstep(-.35,.35,n*.6+fine*.7));
    vec3 c=mix(grass,forest,smoothstep(-.1,.3,n+.25-abs(al-.95)*1.2));
    c=mix(c,vec3(.09,.19,.08)*(1.+fine*.5),wet);c=mix(c,desert,dr);
    c=mix(c,vec3(.42,.39,.31),smoothstep(1.05,1.2,al+n*.12)*.8);
    c=mix(c,vec3(.40,.33,.26)*(1.+fine*.5),smoothstep(.30,.52,hh)*.75);
    float snow=max(smoothstep(1.13,1.27,al+n*.16),smoothstep(.40,.56,hh+al*.12-.05));
    snow=max(snow,smoothstep(.45,.6,exp(-pow(distance(p,uB[17].xyz)/uB[17].w,2.))+n*.12));
    c=mix(c,vec3(.93,.95,.97),snow);
    float sh=smoothstep(.02,.5,soft+n*.05);
    vec3 sea=mix(vec3(.018,.065,.17),vec3(.03,.13,.27),smoothstep(-.4,.5,n+.3*cos(lat*2.)));
    sea=mix(sea,vec3(.07,.33,.40),pow(sh,2.2)*.75*smoothstep(1.15,.3,al));
    float ice_=smoothstep(1.33,1.40,lat+n*.12);sea=mix(sea,vec3(.88,.92,.95),max(ice_,smoothstep(-1.18,-1.24,lat+n*.1)*.75));
    return vec4(mix(sea,c*(1.+fine*.18),land),clamp(land*(.25+hh+fine*.05),0.,1.));}`,

  // clouds, city lights, open water
  EARTH2: `uniform sampler2D tLand,tCity;uniform vec4 uCy[8];
  vec4 bake(vec3 p){
    float lat=asin(p.y);vec3 q=p;
    for(int i=0;i<8;i++){vec3 n=uCy[i].xyz;float d=distance(p,n)/uCy[i].w,a=(n.y>0.?1.:-1.)*3.4*exp(-d*d*1.6);q=mix(q,q*cos(a)+cross(n,q)*sin(a)+n*dot(n,q)*(1.-cos(a)),1.);}
    vec3 w=q+.22*fbm3(q*vec3(2.2,3.,2.2)+5.,6);
    float a=fbm(w*vec3(2.6,4.4,2.6),8),b=fbm(w*vec3(8.,12.,8.)+a*2.5,8),e=fbm(q*38.+b*3.,6);
    float cov=.12+.13*cos(lat*6.)-.16*exp(-pow((abs(lat)-.42)/.16,2.))+.12*smoothstep(.7,1.,abs(lat));
    float v=a*.95+b*.55+cov;float c=smoothstep(.02,.52,v)*(.72+.6*b+.5*e);c+=.28*smoothstep(.12,.42,e+b*.5)*smoothstep(-.15,.1,v);
    float land=smoothstep(.45,.55,texture(tLand,vUv).r);
    float ct=texture(tCity,vUv).r;float sp=smoothstep(.05,.5,fbm(p*95.,4)+.1),big=smoothstep(.0,.5,fbm(p*30.,5));
    float l=land*(ct*ct*1.5+ct*(.12+sp*1.1)*(.35+big));
    float ice_=max(smoothstep(1.33,1.4,lat),smoothstep(-1.15,-1.2,lat));
    return vec4(clamp(c,0.,1.),clamp(l,0.,1.),(1.-land)*(1.-ice_),1.);}`,
};

// ---------- night sky, one cube face at a time ----------
const SKY_FS = NOISE + `
varying vec2 vUv;uniform int uFace;uniform mat3 uGal;uniform vec4 uS[100];uniform vec3 uSC[100];uniform int uSN;uniform vec3 uCloud[3];
void main(){
  vec2 q=vUv*2.-1.;vec3 d=uFace==0?vec3(1.,-q.y,-q.x):uFace==1?vec3(-1.,-q.y,q.x):uFace==2?vec3(q.x,1.,q.y):uFace==3?vec3(q.x,-1.,-q.y):uFace==4?vec3(q.x,-q.y,1.):vec3(-q.x,-q.y,-1.);
  d=normalize(d);vec3 g=uGal*d;   // x toward the galactic centre, z toward the galactic pole
  float b=asin(clamp(g.z,-1.,1.)),l=atan(g.y,g.x),cl=.5+.5*cos(l);
  vec3 w=g+.12*fbm3(g*2.5,5);float n=fbm(w*3.,7),f=fbm(w*9.,7);
  float th=.055+.075*cl*cl,bb=b+.03*gn(g*1.7);
  float disc=exp(-abs(bb)/th*1.15)*(.28+.72*cl),bul=exp(-(l*l/.16+bb*bb/.030))*1.1+.35*exp(-(l*l/.7+bb*bb/.06));
  float br=disc*(.75+n*1.3+f*.7)+bul*(.9+.5*n);br=max(br,0.);
  float dust=smoothstep(.40,.74,rid(w*vec3(3.2,3.2,7.)+2.,7)+.12*n)*exp(-pow((bb-.012*sin(l*3.))/(.075+.05*cl),2.));
  dust=max(dust,.85*exp(-pow((bb+.012+.03*gn(g*4.))/.022,2.))*smoothstep(-.35,.2,gn(g*3.)+.25)*(.4+.6*cl));
  br*=1.-.88*clamp(dust*1.35,0.,1.);
  br=pow(br,1.35)*(.72+.75*smoothstep(-.1,.35,f+n*.5));
  vec3 c=mix(vec3(.55,.66,1.),vec3(1.,.80,.60),clamp(cl*cl*.55+bul*.5,0.,1.))*br*.066;
  c+=vec3(.95,.25,.35)*pow(max(0.,gn(w*7.+3.)-.22),1.6)*disc*.22;
  c+=vec3(.25,.45,1.)*pow(max(0.,gn(w*5.+13.)-.2),1.7)*disc*.13;
  c+=vec3(.0035,.0045,.0085)*(1.+n);
  for(int i=0;i<3;i++){float dd=distance(d,uCloud[i])/(i==0?.075:i==1?.035:.02);c+=vec3(.75,.80,1.)*.03*exp(-dd*dd)*(.7+1.3*max(0.,fbm(d*38.,5)+.3));}
  for(int i=0;i<100;i++){if(i>=uSN)break;float a=distance(d,uS[i].xyz);c+=uSC[i]*(exp(-a*a/(.0011*.0011))*uS[i].w+exp(-a/.004)*uS[i].w*.02);}
  gl_FragColor=vec4(sqrt(min(c/4.,1.)),1.);
}`;

// ---------- planets ----------
const PLANET_VS = `
varying vec3 vP,vN,vW;varying vec2 vUv;uniform float uOb,uLump;
// small moons are lumpy, not round
float lum(vec3 p){return sin(p.x*2.1+1.3)*sin(p.y*2.7+.4)+.6*sin(p.z*3.3+p.x*2.)*cos(p.y*1.9)+.35*sin(p.x*5.+p.z*4.);}
void main(){
  vec3 p=position;float k=1.+uLump*lum(p);vP=p;vUv=uv;
  vec3 n=normalize(vec3(p.x,p.y*uOb,p.z));
  if(uLump>0.){vec3 t=normalize(cross(vec3(.01,1.,.02),p)),b=cross(p,t);float e=.03;n=normalize(p-uLump*((lum(normalize(p+t*e))-lum(p))/e*t+(lum(normalize(p+b*e))-lum(p))/e*b));}
  mat3 r=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz));
  vN=r*n;vec4 w=modelMatrix*vec4(p*k,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
}`;

const PLANET_FS = `
varying vec3 vP,vN,vW;varying vec2 vUv;
uniform sampler2D tMap,tMap2,tRing;uniform vec3 uSun,uSunCol,uAtm;uniform vec2 uTex;uniform float uAtmK,uBump,uRock,uRing,uCloud,uOb,uFill;uniform mat3 uAx;uniform vec3 uSunL,uMoon;uniform float uDry;
#ifdef XO
uniform vec3 uHot;uniform vec4 uHk;   // heat of its own: everywhere, on the day side, through cracks; w: seas that glint
#endif
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
void main(){
  vec3 p=normalize(vP),N=normalize(vN),Vd=normalize(cameraPosition-vW),n=N;
  vec4 m=texture(tMap,vUv);vec3 alb=lin(m.rgb);
  vec3 T=normalize(cross(vec3(0.,1.,0.),p)+vec3(1e-5,0.,0.)),B=cross(p,T);
  vec3 T2=normalize(uAx*T),B2=normalize(uAx*B);
  if(uBump>0.){
    float cl=max(.12,sqrt(1.-p.y*p.y));
    float hx=texture(tMap,vUv+vec2(uTex.x,0.)).a-texture(tMap,vUv-vec2(uTex.x,0.)).a,hy=texture(tMap,vUv+vec2(0.,uTex.y)).a-texture(tMap,vUv-vec2(0.,uTex.y)).a;
    n=normalize(N-uBump*(hx/(uTex.x*12.566*cl)*T2+hy/(uTex.y*6.283)*B2));
  }
  float nl0=dot(N,uSun),nl=dot(n,uSun),nv=max(dot(N,Vd),0.),dif;
  if(uRock>0.)dif=max(nl,0.)/(max(nl,0.)+max(dot(n,Vd),0.)*.65+.28)*1.25;else dif=max(nl,0.);
  dif*=smoothstep(-.06,.12,nl0);
  // eclipses use the Moon's true place, measured in Earth radii from Earth's centre
  vec3 ecl=vec3(1.);
  #ifdef EARTH
    {vec3 q=uMoon-N;float k=dot(q,uSun),d=length(q-uSun*k);if(k>0.)ecl=vec3(mix(.025,1.,pow(smoothstep(.012,.54,d),.8)));}
  #endif
  #ifdef LUNA
    {vec3 q=uMoon+N*.2725;float k=dot(q,uSun),d=length(q-uSun*k);if(k<0.)ecl=mix(vec3(.16,.036,.012)*(.45+d),vec3(1.),smoothstep(.70,.76,d)*(.45+.55*smoothstep(.74,1.28,d)));}
  #endif
  vec3 col;float amb=.004+uFill*nv;
  #ifdef EARTH
    vec4 g=texture(tMap2,vUv)*vec4(1.,1.-uDry,1.-uDry,1.);
    vec3 cv=texture(tMap2,vUv+vec2(uCloud,0.)).rgb;float cl_=cv.r*(1.-uDry);
    alb=mix(alb,vec3(.42,.27,.17)*(.55+1.5*m.a+.5*dot(alb,vec3(.33))),uDry);   // once the seas have gone
    vec2 so=vec2(dot(uSun,T2),dot(uSun,B2))*.0022;
    float shd=texture(tMap2,vUv+vec2(uCloud,0.)+so).r;
    vec3 H=normalize(uSun+Vd);float nh=max(dot(N,H),0.),fr=pow(1.-max(dot(H,Vd),0.),5.);
    float spec=g.b*(pow(nh,70.)*.42+pow(nh,14.)*.10)*(.3+2.4*fr)*smoothstep(0.,.15,nl0);
    col=alb*(dif*(1.-.55*shd)*ecl+amb)+vec3(1.,.93,.80)*spec*ecl*(1.-cl_)*1.4;
    float cd=max(dot(N,uSun),0.)*smoothstep(-.08,.14,nl0);
    vec3 cc=mix(vec3(1.,.55,.32),vec3(1.),smoothstep(.0,.28,nl0))*(cd*.92*ecl+amb);
    col=mix(col,cc,cl_*.94);
    float ng=smoothstep(.06,-.14,nl0);
    col=col*uSunCol+vec3(1.,.66,.30)*g.g*g.g*ng*(1.-.75*cl_)*1.5+vec3(.02,.035,.07)*ng*(cl_*.10+.03);
  #else
    #ifdef SOFT
      dif=pow(max(nl0*.94+.06,0.),.85)*smoothstep(-.1,.2,nl0);dif*=mix(.72,1.,pow(nv,.35));
    #endif
    if(uRing>0.){vec3 s=uSunL;vec3 w=vP*vec3(1.,1./uOb,1.);float t=-w.y/s.y;if(t>0.){vec3 q=w+s*t;float R=length(q.xz);float d=texture(tRing,vec2((R-1.)/1.5,.5)).a;dif*=1.-.9*d*step(1.05,R)*step(R,2.45);}}
    col=alb*(dif*ecl+amb)*uSunCol;
  #endif
  float rim=pow(1.-nv,2.6);
  col+=uAtm*uAtmK*uSunCol*rim*(smoothstep(-.18,.35,nl0)*.75);
  col=mix(col,uAtm*uSunCol*smoothstep(-.12,.4,nl0)*ecl,clamp(uAtmK*.13*(1.-nv*.86),0.,.5));
  #ifdef XO
    if(uHk.w>0.){vec3 H=normalize(uSun+Vd);col+=uSunCol*(pow(max(dot(N,H),0.),60.)*.5+pow(max(dot(N,H),0.),12.)*.08)*step(m.a,.31)*uHk.w*smoothstep(0.,.15,nl0);}
    float cr=1.-m.a;col+=uHot*(uHk.x*(.55+.45*nv)*(.35+1.3*dot(m.rgb,vec3(.4)))+uHk.y*pow(clamp(nl0*.55+.45,0.,1.),2.6)+uHk.z*cr*cr*cr*2.2);
  #endif
  gl_FragColor=vec4(col*1.25,1.);
}`;

// thin shell of air around a planet
const ATM_FS = `
varying vec3 vP,vN,vW;uniform vec3 uSun,uSunCol,uAtm,uCtr;uniform float uAtmK,uIn,uOut;
void main(){
  vec3 rd=normalize(vW-cameraPosition),oc=cameraPosition-uCtr;float t=-dot(oc,rd);vec3 pc=oc+rd*t;float b=length(pc)/uIn;
  float h=(uOut/uIn-1.);if(b<.985)discard;
  float d=b<1.?1.:exp(-(b-1.)/h*4.2)*smoothstep(1.+h,1.+h*.55,b);d*=smoothstep(.985,1.,b);
  vec3 n=normalize(pc);float s=dot(n,uSun);
  vec3 c=mix(uAtm*vec3(1.5,.72,.42),uAtm,smoothstep(-.05,.35,s));
  gl_FragColor=vec4(c*uSunCol*d*uAtmK*smoothstep(-.28,.3,s)*1.15,0.);
}`;

const RING_VS = `varying vec3 vP,vW;void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const RING_FS = `
varying vec3 vP,vW;uniform sampler2D tRing;uniform vec3 uSunL,uSunCol,uCamL;uniform float uOb;
void main(){
  float r=length(vP.xz);if(r<1.05||r>2.48)discard;
  vec4 m=texture(tRing,vec2((r-1.)/1.5,.5));if(m.a<.004)discard;
  vec3 v=normalize(uCamL-vP);float lit=sign(uSunL.y)*sign(v.y);
  float el=abs(uSunL.y),tau=-log(1.-min(m.a,.985));
  float fwd=pow(max(dot(-v,uSunL),0.),6.);
  float br=lit>0.?.55+.45*sqrt(el):(.10+.75*exp(-tau*1.1))*(.6+.6*sqrt(el))+fwd*.8*exp(-tau);
  vec3 sl=normalize(uSunL*vec3(1.,uOb,1.));float k=dot(vP,sl),b=length(vP-sl*k);
  float sh=k<0.?smoothstep(.985,1.012,b):1.;
  float a=1.-pow(1.-m.a,1./max(abs(v.y),.18));
  vec3 c=pow(m.rgb,vec3(2.2))*uSunCol*(br*sh*1.35+.004);
  gl_FragColor=vec4(c*a,a);
}`;

// ---------- Sun ----------
const SUN_FS = NOISE + `
varying vec3 vP,vN,vW;uniform float uT,uMono;uniform vec3 uTint;
void main(){
  vec3 p=normalize(vP);float mu=max(dot(normalize(vN),normalize(cameraPosition-vW)),0.);
  vec3 w=p*4.+.35*fbm3(p*6.+uT*.03,3);float a=fbm(w+vec3(0.,uT*.02,0.),5),g=1.-abs(gn(p*38.+vec3(uT*.12)+a*3.)),g2=1.-abs(gn(p*90.-vec3(uT*.2)));
  float lat=abs(p.y),sp=smoothstep(.36,.52,fbm(p*3.6+8.,4)+.12)*smoothstep(.62,.42,lat)*smoothstep(.03,.12,lat);
  float fil=pow(max(0.,1.-abs(gn(p*7.+a*2.+uT*.015))*2.6),4.);
  float v=.50+a*.55+(g*g-.55)*.42+(g2-.6)*.18+fil*.25;v*=1.-.72*sp;
  float ld=.32+.68*pow(mu,.55);
  vec3 c=mix(vec3(.85,.14,.015),vec3(1.,.50,.12),smoothstep(.0,.55,v));c=mix(c,vec3(1.,.86,.55),smoothstep(.45,1.15,v));
  c=mix(c,dot(c,vec3(.4,.4,.2))*uTint,uMono);   // older or younger Suns glow in another colour
  gl_FragColor=vec4(c*ld*(1.1+v*1.7),1.);
}`;
const GLOW_VS = `varying vec2 vQ;uniform float uSize;uniform vec3 uCtr;
void main(){vQ=position.xy;vec4 c=viewMatrix*vec4(uCtr,1.);c.xy+=position.xy*uSize;gl_Position=projectionMatrix*c;}`;
const GLOW_FS = NOISE + `
varying vec2 vQ;uniform float uT,uR,uK;uniform vec3 uCol;
void main(){
  float r=length(vQ);if(r>1.)discard;float a=atan(vQ.y,vQ.x);float R=uR,x=max(r-R,0.)/(1.-R);
  vec3 q=vec3(cos(a),sin(a),0.);float s=.6+.75*gn(q*2.4+vec3(0.,0.,uT*.03))+.55*gn(q*7.+vec3(0.,0.,uT*.05-r*1.5))+.3*gn(q*19.+vec3(0.,0.,-r*2.));
  float g=exp(-x*17.)*.75+exp(-x*7.)*.20*max(s,0.)+.020/(x*9.+.12)*.45;g*=pow(1.-r,1.6);
  gl_FragColor=vec4(uCol*g*uK,0.);
}`;

// ---------- orbit lines: a ribbon that starts at the planet and fades back along its path ----------
const LINE_VS = `
attribute float side;uniform vec3 uP,uQ,uC,uOff;uniform float uE,uE0,uK,uPow,uPx,uDir;varying float vS;varying vec3 vW;
vec3 at(float E){vec3 q=uP*(cos(E)-uE)+uQ*sin(E)+uOff;return uC+q*(uK*pow(max(length(q),1e-9),uPow-1.));}
void main(){
  float u=position.x,s=u-sin(6.2831853*u)*.143;vS=s;float E=uE0-uDir*6.2831853*s,h=.004+.02*s*(1.-s);
  vec3 a=at(E),b=at(E+h);vW=a;
  vec4 va=viewMatrix*vec4(a,1.);vec3 t=(viewMatrix*vec4(b-a,0.)).xyz;vec3 n=normalize(cross(t,va.xyz));
  va.xyz+=n*side*uPx*max(-va.z,0.);gl_Position=projectionMatrix*va;
}`;
const LINE_FS = `varying float vS;varying vec3 vW;uniform vec3 uCol;uniform float uA;uniform vec4 uClip;
void main(){if(dot(vW,uClip.xyz)<uClip.w)discard;gl_FragColor=vec4(uCol*uA*(.16+.95*pow(1.-vS,3.)),0.);}`;

// ---------- asteroid belt and Kuiper belt: every rock follows its own Kepler orbit ----------
const BELT_VS = `
attribute vec4 el;attribute vec3 el2;uniform float uD,uK,uPow,uPx,uA;uniform vec3 uC;varying float vA;varying vec3 vW;varying float vC;
void main(){
  float a=el.x,e=el.y,inc=el.z,node=el.w,w=el2.x,M=el2.y+uD*.01720209895*pow(a,-1.5);M=mod(M,6.2831853);
  float E=M+e*sin(M)*(1.+e*cos(M));vec2 q=vec2(a*(cos(E)-e),a*sqrt(1.-e*e)*sin(E));float c=cos(w),s=sin(w);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);
  vec3 p=vec3(q.x,q.y*cos(inc),q.y*sin(inc));c=cos(node);s=sin(node);p=vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);p=vec3(p.x,p.z,-p.y);
  vec3 P=uC+p*uK*pow(length(p),uPow-1.);vW=P;vec4 v=viewMatrix*vec4(P,1.);gl_Position=projectionMatrix*v;
  float sz=el2.z*uPx/max(-v.z,.001);vA=min(1.,sz*sz)*uA;vC=fract(el2.y*7.);gl_PointSize=clamp(sz,1.3,5.);
}`;
const BELT_FS = `varying float vA,vC;varying vec3 vW;uniform vec3 uCol;uniform vec4 uClip;void main(){if(dot(vW,uClip.xyz)<uClip.w)discard;vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;gl_FragColor=vec4(uCol*mix(.6,1.2,vC)*vA*(1.-d),0.);}`;

// ---------- spacecraft: small lit models with a colour per vertex ----------
const PROBE_VS = `attribute vec3 color;varying vec3 vN,vC,vW;
void main(){vC=color;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const PROBE_FS = `varying vec3 vN,vC,vW;uniform vec3 uSun;uniform float uFill;
void main(){vec3 N=normalize(vN)*(gl_FrontFacing?1.:-1.),V=normalize(-vW);float d=max(dot(N,uSun),0.);float s=pow(max(dot(N,normalize(uSun+V)),0.),40.);
  gl_FragColor=vec4(vC*vC*(d*1.02+uFill+uFill*max(dot(N,V),0.))+vec3(1.,.96,.88)*s*.35*step(.01,d),1.);}`;

// ---------- flight trails: a ribbon through points that the page places every frame ----------
const TRAIL_VS = `attribute vec3 nxt;attribute float side,al;uniform float uPx;varying float vA;varying vec3 vW;
void main(){vA=al;vW=position;vec4 va=viewMatrix*vec4(position,1.);vec3 t=(viewMatrix*vec4(nxt-position,0.)).xyz,c=cross(t,va.xyz);float l=length(c);
  if(l>0.)va.xyz+=c/l*side*uPx*max(-va.z,0.);gl_Position=projectionMatrix*va;}`;
const TRAIL_FS = `varying float vA;varying vec3 vW;uniform vec3 uCol;uniform float uA;uniform vec4 uClip;
void main(){if(dot(vW,uClip.xyz)<uClip.w)discard;gl_FragColor=vec4(uCol*uA*vA,0.);}`;

// ---------- zones: the band where water can be liquid, and the edge of the Sun's wind ----------
const BAND_VS = `uniform float uR0,uR1;uniform vec3 uC;varying float vU,vT;varying vec3 vW;
void main(){float r=mix(uR0,uR1,position.x),a=position.y*6.2831853;vU=position.x;vT=a;vW=uC+vec3(cos(a)*r,0.,sin(a)*r);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const BAND_FS = `varying float vU,vT;varying vec3 vW;uniform vec3 uCol;uniform float uA;uniform vec4 uClip;
void main(){if(dot(vW,uClip.xyz)<uClip.w)discard;float e=smoothstep(0.,.2,vU)*smoothstep(1.,.75,vU),l=exp(-vU*60.)+exp(-(1.-vU)*60.);gl_FragColor=vec4(uCol*uA*(e*.085+l*.5),0.);}`;
const BUBBLE_VS = `varying vec3 vN,vW;void main(){vN=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const BUBBLE_FS = NOISE + `varying vec3 vN,vW;uniform vec3 uCol;uniform float uA;uniform vec4 uClip;
void main(){if(dot(vW,uClip.xyz)<uClip.w)discard;vec3 n=normalize(vN);float f=1.-abs(dot(n,normalize(vW)));gl_FragColor=vec4(uCol*uA*(pow(f,5.)*.9+.03+.05*max(0.,gn(n*5.))),0.);}`;

// ---------- constellation figures, drawn on the far sky ----------
const FIG_VS = `uniform float uR,uPt;attribute float mag;varying float vM;void main(){vM=mag;gl_Position=projectionMatrix*viewMatrix*vec4(position*uR,1.);gl_PointSize=uPt;}`;
const FIG_FS = `uniform vec3 uCol;uniform float uA;void main(){
  #ifdef DOT
    vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;gl_FragColor=vec4(uCol*uA*(1.-d),0.);
  #else
    gl_FragColor=vec4(uCol*uA,0.);
  #endif
}`;

// ---------- comet tail ----------
const TAIL_VS = `uniform vec3 uA,uB;uniform float uW;varying vec2 vQ;
void main(){vQ=position.xy;float t=position.y;vec3 p=mix(uA,uB,t);vec4 v=viewMatrix*vec4(p,1.);vec3 d=(viewMatrix*vec4(uB-uA,0.)).xyz;vec3 n=normalize(cross(d,v.xyz)+vec3(1e-6));
v.xyz+=n*position.x*uW*(.10+.9*pow(t,.8));gl_Position=projectionMatrix*v;}`;
const TAIL_FS = NOISE + `varying vec2 vQ;uniform vec3 uCol;uniform float uK,uT;
void main(){float x=vQ.x,t=vQ.y;float f=exp(-x*x*5.)*pow(1.-t,1.7)*(1.+.8*exp(-t*14.));f*=.75+.6*gn(vec3(x*5.,t*3.-uT*.25,2.))*t*2.;f*=smoothstep(-.004,.006+.09*x*x,t);gl_FragColor=vec4(uCol*max(f,0.)*uK,0.);}`;

// ---------- compositing, and light bending around the black hole ----------
// Distances are in Schwarzschild radii. Close in, each ray is integrated with
// a = −3/2 h² x / r⁵, which reproduces null geodesics of the Schwarzschild metric.
// Farther out the weak-field deflection formula takes over with no visible seam.
const LENS_FS = NOISE + `
varying vec2 vUv;
uniform sampler2D tBack,tFront;uniform samplerCube tSky;uniform mat3 uCam;uniform vec2 uTan,uShift;uniform float uPix,uSky;
#ifdef HOLE
uniform vec3 uBH;uniform float uRs,uBend,uT,uL,uDisk,uHot;uniform mat3 uFrame;
const float RI=2.6,RO=12.,RS=14.;
vec3 bbody(float t){t=clamp(t,.10,3.);   // t=1 is about 6500 K
  vec3 c=vec3(1.,pow(min(t,1.),.95),pow(min(t,1.),2.3));if(t>1.)c=vec3(pow(t,-.55),pow(t,-.32),1.);return c;}
float streak(vec3 q,float r,float ph){float a=atan(q.z,q.x)-ph;vec2 c=vec2(cos(a),sin(a));
  float n=fbm(vec3(c*2.2,r*2.3),4)+.55*fbm(vec3(c*5.5,r*7.5)+4.,4)+.3*gn(vec3(c*3.,r*24.));return n;}
vec4 disk(vec3 q,vec3 v){
  float r=length(q.xz);if(r<RI||r>RO)return vec4(0.);
  float om=.7071*pow(r,-1.5)*3.2,P=26.,t0=fract(uT/P),t1=fract(uT/P+.5);
  float n=mix(streak(q,r,om*P*t0),streak(q+vec3(0.,3.,0.),r,om*P*t1+1.7),abs(2.*t0-1.));
  float x=(r-RI)/(RO-RI),ed=smoothstep(0.,.07,x)*pow(1.-x,1.25);
  float dens=clamp(ed*(.95+n*1.15),0.,1.);
  vec3 tg=normalize(vec3(-q.z,0.,q.x));float be=sqrt(.5/(r-1.)),mu=dot(tg,-normalize(v));
  float dop=sqrt(1.-be*be)/(1.-be*mu),g=dop*sqrt(1.-1./r);g=mix(1.,g,uBend);
  float T=pow(RI/r,.75)*g*1.18*uHot;
  float I=pow(RI/r,1.45)*pow(g,2.4)*3.6*(.35+1.15*max(0.,.5+n));
  return vec4(bbody(T)*I*dens,clamp(dens*1.25,0.,.97));}
float fx(float X,float b){float R2=X*X+b*b;return X*(3.*b*b+2.*X*X)/(2.*R2*sqrt(R2));}
#endif
vec3 stars(vec3 d,float px,float dens){
  vec3 c=vec3(0.),a=abs(d);vec2 q;int f;
  if(a.x>=a.y&&a.x>=a.z){q=d.yz/a.x;f=d.x>0.?0:1;}else if(a.y>=a.z){q=d.xz/a.y;f=d.y>0.?2:3;}else{q=d.xy/a.z;f=d.z>0.?4:5;}
  float s=30.;
  for(int i=0;i<4;i++){
    vec2 g=q*s,id=floor(g);vec3 h=h3(ivec3(int(id.x),int(id.y),f*16+i)),k=h3(ivec3(int(id.x)+913,int(id.y)-77,f*16+i));
    if(h.x<.16+dens){vec2 o=fract(g)-.5-(h.yz-.5)*.7;float w=1.+dot(q,q);float r=length(o)/s/sqrt(w),z=max(px*.75,.00045);
      float m=(.006+1.7*pow(k.x,16.))*(i==0?1.7:i==1?1.:i==2?.7:.5);
      c+=mix(mix(vec3(1.,.62,.36),vec3(1.,.93,.84),smoothstep(0.,.45,k.y)),vec3(.62,.75,1.),smoothstep(.5,1.,k.y))*m*exp(-r*r/(z*z))*min(1.,(.0009*.0009)/(z*z)*1.6);}
    s*=1.95;}
  return c;}
vec3 sky(vec3 d,float px){vec3 m=textureLod(tSky,d,0.).rgb;m=m*m*4.;return (m+stars(d,px,min(.6,dot(m,vec3(2.6)))))*uSky;}
vec2 project(vec3 d,out float ok){vec3 c=transpose(uCam)*d;ok=step(c.z,-1e-4);vec2 q=c.xy/max(-c.z,1e-4)/uTan-uShift;ok*=smoothstep(1.02,.97,abs(q.x))*smoothstep(1.02,.97,abs(q.y));return q*.5+.5;}
void main(){
  vec3 rd=normalize(uCam*vec3((vUv*2.-1.+uShift)*uTan,-1.));
  vec4 front=texture(tFront,vUv);
#ifdef HOLE
  mat3 F=uFrame;vec3 o=F*(-uBH)/uRs,d=F*rd;float D=length(o),tc=-dot(o,d);vec3 pc=o+d*tc;float b=length(pc),tr=1.;
  vec3 glow=vec3(0.),dir=d,P=o;bool bent=false;
  float win=(1.-smoothstep(22.,60.,b))*uBend;
  if(b<RS&&(tc>0.||D<RS)){
    float Xi=-sqrt(max(RS*RS-b*b,0.));vec3 p=o,v=d;
    if(D>RS){p=o+d*(tc+Xi);v=normalize(d-normalize(pc)*(fx(Xi,b)-fx(-tc,b))/max(b,.05)*uBend);}
    vec3 hv=cross(p,v);float h2=dot(hv,hv)*1.5*uBend;bool cap=false;
    float r2=dot(p,p),r=sqrt(r2);vec3 a=-h2*p/(r2*r2*r);
    for(int i=0;i<210;i++){
      float dt=clamp(.085*r,.02,1.1)*(r<2.2?.6:1.);
      vec3 q=p;v+=a*dt*.5;p+=v*dt;r2=dot(p,p);r=sqrt(r2);a=-h2*p/(r2*r2*r);v+=a*dt*.5;
      if(uDisk>0.&&q.y*p.y<0.){vec3 x=mix(q,p,q.y/(q.y-p.y));vec4 k=disk(x,v)*uDisk;glow+=tr*k.rgb;tr*=1.-k.a;if(tr<.02)break;}
      if(r<1.){cap=true;break;}
      if(r>RS&&dot(p,v)>0.)break;
    }
    if(cap)tr=0.;
    v=normalize(v);float X=dot(p,v);vec3 n=p-v*X;float bo=max(length(n),.05);dir=normalize(v-n/bo*(1.-fx(X,bo))/bo*uBend);P=p;bent=true;
  }else if(win>0.){dir=normalize(d-normalize(pc)*(1.-fx(-tc,b))/b*win);if(tc>0.){P=pc;bent=true;}}
  // where the bent ray lands among objects behind the hole
  vec3 wd=transpose(F)*dir;float ok;vec2 uv=vUv;
  if(bent){vec3 hit=(P+dir*uL)-o;uv=project(normalize(transpose(F)*hit),ok);}else ok=1.;
  float px=clamp(length(fwidth(wd))*.7,uPix,.004);
  vec4 back=tr>0.?textureLod(tBack,uv,0.)*ok:vec4(0.);
  vec3 c=glow;if(tr>.003)c+=tr*(sky(wd,px)*(1.-back.a)+back.rgb);
#else
  vec4 back=texture(tBack,vUv);vec3 c=sky(rd,uPix)*(1.-back.a)+back.rgb;
#endif
  c=c*(1.-front.a)+front.rgb;
  gl_FragColor=vec4(min(c,vec3(60.)),1.);
}`;

const DOWN_FS = `varying vec2 vUv;uniform sampler2D t;uniform vec2 uTx;uniform float uFirst;
vec3 s(float x,float y){return texture(t,vUv+vec2(x,y)*uTx).rgb;}
float k(vec3 c){return 1./(1.+max(c.r,max(c.g,c.b)));}
void main(){vec3 a=s(-1.,-1.),b=s(1.,-1.),c=s(-1.,1.),d=s(1.,1.),e=s(0.,0.),f=s(-2.,0.),g=s(2.,0.),h=s(0.,-2.),i=s(0.,2.);vec3 o;
if(uFirst>0.){float ka=k(a),kb=k(b),kc=k(c),kd=k(d),ke=k(e);o=(a*ka+b*kb+c*kc+d*kd+e*ke)/(ka+kb+kc+kd+ke);float l=max(o.r,max(o.g,o.b));o*=smoothstep(.55,2.2,l)*.92+.05;}
else o=(a+b+c+d)*.155+e*.14+(f+g+h+i)*.06;
gl_FragColor=vec4(o,1.);}`;
const UP_FS = `varying vec2 vUv;uniform sampler2D t;uniform vec2 uTx;uniform float uK;
vec3 s(float x,float y){return texture(t,vUv+vec2(x,y)*uTx).rgb;}
void main(){vec3 o=s(0.,0.)*4.+(s(-1.,0.)+s(1.,0.)+s(0.,-1.)+s(0.,1.))*2.+s(-1.,-1.)+s(1.,-1.)+s(-1.,1.)+s(1.,1.);gl_FragColor=vec4(o/16.*uK,1.);}`;

const FINAL_FS = `varying vec2 vUv;uniform sampler2D t,tB;uniform float uExp,uT,uAsp,uWarp,uDim;uniform vec2 uMid;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 q=vUv-.5;vec3 c;
  if(uWarp>.001){vec2 d=q-uMid;c=vec3(0.);float j=h(gl_FragCoord.xy);for(int i=0;i<14;i++){float k=(float(i)+j)/14.;c+=texture(t,vUv-d*uWarp*.62*k).rgb*(1.6-1.2*k);}c/=14.;}else c=texture(t,vUv).rgb;
  c=(c+texture(tB,vUv).rgb*.34)*uDim;
  float v=dot(q*vec2(min(uAsp,1.6)/1.6,1.),q*vec2(min(uAsp,1.6)/1.6,1.));c*=uExp*(1.-v*.75);
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=clamp(c,0.,1.);
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
  c+=(h(gl_FragCoord.xy+fract(uT)*91.)-.5)*.016;gl_FragColor=vec4(c,1.);}`;
