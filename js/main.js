(function () {
  var klid = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // menu na mobilu
  var burger = document.querySelector('.burger'), menu = document.getElementById('menu');
  function prepni(o) { burger.setAttribute('aria-expanded', o); menu.classList.toggle('otevrene', o); }
  burger.addEventListener('click', function () { prepni(burger.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) prepni(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') prepni(false); });

  // smyčky: načtou se a běží jen tehdy, když jsou vidět
  var smycky = [].slice.call(document.querySelectorAll('[data-smycka]'));
  function stav(s) {
    var v = s.querySelector('video'), b = s.querySelector('.pauza');
    s.classList.toggle('stoji', v.paused);
    b.setAttribute('aria-label', (v.paused ? 'Přehrát video: ' : 'Pozastavit video: ') + b.dataset.popis);
  }
  function hraj(s) { var p = s.querySelector('video').play(); if (p) p.catch(function () {}); }
  smycky.forEach(function (s) {
    var v = s.querySelector('video');
    s.rucne = klid;
    v.addEventListener('play', function () { stav(s); });
    v.addEventListener('pause', function () { stav(s); });
    s.querySelector('.pauza').addEventListener('click', function () {
      if (v.paused) { s.rucne = false; hraj(s); } else { s.rucne = true; v.pause(); }
    });
    stav(s);
  });
  var plakaty = new IntersectionObserver(function (z) {
    z.forEach(function (x) {
      var v = x.target.querySelector('video');
      if (x.isIntersecting && v.dataset.poster) { v.poster = v.dataset.poster; delete v.dataset.poster; plakaty.unobserve(x.target); }
    });
  }, { rootMargin: '600px' });
  var vidi = new IntersectionObserver(function (z) {
    z.forEach(function (x) {
      x.target.vidim = x.isIntersecting;
      if (x.isIntersecting) { if (!x.target.rucne) hraj(x.target); } else x.target.querySelector('video').pause();
    });
  }, { threshold: 0.35 });
  smycky.forEach(function (s) { plakaty.observe(s); vidi.observe(s); });

  // telefon: na výšku / na šířku, přepínání videí
  var sr = document.querySelector('.srovnani');
  if (sr) {
    var snimky = [].slice.call(sr.querySelectorAll('.snimek')), tecky = sr.querySelectorAll('.tecky i'), kde = 0;
    sr.querySelectorAll('.prepinac button').forEach(function (b) {
      b.addEventListener('click', function () {
        sr.dataset.rezim = b.dataset.rezim;
        sr.querySelectorAll('.prepinac button').forEach(function (c) { c.setAttribute('aria-pressed', c === b); });
      });
    });
    var ukaz = function (i) {
      kde = (i + snimky.length) % snimky.length;
      snimky.forEach(function (s, j) { s.classList.toggle('je', j === kde); tecky[j].classList.toggle('je', j === kde); });
      sr.querySelector('.nazev-videa').textContent = snimky[kde].dataset.nazev;
    };
    sr.querySelectorAll('[data-krok]').forEach(function (b) { b.addEventListener('click', function () { ukaz(kde + +b.dataset.krok); }); });
    var x0 = null, displej = sr.querySelector('.displej');
    displej.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    displej.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var d = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(d) > 40) ukaz(kde + (d < 0 ? 1 : -1));
    });
    sr.querySelector('.cele-video').addEventListener('click', function () { otevriVideo(snimky[kde].dataset.cele, snimky[kde].dataset.nazev); });
  }

  // dlouhé galerie na telefonu
  document.querySelectorAll('.album-vice').forEach(function (b) {
    b.parentNode.classList.add('zkracene');
    b.addEventListener('click', function () { b.parentNode.classList.remove('zkracene'); });
  });

  // prohlížeč fotek a videí
  var dlg = document.querySelector('.prohlizec');
  if (dlg) {
    var platno = dlg.querySelector('.platno'), popisek = dlg.querySelector('.popisek'), sada = [], n = 0;
    var ukazFoto = function (i) {
      n = (i + sada.length) % sada.length;
      var im = new Image(), alt = sada[n].querySelector('img').alt;
      im.src = sada[n].href; im.alt = alt;
      platno.replaceChildren(im); popisek.textContent = alt;
    };
    document.querySelectorAll('.album, .omne .rada').forEach(function (al) {
      var odkazy = [].slice.call(al.querySelectorAll('a.foto'));
      odkazy.forEach(function (a, i) {
        a.addEventListener('click', function (e) {
          if (e.metaKey || e.ctrlKey) return;
          e.preventDefault(); sada = odkazy; dlg.classList.remove('video'); ukazFoto(i); dlg.showModal();
        });
      });
    });
    var otevriVideo = function (src, nazev) {
      var v = document.createElement('video');
      v.src = src; v.controls = true; v.playsInline = true; v.autoplay = true;
      platno.replaceChildren(v); popisek.textContent = nazev; dlg.classList.add('video'); dlg.showModal();
    };
    dlg.querySelector('.zavrit').addEventListener('click', function () { dlg.close(); });
    dlg.querySelector('.zpet').addEventListener('click', function () { ukazFoto(n - 1); });
    dlg.querySelector('.dal').addEventListener('click', function () { ukazFoto(n + 1); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target === platno) dlg.close(); });
    dlg.addEventListener('close', function () { platno.replaceChildren(); });
    dlg.addEventListener('keydown', function (e) {
      if (dlg.classList.contains('video')) return;
      if (e.key === 'ArrowLeft') ukazFoto(n - 1);
      if (e.key === 'ArrowRight') ukazFoto(n + 1);
    });
  }

  // formulář: demo režim neodesílá nic, ostrý režim posílá na endpoint ze site.json
  document.querySelectorAll('form.formular').forEach(function (f) {
    var st = f.querySelector('.formular-stav');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var endpoint = f.getAttribute('data-endpoint');
      if (f.querySelector('.past input').value) return;
      if (f.getAttribute('data-demo') === '1' || !endpoint) {
        st.textContent = 'Ukázka formuláře: nic se neodesílá. Po spuštění webu bude poptávka doručena na e-mail.';
        return;
      }
      st.textContent = 'Odesílám…';
      fetch(endpoint, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); f.reset(); st.textContent = 'Děkuji, poptávka byla odeslána.'; })
        .catch(function () { st.textContent = 'Odeslání se nepodařilo. Napište mi prosím e-mailem.'; });
    });
  });
})();
