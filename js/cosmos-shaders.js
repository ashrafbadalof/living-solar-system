// GLSL for everything beyond the solar system: imagined planet surfaces, galaxies and the star map.

// ---------- surfaces nobody has seen yet: painted from what is known (size and warmth) ----------
Object.assign(BAKE, {
  // molten rock: a crust of cooled plates, and a sea of magma where the star stands overhead (+x)
  LAVA: `vec4 bake(vec3 p){
    vec3 w=p+.22*fbm3(p*2.1+uP.w,5);float big=fbm(w*2.2+uP.w,6),fine=fbm(p*14.,5),s=1.,f=2.1*uP.x;
    for(int i=0;i<3;i++){s=min(s,abs(gn(w*f+float(i)*9.7))*(1.5+float(i)));f*=1.9;}
    float crack=smoothstep(.16,.0,s)*smoothstep(-.9,.5,p.x+big),sea=smoothstep(.0,.5,p.x+big*.8-uP.y);
    float hot=clamp(max(crack*.85,sea*(.72+.6*fine)),0.,1.);
    vec3 c=mix(uC[0],uC[1],smoothstep(-.4,.5,big+fine*.5));c*=1.-.7*hot;
    return vec4(c,1.-hot);}`,

  // seas, land, ice and cloud. uP: size of the lands, sea level, cold, does one side always face the star
  TERRA: `vec4 bake(vec3 p){
    vec3 o=uRay[0].xyz;float lat=abs(p.y);
    vec3 w=p+.17*fbm3(p*2.1+o,6);float big=fbm(w*uP.x+o,8),fine=fbm(p*13.+o,6),h=big+fine*.10-uP.y;
    float polar=smoothstep(.62,1.02,lat+uP.z+big*.3),night=smoothstep(.62-uP.z,.10-uP.z,p.x+big*.42+fine*.08),cold=mix(polar,night,uP.w);
    vec3 sea=mix(uC[2],uC[2]*1.7+vec3(.0,.05,.05),smoothstep(-.14,0.,h));
    vec3 land=mix(uC[0],uC[1],smoothstep(.0,.32,h+fine*.35));land*=.86+fine*.55;
    vec3 c=h>0.?land:sea;float a=h>0.?.5+h*.6:.3;
    float crk=smoothstep(.05,.0,abs(gn(w*7.+o)))*.6+smoothstep(.03,.0,abs(gn(w*15.+o)))*.4;
    vec3 ice=uC[3]*(.90+fine*.3)*(1.-.30*crk);
    c=mix(c,ice,cold);a=mix(a,.55+fine*.08-crk*.05,smoothstep(.2,.5,cold));
    vec3 q=p;float t=.8*cos(asin(p.y)*3.);q.xz=mat2(cos(t),-sin(t),sin(t),cos(t))*q.xz;q+=.34*fbm3(q*1.9+o.yzx,5);
    float cl=smoothstep(.0,.42,fbm(q*vec3(2.1,3.7,2.1)+o.yzx,7)+uRay[1].x)*(1.-.75*uP.w*smoothstep(.2,-.5,p.x));
    // under a star that never moves, warm air rises into one great swirl
    float r=length(p.yz),g=atan(p.z,p.y)+3.4*r,sp=fbm(vec3(cos(g)*r*4.,sin(g)*r*4.,r*2.)+o,6);
    cl=max(cl,uP.w*smoothstep(.72,.12,r-sp*.55)*step(0.,p.x)*(.72+sp*.6));
    c=mix(c,vec3(.97,.98,1.),clamp(cl,0.,1.)*.93);a=mix(a,.6,smoothstep(.15,.4,cl));
    return vec4(c,clamp(a,0.,1.));}`,
});

// ---------- the face of a galaxy, seen from above: old stars, young stars, glowing gas, dust ----------
const GAL_PAINT = NOISE + `
varying vec2 vUv;uniform float uSeed,uN,uTan,uPh,uW,uFl,uBar,uBarA,uRd,uIn,uYg,uHi,uDu,uMess,uSw;uniform vec2 uVoid;uniform vec4 uRing[3];uniform vec4 uArm[6];uniform vec2 uArmB[6];uniform int uMW;
const float PI=3.14159265;
mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
void main(){
  vec2 q=vUv*2.-1.;q.x*=uSw;vec3 sd=vec3(uSeed*7.3,uSeed*3.1,uSeed);
  vec2 wq=q+.055*(1.+uMess*2.)*fbm3(vec3(q*2.6,0.)+sd,6).xy+.016*fbm3(vec3(q*11.,3.)+sd,5).xy;
  float r=length(wq),r0=length(q),th=atan(-wq.y,-wq.x),cl=fbm(vec3(q*9.,1.)+sd,7),fi=fbm(vec3(q*34.,5.)+sd,6),arm=0.,lane=0.;
  if(uMW==1){
    for(int i=0;i<6;i++){if(uArm[i].w<=0.)continue;
      for(int k=-1;k<=1;k++){float b=th+2.*PI*float(k),f=smoothstep(uArmB[i].x-.3,uArmB[i].x+.2,b)*smoothstep(uArmB[i].y+.3,uArmB[i].y-.2,b);if(f<=0.)continue;
        float ra=uArm[i].x*exp(-(b-uArm[i].y)*uArm[i].z),d=(r-ra)*.97,w=.014+.034*r;
        arm=max(arm,f*uArm[i].w*exp(-d*d/(w*w)));lane=max(lane,f*uArm[i].w*exp(-pow((d+w*.8)/(w*.42),2.)));}}
  }else if(uN>0.){
    float a=mod(uN*(th+log(max(r,.02))/uTan+uPh)+PI,2.*PI)-PI,d=a/uN*r*sin(atan(uTan)),w=uW*(.3+r);
    arm=exp(-d*d/(w*w));lane=exp(-pow((d+w*.8)/(w*.42),2.));
    // ragged arms: patches of stars sheared into short curved pieces
    vec2 s=rot(-log(max(r,.02))/uTan*.8)*wq;float pc=smoothstep(-.05,.42,fbm(vec3(s*7.,2.)+sd,5));arm=mix(arm,pc,uFl);lane=mix(lane,pc*.6,uFl);
  }
  arm*=smoothstep(uIn*.55,uIn*1.25,r);lane*=smoothstep(uIn*.4,uIn,r);
  arm=mix(arm,smoothstep(.02,.62,fbm(vec3(q*2.3,7.)+sd,6)+.62-r0*1.05),uMess);
  for(int i=0;i<3;i++){float g=exp(-pow((r-uRing[i].x)/uRing[i].y,2.));arm=max(arm,uRing[i].z*g*(.7+.8*max(cl+.2,0.)));lane=max(lane,uRing[i].w*exp(-pow((r-uRing[i].x+uRing[i].y*.5)/(uRing[i].y*.5),2.)));}
  float bar=0.,bl=0.;
  if(uBar>0.){vec2 b=rot(uBarA)*q;bar=exp(-pow(abs(b.x)/uBar,4.))*exp(-pow(b.y/(uBar*.24),2.))*(1.-.35*abs(b.x)/uBar);
    bl=exp(-pow((b.y+sign(b.x)*uBar*.10)/(uBar*.05),2.))*exp(-pow(abs(b.x)/uBar,6.))*smoothstep(.1,.35,abs(b.x)/uBar);}
  float ex=exp(-r0/uRd),edge=smoothstep(1.,.66,r0),fil=smoothstep(.42,.82,rid(vec3(q*7.,4.)+sd,6)+.18*cl);
  float old=(ex*(.60+.60*arm)*(.94+.45*fi)+bar*.62)*edge;
  float yg=uYg*exp(-r0/(uRd*2.))*pow(arm,1.3)*(.22+1.5*smoothstep(-.28,.5,cl)+.9*max(fi,0.))*edge;
  float kn=pow(max(0.,gn(vec3(q*24.,9.)+sd)+.35*gn(vec3(q*61.,2.)+sd)-.26),1.4)*7.;
  float hi=uHi*kn*smoothstep(.2,.85,arm)*exp(-r0/(uRd*2.4))*edge;
  float du=uDu*(lane*(.45+.9*fil)*1.25+.42*fil*(.3+arm)*smoothstep(.02,.12,r0)+bl*.9)*exp(-r0/(uRd*2.8))*edge;
  // a ring galaxy can have an empty gap between its core and its ring
  float gap=1.-.97*smoothstep(uVoid.x,uVoid.x+.12,r)*(1.-smoothstep(uVoid.y-.10,uVoid.y,r));
  gl_FragColor=sqrt(clamp(vec4(old,yg,hi,du)*gap/3.,0.,1.));
}`;

// ---------- a galaxy in depth: light is added up along each line of sight, and dust takes some away ----------
const GAL_VS = `uniform vec3 uCtr,uBox;uniform mat3 uRot;varying vec3 vW;void main(){vW=uCtr+uRot*(position*uBox);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const GAL_FS = NOISE + `
varying vec3 vW;uniform sampler2D tGal;uniform mat3 uInv;uniform vec3 uO,uOld,uYng,uBul;uniform float uDisk,uH,uBulge,uRc,uQ,uSl,uDust,uK,uLod,uCut,uGrain;
void main(){
  vec3 rd=normalize(uInv*vW),ro=uO,c=vec3(0.),T=vec3(1.);
  // the round glow of old stars at the heart, summed exactly
  vec3 s=vec3(1.,1./uQ,1.),a=ro*s,d=rd*s;float dl=length(d);d/=dl;float tb=-dot(a,d),b2=dot(a+d*tb,a+d*tb),rc2=uRc*uRc;
  float I=max(0.,pow(1.+b2/rc2,-uSl)-pow(1.+uCut*uCut/rc2,-uSl))*uBulge*(tb>0.?1.:exp(-tb*tb/rc2*.4)),mid=tb/dl;
  float half_=0.;
  if(uDisk>0.||uDust>0.){
    float H=uH*4.2,y=abs(rd.y)<1e-4?1e-4:rd.y,t0=(-H-ro.y)/y,t1=(H-ro.y)/y;if(t0>t1){float q=t0;t0=t1;t1=q;}
    float B=dot(ro,rd),C=dot(ro,ro)-1.02,D=B*B-C;
    if(D>0.){D=sqrt(D);t0=max(max(t0,-B-D),0.);t1=min(t1,-B+D);
      if(t1>t0){
        float dt=(t1-t0)/float(STEPS),t=t0+dt*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        for(int i=0;i<STEPS;i++){
          vec3 p=ro+rd*t;
          if(half_<.5&&t>mid){half_=1.;c+=T*uBul*I*.5;}
          float r=length(p.xz);
          if(r<1.){
            vec4 m=textureLod(tGal,p.xz*.5+.5,uLod);m*=m*3.;float yy=abs(p.y)/uH,n=mix(1.,.55+1.5*max(0.,gn(p*vec3(21.,48.,21.))+.4),uGrain);
            c+=T*(uOld*m.r*exp(-yy)+uYng*m.g*2.*exp(-yy*2.)*n+vec3(1.45,.26,.42)*m.b*2.2*exp(-yy*2.2))*uDisk*dt/uH;
            T*=exp(-m.a*uDust*2.4*exp(-yy*2.4)*n*dt/uH*vec3(.60,.92,1.35));
          }
          t+=dt;if(T.g<.01)break;
        }}}}
  c+=T*uBul*I*(half_>.5?.5:1.);
  gl_FragColor=vec4(c*uK,clamp(1.-dot(T,vec3(.333)),0.,1.)*min(uK*1.6,1.));
}`;
// single bright stars and clusters, scattered where the map of the galaxy is bright
const SPARK_VS = `attribute vec3 rnd;uniform sampler2D tGal;uniform vec3 uCtr;uniform mat3 uRot;uniform float uR,uPx,uH,uA,uSize;varying vec3 vC;varying float vA;
void main(){float r=sqrt(rnd.x),t=rnd.y*6.2831853,z=fract(rnd.z*91.7);vec2 q=vec2(cos(t),sin(t))*r;vec4 m=textureLod(tGal,q*.5+.5,0.);m*=m*3.;
  vec3 p=vec3(q.x,(fract(rnd.z*37.3)+fract(rnd.z*113.9)-1.)*uH*1.6,q.y);vec4 v=viewMatrix*vec4(uCtr+uRot*p*uR,1.);gl_Position=projectionMatrix*v;
  float hot=step(rnd.z*1.3,m.g),k=pow(z,7.);vA=uA*(.10+1.5*k)*min(1.,(m.r*.45+m.g*1.6)*exp(-m.a*.8));vC=mix(vec3(1.,.72,.45),mix(vec3(.62,.76,1.3),vec3(1.2,.42,.5),step(.93,fract(rnd.z*17.))),hot);
  gl_PointSize=uPx*(1.3+2.4*k)*uSize;if(vA<.004||v.z>0.)gl_Position=vec4(2.,2.,2.,1.);}`;
const SPARK_FS = `varying vec3 vC;varying float vA;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;gl_FragColor=vec4(vC*vA*exp(-d*3.5),0.);}`;

// ---------- stars and systems on the map ----------
const DOT_VS = `attribute vec3 aC;attribute float aS;uniform vec3 uEye;uniform float uPx,uRef,uMin,uMax,uPow,uA;varying vec3 vC;varying float vA;
void main(){vec4 v=viewMatrix*vec4(position-uEye,1.);gl_Position=projectionMatrix*v;float z=max(-v.z,1e-9),s=aS*pow(uRef/z,uPow);vA=uA*min(1.,s*s/(uMin*uMin));gl_PointSize=clamp(s,uMin,uMax)*uPx*2.;vC=aC;if(v.z>0.)gl_Position=vec4(2.,2.,2.,1.);}`;
const DOT_FS = `varying vec3 vC;varying float vA;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;float k=1.-sqrt(d);gl_FragColor=vec4((vC*(exp(-d*7.)*1.5+k*k*.35)+vec3(.8)*exp(-d*26.))*vA,0.);}`;

// ---------- 43,000 real galaxies ----------
const FIELD_VS = `attribute vec4 aG;uniform vec3 uEye;uniform float uPx,uA,uPix;varying vec3 vC;varying float vA,vS;varying vec3 vQ;
void main(){vec4 v=viewMatrix*vec4(position-uEye,1.);gl_Position=projectionMatrix*v;float z=max(-v.z,1.),s=aG.x/z/uPix;vS=smoothstep(3.,8.,s);
  vA=uA*mix(clamp(.16+aG.y*.6,0.,1.)*clamp(pow(3e8/z,.55),.25,1.6),.8,vS);gl_PointSize=clamp(s*2.6,1.15*uPx+aG.y*uPx*1.1,90.*uPx);
  float e=aG.z;vC=e<.5?vec3(1.,.70,.42):e<1.5?vec3(1.,.80,.58):e<2.5?vec3(.92,.88,.90):vec3(.62,.78,1.15);float a=aG.w*6.2831;vQ=vec3(cos(a),sin(a),e<.5?.75:.25+.7*fract(aG.w*13.7));if(v.z>0.||z>4e9)gl_Position=vec4(2.,2.,2.,1.);}`;
const FIELD_FS = `varying vec3 vC,vQ;varying float vA,vS;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;
  vec2 b=vec2(q.x*vQ.x+q.y*vQ.y,(-q.x*vQ.y+q.y*vQ.x)/vQ.z);float r=length(b),big=exp(-r*5.5)*1.5+exp(-r*r*30.)*1.2;gl_FragColor=vec4(vC*vA*mix(exp(-d*3.),big*(1.-d),vS),0.);}`;

// ---------- the night sky of another world: real stars, moved to where they stand from there ----------
const FARSKY_VS = `attribute vec3 aC;attribute float aS;uniform float uPx,uA;varying vec3 vC;void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position*1e4,1.);vC=aC*uA*min(1.6,.10+aS);gl_PointSize=uPx*clamp(1.5+aS*1.9,1.5,7.5);}`;
const FARSKY_FS = `varying vec3 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;gl_FragColor=vec4(vC*exp(-d*4.)*1.7,0.);}`;

const LOOP_FS = `varying float vS;varying vec3 vW;uniform vec3 uCol;uniform float uA;uniform vec4 uClip;void main(){gl_FragColor=vec4(uCol*uA*step(.5,fract(vS*uClip.x)),0.);}`;   // a dashed circle; uClip.x: how many dashes

// ---------- dust and rubble around young stars ----------
const DUST_FS = NOISE + `varying float vU,vT;varying vec3 vW;uniform vec3 uCol,uC;uniform float uA;uniform vec3 uGap;
void main(){float e=smoothstep(0.,.10,vU)*smoothstep(1.,.35,vU),r=1.+vU*2.;vec2 k=vec2(cos(vT),sin(vT));
  float n=.62+.55*fbm(vec3(k*r*1.3,vU*16.),5)+.5*fbm(vec3(k*r*4.,3.),4);
  float rings=.72+.4*sin(vU*46.+gn(vec3(k*2.,1.))*3.)*uGap.y,g=1.-uGap.z*exp(-pow((vU-uGap.x)/.05,2.));
  vec3 sd=normalize(vW-uC),v=normalize(-vW);float f=.7+1.3*pow(max(0.,dot(sd,-v)),3.);
  gl_FragColor=vec4(uCol*uA*e*n*rings*g*f*pow(1.-vU*.75,1.6),0.);}`;

const VOL_FS = `varying vec2 vUv;uniform sampler2D t;void main(){gl_FragColor=texture(t,vUv);}`;
