/* HBI view switch: Static (the text pages) or 3D (the same businesses as a street).
   The 3D files are only downloaded when somebody turns the switch on. */
(function () {
  const btn = document.querySelector("[data-view-toggle]");
  const box = document.getElementById("street");
  const KEY = "hbi.view.v1";
  let street = null, on = false, busy = false;

  const route = () => (location.hash.replace(/^#/, "") || "/").split("?")[0];
  const streetRoute = () => /^\/?(search)?\/?$|^\/street\/.+/.test(route());
  const isStreet = () => /^\/street\//.test(route());
  const save = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } };
  const saved = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const say = (msg) => {
    const t = document.querySelector("[data-toast]");
    t.textContent = msg; t.classList.add("show");
    setTimeout(() => t.classList.remove("show"), 3200);
  };

  function paint() {
    btn.setAttribute("aria-checked", String(on));
    btn.querySelector("[data-view-label]").textContent = on ? "3D" : "Static";
    box.hidden = !on;
    document.documentElement.classList.toggle("is-3d", on);
  }

  async function enter() {
    if (busy || on) return;
    busy = true; btn.setAttribute("aria-busy", "true");
    try {
      if (!street) street = (await import("./street.js")).createStreet(box, { leave });
      box.street = street;
      if (!streetRoute()) { const m = location.hash.match(/^#\/[bl]\/([^?]+)/); location.hash = m ? `#/street/${m[1]}` : "#/"; }
      on = true; paint(); street.start();
    } catch (e) {
      console.error(e);
      on = false; paint(); save("static");
      say("3D couldn't start on this device, so you're on the text page.");
    }
    busy = false; btn.removeAttribute("aria-busy");
  }
  function leave() {
    if (!on) return;
    on = false; paint(); street.stop();
    if (isStreet()) { const id = route().split("/")[2]; history.replaceState(null, "", /^HBI-/i.test(id) ? `#/l/${id}` : `#/b/${id}`); }
    window.scrollTo(0, 0);
  }

  btn.addEventListener("click", () => {
    if (on) { leave(); save("static"); } else { save("3d"); enter(); }
  });
  /* Pages such as Pricing and List your business are always text. */
  window.addEventListener("hashchange", () => {
    if (!on) { if (isStreet()) enter(); return; }
    if (streetRoute()) street.load(); else leave();
  });
  /* From a profile, back to the same doorstep. */
  window.addEventListener("hbi:back", () => {
    const r = window.HBIReturn; if (!r || !street) return;
    street.focus(r.id); busy = true; location.hash = r.hash; setTimeout(() => { busy = false; enter(); }, 30);
  });
  if (isStreet() || (saved() === "3d" && streetRoute())) enter();
})();
