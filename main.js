// scroll reveal
const io=new IntersectionObserver((es)=>{
  es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
},{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

// role typing loop
// ✏️ БЕГУЩАЯ СТРОКА под именем: фразы в кавычках через запятую, печатаются по очереди (ru — русские, en — английские)
const ROLES={
  ru:['Software Engineer','C++ · Python · PostgreSQL','Решаю задачи кодом'],
  en:['Software Engineer','C++ · Python · PostgreSQL','Solving problems with code']
};
let roles=ROLES.ru;
const el=document.getElementById('typerole');
const caret='<span class="caret"></span>';
let ri=0,ci=0,del=false;
function tick(){
  const full=roles[ri%roles.length];
  if(!del){
    ci++;
    if(ci>full.length){del=true;setTimeout(tick,1400);return;}
  }else{
    ci--;
    if(ci<0){del=false;ri=(ri+1)%roles.length;ci=0;}
  }
  el.innerHTML=full.slice(0,Math.max(ci,0))+caret;
  setTimeout(tick,del?40:75);
}
if(!window.matchMedia('(prefers-reduced-motion:reduce)').matches){setTimeout(tick,900);}

// язык: ?lang=en в адресе → сохранённый выбор → язык браузера
const nodes=[...document.querySelectorAll('[data-en]')];
nodes.forEach(n=>n.dataset.ru=n.innerHTML);
function setLang(lang){
  nodes.forEach(n=>{n.innerHTML=lang==='en'?n.dataset.en:n.dataset.ru});
  document.documentElement.lang=lang;
  roles=ROLES[lang];
  document.querySelectorAll('.lang button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===lang));
  try{localStorage.setItem('lang',lang)}catch(e){}
}
document.querySelectorAll('.lang button').forEach(b=>b.addEventListener('click',()=>setLang(b.dataset.lang)));
const qp=new URLSearchParams(location.search).get('lang');
let saved=null;try{saved=localStorage.getItem('lang')}catch(e){}
const auto=/^(ru|uk|be|kk|uz)/i.test(navigator.language||'')?'ru':'en';
setLang(['ru','en'].includes(qp)?qp:(saved||auto));
