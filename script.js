'use strict';

(() => {
  const header = document.querySelector('.site-header');
  const menu = header.querySelector('.menu');
  const links = [...header.querySelectorAll('nav a,.talk')];
  const sections = [...document.querySelectorAll('main > section')];
  const dialog = document.querySelector('#imagem');
  const topic = document.querySelector('#topic');

  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  }
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
  });
  window.addEventListener('resize', () => {
    if (!menu.offsetWidth) setMenu(false);
  });
  menu.hidden = false;

  // O navegador controla as âncoras e o histórico. A rolagem só atualiza o destaque.
  function highlight() {
    const limit = Math.min(innerHeight * .35, 210);
    const last = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const section = last ? sections.at(-1) : sections.filter(s => s.getBoundingClientRect().top <= limit).at(-1) || sections[0];
    for (const link of links) {
      if (link.hash === '#' + section.id) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  let pending = false;
  function update() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      highlight();
      pending = false;
    });
  }
  window.addEventListener('scroll', update, {passive:true});
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
  highlight();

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
