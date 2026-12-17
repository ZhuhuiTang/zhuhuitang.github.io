
const links = [...document.querySelectorAll('.site-navigation a')];
const sections = ['home-screen','projects','publications','hobbies'].map(id=>document.getElementById(id));
function selectNav(){
 const activeScreen = document.querySelector('.screen');
 let key='home-screen';
 if (activeScreen && activeScreen.id!=='home-screen') key=activeScreen.id==='papers-screen'?'publications':'projects';
 else {
  for(const section of sections) if(section.getBoundingClientRect().top<=125)key=section.id;
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-2 && scrollY>0)key='hobbies';
 }
 for(const link of links) if(link.dataset.section===key)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
}
window.addEventListener('hashchange',selectNav);
window.addEventListener('scroll',selectNav,{passive:true});
window.addEventListener('resize',selectNav);
selectNav();

const toggle = document.querySelector('.toggle');
const topbar = toggle.closest('nav');
function closeNav(){toggle.setAttribute('aria-expanded','false')}
toggle.addEventListener('click',()=>toggle.setAttribute('aria-expanded',toggle.getAttribute('aria-expanded')!=='true'?'true':'false'));
document.addEventListener('click',e=>{if(!toggle.contains(e.target))closeNav()});
document.addEventListener('focusin',e=>{if(!topbar.contains(e.target))closeNav()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){closeNav();toggle.focus()}});
window.addEventListener('hashchange',closeNav);
