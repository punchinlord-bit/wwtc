// Run: node tests/engine.test.js  — exercises the data and battle engines headlessly.
const vm=require('vm'),fs=require('fs'),path=require('path');
let now=0;const timers=[];
const sb={console,Math,Date:class extends Date{static now(){return 1765339200000+now}},Intl,performance:{now:()=>now},
  setInterval:(f,ms)=>timers.push({f,ms,next:ms}),setTimeout:()=>0,window:{}};
sb.window=sb;vm.createContext(sb);
for(const f of['data.js','battle.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',f),'utf8'),sb);
const {BP}=sb,D=BP.data,B=BP.battle;let fails=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const run=ms=>{const end=now+ms;while(now<end){now+=100;for(const t of timers){t.next-=100;if(t.next<=0){t.next+=t.ms;t.f()}}}};
const states=[];BP.bus.on((e,x)=>{if(e==='state')states.push(x.to)});
D.start();run(1000);
ok(D.ticks.length>3000,'backfills ~50 min of 1-second observations');
ok(D.ticks.every((t,i)=>!i||t.t-D.ticks[i-1].t===1000),'timestamps are strictly 1 s apart');
ok(D.markets.filter(m=>m.status==='settled').length>=2,'past contracts settled');
ok(D.markets.filter(m=>m.status==='settled').every(m=>m.result===(m.settle>=m.strike?'YES':'NO')),'settlement result matches settle vs strike');
ok(D.active.close-D.active.open===900000&&D.active.open%900000===0,'active contract is an aligned 15-minute window');
D.scenario('bear');run(30000);
ok(B.dist<0&&['KRAKEN','KRAKEN2'].includes(B.state),'bear surge gives the Kraken the advantage ('+B.state+')');
D.scenario('bull');run(30000);D.scenario('bull');run(30000);
ok(B.dist>0&&['PEARL','PEARL2'].includes(B.state),'bull surge gives the Pearl the advantage ('+B.state+')');
// hysteresis: a chop at the line should not flip state every second
D.scenario('chop');states.length=0;run(40000);
ok(states.length<=8,'chop at the line changes state at most every 4 s ('+states.length+' changes in 40 s)');
D.scenario('stall');run(8000);
ok(B.state==='SILENT','stale reference feed silences the battle');
ok(D.ticks.slice(-3).every(t=>t.ref===null),'no reference values are invented while stalled');
run(20000);
const m=D.active;D.jumpTo(m.close-2000);run(3000);
ok(m.status==='closed'&&B.state==='RECKON','closed contract awaits settlement ('+B.state+')');
run(7000);
ok(m.status==='settled'&&['WIN','LOSS'].includes(B.state),'settlement triggers the Final Reckoning ('+B.state+')');
ok(D.active!==m&&D.active.status==='open','next battle already running');
process.exit(fails?1:0);
