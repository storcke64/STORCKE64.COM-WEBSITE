// Storcke64.com Shared Navigation, Visibility & Dynamic Page Router — site.js
(function () {
    const STORAGE_KEY = "storcke64_site_config_v1";

    const DEFAULT_CONFIG = {
        pages: [
            { id: "page-1",      title: "Controller",   href: "index.html",  visible: true, locked: true,  hideFromNav: true,  dynamic: false, body: "" },
            { id: "page-home",   title: "Home",         href: "home.html",   visible: true, locked: false, hideFromNav: false, dynamic: false, body: "" },
            { id: "page-2",      title: "App Store",    href: "store.html",  visible: true, locked: false, hideFromNav: false, dynamic: false, body: "" },
            { id: "page-wildos", title: "Wild OS Apps", href: "wildos.html", visible: true, locked: false, hideFromNav: false, dynamic: false, body: "" },
            { id: "page-3",      title: "Guides",       href: "guides.html", visible: true, locked: false, hideFromNav: false, dynamic: false, body: "" },
            { id: "page-4",      title: "About",        href: "about.html",  visible: true, locked: false, hideFromNav: false, dynamic: false, body: "" }
        ]
    };

    function cloneDefault() {
        return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
    }

    function loadConfig() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return cloneDefault();
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed.pages) || parsed.pages.length < 4) return cloneDefault();
            parsed.pages[0].visible = true;
            parsed.pages[0].locked = true;
            parsed.pages[0].hideFromNav = true;
            return parsed;
        } catch {
            return cloneDefault();
        }
    }

    function saveConfig(cfg) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    }

    function slugify(text) {
        return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "page";
    }

    function currentPageId() {
        const bodyId = document.body.dataset.pageId;
        if (bodyId) return bodyId;
        const params = new URLSearchParams(location.search);
        return params.get("dyn") || "page-1";
    }

    function showNotice(msg) {
        const el = document.getElementById("siteNotice");
        if (!el) return;
        el.textContent = msg;
        el.style.display = "block";
        clearTimeout(showNotice._t);
        showNotice._t = setTimeout(() => { el.style.display = "none"; }, 3500);
    }

    function ensureNavContainer() {
        let navLinks = document.getElementById("navLinks");
        if (navLinks) return navLinks;

        const navEl = document.querySelector("nav");
        if (!navEl) return null;

        navLinks = document.createElement("div");
        navLinks.id = "navLinks";
        navLinks.className = "nav-links";

        const pill = navEl.querySelector(".nav-pill");
        if (pill) navEl.insertBefore(navLinks, pill);
        else navEl.appendChild(navLinks);

        return navLinks;
    }

    function enforceVisibility(cfg) {
        const curId = currentPageId();
        const curPage = cfg.pages.find(p => p.id === curId);
        if (curPage && !curPage.visible) {
            sessionStorage.setItem("storcke64_redirect_msg", `"${curPage.title}" is hidden — redirected to Controller.`);
            location.replace("index.html");
            return false;
        }
        const flash = sessionStorage.getItem("storcke64_redirect_msg");
        if (flash) {
            sessionStorage.removeItem("storcke64_redirect_msg");
            showNotice(flash);
        }
        return true;
    }

    function renderNav(cfg) {
        const navLinks = ensureNavContainer();
        if (!navLinks) return;

        const curId = currentPageId();
        navLinks.innerHTML = "";

        const navPages = cfg.pages.filter(p => p.visible && !p.hideFromNav);

        navPages.forEach(page => {
            const a = document.createElement("a");
            a.href = page.href;
            a.textContent = page.title;
            a.className = "nav-link" + (page.id === curId ? " active" : "");
            navLinks.appendChild(a);
        });
    }

    function renderDynamicView(cfg) {
        const mount = document.getElementById("dynamicPageMount");
        if (!mount) return;
        const params = new URLSearchParams(location.search);
        const dynId = params.get("dyn");
        const page = cfg.pages.find(p => p.id === dynId && p.dynamic);

        if (!page) {
            mount.innerHTML = '<div class="dyn-card"><h2>Dynamic Page Not Found</h2><p>Return to the <a href="index.html">Controller</a> to add or enable this page.</p></div>';
            return;
        }

        document.title = `${page.title} — Storcke64.com`;
        mount.innerHTML = `
        <section class="hero compact">
        <div class="hero-badge">Dynamic Page</div>
        <h1>${page.title}</h1>
        <p>Added from the Controller. Edits save automatically in this browser.</p>
        </section>
        <div class="section">
        <textarea id="dynEditor" class="dyn-textarea" placeholder="Write content for ${page.title}..."></textarea>
        <div id="dynPreview" class="dyn-card"></div>
        </div>
        `;

        const editor = document.getElementById("dynEditor");
        const preview = document.getElementById("dynPreview");
        editor.value = page.body || "";
        preview.textContent = page.body || "(Empty page)";
        editor.addEventListener("input", () => {
            page.body = editor.value;
            preview.textContent = editor.value || "(Empty page)";
            saveConfig(cfg);
        });
    }

    function renderAdminControls(cfg) {
        const grid = document.getElementById("visibilityToggles");
        if (!grid) return;
        grid.innerHTML = "";

        const controllable = cfg.pages.filter(p => !p.hideFromNav);

        controllable.forEach((page, i) => {
            const label = document.createElement("label");
            label.className = "toggle-card";

            const span = document.createElement("span");
            span.textContent = `${i + 1}.${page.title}`;

            const cb = document.createElement("input");
            cb.type = "checkbox";
            cb.checked = !!page.visible;
            cb.disabled = !!page.locked;
            cb.addEventListener("change", () => {
                page.visible = cb.checked;
                saveConfig(cfg);
                renderNav(cfg);
                renderAdminControls(cfg);
            });

            label.appendChild(span);
            label.appendChild(cb);
            grid.appendChild(label);
        });

        const countEl = document.getElementById("visibleCountLabel");
        if (countEl) {
            const n = controllable.filter(p => p.visible).length;
            countEl.textContent = `${n} visible`; } }  function runCommand(cfg, raw) { const cmd = raw.trim(); const status = document.getElementById("commandStatus"); const setStatus = (msg, err = false) => { if (!status) return; status.textContent = msg; status.className = "cmd-status " + (err ? "err" : "ok"); }; if (!cmd) return;  let m = cmd.match(/^add\s+page\s+"([^"]+)"(?:\s+(hidden))?$/i) || cmd.match(/^add\s+page\s+(.+)$/i); if (m) { const title = m[1].trim(); const hidden = Boolean(m[2]); const base = slugify(title); let id = base; let n = 2; while (cfg.pages.some(p => p.id === id)) id = `${base}-${n++}`; cfg.pages.push({ id, title, href: `dynamic.html?dyn=${encodeURIComponent(id)}`,
                                                                                                                                                                                                                                                                visible: !hidden,
                                                                                                                                                                                                                                                                locked: false,
                                                                                                                                                                                                                                                                hideFromNav: false,
                                                                                                                                                                                                                                                                dynamic: true,
                                                                                                                                                                                                                                                                body: ""
            });
            saveConfig(cfg);
            renderNav(cfg);
            renderAdminControls(cfg);
            setStatus(`Added dynamic page "${title}".`); return; }  m = cmd.match(/^(show\vert{}hide)\s+page\s+(.+)$/i); if (m) { const action = m[1].toLowerCase(); const target = m[2].trim().toLowerCase(); const controllable = cfg.pages.filter(p => !p.hideFromNav); const idx = /^\d+$/.test(target) ? parseInt(target, 10) - 1 : controllable.findIndex(p => p.id === target || p.title.toLowerCase() === target); const page = controllable[idx]; if (!page) return setStatus(`Page "${m[2]}" not found.`, true);
            page.visible = action === "show";
            saveConfig(cfg);
            renderNav(cfg);
            renderAdminControls(cfg);
            setStatus(`${action === "show" ? "Shown" : "Hidden"} "${page.title}".`); return; }  m = cmd.match(/^remove\s+page\s+(.+)$/i); if (m) { const target = m[1].trim().toLowerCase(); const controllable = cfg.pages.filter(p => !p.hideFromNav); const idx = /^\d+$/.test(target) ? parseInt(target, 10) - 1 : controllable.findIndex(p => p.id === target || p.title.toLowerCase() === target); const page = controllable[idx]; if (!page) return setStatus(`Page "${m[1]}" not found.`, true);
            if (!page.dynamic) return setStatus("Built-in pages can be hidden, not removed.", true);
            const realIdx = cfg.pages.findIndex(p => p.id === page.id);
                if (realIdx !== -1) cfg.pages.splice(realIdx, 1);
                saveConfig(cfg);
                renderNav(cfg);
                renderAdminControls(cfg);
                setStatus(`Removed "${page.title}".`);
                return;
            }

            setStatus('Unknown command. Try: add page "Notes", hide page 1, show page 2, or remove page 4.', true);
            }

            document.addEventListener("DOMContentLoaded", () => {
                let cfg = loadConfig();
                if (!enforceVisibility(cfg)) return;
                renderNav(cfg);
                renderAdminControls(cfg);
                renderDynamicView(cfg);

                const runBtn = document.getElementById("runCommandBtn");
                const cmdInput = document.getElementById("commandInput");
                if (runBtn && cmdInput) {
                    const exec = () => { runCommand(cfg, cmdInput.value); cmdInput.value = ""; };
                    runBtn.addEventListener("click", exec);
                    cmdInput.addEventListener("keydown", e => { if (e.key === "Enter") exec(); });
                }

                const toggleJson = document.getElementById("toggleJsonBtn");
                const jsonBox = document.getElementById("jsonBox");
                const importBtn = document.getElementById("importJsonBtn");
                if (toggleJson && jsonBox) {
                    toggleJson.addEventListener("click", () => {
                        const show = jsonBox.style.display !== "block";
                        jsonBox.style.display = show ? "block" : "none";
                        if (importBtn) importBtn.style.display = show ? "inline-block" : "none";
                        if (show) jsonBox.value = JSON.stringify(cfg, null, 2);
                    });
                }
                if (importBtn && jsonBox) {
                    importBtn.addEventListener("click", () => {
                        try {
                            const parsed = JSON.parse(jsonBox.value);
                            if (!Array.isArray(parsed.pages) || parsed.pages.length < 4) throw new Error();
                            cfg = parsed;
                            cfg.pages[0].visible = true;
                            cfg.pages[0].locked = true;
                            cfg.pages[0].hideFromNav = true;
                            saveConfig(cfg);
                            renderNav(cfg);
                            renderAdminControls(cfg);
                            showNotice("Imported JSON config.");
                        } catch {
                            showNotice("Invalid JSON config.");
                        }
                    });
                }

                const resetBtn = document.getElementById("resetSiteBtn");
                if (resetBtn) {
                    resetBtn.addEventListener("click", () => {
                        localStorage.removeItem(STORAGE_KEY);
                        cfg = cloneDefault();
                        renderNav(cfg);
                        renderAdminControls(cfg);
                        showNotice("Reset to default config.");
                    });
                }
            });
})();
