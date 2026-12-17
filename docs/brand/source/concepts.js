// Shared geometry for mark.html and the flat favicon. Units are a 100 x 100 box, y points down, angles are degrees clockwise from east.
// ring.kind "closed" is a band between two circles. The hole can be off center. ring.kind "arc" is an open band with round caps.
// bead.kind "bead" is a sphere. bead.kind "drop" is a teardrop with its tip at angle rot.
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
  window.GEO={circle,arc,drop};
  window.CONCEPTS={
    // A. Orbit. A closed ring with one bead on it at the upper right. The bead is the current day.
    orbit:{ring:{kind:'closed',cx:50,cy:50,ro:34,ri:25,hx:50,hy:50},bead:{kind:'bead',x:69,y:27.4,r:9.6},bevel:4.1},
    // B. Crescent. The hole sits off center, so the band swells and thins like a moon phase. A drop rests in the hole.
    crescent:{ring:{kind:'closed',cx:50,cy:50,ro:34,ri:23.5,hx:55.2,hy:44.8},bead:{kind:'drop',x:55.2,y:47.2,r:8.2,rot:-90},bevel:1.4},
    // C. Arc. An open ring with the gap at the upper left. A drop hangs in the middle.
    arc:{ring:{kind:'arc',cx:50,cy:50,ro:33,ri:26,a0:-95,a1:185},bead:{kind:'drop',x:50,y:53,r:9.5,rot:-90},bevel:3.2},
  };
})();
