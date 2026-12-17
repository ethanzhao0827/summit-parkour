(function(root){
function rng(s){return()=>(s=(s*16807)%2147483647)/2147483647}
function mkState(x,y,jumps,on){return{x,y,vx:0,vy:0,on,jumps,coyote:on?.1:0,buf:0,wallT:0,wallDir:0,lock:0,dashT:0,dashCd:0,dashReady:true,dvx:0,jh:false,dh:false,face:1}}
function step(s,P,dir,J,D,dt){
 s.dashCd-=dt;s.dashT-=dt;s.lock-=dt;s.wallT-=dt;s.coyote-=dt;s.buf-=dt;
 if(dir)s.face=dir;
 if(D&&!s.dh&&s.dashReady&&s.dashCd<=0){s.dashT=.16;s.dashCd=.4;s.dashReady=false;s.dvx=(dir||s.face)*700;s.vy=0}
 s.dh=D;
 if(s.dashT>0)s.vx=s.dvx;else if(s.lock<=0){const c=s.on?16:7;s.vx+=(dir*270-s.vx)*Math.min(1,c*dt)}
 if(J&&!s.jh)s.buf=.12;
 if(s.buf>0){
  if(s.on||s.coyote>0){s.vy=-710;s.jumps=1;s.on=false;s.coyote=0;s.buf=0}
  else if(s.wallT>0){s.vy=-700;s.vx=-s.wallDir*340;s.face=-s.wallDir;s.lock=.17;s.wallT=0;s.jumps=1;s.dashReady=true;s.buf=0}
  else if(s.jumps<2){s.vy=-640;s.jumps=2;s.buf=0}}
 if(!J&&s.vy<-250&&s.dashT<=0)s.vy+=2600*dt;
 s.jh=J;
 if(s.dashT>0)s.vy=0;else{s.vy=Math.min(s.vy+1900*dt,1100);if(!s.on&&s.wallT>0&&dir==s.wallDir&&s.vy>110)s.vy=110}
 s.x+=s.vx*dt;
 for(const p of P){if(p.spike)continue;
  if(s.x+12>p.x&&s.x-12<p.x+p.w&&s.y>p.y+4&&s.y-28<p.y+p.h){
   const a=s.x+12-p.x,b=p.x+p.w-(s.x-12);
   if(s.y-p.y>6&&s.y-28<p.y+p.h-4){s.x+=a<b?-a:b;s.vx=0;s.wallT=.12;s.wallDir=a<b?1:-1}}}
 if(s.x<-382){s.x=-382;s.wallT=.12;s.wallDir=-1}if(s.x>382){s.x=382;s.wallT=.12;s.wallDir=1}
 const oy=s.y;s.y+=s.vy*dt;s.on=false;let landed=-1;
 for(let i=0;i<P.length;i++){const p=P[i];if(p.spike)continue;
  if(s.x+12>p.x&&s.x-12<p.x+p.w&&s.y>p.y&&s.y-28<p.y+p.h){
   if(oy<=p.y+2&&s.vy>=0){s.y=p.y;s.vy=0;s.on=true;s.jumps=0;s.coyote=.1;s.dashReady=true;landed=i;
    if(p.bounce&&i!==s.startIdx){s.vy=-1150;s.on=false;s.jumps=1}}
   else if(oy-28>=p.y+p.h-2&&s.vy<0){s.y=p.y+p.h+28;s.vy=0}}}
 return landed}
function trials(P,ai,bi,sx,fromBounce,R,N){
 const a=P[ai],b=P[bi],tx=b.x+b.w/2;let hits=0;
 for(let n=0;n<N;n++){
  const s=mkState(sx,a.y,0,true);s.startIdx=ai;
  if(fromBounce){s.vy=-1150;s.on=false;s.jumps=1}
  const first=fromBounce?-1:Math.floor(R()*8);let hold=0,J=false,dir=0,pressP=false,dashP=false,holdLen=6,ok=false;
  for(let f=0;f<200;f++){
   if(f%6==0){const r=R();const to=tx>s.x?1:-1;dir=r<.6?to:r<.75?0:r<.9?-to:to;pressP=R()<.22;dashP=R()<.07;holdLen=[2,6,14,30,60][(R()*5)|0]}
   if(f==first)hold=[10,25,60][(R()*3)|0];else if(f%6==0&&pressP)hold=holdLen;
   J=hold>0;hold--;
   const D=f%6==0&&dashP;
   const l=step(s,P,dir,J,D,1/60);
   if(l===bi&&s.y<=b.y+1){ok=true;break}
   if(s.y>a.y+380)break}
  if(ok)hits++}
 return hits}
function reach(a,b,opt){opt=opt||{};const extra=opt.extra||[];
 const P=[a,b,...extra],R=rng(opt.seed||4242),N=opt.N||250,need=opt.need||3;
 const xs=[a.x+14,a.x+a.w*.25,a.x+a.w*.5,a.x+a.w*.75,a.x+a.w-14];let hits=0;
 for(const sx of xs){hits+=trials(P,0,1,Math.max(-370,Math.min(370,sx)),!!opt.fromBounce,R,N/5);if(hits>=need)return true}
 return hits>=need}
const U=i=>({x:i.x,y:i.y,w:i.w,h:i.h||16,bounce:i.t=='b'});
function gen(out,y,cx,S,R,prevItem){
 let bonus=0,seedc=1;
 const ground={x:-300,y:0,w:600,h:24};
 const top={x:-170,y:-S,w:340,h:28};
 let prev=prevItem?U(prevItem):ground,prevT=prevItem?prevItem.t:'n';
 while(-y<S-120){const t=Math.min(1,-y/S);
  if(t>.2&&R()<.1){
   const ccx=Math.max(-230,Math.min(230,cx)),y1=y-90;
   const A={x:Math.round(ccx-85),y:Math.round(y1),w:170,t:'n'};
   const P1={x:Math.round(ccx-70),y:Math.round(y1-170),w:18,h:170,t:'w'},P2={x:Math.round(ccx+52),y:Math.round(y1-170),w:18,h:170,t:'w'};
   const bx=Math.min(280,ccx+60),B={x:Math.round(bx),y:Math.round(y1-185),w:90,t:'n'};
   if(reach(prev,U(A),{seed:++seedc,fromBounce:prevT=='b',N:300})&&reach(U(A),U(B),{seed:++seedc,N:3000,need:4,extra:[U(P1),U(P2)]})){
    out.push(A,P1,P2,B);prev=U(B);prevT='n';cx=bx+45;y=y1-185;bonus=0;continue}}
  let acc=null;
  for(let att=0;att<8;att++){
   const ease=att>=4,last=att==7;
   const ny=y-(last?72:(80+t*45+R()*15+(ease?-8:0))+bonus*(last?.3:1));
   const w=Math.round(125-t*70+R()*25)+(ease?25:0)+(last?30:0);
   let ncx=cx+(R()<.5?-1:1)*((50+R()*(90+t*90))*(ease?.5:1)*(last?.3:1));
   if(ncx<-330+w/2)ncx=-330+w/2+R()*60;if(ncx>330-w/2)ncx=330-w/2-R()*60;
   const p={x:Math.round(ncx-w/2),y:Math.round(ny),w,t:'n'},q=R();let nb=0;
   if(!ease){
    if(t>.06&&q<.16+t*.12){p.t='m';p.a=50+R()*70;p.s=.8+R()*1.4+t;p.o=R()*6}
    else if(t>.12&&q<.34+t*.08)p.t='c';
    else if(t>.2&&q<.46)p.t='i';
    else if(t>.1&&q<.54){p.t='b';p.w=Math.max(p.w,70);nb=150+R()*80}}
   if(reach(prev,U(p),{seed:++seedc,fromBounce:prevT=='b',N:250})||last){acc={p,ncx,nb};break}}
  const p=acc.p;out.push(p);y=p.y;cx=acc.ncx;bonus=acc.nb;prev=U(p);prevT=p.t;
  if(p.t=='n'&&p.w>=90&&t>.2&&R()<.25)out.push({x:Math.round(p.x+p.w/2-15),y:p.y-14,w:30,h:14,t:'k'})}
 let guard=0;
 while(!reach(prev,top,{seed:++seedc,fromBounce:prevT=='b',N:250})&&guard++<6){
  const ny=Math.max(y-90,-S+60),p={x:-70,y:ny,w:140,t:'n'};out.push(p);y=ny;prev=U(p);prevT='n'}}
function defaultMap(S,seed){S=S||6000;const out=[];gen(out,0,0,S,rng(seed||777));return{summit:S,plats:out,auto:true}}
root.Gen={gen,defaultMap,reach,rng,U};if(typeof module!=='undefined')module.exports=root.Gen;
})(typeof window!=='undefined'?window:globalThis);
