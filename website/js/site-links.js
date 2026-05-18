(function () {
  function config() {
    return window.LA_VOGA_SITE || {};
  }

  function applyLinks() {
    const c = config();
    if (c.uberEatsUrl) {
      document.querySelectorAll('a[href*="ubereats.com"]').forEach(function (anchor) {
        anchor.href = c.uberEatsUrl;
      });
    }
    if (c.phone) {
      document.querySelectorAll('a[href^="tel:"]').forEach(function (anchor) {
        anchor.href = "tel:" + c.phone;
      });
    }
    if (c.mapsUrl) {
      document.querySelectorAll('a[href*="google.com/maps"]').forEach(function (anchor) {
        anchor.href = c.mapsUrl;
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyLinks);
  } else {
    applyLinks();
  }
})();
