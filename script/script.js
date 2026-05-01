// ============ DATA ============
const DEMO_USERS = [
  {id:'u1', name:'Ali Karimov',   email:'ali@mail.com',     pass:'1234', color:'#7c6ef5'},
  {id:'u2', name:'Zulfiya Nazarova', email:'zulfiya@mail.com', pass:'1234', color:'#4f90f5'},
  {id:'u3', name:'Bobur Toshmatov',  email:'bobur@mail.com',  pass:'1234', color:'#34d399'},
];
const DEMO_TASKS = [
  {id:'t1',title:'Landing page dizayn',desc:'Klient uchun yangi landing page yaratish',prio:'High',col:'todo',owner:'u1',date:Date.now()-3600000},
  {id:'t2',title:'Logo variantlari',desc:'3 ta logo variant tayyorlash',prio:'Medium',col:'inprogress',owner:'u1',date:Date.now()-7200000},
  {id:'t3',title:'Broshura yozuvi',desc:'Mahsulot broshurasi uchun matn',prio:'Low',col:'done',owner:'u1',date:Date.now()-86400000},
  {id:'t4',title:'API integratsiya',desc:'To\'lov tizimi bilan bog\'lash',prio:'High',col:'todo',owner:'u2',date:Date.now()-1800000},
  {id:'t5',title:'Dashboard dizayn',desc:'Admin panel uchun UI',prio:'Medium',col:'inprogress',owner:'u2',date:Date.now()-900000},
  {id:'t6',title:'SEO audit',desc:'Sayt SEO tahlili',prio:'Low',col:'todo',owner:'u3',date:Date.now()-500000},
];
const DEMO_REQUESTS = [
  {
    id:'r1',from:'u2',to:'u1',
    title:'Prezentatsiya shabloni',desc:'PowerPoint uchun korporativ shablon kerak',
    prio:'High',status:'pending',date:Date.now()-600000
  }
];

function loadData(key,def){try{const d=localStorage.getItem(key);return d?JSON.parse(d):def}catch(e){return def}}
function saveData(key,val){localStorage.setItem(key,JSON.stringify(val))}

let users    = loadData('tf_users',   DEMO_USERS);
let tasks    = loadData('tf_tasks',   DEMO_TASKS);
let requests = loadData('tf_reqs',    DEMO_REQUESTS);
let theme    = loadData('tf_theme',   'dark');
let currentUser = null;
let dragId   = null;
let editingId = null;
let filterPrio = 'All';
let selectedSendUser = null;

// ============ THEME ============
function applyTheme(){
  document.body.classList.toggle('light', theme==='light');
  document.getElementById('theme-btn').textContent = theme==='light'?'🌙':'☀️';
}
function toggleTheme(){
  theme = theme==='dark'?'light':'dark';
  saveData('tf_theme',theme);
  applyTheme();
}
applyTheme();

// ============ AUTH ============
function switchTab(t){
  document.getElementById('form-login').style.display = t==='login'?'':'none';
  document.getElementById('form-reg').style.display  = t==='reg'?'':'none';
  document.getElementById('tab-login').classList.toggle('on', t==='login');
  document.getElementById('tab-reg').classList.toggle('on', t==='reg');
}
function demoLogin(email,pass){
  document.getElementById('l-email').value=email;
  document.getElementById('l-pass').value=pass;
  doLogin();
}
function doLogin(){
  const email = document.getElementById('l-email').value.trim().toLowerCase();
  const pass  = document.getElementById('l-pass').value;
  const user  = users.find(u=>u.email.toLowerCase()===email && u.pass===pass);
  if(!user){document.getElementById('l-err').classList.add('show');return}
  document.getElementById('l-err').classList.remove('show');
  enterApp(user);
}
function doRegister(){
  const name  = document.getElementById('r-name').value.trim();
  const email = document.getElementById('r-email').value.trim().toLowerCase();
  const pass  = document.getElementById('r-pass').value;
  const err   = document.getElementById('r-err');
  if(!name||!email||pass.length<4){err.textContent='Barcha maydonlarni to\'ldiring (parol min 4)';err.classList.add('show');return}
  if(users.find(u=>u.email.toLowerCase()===email)){err.textContent='Bu email allaqachon ro\'yxatdan o\'tgan';err.classList.add('show');return}
  err.classList.remove('show');
  const colors=['#7c6ef5','#4f90f5','#f46060','#f5a623','#34d399','#ec4899'];
  const newUser={id:'u'+Date.now(),name,email,pass,color:colors[users.length%colors.length]};
  users.push(newUser);
  saveData('tf_users',users);
  enterApp(newUser);
  showToast('✅ Muvaffaqiyatli ro\'yxatdan o\'tdingiz!','#34d399');
}
function enterApp(user){
  currentUser=user;
  document.getElementById('auth-screen').style.display='none';
  document.getElementById('app').classList.add('show');
  const initials = user.name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
  const av=document.getElementById('hdr-av');
  av.textContent=initials;av.style.background=user.color+'33';av.style.color=user.color;
  document.getElementById('hdr-name').textContent=user.name.split(' ')[0];
  renderBoard();
  renderInbox();
  renderSendPage();
  updateInboxBadge();
}
function doLogout(){
  currentUser=null;
  document.getElementById('app').classList.remove('show');
  document.getElementById('auth-screen').style.display='flex';
  ['l-email','l-pass','r-name','r-email','r-pass'].forEach(id=>{document.getElementById(id).value=''});
}

// ============ PAGES ============
function showPage(p){
  ['kanban','inbox','send'].forEach(id=>{
    document.getElementById('page-'+id).classList.toggle('on',id===p);
    document.getElementById('nav-'+id).classList.toggle('on',id===p);
  });
  if(p==='inbox')renderInbox();
  if(p==='send')renderSendPage();
}

// ============ BOARD ============
function myTasks(){
  if(!currentUser)return[];
  return tasks.filter(t=>t.owner===currentUser.id);
}
function setFilter(el){
  document.querySelectorAll('.fbtn').forEach(b=>b.classList.remove('on'));
  el.classList.add('on');
  filterPrio=el.dataset.p;
  renderBoard();
}
function renderBoard(){
  const q=(document.getElementById('search-inp').value||'').toLowerCase();
  const cols=['todo','inprogress','done'];
  cols.forEach(col=>{
    const area=document.getElementById('cards-'+col);
    area.innerHTML='';
    let filtered=myTasks().filter(t=>{
      if(t.col!==col)return false;
      if(filterPrio!=='All'&&t.prio!==filterPrio)return false;
      if(q&&!t.title.toLowerCase().includes(q)&&!t.desc.toLowerCase().includes(q))return false;
      return true;
    });
    filtered.forEach(t=>area.appendChild(makeCard(t)));
    document.getElementById('cnt-'+col).textContent=filtered.length;
  });
}
function getUser(id){return users.find(u=>u.id===id)||{name:'?',color:'#888'}}
function makeCard(t){
  const div=document.createElement('div');
  div.className='tcard';
  div.draggable=true;
  div.dataset.id=t.id;
  div.addEventListener('dragstart',e=>{dragId=t.id;div.classList.add('dragging')});
  div.addEventListener('dragend',()=>div.classList.remove('dragging'));
  const owner=getUser(t.owner);
  const initials=owner.name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
  const sentTag = t.sentFrom ? `<span class="sent-badge">📨 Yuborilgan</span>` : '';
  div.innerHTML=`
    ${sentTag}
    <div class="tc-head">
      <div class="tc-title">${esc(t.title)}</div>
      <div class="tc-acts">
        <button class="ta" title="Tahrirlash" onclick="editTask('${t.id}')">✏️</button>
        <button class="ta d" title="O'chirish" onclick="deleteTask('${t.id}')">🗑️</button>
      </div>
    </div>
    ${t.desc?`<div class="tc-desc">${esc(t.desc)}</div>`:''}
    <div class="tc-ft">
      <span class="prio p-${t.prio}">${t.prio}</span>
      <span class="tc-owner">
        <span class="av-xs" style="background:${owner.color}22;color:${owner.color}">${initials}</span>
        ${owner.name.split(' ')[0]}
      </span>
    </div>`;
  return div;
}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}

// DRAG & DROP
function onDragOver(e,col){
  e.preventDefault();
  document.getElementById('cards-'+col).classList.add('drag-over');
}
function onDragLeave(e){e.currentTarget.classList.remove('drag-over')}
function onDrop(e,col){
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over');
  if(!dragId)return;
  const t=tasks.find(x=>x.id===dragId);
  if(t&&t.owner===currentUser.id){
    t.col=col;
    saveData('tf_tasks',tasks);
    renderBoard();
    showToast(`📋 Vazifa "${t.title.slice(0,20)}" ko'chirildi`,'var(--accent2)');
  }
  dragId=null;
}

// ============ MODAL ============
function openModal(){
  editingId=null;
  document.getElementById('modal-title').textContent='Yangi vazifa';
  document.getElementById('m-title').value='';
  document.getElementById('m-desc').value='';
  document.getElementById('m-prio').value='Medium';
  document.getElementById('m-col').value='todo';
  document.getElementById('modal-overlay').classList.add('open');
}
function editTask(id){
  const t=tasks.find(x=>x.id===id);if(!t)return;
  editingId=id;
  document.getElementById('modal-title').textContent='Vazifani tahrirlash';
  document.getElementById('m-title').value=t.title;
  document.getElementById('m-desc').value=t.desc;
  document.getElementById('m-prio').value=t.prio;
  document.getElementById('m-col').value=t.col;
  document.getElementById('modal-overlay').classList.add('open');
}
function closeModal(){document.getElementById('modal-overlay').classList.remove('open')}
function closeModalOutside(e){if(e.target===document.getElementById('modal-overlay'))closeModal()}
function saveTask(){
  const title=document.getElementById('m-title').value.trim();
  if(!title){showToast('⚠️ Sarlavha kiritish shart!','#f5a623');return}
  if(editingId){
    const t=tasks.find(x=>x.id===editingId);
    if(t){t.title=title;t.desc=document.getElementById('m-desc').value.trim();t.prio=document.getElementById('m-prio').value;t.col=document.getElementById('m-col').value;}
    showToast('✅ Vazifa yangilandi','#34d399');
  }else{
    tasks.push({
      id:'t'+Date.now(),title,
      desc:document.getElementById('m-desc').value.trim(),
      prio:document.getElementById('m-prio').value,
      col:document.getElementById('m-col').value,
      owner:currentUser.id,date:Date.now()
    });
    showToast('✅ Vazifa qo\'shildi','#34d399');
  }
  saveData('tf_tasks',tasks);
  closeModal();
  renderBoard();
}
function deleteTask(id){
  const t=tasks.find(x=>x.id===id);
  if(!t)return;
  if(!confirm(`"${t.title}" vazifasini o'chirishni tasdiqlaysizmi?`))return;
  tasks=tasks.filter(x=>x.id!==id);
  saveData('tf_tasks',tasks);
  renderBoard();
  showToast('🗑️ Vazifa o\'chirildi','#f46060');
}

// ============ INBOX ============
function updateInboxBadge(){
  if(!currentUser)return;
  const cnt=requests.filter(r=>r.to===currentUser.id&&r.status==='pending').length;
  const b=document.getElementById('inbox-badge');
  b.textContent=cnt;b.style.display=cnt?'':'none';
}
function renderInbox(){
  if(!currentUser)return;
  const myReqs=requests.filter(r=>r.to===currentUser.id);
  const body=document.getElementById('inbox-body');
  const pending=myReqs.filter(r=>r.status==='pending').length;
  document.getElementById('inbox-sub').textContent=pending?`${pending} ta yangi so'rov`:'';

  if(!myReqs.length){
    body.innerHTML=`<div class="empty-state"><div class="ico">📭</div><p>Hozircha kiruvchi vazifalar yo'q</p></div>`;
    return;
  }
  body.innerHTML='';
  [...myReqs].reverse().forEach(req=>{
    const from=getUser(req.from);
    const initials=from.name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
    const isPending=req.status==='pending';
    const timeAgo=getTimeAgo(req.date);
    const div=document.createElement('div');
    div.className='req-card';
    div.innerHTML=`
      <div class="req-from-row">
        <div class="av-xs" style="width:32px;height:32px;font-size:11px;background:${from.color}22;color:${from.color};border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700">${initials}</div>
        <div class="from-info">
          <div class="nm">${esc(from.name)}</div>
          <div class="tm">${timeAgo}</div>
        </div>
        ${!isPending?`<span style="margin-left:auto;font-size:12px;padding:3px 10px;border-radius:6px;background:${req.status==='accepted'?'rgba(52,211,153,.1)':'rgba(244,96,96,.1)'};color:${req.status==='accepted'?'#34d399':'#f46060'}">${req.status==='accepted'?'✅ Qabul qilindi':'❌ Rad etildi'}</span>`:''}
      </div>
      <div class="req-title">${esc(req.title)}</div>
      <div class="req-desc">${esc(req.desc||'')}</div>
      <div class="req-meta-row">
        <span class="meta-pill prio p-${req.prio}" style="border:none">${req.prio}</span>
        <span class="meta-pill">📋 To-do ustuniga</span>
      </div>
      ${isPending?`<div class="req-btns">
        <button class="acc-btn" onclick="acceptReq('${req.id}')">✅ Qabul qilish</button>
        <button class="rej-btn" onclick="rejectReq('${req.id}')">❌ Rad etish</button>
      </div>`:''}`;
    body.appendChild(div);
  });
}
function acceptReq(id){
  const r=requests.find(x=>x.id===id);
  if(!r)return;
  r.status='accepted';
  tasks.push({
    id:'t'+Date.now(),title:r.title,desc:r.desc,
    prio:r.prio,col:'todo',owner:currentUser.id,
    date:Date.now(),sentFrom:r.from
  });
  saveData('tf_reqs',requests);
  saveData('tf_tasks',tasks);
  renderInbox();renderBoard();updateInboxBadge();
  const from=getUser(r.from);
  showToast(`✅ Vazifa qabul qilindi va doskaga qo'shildi`,'#34d399');
}
function rejectReq(id){
  const r=requests.find(x=>x.id===id);
  if(!r)return;
  r.status='rejected';
  saveData('tf_reqs',requests);
  renderInbox();updateInboxBadge();
  showToast('❌ Vazifa rad etildi','#f46060');
}

// ============ SEND PAGE ============
function renderSendPage(){
  if(!currentUser)return;
  const others=users.filter(u=>u.id!==currentUser.id);
  const ul=document.getElementById('users-list');
  ul.innerHTML='';
  others.forEach(u=>{
    const initials=u.name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
    const div=document.createElement('div');
    div.className='urow'+(selectedSendUser===u.id?' sel':'');
    div.dataset.uid=u.id;
    div.innerHTML=`
      <div class="av-xs" style="width:34px;height:34px;font-size:12px;font-weight:700;background:${u.color}22;color:${u.color};border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0">${initials}</div>
      <div class="u-info">
        <div class="unm">${esc(u.name)}</div>
        <div class="uem">${esc(u.email)}</div>
      </div>`;
    div.onclick=()=>{
      selectedSendUser=u.id;
      document.querySelectorAll('.urow').forEach(r=>r.classList.remove('sel'));
      div.classList.add('sel');
      renderSendForm();
    };
    ul.appendChild(div);
  });
  renderSendForm();
}
function renderSendForm(){
  const area=document.getElementById('send-form-area');
  if(!selectedSendUser){
    area.innerHTML=`<div class="select-hint"><div class="ico">👈</div><p>Chapdan foydalanuvchini tanlang,<br>so'ng vazifa yuboring</p></div>`;
    return;
  }
  const to=getUser(selectedSendUser);
  area.innerHTML=`
    <div class="form-box">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:1rem;padding-bottom:1rem;border-bottom:1px solid var(--border)">
        <span style="font-size:12px;color:var(--txt2)">Kimga:</span>
        <span style="font-size:13px;font-weight:600;color:var(--accent2)">${esc(to.name)}</span>
      </div>
      <label class="flbl">Vazifa sarlavhasi</label>
      <input class="finp" id="s-title" type="text" placeholder="Masalan: Logo yaratish...">
      <label class="flbl" style="margin-top:10px">Tavsif</label>
      <textarea class="finp" id="s-desc" placeholder="Nima qilish kerakligi haqida..."></textarea>
      <label class="flbl" style="margin-top:10px">Muhimlilik darajasi</label>
      <select class="finp" id="s-prio">
        <option value="High">🔴 Yuqori (High)</option>
        <option value="Medium" selected>🟡 O'rta (Medium)</option>
        <option value="Low">🟢 Past (Low)</option>
      </select>
      <button class="send-btn" onclick="sendTaskTo()">📤 Vazifa yuborish</button>
    </div>`;
}
function sendTaskTo(){
  const title=document.getElementById('s-title').value.trim();
  if(!title){showToast('⚠️ Sarlavha kiritish shart!','#f5a623');return}
  const to=getUser(selectedSendUser);
  const req={
    id:'r'+Date.now(),
    from:currentUser.id,
    to:selectedSendUser,
    title,
    desc:document.getElementById('s-desc').value.trim(),
    prio:document.getElementById('s-prio').value,
    status:'pending',
    date:Date.now()
  };
  requests.push(req);
  saveData('tf_reqs',requests);
  updateInboxBadge();
  showToast(`📤 Vazifa ${to.name.split(' ')[0]}ga yuborildi!`,'var(--accent2)');
  selectedSendUser=null;
  renderSendPage();
}

// ============ HELPERS ============
function getTimeAgo(ts){
  const sec=Math.floor((Date.now()-ts)/1000);
  if(sec<60)return 'Hozirgina';
  if(sec<3600)return Math.floor(sec/60)+' daqiqa oldin';
  if(sec<86400)return Math.floor(sec/3600)+' soat oldin';
  return Math.floor(sec/86400)+' kun oldin';
}
let toastTimer;
function showToast(msg,color='var(--accent2)'){
  const t=document.getElementById('toast');
  document.getElementById('toast-msg').textContent=msg;
  document.getElementById('toast-dot').style.background=color;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>t.classList.remove('show'),3000);
}

// Enter key support
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')closeModal();
  if(e.key==='Enter'&&document.getElementById('modal-overlay').classList.contains('open'))saveTask();
});