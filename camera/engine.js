// ---------- Tunnistus. Mitat millimetreinä taulun keskipisteestä ----------
const ORDER=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5],RINGS=[6.35,15.9,99,107,162,170];
// Renkaiden todelliset säteet mitataan taulusta, koska ne vaihtelevat merkeittäin
let RR=RINGS.slice();
const U=170,PX=2.5,HALF=235,N=Math.round(HALF*2*PX);
const pol=(deg,r)=>[r*Math.sin(deg*Math.PI/180),-r*Math.cos(deg*Math.PI/180)];
const CORNERS=[pol(9,170),pol(99,170),pol(189,170),pol(279,170)];
function solve(A,b){const n=b.length;for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];if(Math.abs(A[i][i])<1e-12)return null;
  for(let j=i+1;j<n;j++){const f=A[j][i]/A[i][i];if(f){for(let k=i;k<n;k++)A[j][k]-=f*A[i][k];b[j]-=f*b[i]}}}
  for(let i=n-1;i>=0;i--){for(let k=i+1;k<n;k++)b[i]-=A[i][k]*b[k];b[i]/=A[i][i]}return b}
function homog(from,to){const A=[],b=[];from.forEach(([x,y],i)=>{const[u,v]=to[i];x/=U;y/=U;A.push([x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]);b.push(u,v)});return solve(A,b)}
function proj(h,x,y){x/=U;y/=U;const z=h[6]*x+h[7]*y+1;return[(h[0]*x+h[1]*y+h[2])/z,(h[3]*x+h[4]*y+h[5])/z]}
const MODEL=[];// [rengas tai -1, kulma, säde]
for(let a=0;a<360;a+=3){const e=Math.abs(((a+9)%18+18)%18);if(e>1.6&&e<16.4)for(const i of[2,3,4,5])MODEL.push([i,a,0])}
for(let a=0;a<360;a+=12)MODEL.push([1,a,0]);for(let a=0;a<360;a+=24)MODEL.push([0,a,0]);
for(let k=0;k<20;k++)for(let r=24;r<160;r+=6)if(r<94||r>110)MODEL.push([-1,9+18*k,r]);
// Tarkentaa kohdistuksen taulun lankoihin ja värirajoihin
function refine(im,h){
  const{data:d,w,h:H}=im,at=(x,y,c)=>{const i=x|0,j=y|0,fx=x-i,fy=y-j,o=(j*w+i)*4+c,q=w*4;return(d[o]*(1-fx)+d[o+4]*fx)*(1-fy)+(d[o+q]*(1-fx)+d[o+q+4]*fx)*fy};
  h=h.slice();let res=9,hit=0;const rr=RINGS.slice();
  const c0=proj(h,0,0),c1=proj(h,50,0),c2=proj(h,0,50),mm=(Math.hypot(c1[0]-c0[0],c1[1]-c0[1])+Math.hypot(c2[0]-c0[0],c2[1]-c0[1]))/100;
  // Keskimääräinen reunan jyrkkyys säteellä q; rengas on kohta, jossa kaksi reunaa on 8,5-11 mm:n välein
  const ring=(lo,hi,fix)=>{const P=[];for(let q=lo-7;q<=hi+7;q+=.5){let v=0,n=0;for(let a=0;a<360;a+=4){const e=((a+9)%18+18)%18;if(e<2||e>16)continue;const p=proj(h,...pol(a,q-.7)),u=proj(h,...pol(a,q+.7));if(p[0]<2||p[1]<2||u[0]<2||u[1]<2||p[0]>w-3||p[1]>H-3||u[0]>w-3||u[1]>H-3)continue;let m=0;for(let c=0;c<3;c++)m+=Math.abs(at(...p,c)-at(...u,c));v+=Math.min(m,150);n++}P.push(n?v/n:0)}
    const g=q=>{const i=(q-lo+7)*2,k=i|0;return P[k]*(1-i+k)+(P[k+1]||0)*(i-k)};let best=-1,out=null;
    for(let c=lo;c<=hi;c+=.25)for(let d=8.5;d<=11;d+=.25){if(fix&&Math.abs(c+d/2-fix)>.3)continue;const v=g(c-d/2)+g(c+d/2);if(v>best){best=v;out=[c-d/2,c+d/2]}}return out};
  let D=null,T3=null;
  for(let it=0;it<20;it++){if(it===7||it===13){D=ring(162.5,170);T3=ring(100,103.5,107);[rr[4],rr[5]]=D;rr[2]=T3[0]}
    const E=[[],[],[],[],[],[]];
    const Q=Math.max(3,Math.round(mm*(it<4?4:it<8?2.6:1.6))),W4=Math.max(3,Math.round(mm*4)),A=[...Array(8)].map(()=>Array(8).fill(0)),b=Array(8).fill(0);let n=0,s=0;const cut=it<4?1e9:it<8?mm*1.6:mm*.9;
    for(const[ri,an,ra]of MODEL){const R=ri>0&&it<15?W4:Q;const[x,y]=pol(an,ri<0?ra:rr[ri]),[nx,ny]=pol(ri<0?an+90:an,1);
      const p=proj(h,x,y),q=proj(h,x+nx,y+ny);let ux=q[0]-p[0],uy=q[1]-p[1];const l=Math.hypot(ux,uy);ux/=l;uy/=l;
      if(p[0]<R+4||p[1]<R+4||p[0]>w-R-5||p[1]>H-R-5)continue;
      const g=[];let top=0,ti=0;
      for(let t=-R;t<=R;t++){let v=0;for(let c=0;c<3;c++)v+=Math.abs(at(p[0]+(t+1.5)*ux,p[1]+(t+1.5)*uy,c)-at(p[0]+(t-1.5)*ux,p[1]+(t-1.5)*uy,c));g.push(v);const vv=v*(1-.35*Math.abs(t)/R);if(vv>top){top=vv;ti=g.length-1}}
      if(top<60)continue;
      let sw=0,sd=0;for(let k=Math.max(0,ti-3);k<=Math.min(g.length-1,ti+3);k++){const v=g[k]*g[k];sw+=v;sd+=v*(k-R)}
      const e=sd/sw;if(ri>=0)E[ri].push(e/mm);if(Math.abs(e)>cut)continue;
      const X=x/U,Y=y/U,z=h[6]*X+h[7]*Y+1,J=[ux*X/z,ux*Y/z,ux/z,uy*X/z,uy*Y/z,uy/z,-(ux*p[0]+uy*p[1])*X/z,-(ux*p[0]+uy*p[1])*Y/z],W=1/(1+(e/(mm*.5))**2);
      for(let i=0;i<8;i++){b[i]+=W*J[i]*e;for(let j=0;j<8;j++)A[i][j]+=W*J[i]*J[j]}n++;s+=Math.abs(e);
    }
    hit=n/MODEL.length;res=s/Math.max(1,n)/mm;if(n<60)return null;
    const dd=solve(A,b);if(!dd||dd.some(v=>!isFinite(v)))return null;for(let i=0;i<8;i++)h[i]+=dd[i];
    if(it>4)for(const i of[0,1,2,4,5])if(E[i].length>8){E[i].sort((a,b)=>a-b);rr[i]=Math.max(RINGS[i]-3.5,Math.min(RINGS[i]+3.5,rr[i]+.7*E[i][E[i].length>>1]));const k=i===4?D&&D[0]:i===5?D&&D[1]:i===2?T3&&T3[0]:0;if(k)rr[i]=Math.max(k-.7,Math.min(k+.7,rr[i]))}
  }
  return{h,res,hit,rr};
}
// Etsii taulun kuvasta ilman apua: vertaa mustavalkoisten sektorien ja puna-vihreiden renkaiden kuviota
const PAT=[];
for(let k=0;k<20;k++){for(const e of[-5,0,5])for(const q of[45,70,120,145])PAT.push([...pol(18*k+e,q),k%2?1:-1,0]);for(const e of[-5,0,5])for(const q of[103,166])PAT.push([...pol(18*k+e,q),0,k%2?-1:1])}
function shrink(im,size){const k=Math.min(1,size/Math.max(im.w,im.h)),w=Math.round(im.w*k),h=Math.round(im.h*k),L=new Float32Array(w*h),C=new Float32Array(w*h),d=im.data,b=Math.max(1,Math.round(1/k)),st=Math.max(1,b>>2);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let r=0,g=0,u=0,n=0;const X=x/k|0,Y=y/k|0;for(let j=0;j<b;j+=st)for(let i=0;i<b;i+=st){const o=(Math.min(im.h-1,Y+j)*im.w+Math.min(im.w-1,X+i))*4;r+=d[o];g+=d[o+1];u+=d[o+2];n++}L[y*w+x]=(r+g+u)/n/3;C[y*w+x]=(r-g)/n}
  return{w,h,k,L,C}}
function match(t,h,col){let sx=0,sxx=0,sxy=0,sy=0,n=0,c=0,cc=0,m=0;
  for(const[x,y,a,b]of PAT){if(!a&&!col)continue;const p=proj(h,x,y),i=p[0]|0,j=p[1]|0;if(!(i>=0&&j>=0&&i<t.w&&j<t.h))return-1;
    if(a){const v=t.L[j*t.w+i];sx+=v;sxx+=v*v;sxy+=v*a;sy+=a;n++}else{const v=t.C[j*t.w+i];c+=v*b;cc+=v*v;m++}}
  const s=(sxy-sx*sy/n)/Math.sqrt(Math.max(1,sxx-sx*sx/n)*n);return col?s*.6+.4*c/Math.sqrt(Math.max(1,cc)*m):s}
function autoFind(im){
  const t=shrink(im,170),top=[];const lo=Math.min(t.w,t.h)*.2,hi=Math.max(t.w,t.h)*.52;
  for(let R=lo;R<=hi;R*=1.09)for(const ax of[.72,.86,1])for(const ay of[.8,1]){if(ax<1&&ay<1)continue;
    const a=R*ax,b=R*ay,st=Math.max(2,R*.07);for(let y=b*.95;y<t.h-b*.95;y+=st)for(let x=a*.95;x<t.w-a*.95;x+=st)for(const q of[-8,0,8]){
      const c=Math.cos(q*Math.PI/180),s=Math.sin(q*Math.PI/180),h=[a*c,-a*s,x,b*s,b*c,y,0,0],v=match(t,h,false);if(v>.3)top.push([v,h])}}
  top.sort((p,q)=>q[0]-p[0]);const f=shrink(im,520),K=f.k/t.k;let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647-.5,pick=[];
  for(const c of top){if(pick.every(p=>Math.hypot(p[1][2]-c[1][2],p[1][5]-c[1][5])>4||Math.abs(p[1][0]-c[1][0])>4))pick.push(c);if(pick.length>=8)break}
  let best=null;
  for(const[,h0]of pick){let h=h0.map((v,i)=>i<6?v*K:v),v=match(f,h,true);const R=Math.hypot(h[0],h[3]);
    for(let n=0;n<1400;n++){const z=Math.max(.04,1-n/1100),g=h.map((q,i)=>rnd()<.1?q:q+rnd()*z*(i<6?R*.13:.09)),u=match(f,g,true);if(u>v){v=u;h=g}}
    if(!best||v>best[0])best=[v,h]}
  if(!best||best[0]<.55)return null;
  const h=best[1].map((v,i)=>i<6?v/f.k:v),q=refine(im,h);if(!q)return null;const z=refine(im,q.h);return z&&z.hit>.6&&z.res<.75?z:null;
}
// Oikaisee kuvan suoraan edestä nähdyksi tauluksi
function rectify(im,h){
  const{data:d,w,h:H}=im,o=new Uint8ClampedArray(N*N*3),ok=new Uint8Array(N*N),q=w*4;
  for(let j=0,k=0;j<N;j++)for(let i=0;i<N;i++,k+=3){const p=proj(h,i/PX-HALF,j/PX-HALF),x=p[0],y=p[1];if(!(x>=0&&y>=0&&x<w-1&&y<H-1))continue;if(x>9&&y>9&&x<w-10&&y<H-10)ok[j*N+i]=1;
    const a=x|0,b=y|0,fx=x-a,fy=y-b,z=(b*w+a)*4;for(let c=0;c<3;c++)o[k+c]=(d[z+c]*(1-fx)+d[z+c+4]*fx)*(1-fy)+(d[z+c+q]*(1-fx)+d[z+c+q+4]*fx)*fy}
  const z=blur(o);z.ok=ok;return z;
}
function blur(s){const t=new Uint8ClampedArray(s.length),r=N*3,o=new Uint8ClampedArray(s.length);
  for(let k=3;k<s.length-3;k++)t[k]=(s[k-3]+2*s[k]+s[k+3]+2)>>2;for(let k=r;k<s.length-r;k++)o[k]=(t[k-r]+2*t[k]+t[k+r]+2)>>2;return o}
// Pienin ja suurin arvo 5 x 5 pisteen ympäristössä
function edges(ref){
  const L=ref.px.length,r=N*3;let lo=ref.px,hi=ref.px;
  for(const o of[3,r])for(let n=0;n<2;n++){const a=new Uint8ClampedArray(L),b=new Uint8ClampedArray(L);
    for(let k=o;k<L-o;k++){let x=lo[k],y=lo[k-o];if(y<x)x=y;y=lo[k+o];a[k]=y<x?y:x;x=hi[k];y=hi[k-o];if(y>x)x=y;y=hi[k+o];b[k]=y>x?y:x}lo=a;hi=b}
  ref.lo=lo;ref.hi=hi;
}
// Valon muutos arvioidaan alueittain, jotta varjo ei näytä tikalta. Palauttaa kertoimen 8 x 8 pisteen ruuduille.
const M8=(N>>3)+1;
function gains(p,c){
  const g=[1,1,1];for(let k=0;k<3;k++){const v=[];for(let i=k;i<p.length;i+=3*97){if(p[i]>40&&p[i]<235&&c[i]>20)v.push(c[i]/p[i])}v.sort((a,b)=>a-b);if(v.length>50)g[k]=Math.min(1.6,Math.max(.6,v[v.length>>1]))}
  const Q=7,V=[...Array(Q*Q)].map(()=>[]),all=(g[0]+g[1]+g[2])/3;
  for(let y=3;y<N;y+=7)for(let x=3;x<N;x+=7){const k=(y*N+x)*3,a=p[k]+p[k+1]+p[k+2],b=c[k]+c[k+1]+c[k+2];if(a>75&&a<720&&b>30&&b<750)V[(y*Q/N|0)*Q+(x*Q/N|0)].push(b/a/all)}
  const t=V.map(v=>{if(v.length<60)return 0;v.sort((a,b)=>a-b);return Math.min(1.8,Math.max(.45,v[v.length>>1]))}),f=t.map((v,i)=>{let m=0,n=0;for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){const X=i%Q+x,Y=(i/Q|0)+y;if(X<0||Y<0||X>=Q||Y>=Q||!t[Y*Q+X])continue;const w=x||y?.35:v?2:0;m+=w*t[Y*Q+X];n+=w}return n?m/n:1});
  const G=new Float32Array(M8*M8*3);for(let j=0;j<M8;j++)for(let i=0;i<M8;i++){const X=Math.max(0,Math.min(Q-1.001,i*8*Q/N-.5)),Y=Math.max(0,Math.min(Q-1.001,j*8*Q/N-.5)),x=X|0,y=Y|0,u=X-x,v=Y-y,q=(f[y*Q+x]*(1-u)+f[y*Q+x+1]*u)*(1-v)+(f[y*Q+Q+x]*(1-u)+f[y*Q+Q+x+1]*u)*v;for(let k=0;k<3;k++)G[(j*M8+i)*3+k]=q*g[k]}
  return G;
}
function change(prev,cur,thr=28){
  if(!prev.lo)edges(prev);
  const g=gains(prev.px,cur.px),b=new Uint8Array(N*N);let n=0;const c=cur.px,o1=prev.px.ok,o2=c.ok;
  for(let i=0,k=0;i<b.length;i++,k+=3){if(!o1[i]||!o2[i])continue;let m=0;const z=((i/N>>3)*M8+(i%N>>3))*3;for(let q=0;q<3;q++){const v=c[k+q];m=Math.max(m,prev.lo[k+q]*g[z+q]-v,v-prev.hi[k+q]*g[z+q])}
    if(m>thr){const x=(i%N)/PX-HALF,y=(i/N|0)/PX-HALF;if(x*x+y*y<232*232){b[i]=1;n++}}}
  return{b,n};
}
// Kohdistaa kuvan tyhjään tauluun: etsii pienten ruutujen siirtymät ja sovittaa niihin yhden yhteisen siirtymän
function mul3(a,b){const A=[...a,1],B=[...b,1],o=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)o.push(A[i*3]*B[j]+A[i*3+1]*B[j+3]+A[i*3+2]*B[j+6]);return o.slice(0,8).map(v=>v/o[8])}
const luma=p=>{const g=new Float32Array(N*N);for(let i=0,k=0;i<g.length;i++,k+=3)g[i]=(p[k]+p[k+1]+p[k+2])/3;return g};
function blocks(ref){
  const g=ref.g=luma(ref.px),L=[];
  for(let y=80;y<N-80;y+=26)for(let x=80;x<N-80;x+=26){if(Math.hypot(x-N/2,y-N/2)>215*PX)continue;let a=0,b=0,c=0;
    for(let j=-12;j<12;j+=2)for(let i=-12;i<12;i+=2){const k=(y+j)*N+x+i,u=g[k+2]-g[k-2],v=g[k+2*N]-g[k-2*N];a+=u*u;b+=v*v;c+=u*v}
    L.push([x,y,(a+b)/2-Math.sqrt((a-b)**2/4+c*c)])}
  ref.L=L.sort((p,q)=>q[2]-p[2]).slice(0,240);
}
function align(ref,im,h0){
  if(!ref.L)blocks(ref);const g=ref.g;let h=h0;
  {const px=rectify(im,h),S=[];
    for(let q=0;q<ref.L.length;q+=4){const[x,y]=ref.L[q],v=(X,Y)=>{const k=(Y*N+X)*3;return(px[k]+px[k+1]+px[k+2])/3};
      // Lucas-Kanade: siirtymä suoraan kuvan jyrkkyydestä
      let a=0,b=0,c=0,e=0,f=0,m=0,n=0;const T=[];for(let j=-12;j<12;j+=2)for(let i=-12;i<12;i+=2){const k=(y+j)*N+x+i,d=v(x+i,y+j)-g[k];T.push([(g[k+1]-g[k-1])/2,(g[k+N]-g[k-N])/2,d]);m+=d;n++}
      m/=n;for(const[u,w,d]of T){a+=u*u;b+=w*w;c+=u*w;e-=u*(d-m);f-=w*(d-m)}const z=a*b-c*c;if(z>1e4)S.push([(b*e-c*f)/z,(a*f-c*e)/z,x/PX-HALF,y/PX-HALF])}
    const mid=k=>S.map(p=>p[k]).sort((a,b)=>a-b)[S.length>>1],mx=mid(0),my=mid(1),G=S.filter(p=>Math.hypot(p[0]-mx,p[1]-my)<.8);
    if(S.length>30&&G.length>S.length*.6&&Math.hypot(mx,my)<1.8){
      if(Math.hypot(mx,my)<.2&&G.length>S.length*.8)return{h,px};
      const A=[0,0,0].map(()=>[0,0,0]),bx=[0,0,0],by=[0,0,0];for(const[u,w,X,Y]of G){const J=[X/U,Y/U,1];for(let i=0;i<3;i++){bx[i]+=J[i]*(X+u/PX)/U;by[i]+=J[i]*(Y+w/PX)/U;for(let j=0;j<3;j++)A[i][j]+=J[i]*J[j]}}
      const p=solve(A.map(v=>v.slice()),bx),q=solve(A.map(v=>v.slice()),by);if(p&&q){h=mul3(h,[...p,...q,0,0]);return{h,px:rectify(im,h)}}
    }}
  for(const R of[14,4,2]){
    const px=rectify(im,h),c=luma(px),M=[];
    for(const[x,y]of ref.L){
      let best=1e18,bx=0,by=0;const st=R>4?2:1,ssd=(dx,dy)=>{let s=0,n=0,m=0;for(let j=-12;j<12;j+=3)for(let i=-12;i<12;i+=3){const v=c[(y+j+dy)*N+x+i+dx]-g[(y+j)*N+x+i];s+=v*v;m+=v;n++}return s-m*m/n};
      for(let dy=-R;dy<=R;dy+=st)for(let dx=-R;dx<=R;dx+=st){const s=ssd(dx,dy);if(s<best){best=s;bx=dx;by=dy}}
      if(Math.abs(bx)===R||Math.abs(by)===R)continue;
      const sub=(a,b,d)=>{const q=a-2*b+d;return q>0?Math.max(-.6,Math.min(.6,(a-d)/2/q)):0};
      const ex=st>1?0:sub(ssd(bx-1,by),best,ssd(bx+1,by)),ey=st>1?0:sub(ssd(bx,by-1),best,ssd(bx,by+1));
      M.push([x/PX-HALF,y/PX-HALF,(x+bx+ex)/PX-HALF,(y+by+ey)/PX-HALF]);
    }
    if(M.length<60)return null;
    const med=a=>a.slice().sort((p,q)=>p-q)[a.length>>1],mx=med(M.map(m=>m[2]-m[0])),my=med(M.map(m=>m[3]-m[1]));
    let G=M.filter(m=>Math.hypot(m[2]-m[0]-mx,m[3]-m[1]-my)<(R>4?4:1.6)),d=null;
    for(const lim of[1.2,.7,.5]){if(G.length<40)return null;
      const A=[...Array(8)].map(()=>Array(8).fill(0)),b=Array(8).fill(0),add=(J,v)=>{for(let i=0;i<8;i++){b[i]+=J[i]*v;for(let j=0;j<8;j++)A[i][j]+=J[i]*J[j]}};
      for(const m of G){const[x,y,u,v]=m.map(q=>q/U);add([x,y,1,0,0,0,-u*x,-u*y],u);add([0,0,0,x,y,1,-v*x,-v*y],v)}
      d=solve(A,b);if(!d)return null;
      G=M.filter(m=>{const p=proj(d,m[0],m[1]);return Math.hypot(p[0]*U-m[2],p[1]*U-m[3])<(R>4?lim*2:lim)})}
    if(G.length<M.length*.4)return null;
    // h kuvaa taulun kuvaan; d kuvaa tyhjän taulun kohdan tämän kuvan kohtaan
    h=mul3(h,d);
  }
  return{h,px:rectify(im,h)};
}
// Poistaa yksittäiset pisteet ja palauttaa muuttuneet kohdat
function clean(b){
  const lab=new Int32Array(b.length),st=new Int32Array(b.length),out=[];let id=0;
  for(let s=0;s<b.length;s++){if(!b[s]||lab[s])continue;id++;let n=0,h=0;st[n++]=s;lab[s]=id;
    while(h<n){const p=st[h++];for(const q of[p-1,p+1,p-N,p+N,p-N-1,p-N+1,p+N-1,p+N+1])if(q>=0&&q<b.length&&b[q]&&!lab[q]){lab[q]=id;st[n++]=q}}
    if(n>=18)for(let k=0;k<n;k++)out.push([st[k]%N,st[k]/N|0,n])}
  return out;
}
// C = aiempien tikkojen keskisuunta kärjestä sulkaan, jos se jo tunnetaan
function findDart(A,C,cur,ref,strict){
  const big=A.filter(p=>p[2]>150);if(big.length<(strict?350:150))return null;
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,S=A.length>4000?A.filter((_,i)=>i%Math.ceil(A.length/4000)===0):A;
  const lean=(vx,vy)=>C?C[0]*vx+C[1]*vy:0;
  const seen=new Uint8Array(1200);let best=0,O,V;
  for(let k=0;k<1100;k++){const p=big[rnd()*big.length|0],q=big[rnd()*big.length|0];let vx=q[0]-p[0],vy=q[1]-p[1];const l=Math.hypot(vx,vy);if(l<50)continue;vx/=l;vy/=l;
    seen.fill(0);let n=0;for(const a of S){const ex=a[0]-p[0],ey=a[1]-p[1];if(Math.abs(ex*vy-ey*vx)<3){const t=((ex*vx+ey*vy)/4+600)|0;if(!seen[t]){seen[t]=1;n++}}}
    n*=.8+.2*Math.abs(lean(vx,vy));if(n>best){best=n;O=p;V=[vx,vy]}}
  if(!O)return null;
  const T=A.map(a=>{const ex=a[0]-O[0],ey=a[1]-O[1];return[ex*V[0]+ey*V[1],ex*V[1]-ey*V[0],a]}),on=T.filter(t=>Math.abs(t[1])<4),bins=[...new Set(on.map(t=>Math.floor(t[0]/4)))].sort((a,b)=>a-b);
  let run=[],c0=[];for(const v of bins){if(c0.length&&v-c0.at(-1)>8)c0=[];c0.push(v);if(c0.length>run.length)run=c0}
  const t0=run[0]*4,t1=run.at(-1)*4+4,len=(t1-t0)/PX;if(len<(strict?70:45)||run.length<20)return null;
  const wide=f=>{const v=T.filter(t=>Math.abs(t[1])<70&&f(t[0])).map(t=>Math.abs(t[1])).sort((a,b)=>a-b);return v.length?v[v.length*.9|0]:0},q=(t1-t0)*.25;
  const w1=wide(t=>t>t1-q&&t<=t1),w0=wide(t=>t>=t0&&t<t0+q),L=lean(V[0],V[1]);
  // Sulka on leveämpi pää; aiempien tikkojen suunta ratkaisee, jos leveys on epäselvä
  const far=t=>Math.hypot((O[0]+V[0]*t)/PX-HALF,(O[1]+V[1]*t)/PX-HALF),f0=far(t0),f1=far(t1);
  // Jos vain toinen pää on taululla, se on kärki
  const fwd=f0<176&&f1>195?true:f1<176&&f0>195?false:Math.abs(L)>.6&&(C[2]!==1||Math.max(w0,w1)<2.2*Math.min(w0,w1))?L>0:w1>=w0,e=fwd?t0:t1,u=fwd?V:[-V[0],-V[1]];
  let px=O[0]+V[0]*e,py=O[1]+V[1]*e,ux=u[0],uy=u[1];const size=t1-t0;
  // Suora sovitetaan uudelleen vain kärkeen ja runkoon, koska sulka vääntää suuntaa
  for(let it=0;it<3;it++){let sw=0,sx=0,sy=0;const G=[];for(const a of A){const ex=a[0]-px,ey=a[1]-py,t=ex*ux+ey*uy,d=ex*uy-ey*ux;if(t>-4&&t<size*.5&&Math.abs(d)<(it?5:7)){G.push(a);sx+=a[0];sy+=a[1];sw++}}
    if(sw<25)break;sx/=sw;sy/=sw;let a=0,b=0,c=0;for(const g of G){const x=g[0]-sx,y=g[1]-sy;a+=x*x;b+=y*y;c+=x*y}const th=.5*Math.atan2(2*c,a-b);let nx=Math.cos(th),ny=Math.sin(th);if(nx*ux+ny*uy<0){nx=-nx;ny=-ny}if(nx*ux+ny*uy<.97)break;
    const t=(px-sx)*nx+(py-sy)*ny;ux=nx;uy=ny;px=sx+t*nx;py=sy+t*ny}
  // Kärki seurataan herkemmällä rajalla niin pitkälle kuin se näkyy
  if(cur){const g=gains(ref.px,cur.px),D=(x,y)=>{const i=Math.round(x),j=Math.round(y);if(i<2||j<2||i>N-3||j>N-3)return 0;const k=(j*N+i)*3,z=((j>>3)*M8+(i>>3))*3;let m=0;for(let c=0;c<3;c++){const v=cur.px[k+c];let lo=255,hi=0;for(const o of[0,-3,3,-3*N,3*N]){const w=ref.px[k+o+c]*g[z+c];if(w<lo)lo=w;if(w>hi)hi=w}m=Math.max(m,lo-v,v-hi)}return m};
    const bg=[];for(let t=-30;t<40;t+=2)for(const d of[-15,-12,12,15])bg.push(D(px+ux*t+uy*d,py+uy*t-ux*d));bg.sort((a,b)=>a-b);const thr=Math.min(26,Math.max(8,bg[bg.length*.9|0]+3));
    let end=14,gap=0;for(let t=14;t>-38;t-=.5){let m=0,n=0;for(const d of[-1.2,0,1.2]){const v=D(px+ux*t+uy*d,py+uy*t-ux*d);if(v>thr)n++;m=Math.max(m,v)}if(n>=2){end=t;gap=0}else if((gap+=.5)>7)break}
    px+=ux*(end+1.1*PX);py+=uy*(end+1.1*PX)}
  return{x:px/PX-HALF,y:py/PX-HALF,ux,uy,len};
}
// Etsii kaikki uudet tikat: jos kaksi ehti osua ennen kuvaa, molemmat luetaan
function findDarts(b,C,cur,ref,max){
  let A=clean(b);const out=[];
  while(out.length<max){const d=findDart(A,C||(out[0]&&[out[0].ux,out[0].uy]),cur,ref,out.length>0);if(!d)break;
    if(out.length&&(out[0].ux*d.ux+out[0].uy*d.uy<.6||Math.hypot(d.x-out[0].x,d.y-out[0].y)<4))break;out.push(d);d.at=[];
    const x=(d.x+HALF)*PX,y=(d.y+HALF)*PX,l=d.len*PX;A=A.filter(a=>{const ex=a[0]-x,ey=a[1]-y,t=ex*d.ux+ey*d.uy,w=Math.abs(ex*d.uy-ey*d.ux);const mine=t>-12&&t<l+30&&w<(t>l*.5?75:11);if(mine)d.at.push(a[1]*N+a[0]);return!mine})}
  return out;
}
function score(x,y){
  const r=Math.hypot(x,y),[r0,r1,t0,t1,d0,d1]=RR,deg=(Math.atan2(x,-y)*180/Math.PI+369)%360;let near=Math.min(...RR.map(v=>Math.abs(v-r)));
  if(r>r1&&r<d1+2){const e=deg%18;near=Math.min(near,Math.sin(Math.min(e,18-e)*Math.PI/180)*r)}
  const u=near<1;if(r<r0)return{n:25,m:2,u};if(r<r1)return{n:25,m:1,u};if(r>d1)return{n:0,m:1,u};
  return{n:ORDER[deg/18|0],m:r>=d0?2:r>=t0&&r<=t1?3:1,u};
}
// Taulun seuranta kuva kerrallaan. Jokainen tikka muistetaan erikseen, joten taulun ei
// tarvitse näyttää poiston jälkeen täsmälleen samalta kuin alussa. Sama koodi toimii omassa säikeessä.
function tracker(){
  let empty=null,last=null,was=null,D=[],n=0,part=false,dirty=false,hold=false,pend=null,tries=0,H=null,C=null;
  const big=p=>p.reduce((m,a)=>Math.max(m,a[2]),0),LUMP=1500;
  const learn=ds=>{for(const d of ds){const x=(C?C[0]*.8:0)+d.ux*.2,y=(C?C[1]*.8:0)+d.uy*.2,l=Math.hypot(x,y)||1;C=[x/l,y/l,(C?C[2]:0)+1]}};
  // Tyhjä taulu otetaan uudeksi vertailukuvaksi, ja kohdistus oikaistaan lankoihin, jottei se valu vähitellen
  const adopt=(cur,im,fix)=>{if(fix){const q=refine(im,H);if(q&&q.hit>.6&&q.res<.75&&CORNERS.every(c=>{const a=proj(H,...c),b=proj(q.h,...c);return Math.hypot(a[0]-b[0],a[1]-b[1])<im.w*.006})){H=H.map((v,i)=>v*.6+q.h[i]*.4);cur={px:rectify(im,H)}}}
    empty=last=cur;was=null;D=[];n=0;part=dirty=hold=false;pend=null;tries=0;return cur};
  const same=(a,b)=>a&&b&&a.length===b.length&&a.every((d,i)=>Math.hypot(d.x-b[i].x,d.y-b[i].y)<4);
  return m=>{
    if(m.do==='init'){H=m.h;C=null;adopt({px:rectify(m.im,H)});blocks(empty);change(empty,empty);return{t:'ready',px:empty.px}}
    if(m.do==='warm'){if(last&&!last.lo)edges(last);if(empty&&!empty.lo)edges(empty);if(empty&&!empty.L)blocks(empty);return}
    const a=align(empty,m.im,H);
    if(!a){if(m.do==='clear'&&m.force){const q=refine(m.im,H);if(q)H=q.h;return{t:'empty',px:adopt({px:rectify(m.im,H)},m.im).px,h:H}}return{t:'lost'}}
    H=a.h;const cur={px:a.px},e=change(empty,cur),pts=clean(e.b),eA=pts.length,lump=big(pts),info={a:Math.round(eA/N/N*1000)/10,k:lump};
    const out=(t,o)=>({t,n,i:info,...o});
    if(m.do==='clear'){if(!m.force&&(D.length||lump>LUMP)){hold=true;dirty=true;return out('full')}return out('empty',{px:adopt(cur,m.im,true).px,h:H})}
    if(eA>N*N*.16){dirty=true;return out('busy')}
    const there=D.filter(d=>{let k=0;for(const p of d.at)k+=e.b[p];return k>d.at.length*.35});
    // Kaikki tunnetut tikat ovat poissa (tai niitä ei ollut)
    if(!there.length&&(D.length||!n)){
      const had=D.length>0;
      if(hold&&!had){if(lump>LUMP)return out('full');const q=adopt(cur,m.im,true);return out('empty',{had:true,px:q.px,h:H})}
      const ds=lump>400&&eA>260?findDarts(e.b,C,cur,empty,3):[];
      if(!ds.length){
        // Iso muutos, josta ei löydy tikkaa: katsotaan vielä uudelleen ennen kuin luovutetaan
        if(lump>LUMP&&(!had||tries<2)){dirty=true;return out('none',{again:++tries<4})}
        const end=had||dirty,q=adopt(cur,m.im,end);return out('empty',{had:end,px:end?q.px:null,h:H})}
      if((had||hold)&&!same(ds,pend)){pend=ds;return out('none',{again:true})}
      const old=had||hold;if(old){part=hold=false;n=0}
      D=ds;n=ds.length;learn(ds);last=cur;was=e.b;pend=null;tries=0;dirty=true;return out('dart',{d:ds,b:e.b,px:cur.px,h:H,full:n>=3,next:old});
    }
    if(there.length<D.length){D=there;part=true;last=cur;was=e.b;pend=null;return out('removed',{again:n<3})}
    if(n>=3||hold)return out('full');
    const c=change(last,cur),q=clean(c.b);if(q.length<150||big(q)<100){tries=0;return out('none')}
    // Vanhan tikan heilahdus muuttaa kohtia, joissa oli jo tikka; uusi tikka tuo muutoksen uuteen kohtaan
    const fresh=d=>{let k=0,on=0;for(const p of d.at){if(!was[p])k++;if(e.b[p])on++}return k>d.at.length*.3&&on>d.at.length*.5};
    const ds=findDarts(c.b,C,cur,last,3-n).filter(fresh);
    if(!ds.length)return out('none',{again:big(q)>400&&++tries<4});
    if(part&&!same(ds,pend)){pend=ds;return out('none',{again:true})}
    D=D.concat(ds);n+=ds.length;learn(ds);last=cur;was=e.b;pend=null;tries=0;return out('dart',{d:ds,b:c.b,px:cur.px,h:H,full:n>=3});
  };
}

const setRR=v=>{RR=v};
export{RR,setRR,RINGS,pol,proj,homog,refine,autoFind,CORNERS,score,tracker,N,PX,HALF};
