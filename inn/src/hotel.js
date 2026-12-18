// The two opening tasks count toward restoration. Their acorns already paid for Pip's stay.
const hotelKey='acorn-inn/hotel-v1';
const getWing=id=>wings.find(w=>w.id===id);
let hotel, durable=true, errands=[];
try{
  const record=JSON.parse(localStorage.getItem(hotelKey));
  if(record && Number.isSafeInteger(record.total) && record.total>=2 &&
     ['gold','rose'].includes(record.lamp) && Array.isArray(record.owned) &&
     record.owned.every(id=>getWing(id)?.at<=record.total)){
    hotel=record;
    if(!['lobby','attic'].includes(hotel.room)&&!(getWing(hotel.room)?.at<=hotel.total))hotel.room='lobby';
    if(!hotel.owned.includes(hotel.worn))hotel.worn='';
  }
}catch{durable=false}
const touring=()=>state.scene==='hotel';
const funds=()=>hotel.total-2-2*hotel.owned.length;
const following=()=>wings.find(w=>w.at>hotel.total);
function saveHotel(){
  try{localStorage.setItem(hotelKey,JSON.stringify(hotel))}catch{durable=false}
}
function welcomeBack(){
  if(!hotel)hotel={total:2,owned:[],worn:'',room:'lobby',lamp:state.lamp};
  saveHotel();
}
function arrive(id){
  if(!hotel||(!['lobby','attic'].includes(id)&&!(getWing(id)?.at<=hotel.total)))return;
  hotel.room=id;saveHotel();
  if(state.scene!=='signed'&&!touring())state.tasks=[];
  state.lamp=hotel.lamp;go('hotel');
}
function mountHotel(){
  const w=getWing(hotel.room);
  window.InnWorld.mount(world,{room:hotel.room,image:w?.image,lamp:hotel.lamp,
    active:w?'guest':hotel.room==='attic'?'pip':'desk',outfit:getWing(hotel.worn),
    onAction:()=>w?souvenir(w.id):hotel.room==='attic'?recap():directory()});
}
function project(){
  const next=following();
  const msg=next?next.name+' · '+hotel.total+' / '+next.at:'All six wings restored';
  const task=errands[0];
  panel.innerHTML=`<section class="paper hotelBar">
    <button class="keyTile" data-act="map" aria-label="Hotel map">${icon('key')}<span>Map</span></button>
    <div class="objective"><strong>${task?safe(task):msg}</strong><small>${task?msg:'Each task earns 1 acorn and restores the inn.'}</small></div>
    ${task?action('finishErrand','I did it!','tick'):action('book','Add task','plus')}
    </section>`;
}
function directory(){
  const done=hotel?.total??count();
  const next=wings.find(w=>w.at>done);
  show(heading('key','Hotel map · '+done+' tasks','The Little Acorn Inn')+
    `<p class="lede">${!hotel?'Finish Pip’s first stay to start restoring the inn.':next?'Finish '+(next.at-done)+' more '+(next.at-done===1?'task':'tasks')+' to open '+next.name+'.':'Every door is open. Visit your guests for souvenirs.'} Spending acorns never slows restoration.</p>
    ${hotel?'<div class="row"><button class="plain" data-act="visit" data-id="lobby">Lobby</button><button class="plain" data-act="visit" data-id="attic">Pip’s attic</button></div>':''}
    <div class="wingGrid">${wings.map(w=>{
      const open=done>=w.at;
      return `<button class="wing" data-act="${open?'visit':'previewWing'}" data-id="${w.id}">
        <img alt="" src="${w.image}"><b>${w.name}</b><small>${open?(hotel.room===w.id&&touring()?'Here now':'Visit '+w.host+' →'):done+' / '+w.at+' tasks'}</small></button>`;
    }).join('')}</div>
    ${hotel?action('closet','Wardrobe · '+hotel.owned.length+' / 6','paw','full'):''}`,'hotelMap');
}
function souvenir(id){
  const w=getWing(id);
  if(!w)return;
  const open=hotel&&hotel.total>=w.at;
  const owned=hotel?.owned.includes(id),worn=hotel?.worn===id;
  const here=touring()&&hotel.room===id;
  show(heading('letter',open?'From '+w.host:'Next destination',w.name)+
    `<img class="wingPhoto" src="${w.image}" alt="${w.name}">
    <p class="lede">${open?'“'+w.line+'”':'Opens at '+w.at+' completed tasks. '+w.host+' has a '+w.hat.toLowerCase()+' waiting here.'}</p>
    ${open&&!here?`<button class="action full" data-act="visit" data-id="${id}">Visit ${w.host} ${icon('right')}</button>`:''}
    ${here?`<div class="row"><button class="action" data-act="wear" data-id="${id}" ${!owned&&funds()<2?'disabled':''}>${worn?'Take off':owned?'Wear':'Buy'} ${w.hat} ${owned?'':' · 2 '+icon('acorn')}</button></div>`:''}
    <div class="row"><button class="plain" data-act="map">Hotel map</button>${here?'<button class="plain" data-act="closet">Wardrobe</button>':''}</div>`);
}
function closet(){
  show(heading('paw',funds()+' acorns · '+hotel.owned.length+' / 6','Wardrobe')+
    `<p class="lede">Visit each room to buy its souvenir for 2 acorns. Wear it anywhere in the restored inn.</p>
    <div class="stack">${wings.map(w=>`<button class="plain garment" data-act="${hotel.owned.includes(w.id)?'wear':'previewWing'}" data-id="${w.id}">
      <span style="background:#${w.color}"></span>${w.hat}<small>${hotel.worn===w.id?'Take off':hotel.owned.includes(w.id)?'Wear':hotel.total>=w.at?'Visit →':w.at+' tasks'}</small></button>`).join('')}</div>
      <button class="action full" data-act="map">Hotel map ${icon('key')}</button>`);
}
function wear(id){
  const w=getWing(id);
  if(!hotel||!w||w.at>hotel.total)return;
  if(!hotel.owned.includes(id)){
    if(!touring()||hotel.room!==id||funds()<2)return;
    hotel.owned.push(id);
  }
  hotel.worn=hotel.worn===id?'':id;
  arrive(hotel.room);
  toast(hotel.worn?w.hat:'Original outfit','paw');chime([523,659,784]);
}
function errandBook(){
  const next=following();
  show(heading('book',hotel.total+' tasks · '+funds()+' acorns','Hotel quests')+
    `<p class="lede">${next?next.name+' opens at '+next.at+' tasks.':'All rooms open.'} Each checkmark earns 1 acorn.</p>
    <ul class="list">${errands.map((title,i)=>`<li><button class="task" data-act="finishErrand" data-index="${i}"><span class="box"></span><span class="label">${safe(title)}</span></button>
    <button class="delete" data-act="dropErrand" data-index="${i}" aria-label="Remove ${safe(title)}">${icon('close')}</button></li>`).join('')}</ul>
    <form id="newTask"><div class="entry"><input required id="taskName" maxlength="64" autocomplete="off" placeholder="Add a real-life task" aria-label="Your real-life task"><button class="action" type="submit">Add</button></div>
    <div class="ideas">${['Drink water','Stretch','Tidy one shelf'].filter(t=>!errands.includes(t)).map(t=>`<button type="button" class="idea" data-act="starter" data-title="${t}">+ ${t}</button>`).join('')}</div></form>
    <div class="row"><button class="plain" data-act="map">Hotel map</button>${action('close','Back to inn')}</div>`);
}
function saveErrands(){
  if(storage)try{sessionStorage.setItem(key+'/errands',JSON.stringify(errands))}catch{storage=false}
  project();
}
function finishErrand(i){
  if(!touring()||!errands[i])return;
  errands.splice(i,1);hotel.total++;saveHotel();saveErrands();header();
  popup.close();celebrate();chime([523,659,784,1046]);
  const unlocked=wings.find(w=>w.at===hotel.total);
  if(unlocked)souvenir(unlocked.id);
  else toast('+1 acorn','acorn');
}
if(storage)try{
  const saved=JSON.parse(sessionStorage.getItem(key+'/errands'));
  if(Array.isArray(saved)&&saved.every(t=>typeof t==='string'))errands=saved;
}catch{}
if(touring()&&!hotel)state=fresh();
if(state.scene==='signed'&&!hotel)welcomeBack();
if(hotel&&state.scene==='porch'&&!hadSession){state.scene='hotel';state.lamp=hotel.lamp}

