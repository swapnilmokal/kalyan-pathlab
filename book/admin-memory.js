/* =====================================================================
   Kalyan Pathlab — Admin अ‍ॅप "स्मरणशक्ती"
   अ‍ॅप बंद झालं / रॅममधून निघालं तरी परत आल्यावर:
     • शेवटचा डेटा (बुकिंग्स, बिल्स, टेस्ट…) लगेच दिसतो — नंतर ताजा डेटा येतो (इंटरनेट नसतानाही जुना डेटा दिसतो)
     • शेवटचा टॅब, बिलिंग उप-टॅब, बुकिंग फिल्टर, शोध-पेट्यांमधला मजकूर
     • अपूर्ण बिल/कोटेशन (admin-billing.js मधून "सुरू ठेवा" पट्टी)
   टीप: डेटा याच फोनमध्ये, PIN/बायोमेट्रिक लॉकच्या मागे राहतो. "Lock" दाबल्यावर डेटा पुसला जात नाही.
   ===================================================================== */
(function () {
  "use strict";
  var CACHE = "kp_admin_cache", UI = "kp_admin_ui";
  var SEARCH_IDS = ["bookingSearch", "testSearchAdmin", "billSearchAdmin", "patientPhoneSearch"];

  /* ---- 1) डेटा cache ---- */
  var origRenderAll = renderAll;
  window.renderAll = function () {
    origRenderAll.apply(this, arguments);
    try { localStorage.setItem(CACHE, JSON.stringify({ t: Date.now(), data: ALL_DATA })); } catch (_) {}   // खूप मोठा असेल तर शांतपणे वगळतो
  };
  function loadCache() {
    try {
      var c = JSON.parse(localStorage.getItem(CACHE) || "null");
      if (c && c.data && (!ALL_DATA || !ALL_DATA.bookings || ALL_DATA.bookings.length === 0)) {
        ALL_DATA = c.data;
        origRenderAll();
        var m = Math.max(0, Math.round((Date.now() - c.t) / 60000));
        if (typeof showToast === "function") showToast("🕘 " + (m < 1 ? "आत्ताचा" : m + " मि. आधीचा") + " डेटा — ताजा आणत आहे…");
        return true;
      }
    } catch (_) {}
    return false;
  }

  /* ---- 2) UI स्थिती ---- */
  function readUI() { try { return JSON.parse(localStorage.getItem(UI) || "{}"); } catch (_) { return {}; } }
  var ui = readUI();
  function writeUI(patch) { ui = Object.assign(readUI(), patch, { t: Date.now() }); try { localStorage.setItem(UI, JSON.stringify(ui)); } catch (_) {} }

  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-tab],[data-billtab],[data-bstatus]"); if (!t) return;
    if (t.dataset.tab) writeUI({ tab: t.dataset.tab });
    else if (t.dataset.billtab) writeUI({ billtab: t.dataset.billtab });
    else if (t.dataset.bstatus && t.classList.contains("filter-chip")) writeUI({ bstatus: t.dataset.bstatus });
  }, true);
  SEARCH_IDS.forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("input", function () { var s = readUI().search || {}; s[id] = el.value; writeUI({ search: s }); });
  });

  function restoreUI() {
    var u = readUI(); if (!u || !u.t || Date.now() - u.t > 7 * 24 * 3600 * 1000) return;
    function click(sel) { var b = document.querySelector(sel); if (b && !b.classList.contains("active")) b.click(); }
    if (u.tab && u.tab !== "bookings") click('[data-tab="' + u.tab + '"]');
    if (u.billtab) click('[data-billtab="' + u.billtab + '"]');
    if (u.bstatus && u.bstatus !== "all") click('.filter-chip[data-bstatus="' + u.bstatus + '"]');
    var s = u.search || {};
    SEARCH_IDS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el && s[id]) { el.value = s[id]; el.dispatchEvent(new Event("input", { bubbles: true })); }
    });
  }

  loadCache();
  setTimeout(restoreUI, 200);
  window.KPAdminMemory = { loadCache: loadCache, restoreUI: restoreUI };
})();
