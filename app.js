/* Mülki müdafiə imtahanı.
   Sual bankı: data/suallar.js (window.SUALLAR), doğru cavablar cavablar.txt faylından gəlir. */
(function () {
  "use strict";

  var BANK = window.SUALLAR || [];
  var HERF = ["A", "B", "C", "D", "E"];
  var AYAR_ACAR = "mm-imtahan-ayar";

  var el = function (id) { return document.getElementById(id); };

  var ekranStart = el("ekranStart");
  var ekranImtahan = el("ekranImtahan");
  var ekranNetice = el("ekranNetice");

  var state = null;
  var saat = null;
  var filtr = "hamisi";

  /* ---------- köməkçilər ---------- */

  function tesadufi(n) {
    if (window.crypto && window.crypto.getRandomValues) {
      var buf = new Uint32Array(1);
      var hedd = Math.floor(4294967296 / n) * n;
      var v;
      do { window.crypto.getRandomValues(buf); v = buf[0]; } while (v >= hedd);
      return v % n;
    }
    return Math.floor(Math.random() * n);
  }

  function qarisdir(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = tesadufi(i + 1);
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function vaxtYaz(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var d = Math.floor(s / 60), q = s % 60;
    return (d < 10 ? "0" : "") + d + ":" + (q < 10 ? "0" : "") + q;
  }

  function ekranGoster(hansi) {
    [ekranStart, ekranImtahan, ekranNetice].forEach(function (e) { e.classList.add("hidden"); });
    hansi.classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function ayarOxu() {
    try { return JSON.parse(localStorage.getItem(AYAR_ACAR)) || {}; } catch (e) { return {}; }
  }

  function ayarYaz(a) {
    try { localStorage.setItem(AYAR_ACAR, JSON.stringify(a)); } catch (e) { /* keçir */ }
  }

  /* ---------- başlanğıc ekranı ---------- */

  function startQur() {
    el("bankInfo").textContent = BANK.length + " sual";
    el("sayInput").max = String(BANK.length);

    var ayar = ayarOxu();
    if (ayar.say >= 1 && ayar.say <= BANK.length) el("sayInput").value = ayar.say;
    el("qarisdirInput").checked = !!ayar.qarisdir;
    chipleriYenile();

    if (!BANK.length) {
      el("formStart").innerHTML =
        '<p class="empty-note">Sual bankı yüklənmədi. <code>data/suallar.js</code> faylını yoxla ' +
        've səhifəni lokal serverdən aç.</p>';
    }
  }

  function chipleriYenile() {
    var say = el("sayInput").value;
    Array.prototype.forEach.call(document.querySelectorAll("#sayChips .chip"), function (c) {
      c.classList.toggle("chip-on", c.dataset.say === say);
    });
  }

  /* ---------- imtahanın qurulması ---------- */

  function imtahanBasla(suallar, qarisdirVariant) {
    state = {
      qarisdir: qarisdirVariant,
      cari: 0,
      basladi: Date.now(),
      bitdi: null,
      bend: suallar.map(function (q) {
        var sira = [0, 1, 2, 3, 4];
        if (qarisdirVariant) qarisdir(sira);
        return { q: q, sira: sira, secim: null };
      })
    };
    ekranGoster(ekranImtahan);
    palitraQur();
    sualGoster();
    saatBasla();
  }

  function yeniImtahan(say, qarisdirVariant) {
    var hamisi = BANK.slice();
    qarisdir(hamisi);
    imtahanBasla(hamisi.slice(0, say), qarisdirVariant);
  }

  function saatBasla() {
    saatDayandir();
    el("vaxt").textContent = "00:00";
    saat = setInterval(function () {
      el("vaxt").textContent = vaxtYaz(Date.now() - state.basladi);
    }, 1000);
  }

  function saatDayandir() {
    if (saat) { clearInterval(saat); saat = null; }
  }

  /* ---------- imtahan ekranı ---------- */

  function cavablanmis() {
    return state.bend.filter(function (b) { return b.secim !== null; }).length;
  }

  function sualGoster() {
    var b = state.bend[state.cari];
    var n = state.bend.length;

    el("sayGostergesi").textContent = "Sual " + (state.cari + 1) + " / " + n;
    el("cavablandiGostergesi").textContent = cavablanmis() + " cavablandı";
    el("progressFill").style.width = ((state.cari + 1) / n * 100) + "%";
    el("sualMetni").textContent = b.q.s;

    var qab = el("variantlar");
    qab.innerHTML = "";
    b.sira.forEach(function (orijinalIndeks, yer) {
      var lbl = document.createElement("label");
      lbl.className = "option" + (b.secim === yer ? " picked" : "");

      var inp = document.createElement("input");
      inp.type = "radio";
      inp.name = "variant";
      inp.value = String(yer);
      inp.checked = b.secim === yer;
      inp.addEventListener("change", function () { sec(yer); });

      var harf = document.createElement("span");
      harf.className = "letter";
      harf.textContent = HERF[yer];

      var metn = document.createElement("span");
      metn.className = "text";
      metn.textContent = b.q.v[orijinalIndeks];

      lbl.appendChild(inp);
      lbl.appendChild(harf);
      lbl.appendChild(metn);
      qab.appendChild(lbl);
    });

    el("btnEvvelki").disabled = state.cari === 0;
    el("btnNovbeti").textContent = state.cari === n - 1 ? "Sona get" : "Növbəti →";
    palitraYenile();
  }

  function sec(yer) {
    state.bend[state.cari].secim = yer;
    sualGoster();
    if (state.cari < state.bend.length - 1) {
      setTimeout(function () { kec(state.cari + 1); }, 180);
    }
  }

  function kec(indeks) {
    state.cari = Math.max(0, Math.min(state.bend.length - 1, indeks));
    sualGoster();
  }

  function palitraQur() {
    var qab = el("palitra");
    qab.innerHTML = "";
    state.bend.forEach(function (b, i) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pal-btn";
      btn.textContent = String(i + 1);
      btn.setAttribute("aria-label", (i + 1) + "-ci suala keç");
      btn.addEventListener("click", function () { kec(i); });
      qab.appendChild(btn);
    });
  }

  function palitraYenile() {
    Array.prototype.forEach.call(el("palitra").children, function (btn, i) {
      btn.classList.toggle("done", state.bend[i].secim !== null);
      btn.classList.toggle("now", i === state.cari);
    });
  }

  /* ---------- nəticə ---------- */

  /* Bəzi suallarda pdf-də iki variant eyni mətnlə yazılıb (88, 112, 220).
     Ona görə indeksi deyil, mətni tutuşdururuq: eyni yazılmış variant da doğru sayılır. */
  function dogruMu(q, orijinalIndeks) {
    return q.v[orijinalIndeks] === q.v[q.c];
  }

  function vezi(b) {
    if (b.secim === null) return "bos";
    return dogruMu(b.q, b.sira[b.secim]) ? "duz" : "sehv";
  }

  function bitir() {
    var bos = state.bend.length - cavablanmis();
    if (bos > 0 && !confirm(bos + " sual cavabsızdır. İmtahanı bitirmək istəyirsən?")) return;

    state.bitdi = Date.now();
    saatDayandir();

    var duz = 0, sehv = 0, bosSay = 0;
    state.bend.forEach(function (b) {
      var v = vezi(b);
      if (v === "duz") duz++; else if (v === "sehv") sehv++; else bosSay++;
    });

    var n = state.bend.length;
    el("balMetni").textContent = duz + " / " + n;
    el("faizMetni").textContent = Math.round(duz / n * 100) + "%";
    el("statDuz").textContent = duz;
    el("statSehv").textContent = sehv;
    el("statBos").textContent = bosSay;
    el("statVaxt").textContent = vaxtYaz(state.bitdi - state.basladi);
    el("btnSehvleri").disabled = sehv + bosSay === 0;

    filtr = "hamisi";
    Array.prototype.forEach.call(el("filterRow").children, function (c) {
      var on = c.dataset.filter === "hamisi";
      c.classList.toggle("chip-on", on);
      c.setAttribute("aria-selected", on ? "true" : "false");
    });

    neticeCiz();
    ekranGoster(ekranNetice);
  }

  function neticeCiz() {
    var qab = el("neticeSiyahi");
    qab.innerHTML = "";
    var gorunen = 0;

    state.bend.forEach(function (b, i) {
      var v = vezi(b);
      if (filtr !== "hamisi" && filtr !== v) return;
      gorunen++;

      var kart = document.createElement("article");
      kart.className = "review r-" + v;

      var bas = document.createElement("div");
      bas.className = "review-head";

      var no = document.createElement("span");
      no.className = "review-no";
      no.textContent = (i + 1) + "-ci sual · pdfdə №" + b.q.n;

      var nisan = document.createElement("span");
      nisan.className = "badge b-" + v;
      nisan.textContent = v === "duz" ? "Düzgün" : (v === "sehv" ? "Səhv" : "Cavabsız");

      bas.appendChild(no);
      bas.appendChild(nisan);

      var basliq = document.createElement("h3");
      basliq.textContent = b.q.s;

      var siyahi = document.createElement("div");
      siyahi.className = "review-options";

      b.sira.forEach(function (orijinalIndeks, yer) {
        var dogrudur = dogruMu(b.q, orijinalIndeks);
        var secilib = b.secim === yer;

        var str = document.createElement("div");
        str.className = "r-opt" + (dogrudur ? " correct" : (secilib ? " wrong" : ""));

        var harf = document.createElement("span");
        harf.className = "letter";
        harf.textContent = HERF[yer];

        var metn = document.createElement("span");
        metn.className = "text";
        metn.textContent = b.q.v[orijinalIndeks];

        str.appendChild(harf);
        str.appendChild(metn);

        if (dogrudur || secilib) {
          var etiket = document.createElement("span");
          etiket.className = "tag";
          etiket.textContent = dogrudur
            ? (secilib ? "✓ sənin cavabın" : "✓ doğru cavab")
            : "✗ sənin cavabın";
          str.appendChild(etiket);
        }

        siyahi.appendChild(str);
      });

      kart.appendChild(bas);
      kart.appendChild(basliq);
      kart.appendChild(siyahi);
      qab.appendChild(kart);
    });

    if (!gorunen) {
      var bos = document.createElement("p");
      bos.className = "empty-note";
      bos.textContent = "Bu süzgəcə uyğun sual yoxdur.";
      qab.appendChild(bos);
    }
  }

  /* ---------- hadisələr ---------- */

  el("formStart").addEventListener("submit", function (e) {
    e.preventDefault();
    var say = parseInt(el("sayInput").value, 10);
    if (!(say >= 1)) say = 1;
    if (say > BANK.length) say = BANK.length;
    el("sayInput").value = say;
    var qar = el("qarisdirInput").checked;
    ayarYaz({ say: say, qarisdir: qar });
    yeniImtahan(say, qar);
  });

  el("sayChips").addEventListener("click", function (e) {
    var c = e.target.closest(".chip");
    if (!c) return;
    el("sayInput").value = Math.min(parseInt(c.dataset.say, 10), BANK.length);
    chipleriYenile();
  });

  el("sayInput").addEventListener("input", chipleriYenile);

  el("btnEvvelki").addEventListener("click", function () { kec(state.cari - 1); });

  el("btnNovbeti").addEventListener("click", function () {
    if (state.cari === state.bend.length - 1) {
      el("palitra").scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      kec(state.cari + 1);
    }
  });

  el("btnTemizle").addEventListener("click", function () {
    state.bend[state.cari].secim = null;
    sualGoster();
  });

  el("btnBitir").addEventListener("click", bitir);

  el("btnYeniden").addEventListener("click", function () {
    saatDayandir();
    ekranGoster(ekranStart);
  });

  el("btnSehvleri").addEventListener("click", function () {
    var pis = state.bend.filter(function (b) { return vezi(b) !== "duz"; })
      .map(function (b) { return b.q; });
    if (!pis.length) return;
    imtahanBasla(qarisdir(pis), state.qarisdir);
  });

  el("filterRow").addEventListener("click", function (e) {
    var c = e.target.closest(".chip");
    if (!c) return;
    filtr = c.dataset.filter;
    Array.prototype.forEach.call(el("filterRow").children, function (x) {
      var on = x === c;
      x.classList.toggle("chip-on", on);
      x.setAttribute("aria-selected", on ? "true" : "false");
    });
    neticeCiz();
  });

  document.addEventListener("keydown", function (e) {
    if (ekranImtahan.classList.contains("hidden")) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    var hedef = e.target.tagName;
    // Variant radio-su fokusda ola bilər; yalnız mətn sahələrində klaviaturaya qarışmırıq.
    if (hedef === "TEXTAREA" || (hedef === "INPUT" && e.target.type !== "radio")) return;

    var k = e.key.toUpperCase();
    var i = HERF.indexOf(k);
    if (i === -1 && k >= "1" && k <= "5") i = parseInt(k, 10) - 1;

    if (i >= 0 && i < 5) { e.preventDefault(); sec(i); }
    else if (e.key === "ArrowRight") { e.preventDefault(); kec(state.cari + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); kec(state.cari - 1); }
  });

  startQur();
})();
