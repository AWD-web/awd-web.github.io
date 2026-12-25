/* Шейдери сцени (WebGL2). Світло рахується лінійно й без обмеження яскравості (HDR), на екран його переводить F_FINAL.
   Сонце стоїть у центрі, L — напрям на нього. Поверхні — карти зі справжніх знімків, їхні адреси в data.js.
   T, B, N — схід, північ і нормаль у точці; mu0 — косинус кута до Сонця, mu — до камери. */
const G = `precision highp sampler3D;
#define PI 3.14159265
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float am(float c){return 1./(max(c,0.)+.055);}
`;
const G_NOISE = `uniform sampler3D nz;
vec4 n4(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*f*(f*(f*6.-15.)+10.);return textureLod(nz,(i+f+.5)/64.,0.);}
`;
const V_BODY = `varying vec3 vP,vW;
void main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;

/* Густина кілець: у карті лежить непрозорість, а для світла потрібна оптична товщина */
const G_RING = `uniform sampler2D ring;
float ringTau(float u,float lod){float a=textureLod(ring,vec2(u,.5),lod).a*step(0.,u)*step(u,1.);return -log(1.-min(a,.985));}
`;

const SURF = {
  /* Меркурій, Місяць, Марс: рельєф із карти нахилів і справжні тіні від кратерів біля лінії ночі */
  rock: `uniform sampler2D nmap;uniform float kN,nW,moon;
float shade(){
 float q=max(length(Lt.xy),1e-4),rise=max(Lt.z,0.)/q,ds=2.*PI/nW*1.6,h=0.,s=0.;
 vec2 d=Lt.xy/q,st=vec2(d.x/(2.*PI*cl),-d.y/PI)*ds,w=uv;
 for(int i=1;i<=14;i++){w+=st;vec3 n=textureLod(nmap,w,.5).rgb*2.-1.;float k=float(i);
  h-=(n.x*d.x-n.y*d.y)/max(n.z,.2)*kN*ds;s=max(s,(h-rise*ds*k)/(ds*(.5+.16*k)));}
 return 1.-clamp(s,0.,1.);}
vec3 surf(vec3 sun){
 vec3 c=grade(base(0.)),n=vec3(0.,0.,1.);float sh=1.;
 if(kN>0.){n=textureGrad(nmap,uv,dx,dy).rgb*2.-1.;n.y=-n.y;n.xy*=kN;n=normalize(n);
  if(mu0>-.08&&mu0<.6&&length(dy)*nW<4.)sh=mix(shade(),1.,smoothstep(.4,.6,mu0));}
 float m0=max(dot(n,Lt),0.),l=mix(m0,2.*m0/(m0+mu+.03),moon);
 l*=sh*smoothstep(-.02,.05,mu0);
 return c*(l*sun+amb*(.3+.7*mu));}`,

  /* Венера: видно лише хмари. Великі смуги з однієї карти, дрібні пасма з другої */
  venus: `vec3 surf(vec3 sun){
 float ph=time/26.,a=fract(ph),b=fract(ph+.5),w=abs(2.*a-1.),sp=.006*cl*cl;
 vec2 ua=uv+vec2((a-.5)*sp,0.),ub=uv+vec2((b-.5)*sp,0.);
 float y=lum(textureGrad(mapA,uv,dx*14.,dy*14.).rgb)/lum(textureLod(mapA,vec2(.5),20.).rgb)-1.,d=0.;
 if(kB>0.)d=(mix(lum(textureGrad(mapB,ua,dx*3.,dy*3.).rgb),lum(textureGrad(mapB,ub,dx*3.,dy*3.).rgb),w)/lum(textureLod(mapB,vec2(.5),20.).rgb)-1.)*kB;
 float s=.5+y*2.5+d*.85;
 vec3 c=mix(vec3(.56,.31,.12),vec3(.98,.69,.35),smoothstep(.0,.5,s));c=mix(c,vec3(1.16,1.02,.73),smoothstep(.42,1.,s));
 float l=soft(mu0,.055)*pow(mu,.12)*1.26;
 return c*(l*sun+amb*(.3+.7*mu));}`,

  /* Земля: суша, океан із відблиском Сонця, хмари з висотою й тінню, вогні міст */
  earth: `uniform sampler2D pack,night;uniform float kC,cU;
float coast(vec3 m){return 1.-abs(2.*m.g-1.);}
float cld(vec2 w,float b){vec3 m=textureLod(pack,w,2.5).rgb;return smoothstep(.05,.72,textureGrad(pack,w,dx*b,dy*b).b-coast(m)*.45*(1.-smoothstep(.12,.36,m.b)))*kC;}
vec3 surf(vec3 sun){
 vec2 K=vec2(1./(2.*PI*cl),-1./PI);
 vec3 g=mix(textureGrad(mapA,uv,dx,dy).rgb,textureGrad(mapB,uv,dx,dy).rgb,kB),pk=textureGrad(pack,uv,dx,dy).rgb;
 float sea=mix(smoothstep(0.,.05,g.b-g.r),1.-smoothstep(.25,.6,pk.g),kC),e=1.5/2048.,hs=5.*(1.-.9*coast(textureLod(pack,uv,2.).rgb));
 float h0=textureGrad(pack,uv,dx*1.6,dy*1.6).r;vec3 n=normalize(vec3((h0-textureGrad(pack,uv+vec2(e/cl,0.),dx*1.6,dy*1.6).r)*hs,(h0-textureGrad(pack,uv-vec2(0.,2.*e),dx*1.6,dy*1.6).r)*hs,1.));
 n=mix(n,vec3(0.,0.,1.),sea);
 vec2 par=Vt.xy/max(Vt.z,.22)*.0032*K,cu=uv+vec2(cU,0.);
 float c0=cld(cu+par,1.),cs=cld(cu+Lt.xy/max(Lt.z,.14)*.0042*K,2.4),c1=cld(cu+par+Lt.xy*.007*K,1.5);
 float y=lum(g);
 vec3 land=pow(max(mix(vec3(y),g,1.25),0.),vec3(.88))*vec3(1.34,1.40,1.22),oc=g*vec3(.26,.38,.55)+vec3(0.,.0015,.006);
 land=mix(land,y*vec3(1.20,1.26,1.32),smoothstep(.40,.70,y)*smoothstep(.34,.14,1.-min(g.r,g.b)/max(g.g,.01)));
 vec3 a=mix(land,oc,sea);
 float l=max(dot(n,Lt),0.)*smoothstep(-.02,.06,mu0);
 vec3 c=a*l*sun*(1.-.72*cs*(1.-c0));
 vec3 h=normalize(L+V);float nh=max(dot(N,h),0.),fr=.02+.98*pow(1.-max(dot(V,h),0.),5.);
 c+=sun*vec3(1.,.92,.78)*sea*(1.-cs*.6)*smoothstep(0.,.12,mu0)*fr*(pow(nh,420.)*26.+pow(nh,70.)*5.5+pow(nh,12.)*.5);
 vec3 cc=vec3(1.12)*pow(soft(mu0,.03),.82)*sun*clamp(1.+(c0-c1)*1.5,.5,1.4)*(.8+.2*c0);
 c=mix(c,cc,c0*.97);
 vec3 nt=textureGrad(night,uv,dx,dy).rgb;float li=max(lum(nt)-.05,0.);
 c+=vec3(1.,.66,.33)*(li*1.25+li*li*3.)*kC*smoothstep(.05,-.14,mu0)*(1.-.8*c0);
 return c+(a*(1.-c0)+c0*.8)*(amb*(.3+.7*mu)+vec3(.0012,.0018,.0035));}`,

  /* Юпітер, Сатурн, Нептун */
  gas: `
#ifdef JUP
const vec2 SP=vec2(.3503,.624),SZ=vec2(.0275,.034);
float jets(float a){                                    /* вітри за широтою: сусідні смуги течуть назустріч */
 return exp(-a*a/80.)+1.3*exp(-pow(a-23.7,2.)/5.)-.5*exp(-pow(a-16.,2.)/10.)-.6*exp(-pow(a+18.,2.)/8.)+.45*exp(-pow(a+27.,2.)/8.)
  -.25*exp(-pow(a+33.,2.)/8.)+.25*exp(-pow(a+38.,2.)/9.)-.2*exp(-pow(a-31.,2.)/8.)+.2*exp(-pow(a-38.,2.)/9.);}
vec2 adv(float k){                                      /* Червона пляма обертається проти годинникової стрілки */
 vec2 q=(uv-SP)/SZ;float r=length(q),a=k*.17*smoothstep(1.4,.5,r);
 return mix(uv-vec2(jets(90.-180.*uv.y)*k*.004,0.),SP+mat2(cos(a),-sin(a),sin(a),cos(a))*q*SZ,smoothstep(1.8,1.15,r));}
#endif
#ifdef SAT
${G_RING}uniform vec3 pos,axis;uniform vec2 rr;uniform float R;
#endif
vec3 surf(vec3 sun){
#ifdef JUP
 float ph=time/9.,a=fract(ph),b=fract(ph+.5),w=abs(2.*a-1.);vec2 ua=adv(a-.5),ub=adv(b-.5);
 vec3 c=kB<1.?rel(mapA,uv,dx,dy):vec3(0.);
 if(kB>0.){vec3 m=max(textureLod(mapB,vec2(.5),20.).rgb,vec3(.004)),h=mix(textureGrad(mapB,ua,dx,dy).rgb,textureGrad(mapB,ub,dx,dy).rgb,w),
   lo=textureGrad(mapB,uv,dx*7.,dy*7.).rgb;h=lo+(h-lo)*(1.+.42*(1.-abs(2.*w-1.)));c=mix(c,max(h,0.)/m,kB);}
 c=grade(c);
 float sp=smoothstep(1.02,.5,length((uv-SP)/(SZ*vec2(.95,.9))));
 c=mix(c,lum(c)*vec3(1.72,.76,.43),sp*.72*kB);
#else
 vec3 c=base(uA);
#endif
#ifdef SAT
 c=grade(c);
#endif
#ifdef NEP
 float cw=smoothstep(1.35,2.9,c.r);c=grade(c);c=mix(c,vec3(.86,.93,1.),cw*.85);
#endif
 float l=soft(mu0,.028)*pow(mu,LIMB)*1.1;vec3 o=c*l*sun;
#ifdef SAT
 float dn=dot(L,axis),k=dot(pos-vW,axis)/dn;
 if(k>0.){float u=(length(vW+L*k-pos)/R-rr.x)/(rr.y-rr.x);o*=mix(exp(-ringTau(u,5.)/max(abs(dn),.05)),1.,.015);}
 o+=c*vec3(1.,.9,.72)*.028*smoothstep(-.1,.75,dot(N,axis)*sign(dn))*smoothstep(1.,.2,abs(dot(N,axis)));
#endif
 return o+c*amb*(.3+.7*mu);}`,

  /* Уран: знімки майже без деталей, тому смуги й полярну шапку малює формула */
  uranus: `${G_NOISE}vec3 surf(vec3 sun){
 float a=asin(clamp(p.y,-1.,1.))/PI*180.;
 vec3 w=n4(vec3(p.x*2.1,p.y*5.,p.z*2.1)+time*.006).xyz-.5,f=n4(vec3(p.x*6.,p.y*19.,p.z*6.)+w*1.6).xyz-.5;
 float hood=smoothstep(22.,64.,a+w.x*5.),bd=(n4(vec3(a*.10,3.5,7.5)).x-.5)*.13+(n4(vec3(a*.33,9.5,2.5)).y-.5)*.05;
 vec3 c=mix(vec3(.265,.565,.625),vec3(.56,.80,.79),hood*.72);
 c*=1.+bd*(1.-.6*hood)+w.y*.045+f.x*.022;
 c*=1.-.10*exp(-pow((a-41.)/6.,2.));
 float l=soft(mu0,.03)*pow(mu,.22)*1.12;
 return c*(l*sun+amb*(.3+.7*mu));}`
};
const F_BODY = (kind, defs = '') => `${G}${defs}
uniform sampler2D mapA,mapB;uniform float kB,uA,fl,amb,time;uniform mat3 rot;uniform vec3 L,tR,tM,tS,alb;uniform vec4 gr;
varying vec3 vP,vW;
vec2 uv,dx,dy;vec3 p,N,T,B,V,Vt,Lt;float cl,mu0,mu;
/* колір відносно середнього по карті: легка й детальна карти збігаються за тоном */
vec3 rel(sampler2D m,vec2 w,vec2 a,vec2 b){return textureGrad(m,w,a,b).rgb/max(textureLod(m,vec2(.5),20.).rgb,vec3(.004));}
vec3 base(float off){vec3 c=kB<1.?rel(mapA,uv+vec2(off,0.),dx,dy):vec3(0.);if(kB>0.)c=mix(c,rel(mapB,uv,dx,dy),kB);return c;}
vec3 grade(vec3 c){vec2 g=mix(gr.xy,gr.zw,kB);c=pow(max(c,0.),vec3(g.x));return alb*max(mix(vec3(lum(c)),c,g.y),0.);}
float soft(float x,float w){return w*log(1.+exp(min(x/w,40.)));}
${SURF[kind]}
void main(){
 p=normalize(vP);V=normalize(cameraPosition-vW);
 N=normalize(rot*(p*vec3(1.,fl,1.)));T=normalize(rot*vec3(p.z+1e-6,0.,-p.x));B=cross(N,T);
 Vt=vec3(dot(V,T),dot(V,B),dot(V,N));Lt=vec3(dot(L,T),dot(L,B),dot(L,N));mu0=Lt.z;mu=max(Vt.z,0.);
 cl=max(length(p.xz),.03);uv=vec2(atan(p.z,-p.x)/(2.*PI),atan(length(p.xz),p.y)/PI);
 dx=dFdx(uv);dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
 vec3 sun=exp(-tS*(am(mu0)-am(1.)));
 gl_FragColor=vec4(surf(sun)*exp(-(tR+tM)*am(mu)*.55),1.);}`;

/* Повітря навколо планети: промінь камери проходить крізь шар, у кожній точці рахуємо, скільки світла туди дійшло.
   Звідси блакитний край, помаранчева смужка заходу й сутінки на нічному боці */
const F_AIR = `${G}uniform mat3 W2U;uniform vec3 pos,L,tR,tM,tC,tS;uniform float H;varying vec3 vP,vW;
float chap(float X,float c){float k=sqrt(1.5708*X);if(c>=0.)return k/((k-1.)*c+1.);
 float s=sqrt(max(1.-c*c,0.));return 2.*k*sqrt(s)*exp(min(X*(1.-s),24.))-k/(1.-(k-1.)*c);}
void main(){
 vec3 ro=W2U*(cameraPosition-pos),rd=normalize(W2U*(vW-cameraPosition)),l=normalize(W2U*L);
 float top=1.+6.*H,b=dot(ro,rd),cc=dot(ro,ro),q=b*b-cc+top*top;if(q<=0.)discard;q=sqrt(q);
 float im=sqrt(max(cc-b*b,0.)),w=fwidth(im)*.6+1e-5,t0=-b-q,t1=mix(-b+q,-b-sqrt(max(b*b-cc+1.,0.)),smoothstep(1.+w,1.-w,im));
 float ds=(t1-t0)/16.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),oR=0.,oM=0.;vec3 sR=vec3(0.),sM=vec3(0.);
 for(int i=0;i<16;i++){vec3 x=ro+rd*(t0+ds*(float(i)+.25+.5*j));float r=length(x),h=max(r-1.,0.),c=dot(x,l)/r;
  float eR=exp(-h/H),eM=exp(-h/(H*.45)),dR=eR*ds/H,dM=eM*ds/(H*.45);oR+=dR*.5;oM+=dM*.5;
  vec3 a=exp(-tR*oR-tM*oM-tS*eR*chap(r/H,c));
  sR+=a*dR;sM+=a*dM;oR+=dR*.5;oM+=dM*.5;}
 float m=dot(rd,l),gg=.55,pR=.0597*(1.+m*m)+.035,pM=.0796*(1.-gg*gg)/pow(1.+gg*gg-2.*gg*m,1.5)+.03;
 gl_FragColor=vec4(mix(1.,min(1.,1.3*H/w),smoothstep(.86,1.,im))*mix(2.3,5.4,smoothstep(.78,1.,im))*(sR*tR*pR+sM*tM*tC*pM),1.);}`;

/* Кільця Сатурна: однократне розсіювання в шарі крижинок; щільні смуги яскраві, прогалини прозорі, на них лежить тінь планети */
const F_RING = `${G}${G_NOISE}${G_RING}uniform vec3 pos,L,axis;uniform mat3 W2U;uniform float R,amb;uniform vec2 rr;varying vec3 vP,vW;
void main(){
 vec3 q=vW-pos,V=normalize(cameraPosition-vW);float r=length(q)/R,u=(r-rr.x)/(rr.y-rr.x),lod=log2(max(fwidth(u)*4096.,1.));
 vec4 t=textureLod(ring,vec2(u,.5),lod);float tau=ringTau(u,lod),dv=dot(V,axis),dl=dot(L,axis),m=max(abs(dv),.03),m0=max(abs(dl),.03);
 float I=dv*dl>0.?m0/(m0+m)*(1.-exp(-tau*(1./m0+1./m))):m0/(abs(m0-m)+.02)*abs(exp(-tau/m0)-exp(-tau/m))*.8;
 vec3 c=t.rgb/max(t.a,.02);c=mix(vec3(lum(t.rgb)),t.rgb,1.6)*1.35;
 c=pow(max(c,0.),vec3(1.9))*1.5*mix(vec3(.86,.70,.55),vec3(1.05,.88,.68),smoothstep(.15,.85,t.a))*mix(.15,.58,smoothstep(.12,.5,t.a))*mix(1.,1.72,smoothstep(.66,.92,t.a));
 float fw=fwidth(u),mc=(n4(vec3(u*38.,1.5,3.5)).x-.5)*.9+(n4(vec3(u*105.,5.5,2.5)).y-.5)*smoothstep(.9,.3,fw*105.)+(n4(vec3(u*260.,9.5,6.5)).z-.5)*.9*smoothstep(.9,.3,fw*260.);
 c*=1.+mc*mix(.10,.42,smoothstep(.6,.9,t.a));
 vec3 qu=W2U*q,l=normalize(W2U*L);float b=dot(qu,l),d=length(qu-l*b),w=max(fwidth(d),.006),s=b<0.?smoothstep(1.-w,1.+w,d):1.;
 vec3 o=c*I*1.34*(s+.010)+c*(1.-exp(-tau/m))*amb;
 gl_FragColor=vec4(o,1.-exp(-tau/m));}`;

/* Кільця Урана: десять вузьких смуг на справжніх відстанях; тонші за піксель лінії не мерехтять */
const F_RING_U = `${G}uniform vec3 pos,L,axis;uniform mat3 W2U;uniform float R,amb;varying vec3 vP,vW;
float ln(float r,float a,float w,float px){return smoothstep(px+w*.5,w*.5,abs(r-a))*min(1.,w/px+.07);}
void main(){
 vec3 q=vW-pos;float r=length(q)/R,px=max(fwidth(r),1e-4)*.9;
 float a=.62*ln(r,2.0012,.0046,px)+.34*(ln(r,1.7496,.0016,px)+ln(r,1.7865,.0016,px))+.28*(ln(r,1.8458,.0012,px)+ln(r,1.8634,.0012,px)+ln(r,1.8897,.0016,px))
  +.16*(ln(r,1.6369,.0008,px)+ln(r,1.6524,.0008,px)+ln(r,1.6656,.0008,px))+.07*ln(r,1.9572,.0008,px)+.003*smoothstep(1.46,1.5,r)*smoothstep(1.62,1.55,r);
 a*=min(1.,.011/px);
 vec3 qu=W2U*q,l=normalize(W2U*L);float b=dot(qu,l),d=length(qu-l*b),s=b<0.?smoothstep(.99,1.01,d):1.;
 a=min(a,1.);gl_FragColor=vec4(vec3(.40,.43,.45)*a*(s+.012)*(.85+amb),a*.75);}`;

/* Сонце: зерниста поверхня «кипить» на місці; темні волокна, групи плям в активних поясах; до краю диска світло холодніше */
const F_SUN = `${G}${G_NOISE}uniform float time,gain;varying vec3 vP,vW;
const vec4 SP[7]=vec4[7](vec4(-.36,.33,.87,.052),vec4(-.26,.30,.92,.030),vec4(.55,-.27,.79,.042),vec4(.93,.31,-.2,.050),vec4(.2,-.30,-.93,.055),vec4(-.75,.28,-.6,.040),vec4(-.95,-.26,.15,.045));
const vec3 FA[6]=vec3[6](vec3(.10,.62,.78),vec3(-.70,-.42,.58),vec3(.72,.10,.68),vec3(.88,-.45,-.15),vec3(-.2,.55,-.81),vec3(-.9,.42,.1));
const vec3 FB[6]=vec3[6](vec3(.46,.55,.70),vec3(-.42,-.58,.70),vec3(.80,-.12,.58),vec3(.66,-.55,-.51),vec3(-.52,.50,-.69),vec3(-.86,.30,-.42));
const mat3 M=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);    /* кожен шар шуму повернутий, щоб не було видно його ґратки */
vec4 boil(vec3 q,float F,float P){float a=fract(time/P),b=fract(time/P+.5),w=abs(2.*a-1.);
 return (mix(n4(q*(F+a*1.1)),n4(q*(F+b*1.1)+9.7),w)-.5)/sqrt(w*w+(1.-w)*(1.-w))+.5;}
void main(){
 vec3 p=normalize(vP);float mu=max(dot(normalize(vW),normalize(cameraPosition-vW)),0.),ft=max(length(dFdx(p)),length(dFdy(p)));
 vec3 p1=M*p,q=p1+(boil(p1,2.3,90.).xyz-.5)*.12;vec4 a=boil(q,3.,120.),b=boil(M*q,8.5,44.);
 vec3 w=(b.xyz-.5)*.050,q2=M*(M*q+w);vec4 c=boil(q2,21.,18.);
 vec3 q3=M*(q2+(c.xyz-.5)*.016);vec4 H=vec4(.5),d=mix(H,boil(q3,46.,11.),smoothstep(1.1,.4,46.*ft)),e=mix(H,boil(M*q3,98.,7.),smoothstep(1.1,.4,98.*ft)),f=mix(H,boil(M*(M*q3),190.,5.),smoothstep(1.1,.4,190.*ft));
 float g=c.x*.30+d.x*.30+e.x*.24+f.x*.16,belt=smoothstep(.36,.08,abs(abs(p.y)-.3)),act=smoothstep(.46,.74,a.x*.6+b.y*.4)*belt;
 float I=.47+(g-.5)*1.25+(b.w-.5)*.26+(a.w-.5)*.24;
 vec3 z=p+(d.xyz-.5)*.012+(e.xyz-.5)*.005,z2=p+w*1.6+(c.xyz-.5)*.02;
 float um=9.,pl=0.;vec3 nm=vec3(0.,0.,1.),nv=nm;
 for(int i=0;i<7;i++){vec3 m=normalize(SP[i].xyz),v=z-m;float k=length(v)/SP[i].w;if(k<um){um=k;nm=m;nv=v;}float o=length(z2-m)/SP[i].w;pl+=exp(-o*o*.05);}
 vec3 t1=normalize(cross(nm,vec3(0.,1.,0.)));float st=n4(vec3(normalize(vec2(dot(nv,cross(nm,t1)),dot(nv,t1))+1e-6)*7.,um*.9)).x;
 act=max(act*.7,min(pl,1.));I+=act*(.05+1.3*max(g-.34,0.));
 float fl=0.;for(int i=0;i<6;i++){vec3 u=normalize(FA[i]),v=normalize(FB[i])-u;float t=clamp(dot(z2-u,v)/dot(v,v),0.,1.),k=length(z2-normalize(u+v*t))+(e.z-.5)*.010;fl=max(fl,smoothstep(1.,.35,k/(.006+.016*sin(t*3.1416))));}
 I*=1.-.58*fl;
 I=mix(I,.30+.42*st,smoothstep(1.20,.84,um));I=mix(I,mix(.17,.055,smoothstep(.5,.12,um))+.05*e.x*st,smoothstep(.60,.40,um));
 I=max(I,.03)*mix(.58,1.05,pow(mu,.5))*mix(.58,1.,gain);
 vec3 k=vec3(4.5,1.70,.36)*pow(vec3(I),vec3(1.35,2.25,3.4));
 k+=vec3(1.3,.30,.04)*pow(1.-mu,3.5)*(.5+.9*c.w);
 gl_FragColor=vec4(k,1.);}`;

/* Корона й протуберанці: промені тягнуться від краю диска, малюнок прив'язаний до простору, а не до екрана */
const F_CORONA = `${G}${G_NOISE}uniform float time,R,far,spin,gain;varying vec3 vP,vW;
const vec4 PR[8]=vec4[8](vec4(.93,.34,-.05,.155),vec4(-.95,-.28,.12,.085),vec4(.30,.93,.18,.060),vec4(.74,-.66,.10,.105),vec4(-.80,.52,-.30,.125),vec4(-.10,.34,.93,.130),vec4(.15,-.38,-.91,.110),vec4(-.55,-.80,-.15,.070));
void main(){
 vec3 ax=normalize(cameraPosition),rd=normalize(vW-cameraPosition),v=cameraPosition-rd*dot(cameraPosition,rd);float len=length(v),r=len/R,h=max(r-1.,0.);vec3 d=v/len;
 float s1=n4(d*3.1+vec3(0.,time*.004,0.)).x,s2=n4(d*8.+vec3(h*.02,0.,time*.009)).y,s3=n4(d*21.+vec3(0.,h*.05,-time*.012)).z,s4=n4(d*48.+h*.09).x,s5=n4(d*130.+vec3(time*.05)).y;
 float ray=smoothstep(.20,.86,s1*.44+s2*.34+s3*.22)*(.72+.56*s4)*mix(.6,1.1,1.-abs(d.y));
 float w=.009+.012*s5,pw=fwidth(r)*1.4;vec3 c=vec3(2.3,.74,.15)*exp(-h/max(w,pw))*min(1.,w/pw+.25)+vec3(.95,.36,.09)*exp(-h/.10)*(.45+.75*ray)+vec3(.36,.165,.058)*exp(-h/.30)*(.10+1.1*ray)+vec3(.040,.022,.012)*exp(-h/.95)*(.10+1.3*ray*ray);
 /* плазма над краєм диска: тече вздовж силових ліній, тому петлі сходяться до основ; видно ті ділянки, що зараз на краю */
 if(h<.32){float cs=cos(spin),sn=sin(spin),lp=0.,on=0.,fi=0.;vec2 k=vec2(0.);
 for(int i=0;i<8;i++){vec3 P=normalize(PR[i].xyz);P=vec3(P.x*cs+P.z*sn,P.y,P.z*cs-P.x*sn);float off=dot(P,ax);vec3 pl=normalize(P-ax*off);
  vec2 q=vec2(atan(dot(cross(pl,d),ax),dot(pl,d))*.62,h)/PR[i].w;float g=smoothstep(.36,.06,abs(off))*smoothstep(1.6,1.2,abs(q.x))*smoothstep(1.7,1.5,q.y);
  if(g>on){on=g;k=q;fi=float(i);}}
 if(on>0.){vec3 wb=n4(d*9.+vec3(h*7.,time*.03,0.)).xyz-.5,wf=n4(d*37.+vec3(h*30.,0.,time*.06)).xyz-.5;
  k+=wb.xy*(.08+.42*k.y)+wf.xy*.09;k.x+=k.y*(fract(fi*.37)-.45)*.8;k.y+=.2;float q=length(k),C=q*q*q/max(k.y*k.y,1e-4),t=k.x/q,ar=exp(-pow((C-.95)/.21,2.))+.4*exp(-pow((C-.52)/.12,2.));
  float fib=.30+.70*smoothstep(.22,.78,n4(vec3(C*15.+fi*5.,t*1.3,time*.05)).x*.58+n4(vec3(C*39.,t*2.6,fi*3.+time*.07)).y*.42);
  float cl=smoothstep(.24,.74,n4(vec3(t*2.6+fi*4.,C*1.5,time*.08)).x*.6+n4(vec3(k*6.5,fi+time*.12)).y*.4);
  lp=on*ar*fib*cl*mix(.85,1.7,smoothstep(.45,.95,abs(t)));}
 float fr=n4(d*30.+vec3(h*16.,time*.05,0.)).x*.55+n4(d*74.+vec3(0.,h*40.,time*.09)).y*.45;
 lp+=smoothstep(.50,.74,fr+(s2-.5)*.35-h*7.5)*.55*smoothstep(0.,.006,h);
 c+=vec3(2.5,.56,.075)*lp*.95;}
 gl_FragColor=vec4(c*gain*smoothstep(far,far*.4,max(r,length(vP.xy)/R)),1.);}`;

/* Небо: карта Чумацького Шляху з даних Gaia (NASA), зорі з каталогу — окремими точками */
const F_SKY = `uniform sampler2D map;uniform float k;uniform vec2 px;varying vec3 vP,vW;
vec3 cub(vec2 uv,float l){vec2 px=px*exp2(l);vec2 s=uv/px-.5,i=floor(s),f=s-i;vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=2./3.-.5*f*f*(2.-f),w3=f*f*f/6.,w2=1.-w0-w1-w3;
 vec2 g0=w0+w1,g1=w2+w3,a=(i-.5+w1/g0)*px+.0,b=(i+1.5+w3/g1)*px;
 return g0.y*(g0.x*textureLod(map,a,l).rgb+g1.x*textureLod(map,vec2(b.x,a.y),l).rgb)+g1.y*(g0.x*textureLod(map,vec2(a.x,b.y),l).rgb+g1.x*textureLod(map,b,l).rgb);}
void main(){vec3 d=normalize(vP);float ce=.917482,se=.397777;
 vec3 e=vec3(d.x,-d.z*ce-d.y*se,-d.z*se+d.y*ce);
 vec2 q=vec2(.5-atan(e.y,e.x)/6.2831853,.5-asin(clamp(e.z,-1.,1.))/3.14159265);
 vec3 a=cub(q,3.),c=mix(a,cub(q,0.),smoothstep(.02,.11,a.g));c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,.80)*vec3(.92,.98,1.14);
 c=max(c-.007,0.);c*=.55+1.5*dot(c,vec3(.33));gl_FragColor=vec4(c*k+vec3(.0002,.00026,.00045),1.);}`;
const V_STARS = `attribute vec3 col;attribute float mag;uniform float pr,k;varying vec3 vC;
void main(){float f=pow(10.,-.4*(mag-2.2));gl_PointSize=clamp(1.5+1.5*pow(f,.32),1.8,6.5)*pr;float a=gl_PointSize/pr;
 vC=col*min(pow(f,.8)*7.5,26.)/(a*a)*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const F_STARS = 'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*(exp(-d*d*5.)-.0067),1.);}';

/* Астероїди */
const V_ROCK = `varying vec3 vP,vN,vW;varying float vS;
void main(){vP=position;mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vW=w.xyz;vN=mat3(m)*normal;vS=fract(instanceMatrix[3].x*7.31+instanceMatrix[3].z*3.17);gl_Position=projectionMatrix*viewMatrix*w;}`;
const F_ROCK = `${G}${G_NOISE}uniform float op,amb;varying vec3 vP,vN,vW;varying float vS;
float hh(vec3 q,vec4 w){return dot(mix(vec4(.5),vec4(n4(q*2.6).x,n4(q*6.+3.).y,n4(q*14.).z,n4(q*31.).w),w),vec4(.5,.27,.15,.08));}
void main(){vec3 q=vP+vS*9.,N=normalize(vN),V=normalize(cameraPosition-vW),L=normalize(-vW);vec3 sx=dFdx(vP),sy=dFdy(vP),wx=dFdx(vW),wy=dFdy(vW);
 vec4 w=1.-smoothstep(vec4(.10),vec4(.42),vec4(2.6,6.,14.,31.)*max(length(sx),length(sy)));float e=.03,h=hh(q,w);
 vec3 g=vec3(hh(q+vec3(e,0.,0.),w),hh(q+vec3(0.,e,0.),w),hh(q+vec3(0.,0.,e),w))-h;
 float gx=dot(g,sx)/e,gy=dot(g,sy)/e;vec3 r1=cross(wy,N),r2=cross(N,wx);float det=dot(wx,r1);
 N=normalize(abs(det)*N-sign(det)*(gx*r1+gy*r2)*length(wx)/max(length(sx),1e-6)*.55);
 float m0=max(dot(N,L),0.),m=max(dot(N,V),0.);vec3 c=mix(vec3(.085,.075,.066),vec3(.21,.165,.125),vS)*(.55+.9*h);
 gl_FragColor=vec4(c*(mix(m0,2.*m0/(m0+m+.05),.5)*1.5+amb+.01),op);}`;

const V_ORBIT = 'attribute float ang;varying float vA;void main(){vA=ang;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const F_ORBIT = 'uniform float at,op,gap;varying float vA;void main(){float d=fract((at-vA)/6.2831853);gl_FragColor=vec4(.30,.42,.78,op*(.10+.55*pow(1.-d,5.))*smoothstep(gap,gap*2.4,min(d,1.-d)*6.2831853));}';

/* Обробка кадру: сяйво навколо яскравого, стиснення яскравості до екрана, легкий шум проти смуг на темному */
const V_QUAD = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const F_DOWN = `uniform sampler2D src;uniform vec2 px;uniform float first;varying vec2 vUv;
vec3 s(float x,float y){return textureLod(src,vUv+px*vec2(x,y),0.).rgb;}
void main(){vec3 c=s(0.,0.)*.125+(s(-2.,2.)+s(2.,2.)+s(-2.,-2.)+s(2.,-2.))*.03125+(s(0.,2.)+s(-2.,0.)+s(2.,0.)+s(0.,-2.))*.0625+(s(-1.,1.)+s(1.,1.)+s(-1.,-1.)+s(1.,-1.))*.125;
 if(first>0.){float b=max(c.r,max(c.g,c.b));c*=max(b-.82,0.)/max(b,1e-4);c=min(c,vec3(9.));}gl_FragColor=vec4(c,1.);}`;
const F_UP = `uniform sampler2D src;uniform vec2 px;uniform float k;varying vec2 vUv;
vec3 s(float x,float y){return textureLod(src,vUv+px*vec2(x,y),0.).rgb;}
void main(){vec3 c=s(0.,0.)*4.+(s(-1.,0.)+s(1.,0.)+s(0.,1.)+s(0.,-1.))*2.+s(-1.,1.)+s(1.,1.)+s(-1.,-1.)+s(1.,-1.);gl_FragColor=vec4(c/16.*k,1.);}`;
const F_FINAL = `uniform sampler2D src,glow;uniform float k,expo;varying vec2 vUv;
vec3 tone(vec3 c){return min(c,vec3(.62))+.38*(1.-exp(-max(c-.62,0.)/.38));}
void main(){vec3 c=textureLod(src,vUv,0.).rgb+textureLod(glow,vUv,0.).rgb*k;c=clamp(tone(max(c,0.)*expo),0.,1.);
 c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
 float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),b=fract(52.9829189*fract(dot(gl_FragCoord.yx+31.7,vec2(.06711056,.00583715))));
 gl_FragColor=vec4(c+(a+b-1.)/255.,1.);}`;
