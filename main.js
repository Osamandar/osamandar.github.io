const io=new IntersectionObserver((es)=>{
  es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
},{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

const nodes=[...document.querySelectorAll('[data-en]')];
nodes.forEach(n=>n.dataset.ru=n.innerHTML);
function setLang(lang){
  nodes.forEach(n=>{n.innerHTML=lang==='en'?n.dataset.en:n.dataset.ru});
  document.documentElement.lang=lang;
  document.querySelectorAll('.lang button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===lang));
  try{localStorage.setItem('lang',lang)}catch(e){}
}
document.querySelectorAll('.lang button').forEach(b=>b.addEventListener('click',()=>setLang(b.dataset.lang)));
const qp=new URLSearchParams(location.search).get('lang');
let saved=null;try{saved=localStorage.getItem('lang')}catch(e){}
const auto=/^(ru|uk|be|kk|uz)/i.test(navigator.language||'')?'ru':'en';
setLang(['ru','en'].includes(qp)?qp:(saved||auto));
