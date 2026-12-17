
const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const Gen=require('./public/gen.js');
const PORT=process.env.PORT||3000,DB='db.json';
const SKINS={default:0,red:50,blue:50,gold:200,neon:300,rainbow:500};
let db={};try{db=JSON.parse(fs.readFileSync(DB))}catch(e){}
const save=()=>fs.writeFile(DB,JSON.stringify(db),()=>{});
const types={'.html':'text/html','.js':'text/javascript'};
const srv=http.createServer((q,r)=>{let f=q.url.split('?')[0];if(f=='/')f='/index.html';
 const p=path.join(__dirname,'public',path.normalize(f));
 if(!p.startsWith(path.join(__dirname,'public')))return r.end();
 fs.readFile(p,(e,d)=>{if(e){r.statusCode=404;return r.end('404')}r.setHeader('Content-Type',types[path.extname(p)]||'text/plain');r.end(d)})});
const wss=new WebSocketServer({server:srv});
const rooms={},maps={};let nid=1;
const newMap=()=>Gen.defaultMap(6000,Math.floor(Math.random()*2e9)+1);
const cl=(v,a,b,d=0)=>{v=+v;if(!isFinite(v))v=d;return Math.max(a,Math.min(b,v))};
function sanitize(m){if(!m||!Array.isArray(m.plats))return null;
 return{summit:cl(m.summit,500,20000,6000),plats:m.plats.slice(0,400).map(p=>({x:cl(p.x,-400,400),y:cl(p.y,-20000,-10),w:cl(p.w,10,340,100),
  t:'nmcibkw'.includes(p.t)?p.t:'n',h:cl(p.h,10,300,16),a:cl(p.a,10,150,60),s:cl(p.s,.3,4,1.5),o:cl(p.o,0,7,0)}))}}
wss.on('connection',ws=>{
 const me={id:nid++,ws,name:'Player',char:0,skin:'default',x:0,y:0,room:null,token:null,best:0,lastSummit:0};
 const send=o=>ws.readyState==1&&ws.send(JSON.stringify(o));me.send=send;
 const prof=()=>send({t:'profile',coins:db[me.token].coins,owned:db[me.token].owned,skin:db[me.token].skin,summits:db[me.token].summits||0});
 const earn=n=>{if(n>0){db[me.token].coins+=n;save();prof()}};
 ws.on('message',m=>{let d;try{d=JSON.parse(m)}catch(e){return}
  if(d.t=='hello'){me.token=String(d.token).slice(0,64);
   db[me.token]=db[me.token]||{coins:0,owned:['default'],skin:'default',summits:0};
   me.name=String(d.name||'Player').slice(0,12);me.char=d.char|0;
   const code=String(d.room||'main').slice(0,12).toLowerCase();me.room=code;
   if(!maps[code])maps[code]=newMap();
   (rooms[code]=rooms[code]||new Set()).add(me);me.skin=db[me.token].skin;
   send({t:'welcome',id:me.id,map:maps[code]});prof();}
  if(!me.token)return;
  const rm=maps[me.room];if(!rm)return;
  if(d.t=='setmap'){const s=sanitize(d.map);if(s){maps[me.room]=s;for(const p of rooms[me.room])p.best=0,p.send({t:'map',map:s})}}
  if(d.t=='clearmap'){const s=newMap();maps[me.room]=s;for(const p of rooms[me.room])p.best=0,p.send({t:'map',map:s})}
  if(d.t=='pos'){me.x=+d.x||0;me.y=+d.y||0;me.char=d.char|0;
   const h=Math.max(0,-me.y);
   if(rm.auto&&h>me.best&&h-me.best<400){const g=Math.floor((h-me.best)/40);if(g>0){me.best+=g*40;earn(g)}}}
  if(d.t=='fell'){me.best=Math.max(0,Math.min(me.best,-me.y))}
  if(d.t=='summit'){
   if(-me.y>=rm.summit-80&&Date.now()-me.lastSummit>20000){me.lastSummit=Date.now();db[me.token].summits++;const c=rm.auto?100:20;earn(c);me.best=0;send({t:'summitok',coins:c})}}
  if(d.t=='buy'&&SKINS[d.skin]!==undefined){const p=db[me.token];
   if(!p.owned.includes(d.skin)&&p.coins>=SKINS[d.skin]){p.coins-=SKINS[d.skin];p.owned.push(d.skin);save()}
   if(p.owned.includes(d.skin)){p.skin=d.skin;me.skin=d.skin;save()}prof()}
 });
 ws.on('close',()=>{if(me.room&&rooms[me.room]){rooms[me.room].delete(me);if(!rooms[me.room].size){delete rooms[me.room];delete maps[me.room]}}});
});
setInterval(()=>{for(const c in rooms){const list=[...rooms[c]].map(p=>({id:p.id,n:p.name,c:p.char,s:p.skin,x:p.x,y:p.y}));
 for(const p of rooms[c])p.send({t:'state',p:list})}},50);
srv.listen(PORT,()=>console.log('http://localhost:'+PORT));
