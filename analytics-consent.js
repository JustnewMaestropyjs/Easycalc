(function () {
  "use strict";

  var measurementId = "G-PGXZ4992LQ";
  var storageKey = "zelqio-analytics-consent";

  function loadAnalytics() {
    if (window.__zelqioAnalyticsLoaded) return;
    window.__zelqioAnalyticsLoaded = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", measurementId);

    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + measurementId;
    document.head.appendChild(script);
  }

  function saveChoice(choice) {
    try { localStorage.setItem(storageKey, choice); } catch (error) {}
    if (choice === "accepted") loadAnalytics();
    renderBanner();
  }

  function renderBanner() {
    var existing = document.getElementById("zelqio-cookie-banner");
    if (existing) existing.remove();

    var choice = null;
    try { choice = localStorage.getItem(storageKey); } catch (error) {}
    if (choice === "accepted") {
      loadAnalytics();
      return;
    }
    if (choice === "rejected") return;

    var style = document.getElementById("zelqio-cookie-style");
    if (!style) {
      style = document.createElement("style");
      style.id = "zelqio-cookie-style";
      style.textContent = "#zelqio-cookie-banner{position:fixed;z-index:99999;left:16px;right:16px;bottom:16px;max-width:760px;margin:0 auto;padding:18px;background:#fff;color:#17221e;border:1px solid #d8e3dd;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.2);font:14px/1.5 system-ui,sans-serif}#zelqio-cookie-banner p{margin:0 0 12px}#zelqio-cookie-banner a{color:#17664f;text-decoration:underline}#zelqio-cookie-banner .zelqio-cookie-actions{display:flex;gap:10px;flex-wrap:wrap}#zelqio-cookie-banner button{border:1px solid #17664f;border-radius:8px;padding:9px 14px;font-weight:650;cursor:pointer}#zelqio-cookie-accept{background:#17664f;color:white}#zelqio-cookie-reject{background:white;color:#17664f}@media(prefers-color-scheme:dark){#zelqio-cookie-banner{background:#17221e;color:#f5faf7;border-color:#41564b}#zelqio-cookie-banner a{color:#9ed8bd}}";
      document.head.appendChild(style);
    }

    var banner = document.createElement("section");
    banner.id = "zelqio-cookie-banner";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Cookievoorkeuren");
    banner.innerHTML = '<p><strong>Privacyvoorkeuren</strong><br>We gebruiken Google Analytics om geanonimiseerde inzichten over het websitegebruik te krijgen. Analytics wordt pas geladen als je akkoord geeft. Je kunt weigeren en de calculators blijven gewoon werken. Lees ons <a href="./privacy.html">privacybeleid</a>.</p><div class="zelqio-cookie-actions"><button type="button" id="zelqio-cookie-accept">Akkoord</button><button type="button" id="zelqio-cookie-reject">Weigeren</button></div>';
    document.body.appendChild(banner);
    document.getElementById("zelqio-cookie-accept").addEventListener("click", function () { saveChoice("accepted"); });
    document.getElementById("zelqio-cookie-reject").addEventListener("click", function () { saveChoice("rejected"); });
  }

  window.zelqioManagePrivacy = function () {
    try { localStorage.removeItem(storageKey); } catch (error) {}
    renderBanner();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderBanner, { once: true });
  } else {
    renderBanner();
  }
})();