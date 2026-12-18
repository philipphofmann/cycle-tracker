// Shared geometry for mark.html and the flat favicon. Units are a 100 x 100 box, y points down, angles are degrees clockwise from east.
// ring.kind "closed" is a band between two circles. The hole can be off center. ring.kind "arc" is an open band with round caps.
// ring.kind "cut" is a closed band with a V-shaped cut. ring.v is the vee2 outline of the cut, gap included.
// bead.kind "bead" is a sphere. bead.kind "drop" is a teardrop with its tip at angle rot. bead null means no bead.
// parts are extra strokes. role "accent" is light bloom, "deep" is deep bloom. flush parts sit level with the ring.
// side "L" or "R" keeps one arm of a V. clipR clips a part to a circle. perp cuts each arm square at that radius.
(function(){
  const D=Math.PI/180;
  const circle=(cx,cy,r,n=128)=>Array.from({length:n},(_,i)=>{const t=i/n*2*Math.PI;return [cx+r*Math.cos(t),cy+r*Math.sin(t)];});
  const arc=(cx,cy,ro,ri,a0,a1,n=160)=>{const p=[],rm=(ro+ri)/2,w=(ro-ri)/2;
    for(let i=0;i<=n;i++){const t=(a0+(a1-a0)*i/n)*D;p.push([cx+ro*Math.cos(t),cy+ro*Math.sin(t)]);}
    for(let i=1;i<24;i++){const t=(a1+180*i/24)*D;p.push([cx+rm*Math.cos(a1*D)+w*Math.cos(t),cy+rm*Math.sin(a1*D)+w*Math.sin(t)]);}
    for(let i=0;i<=n;i++){const t=(a1+(a0-a1)*i/n)*D;p.push([cx+ri*Math.cos(t),cy+ri*Math.sin(t)]);}
    for(let i=1;i<24;i++){const t=(a0+180+180*i/24)*D;p.push([cx+rm*Math.cos(a0*D)+w*Math.cos(t),cy+rm*Math.sin(a0*D)+w*Math.sin(t)]);}
    return p;};
  const drop=(x,y,r,rot=-90,k=1.9,n=72)=>{const a=Math.acos(1/k),p=[[0,-k*r]];
    for(let i=0;i<=n;i++){const t=a+(2*Math.PI-2*a)*i/n;p.push([r*Math.sin(t),-r*Math.cos(t)]);}
    const c=Math.cos((rot+90)*D),s=Math.sin((rot+90)*D);return p.map(([u,v])=>[x+u*c-v*s,y+u*s+v*c]);};
  // vee: a V stroke of width w. The apex is (ax,ay). The arm tops sit at y=ty, at x=lx and x=rx. The tops are cut flat.
  const vee=(ax,ay,lx,rx,ty,w)=>{
    const off=(p,q,d)=>{const dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy),nx=-dy/L*d,ny=dx/L*d;return [[p[0]+nx,p[1]+ny],[q[0]+nx,q[1]+ny]];};
    const hit=(a,b)=>{const [p1,p2]=a,[p3,p4]=b,d=(p1[0]-p2[0])*(p3[1]-p4[1])-(p1[1]-p2[1])*(p3[0]-p4[0]);
      const t=((p1[0]-p3[0])*(p3[1]-p4[1])-(p1[1]-p3[1])*(p3[0]-p4[0]))/d;return [p1[0]+t*(p2[0]-p1[0]),p1[1]+t*(p2[1]-p1[1])];};
    const atY=(l,y)=>{const [p,q]=l,t=(y-p[1])/(q[1]-p[1]);return [p[0]+t*(q[0]-p[0]),y];};
    const A=[ax,ay],L=[lx,ty],R=[rx,ty],h=w/2;
    const lo=off(L,A,h),li=off(L,A,-h),ro=off(A,R,h),ri=off(A,R,-h);
    return [atY(lo,ty),hit(lo,ro),atY(ro,ty),atY(ri,ty),hit(li,ri),atY(li,ty)];};
  // vee2: like vee, but each arm has its own width, wl and wr. flat cuts the tip off at that y.
  const vee2=(ax,ay,lx,rx,ty,wl,wr,flat)=>{
    const off=(p,q,d)=>{const dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy),nx=-dy/L*d,ny=dx/L*d;return [[p[0]+nx,p[1]+ny],[q[0]+nx,q[1]+ny]];};
    const hit=(a,b)=>{const [p1,p2]=a,[p3,p4]=b,d=(p1[0]-p2[0])*(p3[1]-p4[1])-(p1[1]-p2[1])*(p3[0]-p4[0]);
      const t=((p1[0]-p3[0])*(p3[1]-p4[1])-(p1[1]-p3[1])*(p3[0]-p4[0]))/d;return [p1[0]+t*(p2[0]-p1[0]),p1[1]+t*(p2[1]-p1[1])];};
    const atY=(l,y)=>{const [p,q]=l,t=(y-p[1])/(q[1]-p[1]);return [p[0]+t*(q[0]-p[0]),y];};
    const A=[ax,ay],L=[lx,ty],R=[rx,ty];
    const lo=off(L,A,wl/2),li=off(L,A,-wl/2),ro=off(A,R,wr/2),ri=off(A,R,-wr/2);
    let v=[atY(lo,ty),hit(lo,ro),atY(ro,ty),atY(ri,ty),hit(li,ri),atY(li,ty)];
    if(flat)v=clip(v,[[-50,-50],[150,-50],[150,flat],[-50,flat]]);
    return v;};
  // clip: Sutherland-Hodgman clip of a polygon against a convex polygon, for example a circle.
  const clip=(subj,cp)=>{let out=subj;
    const inside=(p,a,b)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>=0;
    const X=(p,q,a,b)=>{const a1=q[1]-p[1],b1=p[0]-q[0],c1=a1*p[0]+b1*p[1],a2=b[1]-a[1],b2=a[0]-b[0],c2=a2*a[0]+b2*a[1],d=a1*b2-a2*b1;return [(b2*c1-b1*c2)/d,(a1*c2-a2*c1)/d];};
    for(let i=0;i<cp.length;i++){const a=cp[i],b=cp[(i+1)%cp.length],inp=out;out=[];
      for(let j=0;j<inp.length;j++){const p=inp[j],q=inp[(j+1)%inp.length],pi=inside(p,a,b),qi=inside(q,a,b);
        if(pi){out.push(p);if(!qi)out.push(X(p,q,a,b));}else if(qi)out.push(X(p,q,a,b));}}
    // Drop points that repeat or lie on a straight line, so the triangulation stays clean.
    out=out.filter((p,i)=>{const q=out[(i+1)%out.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>1e-6;});
    return out.filter((p,i)=>{const a=out[(i-1+out.length)%out.length],c=out[(i+1)%out.length];return Math.abs((p[0]-a[0])*(c[1]-a[1])-(p[1]-a[1])*(c[0]-a[0]))>1e-6;});};
  // cutRing: a ring with a V-shaped cut. v is an unclipped vee polygon that already includes the gap.
  // It returns the big C-shaped piece and the small piece between the arms.
  const cutRing=(cx,cy,ro,ri,v,n=180)=>{
    const meet=(p,q,r)=>{const dx=q[0]-p[0],dy=q[1]-p[1],fx=p[0]-cx,fy=p[1]-cy,a=dx*dx+dy*dy,b=2*(fx*dx+fy*dy),c=fx*fx+fy*fy-r*r,disc=b*b-4*a*c;
      if(disc<0)return null;const t=(-b-Math.sqrt(disc))/(2*a);return [p[0]+t*dx,p[1]+t*dy];};
    const ang=p=>Math.atan2(p[1]-cy,p[0]-cx);
    const arcPts=(r,a0,a1)=>Array.from({length:n+1},(_,i)=>{const u=a0+(a1-a0)*i/n;return [cx+r*Math.cos(u),cy+r*Math.sin(u)];});
    const [TLo,Ao,TRo,TRi,N,TLi]=v;
    // Outer edges, walked from the top toward the tip.
    const A=meet(TRo,Ao,ro),B=meet(TLo,Ao,ro),C=meet(TLo,Ao,ri),D=meet(TRo,Ao,ri);
    let aA=ang(A),aB=ang(B);if(aB<aA)aB+=2*Math.PI;
    let aC=ang(C),aD=ang(D);if(aC<aD)aC+=2*Math.PI;
    const big=[...arcPts(ro,aA,aB),...arcPts(ri,aC,aD)];
    // Inner edges, walked from the top toward the notch.
    const E=meet(TLi,N,ro),F=meet(TRi,N,ro);
    let small=null;
    if(E&&F){let aE=ang(E),aF=ang(F);if(aF<aE)aF+=2*Math.PI;
      if(Math.hypot(N[0]-cx,N[1]-cy)>=ri)small=[...arcPts(ro,aE,aF,48),N];
      else{const G=meet(TLi,N,ri),H=meet(TRi,N,ri);let aG=ang(G),aH=ang(H);if(aH<aG)aH+=2*Math.PI;small=[...arcPts(ro,aE,aF),...arcPts(ri,aH,aG)];}}
    return small?[big,small]:[big];};
  // perpCut: cut each arm of a vee square to its own direction, where the arm's center line reaches radius r.
  const perpCut=(pts,vv,r,cx=50,cy=50)=>{const [ax,ay,lx,rx,ty]=vv;
    const half=(poly,P,N)=>{const out=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],dp=(p[0]-P[0])*N[0]+(p[1]-P[1])*N[1],dq=(q[0]-P[0])*N[0]+(q[1]-P[1])*N[1];
      if(dp>=0)out.push(p);if((dp>=0)!==(dq>=0)){const t=dp/(dp-dq);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}}return out;};
    for(const T of [[lx,ty],[rx,ty]]){const dx=ax-T[0],dy=ay-T[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;
      const fx=T[0]-cx,fy=T[1]-cy,b=2*(fx*ux+fy*uy),c=fx*fx+fy*fy-r*r,t=(-b-Math.sqrt(b*b-4*c))/2;
      pts=half(pts,[T[0]+t*ux,T[1]+t*uy],[ux,uy]);}
    return pts;};
  window.GEO={circle,arc,drop,vee,vee2,clip,cutRing,perpCut};
  window.CONCEPTS={
    // Inlay. Chosen for Ovavis on 2026-12-18. The ring is the O. A bloom V is set flush into a real cut at the top.
    // The V stays inside the outer circle, so the outline stays round.
    inlay:{ring:{kind:'cut',cx:50,cy:50,ro:34,ri:25,v:[50,46,30,70,8,9+3,9+3]},bead:null,bevel:3,
      parts:[{role:'accent',flush:true,clipR:34,vee2:[50,46,30,70,8,9,9,46.6]}]},
    // Inlay fold. The inlay with a light left arm and a deep right arm, like a folded ribbon.
    inlayFold:{ring:{kind:'cut',cx:50,cy:50,ro:34,ri:25,v:[50,46,30,70,8,9+3,9+3]},bead:null,bevel:3,
      parts:[{role:'accent',flush:true,clipR:34,side:'L',vee2:[50,46,30,70,8,9,9,46.6]},{role:'deep',flush:true,clipR:34,side:'R',vee2:[50,46,30,70,8,9,9,46.6]}]},
    // Crown. The V rises above the ring and passes through a cut in it.
    crown:{ring:{kind:'cut',cx:50,cy:50,ro:34,ri:25,v:[50,41,32,68,10,9+3,9+3]},bead:null,bevel:3,
      parts:[{role:'accent',flush:true,vee2:[50,41,32,68,13,9,9,41.6]}]},
    // Ribbon. The V rises a little above the ring and each arm ends square to its own direction.
    ribbon:{ring:{kind:'cut',cx:50,cy:50,ro:34,ri:25,v:[50,46,30,70,4,9+3,9+3]},bead:null,bevel:3,
      parts:[{role:'accent',flush:true,perp:38,vee2:[50,46,30,70,0,9,9,46.6]}]},
    // Orbit. The icon before the name Ovavis. A closed ring with one bead at the upper right. The bead is the current day.
    orbit:{ring:{kind:'closed',cx:50,cy:50,ro:34,ri:25,hx:50,hy:50},bead:{kind:'bead',x:69,y:27.4,r:9.6},bevel:4.1},
  };
})();
