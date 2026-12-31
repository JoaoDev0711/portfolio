'use strict';

(() => {
  const root=document.documentElement;
  const rail=document.querySelector('.rail');
  const menu=document.querySelector('.menu');
  const close=rail.querySelector('.close');
  const shade=document.querySelector('.shade');
  const toggle=rail.querySelector('.toggle');
  const branch=rail.querySelector('.branch');
  const sub=rail.querySelector('#sub');
  const search=rail.querySelector('.search');
  const input=rail.querySelector('#query');
  const results=rail.querySelector('#results');
  const links=rail.querySelector('nav');
  const dialog=document.querySelector('#imagem');
  const topic=document.querySelector('#topic');
  const narrow=matchMedia('(max-width:800px),(max-height:540px)');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const remember='box07-menu';
  let preferred=false;
  try {preferred=localStorage.getItem(remember)==='open'} catch {}
  root.classList.remove('no-nav');
  root.classList.toggle('lite',!!navigator.connection?.saveData || navigator.deviceMemory<=4 ||
    navigator.hardwareConcurrency<=4 || matchMedia('(prefers-reduced-transparency:reduce)').matches);

  // Busca só entre destinos públicos. O formulário não entra no índice.
  const destinations=[...links.querySelectorAll('a')].map(a=>({name:a.textContent.trim(),hash:a.hash}));
  const normalize=text=>text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  function filter(){
    const query=normalize(input.value.trim());
    links.hidden=!!query;
    results.hidden=!query;
    const list=results.querySelector('div');
    list.replaceChildren();
    for(const dest of destinations){
      if (!query || !normalize(dest.name).includes(query)) continue;
      const a=document.createElement('a');
      a.href=dest.hash;
      a.textContent=dest.name;
      list.append(a);
    }
    results.querySelector('p').textContent=list.childElementCount?'':'Nenhuma seção encontrada. Tente “projetos”.';
  }
  input.addEventListener('input',filter);
  input.addEventListener('keydown',event=>{
    if(event.key==='Enter')results.querySelector('a')?.click();
  });

  function expand(open){
    const modal=narrow.matches&&open;
    rail.classList.toggle('open',open);
    root.classList.toggle('expanded',open&&!narrow.matches);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Recolher menu':'Expandir menu');
    menu.setAttribute('aria-expanded',String(modal));
    shade.hidden=!modal;
    rail.setAttribute('role',modal?'dialog':'complementary');
    if(modal)rail.setAttribute('aria-modal','true');
    else rail.removeAttribute('aria-modal');
    for(const el of document.querySelectorAll('header,main,footer,.skip'))el.inert=modal;
    if(!open){input.value='';filter();rail.querySelector('#rail-body').scrollTop=0}
  }
  function adapt(){
    menu.hidden=!narrow.matches;
    close.hidden=!narrow.matches;
    toggle.hidden=narrow.matches;
    expand(!narrow.matches&&preferred);
  }
  branch.hidden=search.hidden=false;
  adapt();
  narrow.addEventListener('change',adapt);
  menu.addEventListener('click',()=>{expand(true);close.focus()});
  function dismiss(){expand(false);menu.focus({preventScroll:true})}
  close.addEventListener('click',dismiss);
  shade.addEventListener('click',dismiss);
  toggle.addEventListener('click',()=>{
    preferred=!rail.classList.contains('open');
    expand(preferred);
    try{localStorage.setItem(remember,preferred?'open':'closed')}catch{}
  });
  branch.addEventListener('click',()=>{
    sub.hidden=!sub.hidden;
    branch.setAttribute('aria-expanded',String(!sub.hidden));
  });
  function find(){
    expand(true);
    input.focus({preventScroll:true});
    input.select();
  }
  rail.querySelector('.find').addEventListener('click',find);
  document.addEventListener('keydown',event=>{
    if(dialog.open)return;
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){
      event.preventDefault();
      find();
    }
    if(event.key==='Escape'&&rail.classList.contains('open')){
      if(input.value){event.preventDefault();input.value='';filter();input.focus()}
      else if(narrow.matches)dismiss();
      else {toggle.click();toggle.focus({preventScroll:true})}
    }
    if(event.key==='Tab'&&!shade.hidden){
      const targets=[...rail.querySelectorAll('button,a,input')].filter(el=>el.getClientRects().length);
      if(event.shiftKey&&document.activeElement===targets[0]){event.preventDefault();targets.at(-1).focus()}
      else if(!event.shiftKey&&document.activeElement===targets.at(-1)){event.preventDefault();targets[0].focus()}
    }
  });
  rail.addEventListener('click',event=>{
    const a=event.target.closest('a');
    if(!a||!ordinaryClick(event))return;
    const dest=document.querySelector(a.hash);
    if(narrow.matches||!preferred)expand(false);
    else {input.value='';filter()}
    dest?.focus({preventScroll:true});
  });
  document.addEventListener('click',event=>{
    if(!narrow.matches&&!preferred&&rail.classList.contains('open')&&!rail.contains(event.target))expand(false);
  });

  const sections=[...document.querySelectorAll('main > section')];
  const items=[...rail.querySelectorAll('.item')];
  let pending=false,active='';
  function highlight(){
    pending=false;
    root.classList.toggle('scrolled',scrollY>20);
    const last=scrollY+innerHeight>=root.scrollHeight-2;
    const current=last?sections.at(-1):sections.filter(s=>s.getBoundingClientRect().top<=innerHeight*.35).at(-1)||sections[0];
    if(active===current.id)return;
    active=current.id;
    for(const a of items){
      if(a.hash==='#'+active)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  }
  function update(){if(!pending){pending=true;requestAnimationFrame(highlight)}}
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update);
  highlight();

  // O texto já nasce legível, mesmo quando o efeito não está disponível.
  if('IntersectionObserver' in window && !reduced.matches){
    const animations=new Set();
    const observer=new IntersectionObserver(entries=>{
      for(const e of entries){
        if(!e.isIntersecting)continue;
        const el=e.target;
        observer.unobserve(el);
        if(root.classList.contains('paused')||reduced.matches||!el.animate||el.matches(':focus-within'))continue;
        const anim=el.animate([{opacity:.2,transform:'translateY(24px)'},{opacity:1,transform:'translateY(0)'}],
          {duration:el.matches('.figure')?600:480,easing:'cubic-bezier(.2,.75,.25,1)'});
        animations.add(anim);
        anim.onfinish=anim.oncancel=()=>animations.delete(anim);
      }
    },{rootMargin:'0px 0px -3% 0px'});
    document.querySelectorAll('.section :is(h2,h3,.eyebrow,.figure,.work-actions,.label,.frame),.work p,.service-list article p,.about p,.contact-copy p').forEach(el=>{
      if(el.getBoundingClientRect().top>=innerHeight)observer.observe(el);
    });
    const stop=()=>{for(const a of animations)a.finish()};
    reduced.addEventListener('change',stop);
    document.querySelector('.motion').addEventListener('click',stop);
  }


  function ordinaryClick(event) {
    return !event.defaultPrevented && event.button === 0 && !event.ctrlKey && !event.shiftKey && !event.metaKey && !event.altKey;
  }
  for (const link of document.querySelectorAll('[data-topic]')) {
    link.addEventListener('click', event => {
      if (!ordinaryClick(event) || topic.disabled) return;
      topic.value = link.dataset.topic;
      topic.dispatchEvent(new Event('input', {bubbles:true}));
    });
  }
  if (typeof dialog.showModal !== 'function') return;
  const shot = dialog.querySelector('img');
  for (const link of document.querySelectorAll('.preview')) {
    link.addEventListener('click', event => {
      if (!ordinaryClick(event)) return;
      event.preventDefault();
      dialog.querySelector('h2').textContent = link.closest('article').querySelector('h3').textContent;
      shot.alt = link.dataset.alt;
      shot.src = link.href;
      dialog.showModal();
    });
  }
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
})();
