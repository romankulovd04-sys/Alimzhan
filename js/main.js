(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Нижняя панель на телефоне */
  var dock = $('#dock'), hero = $('#hero'), foot = $('#kontakty');
  function onScroll() {
    dock.classList.toggle('is-on', hero.getBoundingClientRect().bottom < innerHeight * 0.35 && foot.getBoundingClientRect().top > innerHeight * 0.6);
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* Зоны лица */
  var face = $('#face'), zones = $$('.zone');
  function setZone(name) {
    face.dataset.zone = name;
    zones.forEach(function (z) {
      var on = z.dataset.zone === name;
      z.classList.toggle('is-open', on);
      $('button', z).setAttribute('aria-expanded', on);
    });
  }
  zones.forEach(function (z) { $('button', z).addEventListener('click', function () { setZone(z.dataset.zone); }); });
  $$('.hits path').forEach(function (p) { p.addEventListener('click', function () { setZone(p.dataset.zone); }); });
  /* Разметка рисуется, когда лицо появляется на экране */
  if (!calm && 'IntersectionObserver' in window) {
    face.dataset.zone = '';
    var fo = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      fo.disconnect();
      if (!face.dataset.zone) setZone('eyes');
    }, { threshold: 0.4 });
    fo.observe(face);
  }

  /* До и после */
  var CASES = [
    { name: 'Блефаропластика', shots: [['c1', 'анфас'], ['c2', 'вполоборота'], ['c3', 'вполоборота, другая сторона']] },
    { name: 'Блефаропластика', shots: [['b1', 'анфас'], ['b2', 'вполоборота']] },
    { name: 'Блефаропластика', shots: [['a1', 'анфас'], ['a2', 'вполоборота'], ['a3', 'вполоборота, другая сторона']] },
    { name: 'Отопластика', tall: true, shots: [['d1', 'анфас'], ['d2', 'вид сзади']] }
  ];
  var cmp = $('#cmp'), before = $('#cmp-before'), after = $('#cmp-after'), title = $('#cmp-title');
  var angles = $('#angles'), patients = $('#patients'), stage = $('.stage');
  var ci = 0, si = 0, pos = 50, raf = 0;
  var src = function (id, side) { return 'assets/cases/' + id + '-' + side + '.webp'; };

  function setPos(v) {
    pos = Math.max(0, Math.min(100, v));
    cmp.style.setProperty('--p', pos + '%');
    cmp.setAttribute('aria-valuenow', Math.round(pos));
    cmp.setAttribute('aria-valuetext', pos > 99 ? 'Видно фото до' : pos < 1 ? 'Видно фото после' : 'До: ' + Math.round(pos) + '%');
    $$('.cmp-bar button').forEach(function (b) { b.classList.toggle('is-on', Math.abs(pos - b.dataset.to) < 0.5); });
  }
  function glide(points, ms) {
    cancelAnimationFrame(raf);
    if (calm) { setPos(points[points.length - 1]); return; }
    var from = pos, i = 0, t0 = performance.now();
    (function step(t) {
      var k = Math.min(1, Math.max(0, (t - t0) / ms));
      setPos(from + (points[i] - from) * (1 - Math.pow(1 - k, 3)));
      if (k >= 1) { from = points[i]; i++; t0 = t; if (i >= points.length) return; }
      raf = requestAnimationFrame(step);
    })(t0);
  }
  function show(c, s) {
    ci = c; si = s;
    var item = CASES[c], shot = item.shots[s];
    after.src = src(shot[0], 'posle'); before.src = src(shot[0], 'do');
    before.alt = 'До операции: ' + item.name + ', ' + shot[1];
    after.alt = 'После операции: ' + item.name + ', ' + shot[1];
    title.textContent = item.name + ', ' + shot[1];
    stage.classList.toggle('is-tall', !!item.tall);
    cmp.style.setProperty('--ar', item.tall ? '720/640' : '900/375');
    cmp.style.setProperty('--arm', item.tall ? '720/640' : '900/375');
    $$('button', patients).forEach(function (b, i) { b.classList.toggle('is-on', i === c); b.setAttribute('aria-pressed', i === c); });
    angles.textContent = '';
    item.shots.forEach(function (sh, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', 'Ракурс: ' + sh[1]); b.setAttribute('aria-pressed', i === s);
      if (i === s) b.className = 'is-on';
      var im = new Image(); im.src = src(sh[0], 'posle'); im.alt = ''; b.appendChild(im);
      b.addEventListener('click', function () { show(ci, i); angles.children[i].focus({ preventScroll: true }); });
      angles.appendChild(b);
    });
    cancelAnimationFrame(raf); setPos(50);
  }
  /* Карточки пациентов уже есть в разметке; создаём, только если их нет */
  CASES.forEach(function (c, i) {
    var b = patients.children[i];
    if (!b) {
      b = document.createElement('button'); b.type = 'button';
      var im = new Image(); im.src = src(c.shots[0][0], 'posle'); im.alt = ''; im.loading = 'lazy';
      var t = document.createElement('div');
      var h = document.createElement('b'); h.textContent = c.name;
      var n = document.createElement('span'); n.textContent = c.shots.length + ' ракурса';
      t.appendChild(h); t.appendChild(n); b.appendChild(im); b.appendChild(t);
      patients.appendChild(b);
    }
    b.addEventListener('click', function () { show(i, 0); });
  });
  function fromEvent(e) { var r = cmp.getBoundingClientRect(); setPos((e.clientX - r.left) / r.width * 100); }
  var drag = false, touched = false;
  cmp.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    drag = touched = true; cancelAnimationFrame(raf);
    try { cmp.setPointerCapture(e.pointerId); } catch (x) {}
    if (e.pointerType === 'mouse') fromEvent(e);
  });
  cmp.addEventListener('pointermove', function (e) { if (drag) fromEvent(e); });
  ['pointerup', 'pointercancel'].forEach(function (n) { cmp.addEventListener(n, function (e) { if (drag && n === 'pointerup') fromEvent(e); drag = false; }); });
  cmp.addEventListener('keydown', function (e) {
    var d = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5 }[e.key];
    if (e.key === 'Home') d = -100; if (e.key === 'End') d = 100;
    if (!d) return;
    e.preventDefault(); touched = true; cancelAnimationFrame(raf); setPos(pos + d);
  });
  $$('.cmp-bar button').forEach(function (b) { b.addEventListener('click', function () { touched = true; glide([+b.dataset.to], 450); }); });
  show(0, 0);
  if ('IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      co.disconnect(); if (!touched && !calm) glide([30, 66, 50], 650);
    }, { threshold: 0.8 });
    co.observe(cmp);
  }

  /* Видео: играет, только пока видно */
  var film = $('#film'), fbtn = $('#film-btn'), stopped = calm;
  function label() { fbtn.textContent = film.paused ? 'Смотреть' : 'Пауза'; }
  function play() { var p = film.play(); if (p && p.catch) p.catch(function () {}); }
  film.addEventListener('play', label); film.addEventListener('pause', label);
  fbtn.addEventListener('click', function () { if (film.paused) { stopped = false; play(); } else { stopped = true; film.pause(); } });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) { if (!stopped) play(); } else film.pause();
    }, { threshold: 0.35 }).observe(film);
  }

  /* Сертификаты */
  var CERTS = [
    [1166, 816, 'Диплом члена объединения пластических, реконструктивных, эстетических хирургов РК, 2019'],
    [1169, 820, 'Диплом сертифицированного члена Общества пластических хирургов Казахстана'],
    [1156, 853, 'Стажировка в BL Plastic Surgery, Тэгу, Корея, 2018'],
    [1160, 820, 'Мастер-класс «Особенности блефаропластики евразийского региона», 2019'],
    [1166, 834, 'Курс малоинвазивной хирургии, Кёнгидо, Корея, 2012'],
    [1164, 1776, 'Программа по офтальмологии, госпиталь университета Донгук, Корея, 2012'],
    [1168, 1709, 'Свидетельство об обучении, университет Донгук, Корея, 2012'],
    [1168, 858, 'V съезд пластических хирургов Казахстана, Алматы, 2019'],
    [1152, 824, 'Весенняя конференция пластических хирургов, Алматы, 2019'],
    [1164, 824, 'Осенняя конференция пластических хирургов, Алматы, 2018'],
    [1170, 1735, 'II Евразийский конгресс по пластической хирургии, Алматы, 2018'],
    [1168, 852, 'Мастер-класс доктора Яниса Гилиса, Астана, 2018'],
    [1170, 1654, 'Семинар доктора Яниса Гилиса, 2019'],
    [1168, 824, 'Практический курс Alcon «Основы факоэмульсификации», Алматы, 2019'],
    [1166, 1618, 'Курс Carl Zeiss Meditec по хирургической системе Visalis 100, 2012']
  ];
  var strip = $('#strip'), box = $('#box'), bimg = $('#box-img'), bcap = $('#box-cap'), bi = 0;
  var num = function (i) { return (i < 9 ? '0' : '') + (i + 1); };
  function openCert(i) {
    bi = (i + CERTS.length) % CERTS.length;
    bimg.width = CERTS[bi][0]; bimg.height = CERTS[bi][1];
    bimg.src = 'assets/certificates/' + num(bi) + '.webp'; bimg.alt = CERTS[bi][2];
    bcap.textContent = CERTS[bi][2];
    if (!box.open) box.showModal();
  }
  /* Сертификаты уже есть в разметке; создаём, только если их нет */
  CERTS.forEach(function (c, i) {
    var li = strip.children[i];
    if (!li) {
      li = document.createElement('li');
      var b0 = document.createElement('button'), im = new Image(), s = document.createElement('span');
      b0.type = 'button'; im.loading = 'lazy'; im.width = Math.round(520 * c[0] / c[1]); im.height = 520;
      im.src = 'assets/certificates/' + num(i) + '-s.webp'; im.alt = ''; s.textContent = c[2];
      b0.appendChild(im); b0.appendChild(s); li.appendChild(b0); strip.appendChild(li);
    }
    li.querySelector('button').addEventListener('click', function () { openCert(i); });
  });
  $$('[data-scroll]').forEach(function (b) {
    b.addEventListener('click', function () { strip.scrollBy({ left: b.dataset.scroll * Math.max(320, innerWidth * 0.6), behavior: calm ? 'auto' : 'smooth' }); });
  });
  function ends() {
    $('[data-scroll="-1"]').disabled = strip.scrollLeft < 8;
    $('[data-scroll="1"]').disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 8;
  }
  strip.addEventListener('scroll', ends, { passive: true }); addEventListener('load', ends); ends();
  $$('[data-box]').forEach(function (b) { b.addEventListener('click', function () { if (+b.dataset.box) openCert(bi + +b.dataset.box); else box.close(); }); });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  box.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') openCert(bi - 1); if (e.key === 'ArrowRight') openCert(bi + 1); });
  var sx = null;
  bimg.addEventListener('touchstart', function (e) { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  bimg.addEventListener('touchend', function (e) { if (sx === null) return; var d = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(d) > 50) openCert(bi + (d < 0 ? 1 : -1)); }, { passive: true });
})();
