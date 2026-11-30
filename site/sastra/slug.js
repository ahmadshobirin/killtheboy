// Shared by the page (browser) and tools/build-quotes.mjs (node) so both derive the same quote URL.
(function (root) {
  function slug(q) {
    if (q.id) return String(q.id);
    var words = String(q.text).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, " ").trim().split(" ").slice(0, 6).join("-");
    var h = 5381, s = String(q.text);
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return (words || "kutipan") + "-" + h.toString(36).slice(0, 4);
  }
  root.sastraSlug = slug;
  if (typeof module !== "undefined") module.exports = slug;
})(typeof window !== "undefined" ? window : globalThis);
