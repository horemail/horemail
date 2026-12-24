const K={theme:'horemail-theme',db:'horemail-v1',users:'horemail-users',sess:'horemail-session',lock:'horemail-lock',reset:'horemail-reset'};
const HUES=['#0ea5e9','#f43f5e','#14b8a6','#f59e0b','#8b5cf6','#ec4899','#22c55e','#f97316'];
const DEMO={name:'Arif Ramadhan',email:'arif@horemail.com',pass:'Horemail2026!'};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const store={get(k,d){try{return localStorage.getItem(k)??d;}catch{return d;}},set(k,v){try{localStorage.setItem(k,v);}catch{}},del(k){try{localStorage.removeItem(k);}catch{}}};
const sessStore={read(){try{return JSON.parse(sessionStorage.getItem(K.sess)||localStorage.getItem(K.sess)||'null');}catch{return null;}},write(o,remember){try{sessionStorage.removeItem(K.sess);localStorage.removeItem(K.sess);(remember?localStorage:sessionStorage).setItem(K.sess,JSON.stringify(o));}catch{}},clear(){try{sessionStorage.removeItem(K.sess);localStorage.removeItem(K.sess);}catch{}}};
const validEmail=a=>/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(a);
const norm=s=>String(s||'').trim().toLowerCase();
const enc=new TextEncoder();
const hex=b=>Array.from(b).map(x=>x.toString(16).padStart(2,'0')).join('');
const unhex=s=>new Uint8Array(String(s).match(/.{2}/g).map(h=>parseInt(h,16)));
function randHex(n){const a=new Uint8Array(n);crypto.getRandomValues(a);return hex(a);}
function randCode(){const a=new Uint32Array(1);crypto.getRandomValues(a);return String(100000+a[0]%900000);}
async function hashPass(pw,salt){const key=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:unhex(salt),iterations:100000,hash:'SHA-256'},key,256);return hex(new Uint8Array(bits));}
function readUsers(){try{const d=JSON.parse(store.get(K.users,'null'));if(d&&Array.isArray(d.users))return d;}catch{}return{users:[]};}
function writeUsers(d){store.set(K.users,JSON.stringify(d));}
function readDB(){try{const d=JSON.parse(store.get(K.db,'null'));if(d&&Array.isArray(d.accounts)&&d.accounts.length)return d;}catch{}return{accounts:[],activeId:0};}
function syncMailbox(email,name){const db=readDB();let a=db.accounts.find(x=>norm(x.email)===email);if(!a){if(db.accounts.length>=15)return;const id=db.accounts.reduce((s,x)=>Math.max(s,x.id||0),0)+1;a={id,name,email,color:HUES.find(h=>!db.accounts.some(x=>x.color===h))||HUES[0],emails:[]};db.accounts.push(a);}else if(name)a.name=name;db.activeId=a.id;store.set(K.db,JSON.stringify(db));}
function lockState(){try{const d=JSON.parse(store.get(K.lock,'null'));if(d&&typeof d.until==='number')return d;}catch{}return{fails:0,until:0};}
function setLock(d){store.set(K.lock,JSON.stringify(d));}
function readReset(){try{const d=JSON.parse(store.get(K.reset,'null'));if(d&&d.email&&d.hash)return d;}catch{}return null;}
function setReset(d){store.set(K.reset,JSON.stringify(d));}
function clearReset(){store.del(K.reset);}
let ready=false,theme=document.documentElement.getAttribute('data-theme')||'dark',toastTimer,ignorePop=false,nav=[{view:'login'}],fpStep=1,fpEmail='';
function applyTheme(t){theme=t;document.documentElement.setAttribute('data-theme',t);$('#themeIcon').setAttribute('href',t==='dark'?'#i-sun':'#i-moon');store.set(K.theme,t);}
function toast(msg,kind){const el=$('#toast');$('#toastText').textContent=msg;el.classList.remove('warn','info');if(kind)el.classList.add(kind);el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600);}
function setNotice(id,msg,kind){const el=$('#'+id);if(!el)return;const k=kind||'danger';el.className='notice '+k;el.hidden=!msg;el.querySelector('span').textContent=msg||'';el.querySelector('use').setAttribute('href',k==='ok'?'#i-check':k==='info'?'#i-info':'#i-alert');}
function busy(btn,on,text){btn.disabled=on||!ready;btn.classList.toggle('loading',on);const t=btn.querySelector('.btn-text');if(t&&text)t.textContent=text;}
function bad(input,on){const w=input.closest('.input-wrap');if(w)w.classList.toggle('bad',!!on);input.setAttribute('aria-invalid',on?'true':'false');}
function strength(pw){const checks={len:pw.length>=8,case:/[a-z]/.test(pw)&&/[A-Z]/.test(pw),num:/\d/.test(pw),sym:/[^A-Za-z0-9]/.test(pw)};let score=Object.values(checks).filter(Boolean).length;if(pw.length>=12&&score>=3)score=4;const map=[['Lemah','var(--red)'],['Lemah','var(--red)'],['Cukup','var(--amber)'],['Kuat','var(--sky)'],['Sangat kuat','var(--emerald)']];return{checks,score,label:pw?map[score][0]:'Kekuatan sandi',hue:pw?map[score][1]:'var(--muted)',pct:pw?Math.max(8,score/4*100):0};}
function paintStrength(pw,barId,labelId,reqs){const s=strength(pw);const bar=$('#'+barId);bar.style.width=s.pct+'%';bar.style.background=s.hue;const lb=$('#'+labelId);lb.textContent=s.label;lb.style.color=s.hue;if(reqs){$('#reqLen').classList.toggle('on',s.checks.len);$('#reqCase').classList.toggle('on',s.checks.case);$('#reqNum').classList.toggle('on',s.checks.num);$('#reqSym').classList.toggle('on',s.checks.sym);}return s;}
function render(){const cur=nav[nav.length-1];$('#viewLogin').hidden=cur.view!=='login';$('#viewRegister').hidden=cur.view!=='register';$('#viewForgot').hidden=cur.view!=='forgot';document.title=(cur.view==='register'?'Buat akun':cur.view==='forgot'?'Pulihkan sandi':'Masuk')+' — Horemail';if(cur.view==='forgot'){fpStep=cur.step||1;$('#fpStep1').hidden=fpStep!==1;$('#fpStep2').hidden=fpStep!==2;$('#fpStep3').hidden=fpStep!==3;$$('.step-dot').forEach(d=>{const n=Number(d.dataset.s);d.classList.toggle('active',n===fpStep);d.classList.toggle('done',n<fpStep);});}
const first=cur.view==='login'?'#loginEmail':cur.view==='register'?'#regName':fpStep===1?'#fpEmail':fpStep===2?'#fpCode':'#fpPass';const el=$(first);if(el&&window.innerWidth>980)setTimeout(()=>el.focus(),60);}
function go(state){nav.push(state);history.pushState({horemail:nav.length},'');render();}
function back(){if(nav.length>1)history.back();}
function collapse(state){const n=nav.length-1;nav=[state];if(n>0){ignorePop=true;history.go(-n);}render();}
window.addEventListener('popstate',()=>{if(ignorePop){ignorePop=false;render();return;}if(nav.length>1)nav.pop();render();});
function refreshSession(){const s=sessStore.read();const ok=s&&s.email&&s.exp>Date.now();$('#sessionBanner').hidden=!ok;if(ok)$('#sessionMail').textContent=s.email;}
function tick(){const L=lockState(),btn=$('#loginBtn'),t=btn.querySelector('.btn-text');if(L.until>Date.now()){btn.disabled=true;t.textContent=`Coba lagi ${Math.ceil((L.until-Date.now())/1000)}s`;}else if(ready&&!btn.classList.contains('loading')){btn.disabled=false;t.textContent='Masuk';}
const r=readReset(),rb=$('#resendBtn');if(r&&fpStep===2){const left=Math.max(0,60-Math.floor((Date.now()-r.sentAt)/1000));rb.disabled=left>0;rb.querySelector('use').setAttribute('href','#i-refresh');rb.lastChild.textContent=left>0?` Kirim ulang (${left}s)`:' Kirim ulang';}}
async function doLogin(e){e.preventDefault();if(!ready)return;const email=norm($('#loginEmail').value),pw=$('#loginPass').value;setNotice('loginNotice','');bad($('#loginEmail'),false);bad($('#loginPass'),false);
if(!validEmail(email)){bad($('#loginEmail'),true);setNotice('loginNotice','Masukkan alamat email yang valid.');$('#loginEmail').focus();return;}
if(!pw){bad($('#loginPass'),true);setNotice('loginNotice','Kata sandi wajib diisi.');$('#loginPass').focus();return;}
const L=lockState();if(L.until>Date.now()){setNotice('loginNotice',`Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil((L.until-Date.now())/1000)} detik.`,'warn');return;}
busy($('#loginBtn'),true,'Memeriksa…');
try{const d=readUsers(),u=d.users.find(x=>norm(x.email)===email);const ok=u&&(await hashPass(pw,u.salt))===u.hash;
if(!ok){const fails=(L.fails||0)+1,until=fails>=5?Date.now()+60000:0;setLock({fails:until?0:fails,until});bad($('#loginPass'),true);setNotice('loginNotice',until?'Terlalu banyak percobaan gagal. Dikunci 60 detik.':`Alamat atau kata sandi salah. Sisa percobaan ${5-fails}.`,until?'warn':'danger');return;}
setLock({fails:0,until:0});const remember=$('#remember').checked;
sessStore.write({email:u.email,name:u.name,ts:Date.now(),exp:Date.now()+(remember?30*864e5:12*36e5)},remember);
syncMailbox(u.email,u.name);refreshSession();setNotice('loginNotice','Berhasil masuk. Mengalihkan ke Kotak Masuk…','ok');
setTimeout(()=>location.replace('../'),800);}catch{setNotice('loginNotice','Terjadi kendala saat memproses. Coba lagi.');}finally{busy($('#loginBtn'),false,'Masuk');tick();}}
async function doRegister(e){e.preventDefault();if(!ready)return;const name=$('#regName').value.trim(),email=norm($('#regEmail').value),pw=$('#regPass').value,pw2=$('#regPass2').value;setNotice('regNotice','');['#regName','#regEmail','#regPass','#regPass2'].forEach(s=>bad($(s),false));
if(name.length<2){bad($('#regName'),true);setNotice('regNotice','Nama minimal 2 karakter.');return;}
if(!validEmail(email)){bad($('#regEmail'),true);setNotice('regNotice','Masukkan alamat email yang valid.');return;}
const d=readUsers();if(d.users.some(x=>norm(x.email)===email)){bad($('#regEmail'),true);setNotice('regNotice','Alamat ini sudah terdaftar. Silakan masuk.');return;}
const s=strength(pw);if(!s.checks.len||s.score<3){bad($('#regPass'),true);setNotice('regNotice','Kata sandi terlalu lemah. Penuhi minimal 3 syarat.');return;}
if(pw!==pw2){bad($('#regPass2'),true);setNotice('regNotice','Konfirmasi kata sandi belum sama.');return;}
if(!$('#terms').checked){setNotice('regNotice','Centang persetujuan Ketentuan & Privasi dulu.','warn');return;}
busy($('#regBtn'),true,'Membuat akun…');
try{const salt=randHex(16);d.users.push({id:d.users.reduce((a,x)=>Math.max(a,x.id||0),0)+1,name,email,salt,hash:await hashPass(pw,salt),createdAt:Date.now()});writeUsers(d);
sessStore.write({email,name,ts:Date.now(),exp:Date.now()+12*36e5},false);syncMailbox(email,name);refreshSession();setNotice('regNotice','Akun dibuat. Mengalihkan ke Kotak Masuk…','ok');setTimeout(()=>location.replace('../'),800);}catch{setNotice('regNotice','Gagal membuat akun. Coba lagi.');}finally{busy($('#regBtn'),false,'Buat akun');}}
async function sendCode(email){const d=readUsers(),u=d.users.find(x=>norm(x.email)===email);if(!u){setNotice('fpNotice1','Alamat ini belum terdaftar di perangkat ini. Coba akun demo atau buat akun baru.');bad($('#fpEmail'),true);return false;}
const code=randCode(),salt=randHex(16);setReset({email:u.email,salt,hash:await hashPass(code,salt),exp:Date.now()+600000,sentAt:Date.now(),tries:0});$('#demoCodeVal').textContent=code;fpEmail=u.email;return true;}
async function doFp1(e){e.preventDefault();if(!ready)return;const email=norm($('#fpEmail').value);setNotice('fpNotice1','');bad($('#fpEmail'),false);
if(!validEmail(email)){bad($('#fpEmail'),true);setNotice('fpNotice1','Masukkan alamat email yang valid.');return;}
busy($('#fpBtn1'),true,'Mengirim…');
try{if(await sendCode(email)){go({view:'forgot',step:2});setNotice('fpNotice2','Kode berlaku 10 menit. Masukkan 6 digit di bawah.','info');}}catch{setNotice('fpNotice1','Gagal membuat kode. Coba lagi.');}finally{busy($('#fpBtn1'),false,'Kirim kode');}}
async function doFp2(e){e.preventDefault();if(!ready)return;const code=$('#fpCode').value.replace(/\D/g,'');setNotice('fpNotice2','');const r=readReset();
if(!r){setNotice('fpNotice2','Sesi pemulihan berakhir. Minta kode baru.','warn');collapse({view:'forgot',step:1});return;}
if(Date.now()>r.exp){clearReset();setNotice('fpNotice2','Kode kedaluwarsa. Minta kode baru.','warn');collapse({view:'forgot',step:1});return;}
if(code.length!==6){setNotice('fpNotice2','Kode harus 6 digit angka.');return;}
busy($('#fpBtn2'),true,'Memverifikasi…');
try{if((await hashPass(code,r.salt))!==r.hash){r.tries=(r.tries||0)+1;setReset(r);if(r.tries>=5){clearReset();setNotice('fpNotice1','Percobaan kode melebihi batas. Minta kode baru.','warn');collapse({view:'forgot',step:1});}else setNotice('fpNotice2',`Kode salah. Sisa percobaan ${5-r.tries}.`);return;}
go({view:'forgot',step:3});setNotice('fpNotice3','Kode cocok. Buat kata sandi baru.','ok');}catch{setNotice('fpNotice2','Gagal memverifikasi. Coba lagi.');}finally{busy($('#fpBtn2'),false,'Verifikasi kode');}}
async function doFp3(e){e.preventDefault();if(!ready)return;const pw=$('#fpPass').value,pw2=$('#fpPass2').value,r=readReset();setNotice('fpNotice3','');bad($('#fpPass'),false);bad($('#fpPass2'),false);
if(!r){setNotice('fpNotice3','Sesi pemulihan berakhir. Ulangi dari awal.','warn');collapse({view:'forgot',step:1});return;}
const s=strength(pw);if(!s.checks.len||s.score<3){bad($('#fpPass'),true);setNotice('fpNotice3','Kata sandi terlalu lemah. Penuhi minimal 3 syarat.');return;}
if(pw!==pw2){bad($('#fpPass2'),true);setNotice('fpNotice3','Konfirmasi kata sandi belum sama.');return;}
busy($('#fpBtn3'),true,'Menyimpan…');
try{const d=readUsers(),u=d.users.find(x=>norm(x.email)===norm(r.email));if(!u)throw new Error('gone');u.salt=randHex(16);u.hash=await hashPass(pw,u.salt);writeUsers(d);clearReset();setLock({fails:0,until:0});sessStore.clear();refreshSession();
collapse({view:'login'});$('#loginEmail').value=u.email;$('#loginPass').value='';setNotice('loginNotice','Kata sandi diperbarui. Silakan masuk kembali.','ok');toast('Kata sandi berhasil diganti');}catch{setNotice('fpNotice3','Gagal menyimpan sandi. Ulangi dari awal.');}finally{busy($('#fpBtn3'),false,'Simpan kata sandi');}}
function bind(){
$('#themeBtn').addEventListener('click',()=>applyTheme(theme==='dark'?'light':'dark'));
$$('[data-eye]').forEach(b=>b.addEventListener('click',()=>{const inp=$('#'+b.dataset.eye),show=inp.type==='password';inp.type=show?'text':'password';b.setAttribute('aria-pressed',String(show));b.setAttribute('aria-label',show?'Sembunyikan kata sandi':'Tampilkan kata sandi');b.querySelector('use').setAttribute('href',show?'#i-eye-off':'#i-eye');inp.focus();}));
$$('[data-back]').forEach(b=>b.addEventListener('click',back));
$('#toRegister').addEventListener('click',()=>{setNotice('regNotice','');go({view:'register'});});
$('#forgotLink').addEventListener('click',()=>{setNotice('fpNotice1','');$('#fpEmail').value=$('#loginEmail').value.trim();go({view:'forgot',step:1});});
$('#fpBackEmail').addEventListener('click',()=>{clearReset();collapse({view:'forgot',step:1});setNotice('fpNotice1','Masukkan alamat email 다시.'.replace(' 다시',''),'info');});
$('#loginForm').addEventListener('submit',doLogin);
$('#regForm').addEventListener('submit',doRegister);
$('#fpForm1').addEventListener('submit',doFp1);
$('#fpForm2').addEventListener('submit',doFp2);
$('#fpForm3').addEventListener('submit',doFp3);
$('#regPass').addEventListener('input',e=>paintStrength(e.target.value,'regBar','regLabel',true));
$('#fpPass').addEventListener('input',e=>paintStrength(e.target.value,'fpBar','fpLabel',false));
$('#fpCode').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,6);});
$('#loginPass').addEventListener('keydown',e=>{$('#loginCaps').hidden=!e.getModifierState||!e.getModifierState('CapsLock');});
$('#loginPass').addEventListener('blur',()=>{$('#loginCaps').hidden=true;});
$('#demoFill').addEventListener('click',()=>{$('#loginEmail').value=DEMO.email;$('#loginPass').value=DEMO.pass;bad($('#loginEmail'),false);bad($('#loginPass'),false);setNotice('loginNotice','Akun demo terisi. Tekan Masuk.','info');$('#loginBtn').focus();});
$('#copyCode').addEventListener('click',async()=>{const c=$('#demoCodeVal').textContent;try{await navigator.clipboard.writeText(c);toast('Kode disalin');}catch{$('#fpCode').value=c;toast('Kode diisi ke kolom','info');}});
$('#resendBtn').addEventListener('click',async()=>{const r=readReset();if(!r)return;if(Date.now()-r.sentAt<60000)return;$('#resendBtn').disabled=true;try{if(await sendCode(r.email)){setNotice('fpNotice2','Kode baru dikirim. Berlaku 10 menit.','info');toast('Kode baru dikirim');}}catch{setNotice('fpNotice2','Gagal mengirim ulang.','warn');}tick();});
$('#signOutBtn').addEventListener('click',()=>{sessStore.clear();refreshSession();setNotice('loginNotice','Kamu sudah keluar dari sesi ini.','info');toast('Berhasil keluar');});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.length>1)back();});
}
(async function init(){
applyTheme(store.get(K.theme,null)||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
history.replaceState({horemail:1},'');
bind();render();refreshSession();
if(!window.crypto||!crypto.subtle){setNotice('loginNotice','Peramban ini tidak mendukung Web Crypto. Buka halaman lewat HTTPS agar bisa masuk.','warn');return;}
try{const d=readUsers();if(!d.users.some(u=>norm(u.email)===DEMO.email)){const salt=randHex(16);d.users.push({id:d.users.reduce((a,x)=>Math.max(a,x.id||0),0)+1,name:DEMO.name,email:DEMO.email,salt,hash:await hashPass(DEMO.pass,salt),createdAt:Date.now()});writeUsers(d);}}catch{}
ready=true;['#loginBtn','#regBtn','#fpBtn1','#fpBtn2','#fpBtn3','#demoFill'].forEach(s=>{$(s).disabled=false;});
tick();setInterval(tick,1000);
})();
