"use strict";
const DATA_URL = "data/portfolio.json"; // relative path: works on GitHub Pages subpaths

const $ = (sel, root = document) => root.querySelector(sel);

/* Helper for building elements safely (no innerHTML with data). */
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else node.setAttribute(key, value);
  }
  children.flat().forEach(child => node.append(child));
  return node;
}

/* ---------- Load ---------- */
async function loadPortfolio() {
  $("#loading").hidden = false;
  $("#error").hidden = true;
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`The server answered ${response.status} ${response.statusText}.`);
    const data = await response.json();
    renderPortfolio(data);
    $("#loading").hidden = true;
    $("#main").hidden = false;
    initFeatures();
  } catch (err) {
    console.error("Portfolio load failed:", err);
    $("#loading").hidden = true;
    showError(err);
  }
}

function showError(err) {
  const box = $("#error");
  box.replaceChildren(
    el("h2", { text: "Could not load the portfolio" }),
    el("p", { text: `${err.message} Check that data/portfolio.json exists and contains valid JSON, then try again.` }),
    el("button", { class: "btn", type: "button", text: "Try again" })
  );
  $("button", box).addEventListener("click", loadPortfolio);
  box.hidden = false;
}

/* ---------- Render ---------- */
function renderPortfolio(data) {
  const { personalInfo: p, socialLinks, skills, education, projects } = data;

  document.title = `${p.fullName} | Portfolio`;
  $('meta[name="description"]').setAttribute("content", `${p.fullName}, ${p.title}. ${p.tagline}`);
  $("#brand").replaceChildren(
    el("button", {
      class: "brand-avatar-button",
      type: "button",
      "aria-label": "View profile picture"
    }, el("img", { class: "brand-avatar", src: p.profileImage, alt: "", width: "38", height: "38" })),
    el("a", { class: "brand-name", href: "#home", text: p.fullName })
  );

  $("#home").replaceChildren(
    el("div", {},
      el("h1", { id: "heroName", text: p.fullName }),
      el("p", { class: "role", text: p.title }),
      el("p", { class: "tagline", text: p.tagline }),
      el("a", { class: "btn", href: p.ctaLink, text: p.ctaText })
    ),
    el("figure", {}, el("button", {
      class: "profile-image-button",
      type: "button",
      "aria-label": "View profile picture"
    }, el("img", { src: p.profileImage, alt: p.profileAlt, width: "380", height: "380" })))
  );

  const a = p.about;
  $("#aboutContent").className = "content about";
  $("#aboutContent").replaceChildren(
    el("p", { text: a.intro }),
    el("p", { text: a.background }),
    el("h3", { text: "Interests" }),
    el("ul", { class: "chips" }, a.interests.map(i => el("li", { text: i }))),
    el("h3", { text: "Goals" }),
    el("p", { text: a.goals })
  );

  $("#skillsContent").replaceChildren(...skills.map(group =>
    el("article", { class: "card" },
      el("h3", { text: group.category }),
      el("ul", {}, group.items.map(item => el("li", { text: item })))
    )
  ));

  $("#projectsContent").replaceChildren(...projects.map(pr =>
    el("article", { class: "card project", "data-tech": pr.technologies.join("|") },
      el("img", { src: pr.image, alt: pr.imageAlt || pr.title, loading: "lazy", width: "640", height: "400" }),
      el("div", { class: "body" },
        el("h3", { text: pr.title }),
        el("p", { text: pr.description }),
        el("ul", { class: "tags" }, pr.technologies.map(t => el("li", { text: t }))),
        el("a", { href: pr.link, target: "_blank", rel: "noopener noreferrer", text: `View ${pr.title}`, "aria-label": `View ${pr.title} (opens in a new tab)` })
      )
    )
  ));
  const techs = ["All", ...new Set(projects.flatMap(pr => pr.technologies))];
  $("#filters").replaceChildren(...techs.map(t =>
    el("button", { type: "button", "data-filter": t, "aria-pressed": String(t === "All"), text: t })
  ));
  $("#projectCount").textContent = `Showing ${projects.length} of ${projects.length} projects`;

  $("#educationContent").className = "content edu";
  $("#educationContent").replaceChildren(...education.map(ed =>
    el("article", { class: "card edu-card" },
      ed.logo ? el("img", { class: "edu-logo", src: ed.logo, alt: ed.logoAlt || `${ed.institution} logo`, loading: "lazy", width: "180", height: "180" }) : null,
      el("div", { class: "edu-details" },
        el("h3", { text: ed.institution }),
        el("p", { class: "years", text: `${ed.program} (${ed.years})` }),
        el("p", { text: ed.description })
      )
    )
  ));

  $("#contactContent").replaceChildren(
    el("p", { text: "I am open to questions, feedback, and collaboration. Email is the quickest way to reach me." }),
    el("ul", { class: "contact-list" },
      el("li", {},
        el("a", { class: "contact-link", href: `mailto:${p.email}`, "aria-label": `Email ${p.fullName}` },
          p.emailLogo ? el("img", { class: "contact-logo", src: p.emailLogo, alt: "Email", width: "22", height: "22" }) : null,
          el("span", { text: p.email })
        )
      ),
      socialLinks.map(s => el("li", {},
        el("a", { class: "contact-link", href: s.url, target: "_blank", rel: "noopener noreferrer", "aria-label": `${s.name} (opens in a new tab)` },
          s.logo ? el("img", { class: "contact-logo", src: s.logo, alt: `${s.name} logo`, width: "22", height: "22" }) : null,
          el("span", { text: s.name })
        )
      ))
    )
  );

  $("#footer").textContent = `© ${new Date().getFullYear()} ${p.fullName}. All rights reserved.`;
}

/* ---------- Interactions (run once after render) ---------- */
function initFeatures() {
  if (initFeatures.done) return;
  initFeatures.done = true;

  // 1. Mobile menu
  const menuBtn = $("#menuBtn"), nav = $("#nav");
  const setMenu = open => {
    nav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.textContent = open ? "Close" : "Menu";
  };
  menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  nav.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

  // 2. Project filter
  const filters = $("#filters"), cards = [...document.querySelectorAll(".project")];
  filters.addEventListener("click", e => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const tech = btn.dataset.filter;
    filters.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
    let shown = 0;
    cards.forEach(c => {
      const match = tech === "All" || c.dataset.tech.split("|").includes(tech);
      c.hidden = !match;
      if (match) shown++;
    });
    $("#projectCount").textContent = `Showing ${shown} of ${cards.length} projects`;
  });

  // 3. Back-to-top button
  const toTop = $("#toTop");
  window.addEventListener("scroll", () => { toTop.hidden = window.scrollY < 500; }, { passive: true });
  toTop.addEventListener("click", () => window.scrollTo({ top: 0 }));

  // 4. Active navigation link
  const links = [...nav.querySelectorAll("a")];
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      links.forEach(l => l.classList.toggle("active", l.getAttribute("href") === `#${entry.target.id}`));
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  document.querySelectorAll("main section").forEach(s => observer.observe(s));

  // 5. Profile picture preview
  const profileDialog = $("#profileDialog");
  const profileDialogImage = $("#profileDialogImage");
  document.querySelectorAll(".profile-image-button, .brand-avatar-button").forEach(button => {
    button.addEventListener("click", () => {
      const image = $("img", button);
      profileDialogImage.src = image.src;
      profileDialogImage.alt = image.alt || "Profile picture";
      profileDialog.showModal();
    });
  });
  profileDialog.addEventListener("click", e => {
    if (e.target === profileDialog) profileDialog.close();
  });

  // 6. Dark / light theme (remembered when storage is available)
  const themeBtn = $("#themeBtn"), root = document.documentElement;
  const applyTheme = theme => {
    root.dataset.theme = theme;
    themeBtn.setAttribute("aria-pressed", String(theme === "dark"));
    themeBtn.textContent = theme === "dark" ? "Light mode" : "Dark mode";
  };
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (_) {}
  applyTheme(saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  themeBtn.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem("theme", next); } catch (_) {}
  });
}

loadPortfolio();
