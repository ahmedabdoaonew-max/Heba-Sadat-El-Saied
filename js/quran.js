/* مصحف كامل + تلاوة آية بآية (alquran.cloud للنص، everyayah.com للصوت) */
(function () {
  "use strict";
  const API = "https://api.alquran.cloud/v1", AUDIO = "https://everyayah.com/data";
  const RECITERS = [
    { id: "alafasy", name: "مشاري راشد العفاسي", folder: "Alafasy_128kbps" },
    { id: "basit", name: "عبد الباسط عبد الصمد (مرتّل)", folder: "Abdul_Basit_Murattal_192kbps" },
    { id: "husary", name: "محمود خليل الحصري", folder: "Husary_128kbps" },
    { id: "minshawy", name: "محمد صديق المنشاوي (مرتّل)", folder: "Minshawy_Murattal_128kbps" },
    { id: "sudais", name: "عبد الرحمن السديس", folder: "Abdurrahmaan_As-Sudais_192kbps" },
    { id: "shuraim", name: "سعود الشريم", folder: "Saood_ash-Shuraym_128kbps" },
    { id: "maher", name: "ماهر المعيقلي", folder: "Maher_AlMuaiqly_128kbps" },
    { id: "hudhaify", name: "علي الحذيفي", folder: "Hudhaify_128kbps" },
    { id: "shatree", name: "أبو بكر الشاطري", folder: "Abu_Bakr_Ash-Shaatree_128kbps" }
  ];
  const $ = (s) => document.querySelector(s);
  const pad = (n, l = 3) => String(n).padStart(l, "0");
  const arNum = (n) => n.toLocaleString("ar-EG");
  const modal = $("#qModal"), mushaf = $("#mushaf"), status = $("#qStatus");
  const selR = $("#reciterSel"), selS = $("#surahSel"), pPlay = $("#qPlay");
  const st = { surahs: [], n: 1, ayahs: [], idx: 0, reciter: RECITERS[0].id, playing: false, loaded: false };
  let loading = false, token = 0, opener = null;
  const audio = new Audio(); audio.preload = "auto";
  const warm = new Audio(); warm.preload = "auto";
  const reciter = () => RECITERS.find((r) => r.id === st.reciter) || RECITERS[0];
  const audioUrl = (s, a) => `${AUDIO}/${reciter().folder}/${pad(s)}${pad(a)}.mp3`;
  const info = (n = st.n) => st.surahs.find((s) => s.number === n);
  const note = (t) => { status.textContent = t; };

  RECITERS.forEach((r) => { const o = document.createElement("option"); o.value = r.id; o.textContent = r.name; selR.append(o); });

  async function getJSON(url, key) {
    try { const c = key && JSON.parse(localStorage.getItem(key)); if (c) return c; } catch (e) {}
    const res = await fetch(url);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const d = (await res.json()).data;
    try { if (key) localStorage.setItem(key, JSON.stringify(d)); } catch (e) {}
    return d;
  }

  async function init() {
    if (st.loaded || loading) return;
    loading = true; note("جارٍ تحميل المصحف…");
    try {
      st.surahs = await getJSON(API + "/surah", "heba:q:list");
      st.surahs.forEach((s) => {
        const o = document.createElement("option"); o.value = s.number;
        o.textContent = arNum(s.number) + ". " + s.name.replace(/^سُورَةُ\s*/, ""); selS.append(o);
      });
      selS.value = st.n; st.loaded = true;
      await switchSurah(st.n, false, st.idx);
    } catch (e) { note("تعذّر تحميل المصحف. تأكد من الاتصال بالإنترنت ثم أعد المحاولة."); }
    finally { loading = false; }
  }

  async function switchSurah(n, auto, startIdx = 0) {
    const my = ++token;
    st.n = n; st.idx = startIdx; st.ayahs = []; selS.value = n;
    if (auto) play();
    note("جارٍ تحميل السورة…");
    try {
      const d = await getJSON(API + "/surah/" + n + "/quran-uthmani", null);
      if (my !== token) return;
      st.ayahs = d.ayahs; note(""); render(); updateBar();
    } catch (e) { if (my === token) note("تعذّر تحميل نص السورة، لكن الصوت يعمل."); }
  }

  // البسملة تأتي ملتصقة بالآية الأولى في المصدر، نفصلها للعرض
  const ayahText = (a) => (st.n !== 1 && st.n !== 9 && a.numberInSurah === 1) ? a.text.split(" ").slice(4).join(" ") : a.text;

  function render() {
    mushaf.textContent = "";
    const head = document.createElement("div"); head.className = "surah-head";
    head.textContent = info() ? info().name : ""; mushaf.append(head);
    if (st.n !== 1 && st.n !== 9) {
      const b = document.createElement("div"); b.className = "bismillah";
      b.textContent = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ"; mushaf.append(b);
    }
    st.ayahs.forEach((a, i) => {
      const sp = document.createElement("span"); sp.className = "ayah"; sp.dataset.i = i;
      sp.append(document.createTextNode(ayahText(a) + " "));
      const num = document.createElement("span"); num.className = "num";
      num.textContent = "﴿" + arNum(a.numberInSurah) + "﴾"; sp.append(num);
      sp.addEventListener("click", () => { st.idx = i; play(); });
      mushaf.append(sp, document.createTextNode(" "));
    });
    mark(false);
  }

  function mark(scroll) {
    mushaf.querySelectorAll(".ayah.playing").forEach((e) => e.classList.remove("playing"));
    const el = mushaf.querySelector('.ayah[data-i="' + st.idx + '"]');
    if (el && st.playing) { el.classList.add("playing"); if (scroll) el.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }

  function updateBar() {
    const i = info(), total = st.ayahs.length || (i && i.numberOfAyahs) || "";
    $("#qTitle").textContent = i ? i.name : "سورة رقم " + arNum(st.n);
    $("#qSub").textContent = reciter().name + " · آية " + arNum(st.idx + 1) + (total ? " من " + arNum(total) : "");
    pPlay.textContent = st.playing ? "⏸" : "▶";
    if ("mediaSession" in navigator && window.MediaMetadata)
      navigator.mediaSession.metadata = new MediaMetadata({ title: i ? i.name : "القرآن الكريم", artist: reciter().name });
  }

  const preloadNext = () => { if (st.ayahs[st.idx + 1]) warm.src = audioUrl(st.n, st.idx + 2); };

  async function play() {
    audio.src = audioUrl(st.n, st.idx + 1);
    try { await audio.play(); st.playing = true; preloadNext(); }
    catch (e) { if (e && e.name === "AbortError") return; st.playing = false; note("تعذّر تشغيل الصوت، اضغط ▶"); }
    updateBar(); mark(true);
  }
  function pause() { audio.pause(); st.playing = false; updateBar(); mark(false); }

  function nextAyah() {
    if (st.idx < st.ayahs.length - 1) { st.idx++; play(); return; }
    if (!st.ayahs.length) return;
    st.playing = false; st.idx = 0; updateBar(); mark(false);
    if ($("#autoNext").checked && st.n < 114) switchSurah(st.n + 1, true);
  }
  function prevAyah() {
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    if (st.idx > 0) { st.idx--; play(); return; }
    if (st.n > 1) { const p = info(st.n - 1); switchSurah(st.n - 1, true, p ? p.numberOfAyahs - 1 : 0); }
  }

  audio.addEventListener("ended", nextAyah);
  audio.addEventListener("error", () => { if (!audio.src) return; st.playing = false; updateBar(); note("هذه التلاوة غير متاحة الآن، جرّب قارئًا آخر"); });
  pPlay.onclick = () => (audio.paused ? play() : pause());
  $("#qNext").onclick = nextAyah;
  $("#qPrev").onclick = prevAyah;
  selS.onchange = () => switchSurah(Number(selS.value), true);
  selR.onchange = () => { st.reciter = selR.value; updateBar(); if (!audio.paused) play(); };
  if ("mediaSession" in navigator) {
    navigator.mediaSession.setActionHandler("play", play);
    navigator.mediaSession.setActionHandler("pause", pause);
    navigator.mediaSession.setActionHandler("nexttrack", nextAyah);
    navigator.mediaSession.setActionHandler("previoustrack", prevAyah);
  }

  function open() { opener = document.activeElement; modal.hidden = false; document.body.style.overflow = "hidden"; init(); $("#qClose").focus(); }
  function close() { pause(); modal.hidden = true; document.body.style.overflow = ""; if (opener) opener.focus(); }
  $("#openQuran").onclick = open;
  $("#qClose").onclick = close;
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) close(); });
})();
