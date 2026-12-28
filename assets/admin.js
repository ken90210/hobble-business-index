/* Approvals page: #/admin. You sign in with a link sent to the team inbox, so there's no password.
   Every action is checked by the hbi-admin service. This page holds no secrets of its own. */
window.HBIAdmin = (function () {
  const S = window.HBIStore, KEY = "hbi.admin.v1";
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(Boolean)); return e; };
  const read = () => { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } }, write = (v) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) { /* private mode */ } };
  let mem = "";
  const page = () => `<section class="page-head"><div class="wrap"><h1>Approvals</h1><p class="lede" data-ad-lede></p></div></section><section class="wrap section"><div class="admin" data-admin></div></section>`;

  async function bind(main, params) {
    const box = main.querySelector("[data-admin]"), lede = main.querySelector("[data-ad-lede]"); if (!box) return;
    const code = params.get("code"); let token = mem || read();
    const say = el("p", { className: "form-error" }); say.setAttribute("role", "alert");
    if (code) {
      history.replaceState(null, "", "#/admin"); lede.textContent = "Signing you in…";
      try { token = mem = (await S.admin("start", { code })).token; write(token); } catch (e) { return signIn(e.message); }
    }
    if (!token) return signIn();
    await list();

    function signIn(msg = "") {
      mem = ""; write(""); lede.textContent = "For the Hobble team only."; say.textContent = msg;
      const b = el("button", { className: "btn btn-accent", type: "button", textContent: "Email me a sign-in link" }), note = el("p", { className: "muted" }); note.setAttribute("role", "status");
      b.addEventListener("click", async () => { b.disabled = true; say.textContent = ""; note.textContent = "Sending…"; try { const r = await S.admin("link", { site: location.origin }); note.textContent = `Sent to ${r.to}. Open it on this device within 15 minutes.`; } catch (e) { note.textContent = ""; say.textContent = e.message; b.disabled = false; } });
      box.replaceChildren(el("div", { className: "card pad" }, el("p", { textContent: "We'll send a link to the Hobble team inbox. It works once." }), b, note, say));
    }
    async function call(action, data) { try { return await S.admin(action, { ...data, token }); } catch (e) { if (e.status === 401) { signIn(e.message); return null; } throw e; } }
    async function list() {
      lede.textContent = "Loading…"; let rows;
      try { rows = await call("list"); } catch (e) { lede.textContent = ""; say.textContent = e.message; box.replaceChildren(say); return; }
      if (!rows || !box.isConnected) return;
      const wait = rows.filter((r) => r.status === "pending"), done = rows.filter((r) => r.status !== "pending");
      lede.textContent = wait.length ? `${wait.length} waiting for you.` : "Nothing waiting. You're up to date.";
      const out = el("button", { className: "btn btn-ghost", type: "button", textContent: "Sign out" }); out.addEventListener("click", async () => { await S.admin("signout", { token }).catch(() => {}); signIn(); });
      box.replaceChildren(...[...wait.map(card), done.length && el("h2", { textContent: "Already reviewed" }), ...done.map(card), out].filter(Boolean));
    }
    function card(r) {
      const ref = "HBI-" + String(r.ref).padStart(6, "0"), msg = el("p", { className: "small" }); msg.setAttribute("role", "status");
      const line = (l, v, href) => (v ? el("p", {}, el("span", { className: "muted", textContent: l + ": " }), href ? el("a", { href, textContent: v, target: "_blank", rel: "noopener" }) : v) : null);
      const web = /^https?:\/\//i.test(r.website || "") ? r.website : "", cat = S.category(r.category);
      const acts = el("div", { className: "my-actions" }), btn = (t, cls, fn) => { const b = el("button", { className: `btn ${cls}`, type: "button", textContent: t }); b.addEventListener("click", async () => { [...acts.children].forEach((x) => { x.disabled = true; }); msg.textContent = "Working…"; try { await fn(b); } catch (e) { msg.textContent = e.message; } [...acts.children].forEach((x) => { x.disabled = false; }); }); return b; };
      const review = (approve) => async () => { const x = await call("review", { ref: r.ref, approve }); if (x) await list(); };
      /* Turning somebody down, or taking them off the site, needs a second tap. */
      const sure = (label, again, cls, fn) => { let armed = false; return btn(label, cls, async (b) => { if (!armed) { armed = true; b.textContent = again; msg.textContent = ""; setTimeout(() => { armed = false; b.textContent = label; }, 5000); return; } await fn(); }); };
      if (r.status !== "approved") acts.append(btn("Approve", "btn-accent", review(true)));
      if (r.status === "pending") acts.append(sure("Turn down", "Tap again to turn down", "btn-ghost", review(false)));
      if (r.status === "approved") {
        const make = async () => {
          const x = await call("shoplink", { ref: r.ref }); if (!x) return;
          const text = `Hello,\n\n${r.name} is now on Hobble Business Index. This is your private link to add photos and a welcome video to your 3D shop:\n\n${x.link}\n\nPlease keep it to yourself, because anyone with the link can change your shop.\n\nHobble Business Index`;
          const copy = el("button", { className: "btn btn-ghost", type: "button", textContent: "Copy link" }); copy.addEventListener("click", async () => { try { await navigator.clipboard.writeText(x.link); copy.textContent = "Copied"; } catch (e) { copy.textContent = "Couldn't copy"; } });
          msg.textContent = "Private link ready. Making another one will stop this one working.";
          acts.replaceChildren(el("a", { className: "btn btn-accent", textContent: "Email it to them", href: `mailto:${encodeURIComponent(r.email)}?subject=${encodeURIComponent("Your 3D shop on Hobble Business Index")}&body=${encodeURIComponent(text)}` }), copy);
        };
        acts.append(r.link_made ? sure("Make a new private link", "Tap again. The old link will stop working", "btn-ghost", make) : btn("Make their private link", "btn-accent", make));
        acts.append(sure("Take off the site", "Tap again to take it off", "btn-ghost", review(false)));
      }
      return el("article", { className: "card pad admin-card" }, el("p", { className: "small muted", textContent: `${ref} · ${new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} · ${{ pending: "Waiting", approved: "On the site", rejected: "Turned down" }[r.status]}` }), el("h3", { textContent: r.name }),
        line("Type", cat ? cat.name : r.category), line("Area", r.area), line("Email", r.email, `mailto:${encodeURIComponent(r.email)}`), line("Phone", r.phone, r.phone && `tel:${r.phone.replace(/[^\d+]/g, "")}`), line("Website", r.website, web), line("Tagline", r.tagline), line("About", r.about), line("Services", (r.services || []).join(", ")), line("Social links", r.socials), line("Photos and video", r.media ? String(r.media) : ""),
        r.claims ? el("p", { className: "note" }, "Claiming ", el("a", { href: `#/l/${encodeURIComponent(r.claims)}`, textContent: r.claims }), r.status === "pending" ? ". Check it's really theirs before you approve, for example by calling the number on their website." : "") : null, acts, msg);
    }
  }
  return { page, bind };
})();
