
const canvas=document.querySelector('#world'),ctx=canvas.getContext('2d'),mini=document.querySelector('#minimap'),mctx=mini.getContext('2d');
const ui={hp:document.querySelector('#hpBar'),mp:document.querySelector('#mpBar'),hpText:document.querySelector('#hpText'),mpText:document.querySelector('#mpText'),level:document.querySelector('#level'),xp:document.querySelector('#xpFill'),kills:document.querySelector('#killCount'),toast:document.querySelector('#toast'),panel:document.querySelector('#panel'),panelTitle:document.querySelector('#panelTitle'),panelContent:document.querySelector('#panelContent')};
let W=0,H=0,dpr=1,last=0,elapsed=0,worldClock=0,shake=0;
const classes=[{name:'Warrior',title:'Veil Warden',icon:'⚔',skill:'Rift',desc:'A vanguard who rends the veil with a cleaving shockwave.',color:'#c78d61'},{name:'Mage',title:'Ashen Arcanist',icon:'✧',skill:'Starfall',desc:'Calls down an ember-star that bursts into seeking fire.',color:'#92aee3'},{name:'Ranger',title:'Thorn Stalker',icon:'➶',skill:'Volley',desc:'Unleashes a fan of spectral arrows from the treeline.',color:'#92bd82'},{name:'Assassin',title:'Gloam Knife',icon:'⌁',skill:'Umbral Step',desc:'Vanishes and reappears behind foes in a cutting flash.',color:'#bf83bd'},{name:'Paladin',title:'Dawn Oath',icon:'✦',skill:'Sanctuary',desc:'A radiant pulse heals you and scorches nearby dead.',color:'#e4c879'},{name:'Necromancer',title:'Grave Cantor',icon:'☠',skill:'Soul Chain',desc:'Binds nearby foes with a hungry chain of souls.',color:'#8fc5ba'}];
let chosen=0,started=false,panelMode='',lastAttack=0,lastSkill=0,lastDodge=0,lastHurt=0;
const hero={x:0,y:0,hp:100,maxHp:100,mp:70,maxMp:70,level:1,xp:0,next:100,kills:0,potions:3,damage:16,speed:175,dir:0,dodge:0,invuln:0,attack:0,attackDir:0,weapon:0,coins:0};
const gear=[{name:'Gravewood Edge',type:'weapon',rarity:'Common',icon:'⚔',bonus:0,desc:'A chipped blade that remembers the hand that made it.'},{name:'Ashen Thread Mantle',type:'armor',rarity:'Magic',icon:'♜',bonus:3,desc:'+3% chance to evade. Sewn from funeral shrouds.'}];
const enemies=[],particles=[],drops=[],decor=[],keys={},mouse={x:0,y:0,down:false};
const regions=[{name:'THE WEEPING MARCH',weather:'☾  DUSK · MIST DRIFTING',ground:'#303c35'},{name:'BRACKENFALL',weather:'☼  OVERCAST · WIND THROUGH PINES',ground:'#354337'},{name:'THE SUNKEN CHAPEL',weather:'☾  MIDNIGHT · COLD RAIN',ground:'#34393a'},{name:'ASHEN CROSSING',weather:'☀  PALE DAWN · CINDERFALL',ground:'#494138'}];
let region=0,weatherTick=0,bossSpawned=false,bossDead=false,questComplete=false;
const rand=(a,b)=>Math.random()*(b-a)+a,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=Math.floor(W*dpr);canvas.height=Math.floor(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);mini.width=mini.clientWidth*dpr;mini.height=mini.clientHeight*dpr;mctx.setTransform(dpr,0,0,dpr,0,0)}addEventListener('resize',resize);resize();
function tell(text){ui.toast.textContent=text;ui.toast.classList.add('show');clearTimeout(tell.t);tell.t=setTimeout(()=>ui.toast.classList.remove('show'),2100)}
function setClass(n){chosen=n;document.querySelectorAll('.pick').forEach((el,i)=>el.classList.toggle('active',i===n));const c=classes[n];document.querySelector('#classButton').innerHTML='✧ &nbsp; '+c.name.toUpperCase();document.querySelector('#portrait').textContent=c.icon;document.querySelector('#heroName').textContent=c.title.toUpperCase();document.querySelector('#classLabel').textContent=c.name.toUpperCase();document.querySelector('#skillIcon').textContent=c.icon;document.querySelector('#skillLabel').textContent=c.skill.toUpperCase().slice(0,7);hero.damage=chosen===0?18:chosen===3?14:16;hero.maxMp=chosen===4?90:70;hero.mp=hero.maxMp}
function startGame(){started=true;document.querySelector('#intro').classList.add('hidden');if(!enemies.length){hero.x=0;hero.y=0;spawnInitial()}tell('The drowned bell tolls beneath the mire…')}
document.querySelector('#classSelect').innerHTML=classes.map((c,i)=>`<button class="pick ${i===0?'active':''}" data-i="${i}">${c.icon} ${c.name}</button>`).join('');document.querySelectorAll('.pick').forEach(b=>b.onclick=()=>setClass(+b.dataset.i));setClass(0);document.querySelector('#startButton').onclick=startGame;
function spawnEnemy(x,y,type='hollow'){const boss=type==='boss',elite=type==='elite';enemies.push({x,y,type,hp:boss?650:elite?90:42,maxHp:boss?650:elite?90:42,damage:boss?22:elite?12:8,speed:boss?52:elite?62:46,r:boss?29:elite?17:13,attack:rand(.3,1.8),phase:1,hit:0,stun:0,dead:false,seed:rand(0,10),name:boss?'THE BELL-THROAT':elite?'Mirebound Sentinel':'Hollowbound'})}
function spawnInitial(){for(let i=0;i<9;i++){let a=rand(0,Math.PI*2),r=rand(150,520);spawnEnemy(Math.cos(a)*r,Math.sin(a)*r,i===7?'elite':'hollow')}for(let i=0;i<90;i++){let x=rand(-1000,1000),y=rand(-850,850);decor.push({x,y,type:decorationType(x,y),seed:rand(0,100)})}decor.push({x:330,y:-220,type:'ruin',seed:7},{x:348,y:-211,type:'torch',seed:8},{x:310,y:-234,type:'grave',seed:9})}
function decorationType(x,y){const r=Math.random();if(Math.hypot(x-330,y+220)<150)return r<.52?'ruin':r<.74?'grave':'shrub';return r<.22?'pine':r<.35?'deadpine':r<.44?'rock':r<.51?'stump':r<.58?'grave':r<.62?'torch':'shrub'}
const iso=(x,y)=>({x:(x-y)*.72,y:(x+y)*.39});
function screenPos(x,y){const p=iso(x-hero.x,y-hero.y);return{x:W/2+p.x,y:H/2+p.y+12}}
function worldFromScreen(sx,sy){const a=(sx-W/2)/.72,b=(sy-H/2-12)/.39;return{x:hero.x+(a+b)/2,y:hero.y+(b-a)/2}}
function groundAt(x,y){const d=Math.hypot(x,y);if(d>760)return 0;if(Math.hypot(x-330,y+220)<150)return 2;if(Math.hypot(x+430,y-300)<190)return 3;return 1}
function randSeed(x,y){let v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v)}
function drawGround(){const tile=42,extent=Math.ceil(Math.max(W,H)/tile)+8;ctx.fillStyle='#18201d';ctx.fillRect(0,0,W,H);for(let iy=-extent;iy<=extent;iy++)for(let ix=-extent;ix<=extent;ix++){const wx=hero.x+ix*tile,wy=hero.y+iy*tile,sp=screenPos(wx,wy),kind=groundAt(wx,wy);const palettes=['#171c1a',regions[region].ground,'#353837','#514839'];const base=palettes[kind]||palettes[1];ctx.fillStyle=base;ctx.beginPath();ctx.moveTo(sp.x,sp.y-tile*.32);ctx.lineTo(sp.x+tile*.72,sp.y);ctx.lineTo(sp.x,sp.y+tile*.32);ctx.lineTo(sp.x-tile*.72,sp.y);ctx.closePath();ctx.fill();if((ix*7+iy*13)%7===0){ctx.fillStyle='rgba(190,185,158,.035)';ctx.beginPath();ctx.ellipse(sp.x+randSeed(ix,iy)*25-12,sp.y,2,1,0,0,Math.PI*2);ctx.fill()}}}
function drawTree(x,y,type){const p=screenPos(x,y);if(p.x< -80||p.x>W+80||p.y< -130||p.y>H+70)return;const s=type==='pine'?1:type==='deadpine'?.85:.78;ctx.save();ctx.translate(p.x,p.y);ctx.scale(s,s);ctx.fillStyle='#070a08aa';ctx.beginPath();ctx.ellipse(4,8,25,10,0,0,7);ctx.fill();if(type==='pine'){ctx.fillStyle='#27372c';ctx.beginPath();ctx.moveTo(0,-70);ctx.lineTo(-34,-6);ctx.lineTo(-12,-13);ctx.lineTo(-31,5);ctx.lineTo(31,5);ctx.lineTo(11,-15);ctx.lineTo(35,-7);ctx.closePath();ctx.fill();ctx.fillStyle='#3d5140';ctx.beginPath();ctx.moveTo(-2,-62);ctx.lineTo(-29,-9);ctx.lineTo(0,-18);ctx.lineTo(24,-7);ctx.closePath();ctx.fill();ctx.fillStyle='#473a2b';ctx.fillRect(-3,-8,6,16)}else if(type==='deadpine'){ctx.strokeStyle='#534a39';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,4);ctx.lineTo(-2,-48);ctx.lineTo(-18,-65);ctx.moveTo(-1,-33);ctx.lineTo(22,-52);ctx.lineTo(30,-68);ctx.moveTo(-3,-49);ctx.lineTo(-13,-58);ctx.stroke();ctx.strokeStyle='#746044';ctx.lineWidth=2;ctx.stroke()}else if(type==='rock'||type==='ruin'){ctx.fillStyle=type==='ruin'?'#62604f':'#51584e';ctx.beginPath();ctx.moveTo(-22,2);ctx.lineTo(-18,-16);ctx.lineTo(-6,-26);ctx.lineTo(14,-20);ctx.lineTo(22,-5);ctx.lineTo(16,6);ctx.closePath();ctx.fill();ctx.fillStyle='#81806b';ctx.beginPath();ctx.moveTo(-18,-16);ctx.lineTo(-6,-26);ctx.lineTo(9,-20);ctx.lineTo(-3,-17);ctx.closePath();ctx.fill();if(type==='ruin'){ctx.fillStyle='#484a40';ctx.fillRect(-5,-19,7,23);ctx.fillRect(10,-10,5,16)}}else if(type==='grave'){ctx.fillStyle='#6b6857';ctx.fillRect(-8,-20,16,24);ctx.fillStyle='#91866b';ctx.fillRect(-8,-20,16,3);ctx.fillRect(-2,-27,4,10)}else if(type==='torch'){ctx.fillStyle='#51412b';ctx.fillRect(-2,-17,4,22);ctx.fillStyle='#e99c4b';ctx.shadowColor='#ef9a37';ctx.shadowBlur=14;ctx.beginPath();ctx.arc(0,-19,4,0,7);ctx.fill();ctx.shadowBlur=0}else if(type==='stump'){ctx.fillStyle='#49372b';ctx.fillRect(-8,-9,16,13);ctx.fillStyle='#8c7251';ctx.beginPath();ctx.ellipse(0,-9,8,3,0,0,7);ctx.fill()}else{ctx.fillStyle='#334135';ctx.beginPath();ctx.ellipse(-5,-3,14,9,0,0,7);ctx.ellipse(8,-3,12,8,0,0,7);ctx.fill()}ctx.restore()}
function drawHero(){const p=screenPos(hero.x,hero.y),c=classes[chosen];if(hero.invuln>0&&Math.floor(elapsed*18)%2===0)return;ctx.save();ctx.translate(p.x,p.y);if(hero.dodge>0)ctx.globalAlpha=.5;ctx.fillStyle='#070807a8';ctx.beginPath();ctx.ellipse(0,8,17,7,0,0,7);ctx.fill();ctx.fillStyle='#282a26';ctx.beginPath();ctx.ellipse(0,-2,11,16,0,0,7);ctx.fill();ctx.fillStyle=c.color;ctx.beginPath();ctx.moveTo(-10,-6);ctx.lineTo(-8,-20);ctx.lineTo(0,-25);ctx.lineTo(9,-18);ctx.lineTo(11,-5);ctx.closePath();ctx.fill();ctx.fillStyle='#d3c09a';ctx.beginPath();ctx.arc(0,-24,6,0,7);ctx.fill();ctx.fillStyle='#201f1b';ctx.beginPath();ctx.moveTo(-7,-25);ctx.lineTo(-1,-33);ctx.lineTo(7,-26);ctx.closePath();ctx.fill();ctx.save();ctx.rotate(hero.attack>0?hero.attackDir:hero.dir);ctx.strokeStyle=chosen===2?'#b9d1c6':'#c6c6bd';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(6,-6);ctx.lineTo(19,-17);ctx.stroke();ctx.strokeStyle='#9d7043';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(11,-7);ctx.lineTo(14,-4);ctx.stroke();ctx.restore();if(hero.attack>0){ctx.strokeStyle=`rgba(235,220,174,${hero.attack*2})`;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-10,31,hero.attackDir-.8,hero.attackDir+.8);ctx.stroke()}ctx.restore();if(hero.level>1){ctx.fillStyle='#e2ce91';ctx.font='9px DM Sans';ctx.textAlign='center';ctx.fillText('✦ '+hero.level,p.x,p.y-43)}}
function drawEnemy(e){const p=screenPos(e.x,e.y);if(p.x< -80||p.x>W+80||p.y< -100||p.y>H+70)return;const boss=e.type==='boss',elite=e.type==='elite',bob=Math.sin(elapsed*3+e.seed)*2;ctx.save();ctx.translate(p.x,p.y+bob);ctx.fillStyle='#050706a8';ctx.beginPath();ctx.ellipse(2,7,e.r*1.25,7,0,0,7);ctx.fill();ctx.fillStyle=boss?'#642f34':elite?'#64533d':'#43483f';ctx.beginPath();if(boss){ctx.moveTo(-22,5);ctx.lineTo(-18,-31);ctx.lineTo(-8,-42);ctx.lineTo(-15,-53);ctx.lineTo(-1,-45);ctx.lineTo(10,-53);ctx.lineTo(7,-40);ctx.lineTo(21,-31);ctx.lineTo(22,5)}else ctx.ellipse(0,-8,e.r*.78,e.r*1.1,0,0,7);ctx.closePath();ctx.fill();ctx.fillStyle=elite?'#dbbd74':'#b4c18b';ctx.fillRect(-6,-13,3,2);ctx.fillRect(3,-13,3,2);if(e.hp<e.maxHp||boss||elite){const bw=boss?76:36;ctx.fillStyle='#151513';ctx.fillRect(-bw/2,boss?-67:-42,bw,4);ctx.fillStyle=boss?'#c35f56':elite?'#d2a55c':'#a9514c';ctx.fillRect(-bw/2,boss?-67:-42,bw*e.hp/e.maxHp,4);if(boss){ctx.fillStyle='#e8d7b4';ctx.font='10px Cinzel';ctx.textAlign='center';ctx.fillText(e.name,0,-75)}}ctx.restore()}
function drawParticles(dt){for(let i=particles.length-1;i>=0;i--){const a=particles[i];if(dt){a.life-=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.vx*=.98;a.vy*=.98}if(a.life<=0){particles.splice(i,1);continue}const p=screenPos(a.x,a.y);ctx.globalAlpha=clamp(a.life/a.max,0,1);ctx.fillStyle=a.color;ctx.shadowColor=a.color;ctx.shadowBlur=a.glow||8;ctx.beginPath();ctx.arc(p.x,p.y,a.size,0,7);ctx.fill();ctx.shadowBlur=0}ctx.globalAlpha=1}
function burst(x,y,color,n=12,power=90){for(let i=0;i<n;i++){let a=rand(0,Math.PI*2),v=rand(power*.25,power);particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(.25,.7),max:.7,color,size:rand(1.5,4),glow:10})}}
function drawDrops(){for(const d of drops){const p=screenPos(d.x,d.y),bob=Math.sin(elapsed*3+d.seed)*3;ctx.save();ctx.translate(p.x,p.y-10+bob);ctx.shadowBlur=12;ctx.shadowColor=d.color;ctx.fillStyle=d.color;ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(6,0);ctx.lineTo(0,7);ctx.lineTo(-6,0);ctx.closePath();ctx.fill();ctx.restore()}}
function drawLighting(){const night=(Math.sin(worldClock*.035-.6)+1)/2,g=ctx.createRadialGradient(W/2,H/2,80,W/2,H/2,Math.max(W,H)*.72);g.addColorStop(0,'rgba(9,12,12,0)');g.addColorStop(1,`rgba(5,9,10,${.35+night*.22})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);const light=ctx.createRadialGradient(W/2,H/2-5,12,W/2,H/2-5,260);light.addColorStop(0,'rgba(221,185,119,.085)');light.addColorStop(1,'rgba(221,185,119,0)');ctx.fillStyle=light;ctx.fillRect(W/2-260,H/2-260,520,520)}
function drawMinimap(){const w=mini.clientWidth,h=mini.clientHeight;if(!w||!h)return;mctx.clearRect(0,0,w,h);mctx.fillStyle='#18221d';mctx.fillRect(0,0,w,h);mctx.strokeStyle='#5e705b55';mctx.lineWidth=2;mctx.beginPath();mctx.moveTo(6,h*.68);mctx.quadraticCurveTo(w*.44,h*.56,w*.32,h*.23);mctx.quadraticCurveTo(w*.58,h*.17,w-4,h*.3);mctx.stroke();mctx.fillStyle='#5d5542';mctx.beginPath();mctx.arc(w*.74,h*.28,18,0,7);mctx.fill();mctx.strokeStyle='#aa9366';mctx.strokeRect(w*.64,h*.18,20,20);decor.forEach(d=>{let x=w/2+(d.x-hero.x)*.075,y=h/2+(d.y-hero.y)*.075;if(x>0&&x<w&&y>0&&y<h&&(d.type==='pine'||d.type==='ruin')){mctx.fillStyle=d.type==='ruin'?'#9c8153':'#405745';mctx.fillRect(x,y,2,2)}});enemies.forEach(e=>{let x=w/2+(e.x-hero.x)*.075,y=h/2+(e.y-hero.y)*.075;mctx.fillStyle=e.type==='boss'?'#e15151':e.type==='elite'?'#d4b366':'#b45b50';mctx.beginPath();mctx.arc(x,y,e.type==='boss'?3:1.6,0,7);mctx.fill()});mctx.fillStyle='#ead499';mctx.beginPath();mctx.arc(w/2,h/2,3.3,0,7);mctx.fill()}
function draw(){ctx.save();if(shake>0){ctx.translate(rand(-shake,shake),rand(-shake,shake));shake=Math.max(0,shake-.45)}drawGround();decor.sort((a,b)=>(a.x+a.y)-(b.x+b.y));decor.forEach(d=>drawTree(d.x,d.y,d.type));drawDrops();enemies.sort((a,b)=>(a.x+a.y)-(b.x+b.y)).forEach(drawEnemy);drawHero();drawParticles(0);drawLighting();drawMinimap();ctx.restore()}
function damageEnemy(e,amount,kind='steel'){if(e.dead)return;e.hp-=amount;e.hit=.12;burst(e.x,e.y-8,kind==='arcane'?'#9cc8d2':kind==='holy'?'#f4d893':'#c77d66',kind==='heavy'?11:5,kind==='heavy'?115:65);if(e.hp<=0){e.dead=true;hero.kills++;hero.xp+=e.type==='boss'?220:e.type==='elite'?55:22;hero.coins+=Math.floor(rand(2,8));if(Math.random()<.42||e.type==='boss')drops.push({x:e.x,y:e.y,type:'loot',seed:rand(0,8),color:e.type==='boss'?'#e4b85d':Math.random()<.17?'#8eb3d6':'#bfa263'});if(e.type==='boss'){bossDead=true;questComplete=true;document.querySelector('#questTitle').textContent='The Bell Falls Silent';document.querySelector('#questText').textContent='The chapel song is broken. Decide what to do with the crown shard.';document.querySelector('#objective').innerHTML='✧ &nbsp; Return to the ruined altar <b>0 / 1</b>';tell('BOSS SLAIN · THE CHAPEL REMEMBERS');}else if(hero.kills===6&&!bossSpawned)triggerBoss();else if(hero.kills===6)document.querySelector('#questText').textContent='A great shape climbs from the chapel crypt. Face the Bell-Throat.';ui.kills.textContent=`${Math.min(hero.kills,6)} / 6`;if(hero.xp>=hero.next)levelUp();if(Math.random()<.22&&hero.potions<5)hero.potions++;syncUI()}}
function levelUp(){hero.xp-=hero.next;hero.level++;hero.next=Math.floor(hero.next*1.35);hero.maxHp+=18;hero.hp=hero.maxHp;hero.maxMp+=8;hero.mp=hero.maxMp;hero.damage+=2;tell(`LEVEL ${hero.level} · YOUR WILL HARDENS`);syncUI()}
function triggerBoss(){bossSpawned=true;spawnEnemy(330,-220,'boss');region=2;updateRegion();tell('THE BELL-THROAT RISES FROM THE SUNKEN CHAPEL')}
function updateRegion(){document.querySelector('#regionName').textContent=regions[region].name;document.querySelector('#weather').textContent=regions[region].weather}
function nearestEnemy(max=Infinity){let target=null,d=max;for(const e of enemies){if(e.dead)continue;const n=dist(hero,e);if(n<d){d=n;target=e}}return target}
function doAttack(){if(!started||elapsed-lastAttack<.38||hero.hp<=0)return;lastAttack=elapsed;hero.attack=.25;const target=nearestEnemy(97);hero.attackDir=target?Math.atan2(target.y-hero.y,target.x-hero.x):hero.dir;if(target){const crit=Math.random()<.12,damage=hero.damage*(crit?2:1);damageEnemy(target,damage,crit?'heavy':'steel');if(crit)tell('CRITICAL STRIKE')}else{const p=worldFromScreen(mouse.x,mouse.y);hero.attackDir=Math.atan2(p.y-hero.y,p.x-hero.x);burst(hero.x+Math.cos(hero.attackDir)*42,hero.y+Math.sin(hero.attackDir)*42,'#d0b782',3,35)}}
function doSkill(){if(!started||elapsed-lastSkill<4||hero.mp<18||hero.hp<=0)return;lastSkill=elapsed;hero.mp-=18;const c=chosen,target=nearestEnemy(c===2?370:c===3?230:230);hero.attackDir=target?Math.atan2(target.y-hero.y,target.x-hero.x):hero.dir;let color=['#d7ad76','#8dc2e7','#b2d8be','#c695d1','#f0dc9d','#9bd7c4'][c];burst(hero.x,hero.y,color,25,130);if(c===4){hero.hp=Math.min(hero.maxHp,hero.hp+30);for(const e of enemies)if(!e.dead&&dist(hero,e)<155)damageEnemy(e,35,'holy');tell('SANCTUARY · VITALITY RESTORED')}else if(c===2){for(const e of enemies)if(!e.dead&&dist(hero,e)<370&&Math.abs(Math.atan2(e.y-hero.y,e.x-hero.x)-hero.attackDir)<.8)damageEnemy(e,hero.damage*1.7,'arcane');tell('THORN VOLLEY')}else if(c===3){hero.dodge=.6;hero.invuln=.8;hero.x+=Math.cos(hero.attackDir)*130;hero.y+=Math.sin(hero.attackDir)*130;for(const e of enemies)if(!e.dead&&dist(hero,e)<115)damageEnemy(e,hero.damage*2,'arcane');tell('UMBRAL STEP')}else if(c===1){const target=nearestEnemy(390);if(target){for(let i=0;i<3;i++){setTimeout(()=>{if(!target.dead)damageEnemy(target,hero.damage*1.3,'arcane');burst(target.x,target.y,'#8dc2e7',8,90)},i*220)}tell('STARFALL · EMBER STARS DESCEND')}else tell('STARFALL · NO FOE IN SIGHT')}else if(c===5){for(const e of enemies)if(!e.dead&&dist(hero,e)<250){e.stun=1.5;damageEnemy(e,hero.damage*1.8,'arcane')}tell('SOUL CHAIN · THE DEAD ARE BOUND')}else{for(const e of enemies)if(!e.dead&&dist(hero,e)<135)damageEnemy(e,hero.damage*2.15,'heavy');tell('RIFT · THE VEIL SPLINTERS')}syncUI()}
function dodge(){if(!started||elapsed-lastDodge<1.15||hero.hp<=0)return;lastDodge=elapsed;hero.dodge=.28;hero.invuln=.42;let vx=(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0),vy=(keys.s||keys.ArrowDown?1:0)-(keys.w||keys.ArrowUp?1:0);if(!vx&&!vy){let t=nearestEnemy(240);if(t){vx=hero.x-t.x;vy=hero.y-t.y}else{vx=Math.cos(hero.dir);vy=Math.sin(hero.dir)}}let l=Math.hypot(vx,vy)||1;hero.x+=vx/l*105;hero.y+=vy/l*105;burst(hero.x,hero.y,'#b7b6a4',9,55)}
function potion(){if(hero.potions<=0){tell('NO TONICS REMAIN');return}if(hero.hp>=hero.maxHp){tell('VITALITY IS ALREADY FULL');return}hero.potions--;hero.hp=Math.min(hero.maxHp,hero.hp+48);hero.mp=Math.min(hero.maxMp,hero.mp+12);burst(hero.x,hero.y,'#cf7055',14,70);tell('BITTER TONIC · +48 VITALITY');syncUI()}
function interact(){if(!started)return;const d=decor.find(x=>x.type==='ruin'&&Math.hypot(x.x-330,x.y+220)<30&&dist(hero,x)<90);if(questComplete){tell('THE SHARD IS COLD. THE MARCH IS YOURS TO MEND.');document.querySelector('#objective').innerHTML='✧ &nbsp; Chapter complete <b>✦</b>';hero.xp+=100;if(hero.xp>=hero.next)levelUp();return}if(d){if(!bossSpawned){tell('The altar is sealed. The six Hollowbound keep its key.')}else tell('The Bell-Throat still clutches the crown shard.')}else{const drop=drops.find(d=>dist(hero,d)<45);if(drop){collectDrop(drop);return}tell('Nothing answers your call in the mist.')}}
function collectDrop(d){const i=drops.indexOf(d);if(i<0)return;drops.splice(i,1);if(Math.random()<.35){const names=['Grief-Eater','Lantern of Last Rites','Crownless Signet','Veilglass Dirk','Mourner’s Mantle'];const name=names[Math.floor(Math.random()*names.length)],rarity=Math.random()<.12?'Legendary':'Rare';gear.push({name,type:Math.random()<.5?'weapon':'armor',rarity,icon:Math.random()<.5?'⚔':'♜',bonus:Math.floor(rand(4,11)),desc:`+${Math.floor(rand(4,11))} power. ${rarity==='Legendary'?'A relic from before the Crown fell.':'Carried by a forgotten soul.'}`});hero.damage+=2;tell(`${rarity.toUpperCase()} FOUND · ${name}`)}else{hero.coins+=Math.floor(rand(12,40));tell('MIRE-SILVER GATHERED · +'+hero.coins+' SHARDS')}syncUI()}
function update(dt){if(!started)return;elapsed+=dt;worldClock+=dt;weatherTick+=dt;if(weatherTick>95){weatherTick=0;region=(region+1)%regions.length;updateRegion();tell('THE WEATHER TURNS')};hero.attack=Math.max(0,hero.attack-dt);hero.dodge=Math.max(0,hero.dodge-dt);hero.invuln=Math.max(0,hero.invuln-dt);hero.mp=Math.min(hero.maxMp,hero.mp+dt*2.3);let vx=(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0),vy=(keys.s||keys.ArrowDown?1:0)-(keys.w||keys.ArrowUp?1:0);if(vx||vy){let l=Math.hypot(vx,vy);vx/=l;vy/=l;hero.dir=Math.atan2(vy,vx);const speed=hero.speed*(hero.dodge>0?2.3:1);hero.x+=vx*speed*dt;hero.y+=vy*speed*dt}hero.x=clamp(hero.x,-850,850);hero.y=clamp(hero.y,-780,780);
for(let i=enemies.length-1;i>=0;i--){const e=enemies[i];if(e.dead){enemies.splice(i,1);continue}e.hit=Math.max(0,e.hit-dt);e.stun=Math.max(0,e.stun-dt);e.attack-=dt;if(e.stun>0)continue;let d=dist(hero,e);if(d<(e.type==='boss'?650:410)){let dx=(hero.x-e.x)/(d||1),dy=(hero.y-e.y)/(d||1);if(d>e.r+25){e.x+=dx*e.speed*dt;e.y+=dy*e.speed*dt}else if(e.attack<=0&&hero.invuln<=0){e.attack=e.type==='boss'?1.5:1.15;let dmg=e.damage;if(e.type==='boss'&&e.phase===2)dmg*=1.35;hero.hp-=dmg;lastHurt=elapsed;shake=e.type==='boss'?7:3;burst(hero.x,hero.y,'#d0564d',7,70);tell(e.type==='boss'?'THE BELL-THROAT STRIKES':`HIT · -${dmg} VITALITY`);if(hero.hp<=0){hero.hp=0;document.querySelector('#dead').classList.add('show')}syncUI()}}if(e.type==='boss'){if(e.hp<e.maxHp*.52&&e.phase===1){e.phase=2;e.speed=72;e.damage=26;burst(e.x,e.y,'#c7534f',32,170);tell('PHASE II · THE BELL OPENS ITS MAW')}if(e.attack<.15&&d<270&&Math.random()<.025){for(let a=0;a<8;a++){let angle=a*Math.PI/4;particles.push({x:e.x,y:e.y,vx:Math.cos(angle)*155,vy:Math.sin(angle)*155,life:1.7,max:1.7,color:'#db6958',size:5,glow:14,hostile:true})}}}}
for(let i=particles.length-1;i>=0;i--){let p=particles[i];if(!p.hostile)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;if(p.life<=0){particles.splice(i,1);continue}if(Math.hypot(hero.x-p.x,hero.y-p.y)<17&&hero.invuln<=0){hero.hp-=12;p.life=0;hero.invuln=.25;burst(hero.x,hero.y,'#d3584e',5,50);syncUI()}}
for(const d of [...drops])if(dist(hero,d)<29)collectDrop(d);syncUI()}
function syncUI(){
  ui.hp.style.width=clamp(hero.hp/hero.maxHp*100,0,100)+'%';
  ui.mp.style.width=clamp(hero.mp/hero.maxMp*100,0,100)+'%';
  ui.hpText.textContent=`${Math.ceil(hero.hp)} / ${hero.maxHp}`;
  ui.mpText.textContent=`${Math.floor(hero.mp)} / ${hero.maxMp}`;
  ui.level.textContent=String(hero.level).padStart(2,'0');
  ui.xp.style.width=clamp(hero.xp/hero.next*100,0,100)+'%';
  ui.kills.textContent=`${Math.min(hero.kills,6)} / 6`;
  document.querySelector('#potionCount').textContent=hero.potions;
  document.querySelector('#bagCount').textContent=gear.length;
}

function respawn(){
  hero.hp=hero.maxHp;
  hero.mp=hero.maxMp;
  hero.x=0;
  hero.y=0;
  hero.invuln=2;
  document.querySelector('#dead').classList.remove('show');
  tell('YOU RETURN TO THE WEEPING MARCH');
  syncUI();
}

addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Spacebar'].includes(e.key))e.preventDefault();
  const k=e.key.length===1?e.key.toLowerCase():e.key;
  keys[k]=true;
  if(e.code==='Space'||e.key===' ')dodge();
  if(k==='q')doSkill();
  if(k==='1')potion();
  if(k==='f')interact();
});
addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=false});

canvas.addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY});
canvas.addEventListener('pointerdown',e=>{mouse.down=true;mouse.x=e.clientX;mouse.y=e.clientY;if(e.pointerType!=='touch')doAttack()});
canvas.addEventListener('pointerup',()=>{mouse.down=false});

const attackBtn=document.querySelector('#attackBtn');
attackBtn.addEventListener('pointerdown',e=>{e.preventDefault();doAttack()});
document.querySelector('#skillBtn').addEventListener('click',doSkill);
document.querySelector('#dodgeBtn').addEventListener('click',dodge);
document.querySelector('#potionBtn').addEventListener('click',potion);
document.querySelector('#interactBtn').addEventListener('click',interact);

function openPanel(mode){
  panelMode=mode;
  ui.panel.classList.add('open');
  if(mode==='inventory'){
    ui.panelTitle.textContent='Inventory';
    ui.panelContent.innerHTML=`<div class="panel-stat"><b>${hero.coins}</b> mire-silver</div>`+gear.map(g=>`<div class="gear-row"><span>${g.icon}</span><div><b>${g.name}</b><small>${g.rarity} · ${g.type}</small><p>${g.desc}</p></div></div>`).join('');
  }else if(mode==='map'){
    ui.panelTitle.textContent='Field Map';
    ui.panelContent.innerHTML=`<div class="panel-stat"><b>${regions[region].name}</b><p>${regions[region].weather}</p></div><canvas id="largeMap" width="280" height="280"></canvas>`;
  }else{
    ui.panelTitle.textContent='Character';
    ui.panelContent.innerHTML=`<div class="panel-stat"><b>${classes[chosen].title}</b><small>${classes[chosen].name} · LEVEL ${hero.level}</small><p>${classes[chosen].desc}</p></div><div class="gear-row"><span>⚔</span><div><b>${hero.damage} Weapon Power</b><p>Damage scales with your class and relcics.</p></div></div>`;
  }
}

document.querySelector('#inventoryButton').addEventListener('click',()=>openPanel('inventory'));
document.querySelector('#mapButton').addEventListener('click',()=>openPanel('map'));
document.querySelector('#classButton').addEventListener('click',()=>openPanel('character'));
document.querySelector('#closePanel').addEventListener('click',()=>ui.panel.classList.remove('open'));
document.querySelector('#respawn').addEventListener('click',respawn);

const joystick=document.querySelector('#joystick'),stick=document.querySelector('#stick');
let joy={active:false,x:0,y:0};
function joyMove(e){
  if(!joy.active)return;
  const r=joystick.getBoundingClientRect(),t=e.touches?e.touches[0]:e;
  let dx=t.clientX-(r.left+r.width/2),dy=t.clientY-(r.top+r.height/2);
  const l=Math.hypot(dx,dy),m=r.width*.38;
  if(l>m){dx=dx/l*m;dy=dy/l*m}
  joy.x=dx/m;joy.y=dy/m;
  stick.style.transform=`translate(${dx}px,${dy}px)`;
}
joystick.addEventListener('pointerdown',e=>{joy.active=true;joystick.setPointerCapture(e.pointerId);joyMove(e)});
joystick.addEventListener('pointermove',joyMove);
joystick.addEventListener('pointerup',()=>{joy.active=false;joy.x=0;joy.y=0;stick.style.transform='translate(0,0)'});
joystick.addEventListener('pointercancel',()=>{joy.active=false;joy.x=0;joy.y=0;stick.style.transform='translate(0,0)'});

function applyTouchMovement(){
  if(!joy.active)return;
  if(joy.x>.25)keys.d=true;else keys.d=false;
  if(joy.x<-.25)keys.a=true;else keys.a=false;
  if(joy.y>.25)keys.s=true;else keys.s=false;
  if(joy.y<-.25)keys.w=true;else keys.w=false;
}
document.querySelector('#touchAttack').addEventListener('pointerdown',e=>{e.preventDefault();doAttack()});
document.querySelector('#touchSkill').addEventListener('pointerdown',e=>{e.preventDefault();doSkill()});
document.querySelector('#touchDodge').addEventListener('pointerdown',e=>{e.preventDefault();dodge()});

function loop(now){
  const dt=Math.min((now-last)/1000||0,.033);last=now;
  applyTouchMovement();
  update(dt);
  draw();
  syncUI();
  requestAnimationFrame(loop);
}

syncUI();
requestAnimationFrame(loop);
