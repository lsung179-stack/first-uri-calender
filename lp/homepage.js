'use strict';

const menu = document.querySelector('#menu');
const toggle = document.querySelector('.menu-toggle');
const trailer = document.querySelector('#trailer');
const film = trailer.querySelector('video');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function setMenu(open) {
  menu.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
}

toggle.addEventListener('click', event => {
  const open = !menu.classList.contains('open');
  setMenu(open);
  if (open && event.detail === 0) menu.querySelector('a').focus();
});
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!menu.contains(event.target) && !toggle.contains(event.target)) setMenu(false);
});

const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const platform = ios ? 'ios' : /Android/.test(navigator.userAgent) ? 'android' : '';
if (platform) {
  for (const stores of document.querySelectorAll('[data-stores]')) {
    const store = stores.querySelector('[data-os="' + platform + '"]');
    stores.prepend(store);
    document.querySelector('.download').href = store.href;
  }
}

// Without byte ranges a browser can reject an MP4 or only seek to zero.
// Use a complete local file in that case. Keep normal streaming on other hosts.
function handleErrors(video, resume) {
  let fallback;
  video.addEventListener('emptied', () => {
    if (fallback && video.src !== fallback) {
      URL.revokeObjectURL(fallback);
      fallback = null;
    }
  });
  async function retryAsFile() {
    const url = video.src;
    if (!url || url === fallback || !url.startsWith(location.origin + '/lp/')) return;
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      const blob = await res.blob();
      if (url !== video.src) return;
      video.src = fallback = URL.createObjectURL(blob);
      resume();
    } catch { /* The poster stays available offline. */ }
  }
  video.addEventListener('error', retryAsFile);
  video.addEventListener('loadeddata', () => {
    if (video.duration > 0 && video.seekable.length && video.seekable.end(0) === 0) retryAsFile();
  });
}

// Only load and play clips when they enter view. The viewer's pause choice wins.
function player(id) {
  const clip = document.getElementById(id);
  const control = document.querySelector('[data-video="' + id + '"]');
  let visible = false;
  let paused = reduced.matches || !!navigator.connection?.saveData;
  clip.muted = true;
  control.hidden = false;

  function label() {
    const playing = !clip.paused;
    control.dataset.playing = String(playing);
    const action = playing ? '영상 일시정지' : '영상 재생';
    control.setAttribute('aria-label', control.dataset.label ? control.dataset.label + ' ' + action : action);
  }
  function update() {
    if (!visible || paused || document.hidden || trailer.open || clip.hidden) {
      clip.pause();
      return;
    }
    if (!clip.hasAttribute('src')) clip.src = clip.dataset.src;
    clip.play().catch(label);
  }
  function change(scene, title) {
    clip.pause();
    clip.hidden = control.hidden = scene === 'home';
    clip.removeAttribute('src');
    clip.load();
    if (clip.hidden) return;
    clip.poster = 'lp/' + scene + '.webp';
    clip.dataset.src = 'lp/' + scene + '.mp4';
    clip.setAttribute('aria-label', title + ' 사용 화면');
    update();
  }
  control.addEventListener('click', () => {
    paused = !clip.paused;
    if (clip.error) clip.src = clip.dataset.src;
    update();
  });
  clip.addEventListener('play', label);
  clip.addEventListener('pause', label);
  clip.addEventListener('error', label);
  handleErrors(clip, update);
  document.addEventListener('visibilitychange', update);
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    update();
  });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= 0.12;
    update();
  }, { threshold: 0.12 });
  observer.observe(clip.closest('.phone'));
  return { update, change };
}

const demo = player('demo');
const players = [player('intro'), player('echo-film'), player('week-film'), demo];
const stage = document.querySelector('#stage');
const choices = Array.from(document.querySelectorAll('[data-feature]'));
let current = 0;

function select(index) {
  current = (index + choices.length) % choices.length;
  const choice = choices[current];
  const scene = choice.dataset.feature;
  for (const button of choices) {
    button.setAttribute('aria-pressed', String(button === choice));
    document.getElementById(button.getAttribute('aria-describedby')).hidden = button !== choice;
  }
  stage.dataset.scene = scene;
  stage.querySelector('.widget').hidden = scene !== 'home';
  demo.change(scene, choice.textContent.trim());
}
choices.forEach((button, index) => button.addEventListener('click', () => select(index)));
stage.querySelector('.next').addEventListener('click', () => select(current + 1));
stage.querySelector('.prev').addEventListener('click', () => select(current - 1));

let start;
stage.addEventListener('touchstart', event => {
  start = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
stage.addEventListener('touchend', event => {
  if (!start) return;
  const dx = event.changedTouches[0].clientX - start.clientX;
  const dy = event.changedTouches[0].clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > Math.max(44, 1.5 * Math.abs(dy))) select(current + (dx < 0 ? 1 : -1));
}, { passive: true });

function playFilm() {
  if (trailer.open && !film.hidden) film.play().catch(() => { /* Native controls remain available. */ });
}
handleErrors(film, playFilm);
function showFilm(clip) {
  const widget = clip?.hidden === true;
  const title = widget ? '홈 화면 위젯' : clip?.getAttribute('aria-label') || '우리 캘린더 소개 영상 25초';
  trailer.setAttribute('aria-label', title);
  trailer.classList.toggle('detail', Boolean(clip));
  trailer.querySelector('img').hidden = !widget;
  film.hidden = widget;
  if (!widget) {
    film.setAttribute('aria-label', title);
    film.poster = clip ? clip.poster : 'lp/reel-poster.webp';
    film.loop = Boolean(clip);
    film.src = clip ? clip.dataset.src : 'lp/reel.mp4';
  }
  trailer.showModal();
  players.forEach(item => item.update());
  playFilm();
}
if (typeof trailer.showModal === 'function') {
  document.querySelectorAll('[data-enlarge]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => showFilm(document.getElementById(button.dataset.enlarge)));
  });
  document.querySelectorAll('[data-reel]').forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (menu.contains(link) && menu.classList.contains('open')) toggle.focus();
    showFilm();
  }));
}
trailer.querySelector('.close').addEventListener('click', () => trailer.close());
trailer.addEventListener('click', event => {
  if (event.target === trailer) trailer.close();
});
trailer.addEventListener('close', () => {
  film.pause();
  film.removeAttribute('src');
  film.load();
  players.forEach(item => item.update());
});
