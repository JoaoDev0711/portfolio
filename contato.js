'use strict';

const form = document.getElementById('contactForm');
const subject = form.elements.topic;
const context = document.getElementById('contexto');
const invitation = context.textContent;

function showTopic() {
  context.textContent = subject.value ? 'Assunto selecionado — ' + subject.value + '.' : invitation;
}
subject.addEventListener('input', showTopic);
window.addEventListener('pageshow', showTopic);
const fields = ['name', 'email', 'message'].map(id => document.getElementById(id));
const destination = document.getElementById('destino').getAttribute('href');
const send = form.querySelector('[type="submit"]');
const fallback = document.getElementById('alternativo');
const statusLine = form.querySelector('.form-message');
const copyNote = document.getElementById('copia-status');
const manual = document.getElementById('copia-manual');
const direct = form.dataset.envio === 'direto' && location.protocol !== 'file:';
let sending = false;

function say(text, state = '') {
  statusLine.textContent = text;
  statusLine.dataset.estado = state;
}

function validate(field) {
  const value = field.value.trim();
  let error = '';
  if (field.id === 'name' && (value.length < 2 || value.length > 100))
    error = 'Nome de 2 a 100 caracteres.';
  if (field.id === 'email' && (field.validity.typeMismatch || value.length > 254 ||
      !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(value)))
    error = 'Use um e-mail como eu@site.com.';
  if (field.id === 'message' && (value.length < 7 || value.length > 3000))
    error = 'Use de 7 a 3.000 caracteres.';
  document.getElementById(field.id + '-error').textContent = error;
  if (error) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
  return !error;
}

function validForm() {
  const invalid = fields.filter(field => !validate(field));
  if (!invalid.length) return true;
  say('Revise os campos indicados.', 'erro');
  invalid[0].focus();
  return false;
}

function values() {
  const [name, email, message] = fields.map(field => field.value.trim());
  return {name, email, message, topic: subject.value, website: form.elements.website.value};
}

function asText() {
  const {name, email, message, topic} = values();
  return [topic && 'Assunto: ' + topic, message, '', name, email].join('\r\n').replace(/\r?\n/g, '\r\n').trim();
}

for (const field of fields) {
  field.addEventListener('blur', event => {
    // O clique em enviar já valida os campos. Evita mover o botão antes de soltar o mouse.
    if (event.relatedTarget?.tagName !== 'BUTTON') validate(field);
  });
}

for (const field of [...fields, subject]) {
  field.addEventListener('input', () => {
    if (field.hasAttribute('aria-invalid')) validate(field);
    if (!sending) say('');
    copyNote.textContent = '';
    manual.hidden = true;
    manual.value = '';
  });
}

document.getElementById('copiar').addEventListener('click', async () => {
  const text = asText();
  if (!text) {
    copyNote.textContent = 'Escreva uma mensagem antes de copiar.';
    fields[2].focus();
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    if (asText() === text) copyNote.textContent = 'Texto copiado. Cole no seu e-mail e envie para o endereço acima.';
  } catch {
    manual.value = asText();
    manual.hidden = false;
    copyNote.textContent = 'Copie o texto selecionado e cole no seu e-mail.';
    manual.focus();
    manual.select();
  }
});

function openEmail() {
  const title = 'Contato pelo portfólio' + (subject.value ? ' • ' + subject.value : '');
  const url = destination + '?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(asText());
  if (url.length > 1900) {
    say('Para evitar cortes no e-mail, use “Copiar mensagem” e cole o texto no seu aplicativo.');
    return;
  }
  say('Conclua o envio no aplicativo de e-mail. Se ele não abriu, copie a mensagem e use o endereço acima.');
  window.location.href = url;
}

fallback.addEventListener('click', () => {
  if (!sending && validForm()) openEmail();
});

async function submitDirect() {
  sending = true;
  subject.disabled = send.disabled = fallback.disabled = true;
  fields.forEach(field => field.readOnly = true);
  send.textContent = 'Enviando…';
  say('Aguardando confirmação do serviço de e-mail.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch('/api/contato', {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(values()), signal: controller.signal, redirect: 'error'
    });
    const result = await response.json();
    if (response.ok && result.accepted === true) {
      form.reset();
      showTopic();
      manual.hidden = true;
      manual.value = copyNote.textContent = '';
      say('O serviço de e-mail aceitou a mensagem para envio. Obrigado!', 'ok');
    } else if (response.status === 429) {
      say('Muitas tentativas. Aguarde alguns minutos ou use o e-mail. Seu texto foi mantido.', 'erro');
    } else if (response.status === 422) {
      say('Confira os dados e tente de novo. Seu texto foi mantido.', 'erro');
    } else {
      say('Não foi possível confirmar o envio. Seu texto foi mantido. Tente novamente com os mesmos dados.', 'erro');
    }
  } catch {
    say('Sem confirmação do serviço. O texto foi mantido. Verifique a conexão e tente novamente com os mesmos dados.', 'erro');
  } finally {
    clearTimeout(timeout);
    sending = false;
    fields.forEach(field => field.readOnly = false);
    subject.disabled = send.disabled = fallback.disabled = false;
    send.textContent = 'Enviar mensagem';
    if (form.getBoundingClientRect().bottom > 0 && form.getBoundingClientRect().top < innerHeight) {
      statusLine.scrollIntoView({block: 'nearest'});
    }
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (sending || !validForm()) return;
  if (direct) submitDirect();
  else openEmail();
});

if (direct) {
  document.getElementById('orientacao').textContent =
    'O serviço Resend enviará a João seu nome, e-mail, mensagem e o assunto que você escolher.';
  send.textContent = 'Enviar mensagem';
  fallback.hidden = false;
}
// Só habilita a interface depois que todos os controles estiverem conectados.
form.noValidate = true;
form.hidden = false;
document.getElementById('sem-formulario').hidden = true;
