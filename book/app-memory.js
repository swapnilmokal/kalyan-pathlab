/* =====================================================================
   Kalyan Pathlab — ग्राहक अ‍ॅप "स्मरणशक्ती"
   अ‍ॅप बंद झालं / फोन-रॅममधून निघालं / दुसऱ्या अ‍ॅपवर गेलं तरी परत आल्यावर:
     • बुकिंग फॉर्ममध्ये भरलेली माहिती (नाव, फोन, पत्ता, तारीख, वेळ, रिपोर्ट-पद्धत, पेमेंट…) आणि कोणत्या पायरीवर होता
     • निवडलेल्या टेस्ट (बास्केट), मागची स्क्रीन, स्क्रोल-जागा, टेस्ट-शोध
     • टेस्ट-यादी (cache) — अ‍ॅप लगेच उघडतं
   बुकिंग पाठवल्यावर फॉर्मची नोंद पुसली जाते. फोटो/फाईल (प्रिस्क्रिप्शन) साठवली जात नाही.
   ===================================================================== */
(function () {
  "use strict";
  var DRAFT = "kp_draft", SCROLL = "kp_scroll", SEARCH = "kp_tsearch";
  var DRAFT_TTL = 24 * 3600 * 1000, SCROLL_TTL = 6 * 3600 * 1000;
  var form = document.getElementById("bookingForm");
  var timer = null, restoring = false;
  if (!form) return;

  function collect() {
    var f = {};
    form.querySelectorAll("input,select,textarea").forEach(function (el) {
      if (el.type === "file" || el.type === "password") return;
      var k = el.id || el.name; if (!k) return;
      if (el.type === "checkbox" || el.type === "radio") f[k + "|" + el.value] = el.checked;
      else f[k] = el.value;
    });
    return f;
  }
  function save() {
    if (restoring || window.__kpCartLocked) return;
    try { localStorage.setItem(DRAFT, JSON.stringify({ t: Date.now(), step: (typeof bookingStep !== "undefined" ? bookingStep : 1), f: collect() })); } catch (_) {}
  }
  function schedule() { clearTimeout(timer); timer = setTimeout(save, 250); }
  form.addEventListener("input", schedule);
  form.addEventListener("change", schedule);
  form.addEventListener("click", function (e) { if (e.target.closest(".slot-btn,.step-next,.step-back")) schedule(); });

  function saveScroll() {
    try {
      var m = document.getElementById("appMain");
      localStorage.setItem(SCROLL, JSON.stringify({ t: Date.now(), sec: (typeof currentSection !== "undefined" ? currentSection : "home"), top: m ? m.scrollTop : 0 }));
    } catch (_) {}
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") { save(); saveScroll(); } });
  window.addEventListener("pagehide", function () { save(); saveScroll(); });
  var main = document.getElementById("appMain"), st = null;
  if (main) main.addEventListener("scroll", function () { clearTimeout(st); st = setTimeout(saveScroll, 400); }, { passive: true });

  /* ---- टेस्ट-शोध ---- */
  var ts = document.getElementById("testSearch");
  if (ts) ts.addEventListener("input", function () { try { localStorage.setItem(SEARCH, ts.value); } catch (_) {} });

  function restore() {
    var d = null; try { d = JSON.parse(localStorage.getItem(DRAFT) || "null"); } catch (_) {}
    if (d && d.f && Date.now() - d.t < DRAFT_TTL) {
      restoring = true;
      var f = d.f;
      form.querySelectorAll("input,select,textarea").forEach(function (el) {
        if (el.type === "file" || el.type === "password") return;
        var k = el.id || el.name; if (!k) return;
        if (el.type === "checkbox" || el.type === "radio") { var key = k + "|" + el.value; if (key in f) el.checked = !!f[key]; }
        else if (k in f && f[k] !== "") {
          if (el.tagName === "SELECT" && !Array.prototype.some.call(el.options, function (o) { return o.value === f[k]; })) return;
          el.value = f[k];
        }
      });
      // तारीख जुनी झाली असेल तर काढा; वेळेचा स्लॉट पुन्हा निवडा
      try {
        var di = document.getElementById("collectionDate"), ti = document.getElementById("collectionTime");
        var slot = f.collectionTime || "";
        if (di && di.value && typeof todayLocalStr === "function" && di.value < todayLocalStr()) { di.value = ""; slot = ""; }
        if (typeof refreshSlots === "function") refreshSlots();
        if (slot) {
          var b = Array.prototype.find.call(document.querySelectorAll(".slot-btn"), function (x) { return x.dataset.slot === slot && !x.disabled; });
          if (b) { document.querySelectorAll(".slot-btn").forEach(function (x) { x.classList.toggle("on", x === b); }); if (ti) ti.value = slot; }
        }
        if (typeof updateEmailFieldVisibility === "function") updateEmailFieldVisibility();
      } catch (_) {}
      // ईमेल/पेमेंट सारख्या अवलंबून भागांची दृश्यता
      form.querySelectorAll("input[type=checkbox],input[type=radio]").forEach(function (el) { el.dispatchEvent(new Event("change", { bubbles: true })); });
      var step = Number(d.step) || 1;
      if (step > 1 && typeof selectedTests !== "undefined" && selectedTests.length === 0) step = 1;
      if (step > 1 && typeof showBookingStep === "function") { var prev = window.scrollTo; try { showBookingStep(step); } catch (_) {} }
      restoring = false;
    }
    if (ts) { try { var sv = localStorage.getItem(SEARCH); if (sv) { ts.value = sv; ts.dispatchEvent(new Event("input", { bubbles: true })); } } catch (_) {} }
    // स्क्रोल-जागा (फक्त मागची स्क्रीन परत आली असेल तर)
    setTimeout(function () {
      try {
        var s = JSON.parse(localStorage.getItem(SCROLL) || "null");
        if (s && window.__kpResumed && Date.now() - s.t < SCROLL_TTL && s.sec === currentSection && main) main.scrollTop = s.top || 0;
      } catch (_) {}
    }, 500);
  }
  setTimeout(restore, 50);
  window.KPMemory = { save: save, restore: restore };
})();
