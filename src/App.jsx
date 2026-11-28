import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, NavLink, Link, useLocation } from "react-router-dom";

import Home from "./pages/Home";
import Services from "./pages/Services";
import About from "./pages/About";
import Library from "./pages/Library";
import BookCheckout from "./pages/BookCheckout";
import Knowledge from "./pages/Knowledge";
import Community from "./pages/Community";
import Events from "./pages/Events";
import Contact from "./pages/Contact";
import ClientArea from "./pages/ClientArea";
import Admin from "./pages/Admin";
import BookOrdersAdmin from "./pages/BookOrdersAdmin";
import Cockpit from "./pages/Cockpit";

function SiteShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [toolsOpen, setToolsOpen] = useState(false);
  const [recentPages, setRecentPages] = useState([]);
  const [readingScale, setReadingScale] = useState(() => {
    const saved = Number(localStorage.getItem("rawago-reading-scale"));
    return saved >= 0.9 && saved <= 1.2 ? saved : 1;
  });
  const location = useLocation();
  const toolsWrapRef = useRef(null);
  const headerRef = useRef(null);

  // Close the mobile navigation when the user clicks/taps anywhere outside the header.
  useEffect(() => {
    if (!menuOpen) return;

    const handleOutsidePointer = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    document.addEventListener("pointerdown", handleOutsidePointer, true);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer, true);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  // Close the tools popover when the user clicks/taps outside it or presses Escape.
  useEffect(() => {
    if (!toolsOpen) return;

    const handleOutsidePointer = (event) => {
      if (toolsWrapRef.current && !toolsWrapRef.current.contains(event.target)) {
        setToolsOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") setToolsOpen(false);
    };

    document.addEventListener("pointerdown", handleOutsidePointer, true);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer, true);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [toolsOpen]);

  // Also close the panel after navigating to another page.
  useEffect(() => {
    setToolsOpen(false);
  }, [location.pathname]);

  // Premium personal tools: recent pages and adjustable reading comfort.
  useEffect(() => {
    try { setRecentPages(JSON.parse(localStorage.getItem("rawago-recent-pages") || "[]")); } catch { setRecentPages([]); }
  }, []);
  useEffect(() => {
    const path = location.pathname;
    const labelMap = { "/": "Accueil", "/services": "Nos services", "/a-propos": "À propos", "/bibliotheque": "Bibliothèque", "/commande-livre": "Commander un livre", "/savoirs": "Savoirs", "/communaute": "Communauté", "/agenda": "Agenda", "/contact": "Contact", "/espace-client": "Espace client" };
    if (path.startsWith("/administration")) return;
    const item = { path, label: labelMap[path] || "Page RAW-ACADEMY", visitedAt: Date.now() };
    setRecentPages(prev => {
      const next = [item, ...prev.filter(p => p.path !== path)].slice(0, 6);
      try { localStorage.setItem("rawago-recent-pages", JSON.stringify(next)); } catch {}
      return next;
    });
  }, [location.pathname]);
  useEffect(() => {
    document.documentElement.style.setProperty("--rawago-reading-scale", String(readingScale));
    try { localStorage.setItem("rawago-reading-scale", String(readingScale)); } catch {}
  }, [readingScale]);

  // Raccourci clavier pour ouvrir la recherche rapide.
  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setSearchOpen(true); setSearchQuery(""); }
      if (event.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // RAWAGO motion system: scroll progress + gentle reveal on sections/cards.
  useEffect(() => {
    const updateProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? (window.scrollY / max) * 100 : 0;
      document.documentElement.style.setProperty("--rawago-scroll-progress", `${progress}%`);
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const targets = document.querySelectorAll(
      ".page-transition main > section, .page-transition main .card, .page-transition main article, .page-transition main .home-service-card, .page-transition main .dashboard-panel"
    );
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    targets.forEach((el) => el.classList.add("rawago-reveal"));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [location.pathname]);


  const navigation = [
    { label: "Accueil", path: "/" },
    { label: "Nos services", path: "/services" },
    { label: "À propos", path: "/a-propos" },
    { label: "Bibliothèque", path: "/bibliotheque" },
    { label: "Savoirs", path: "/savoirs" },
    { label: "Communauté", path: "/communaute" },
    { label: "Agenda", path: "/agenda" },
    { label: "Contact", path: "/contact" },
  ];
  const navIcons = { "Accueil": "⌂", "Nos services": "▦", "À propos": "♙", "Bibliothèque": "▤", "Savoirs": "◇", "Communauté": "♧", "Agenda": "▣", "Contact": "✉" };
  const searchablePages = [...navigation, { label: "Espace client", path: "/espace-client" }, { label: "Commander un livre", path: "/commande-livre" }, { label: "Mon cockpit RAW-ACADEMY", path: "/cockpit" }];
  const filteredPages = searchablePages.filter((item) => item.label.toLowerCase().includes(searchQuery.trim().toLowerCase()));

  return (
    <>
      <div className="rawago-scroll-progress" aria-hidden="true" />
      <header className="site-header" ref={headerRef}>
        <div className="header-top-row">
          <Link className="brand" to="/" onClick={() => setMenuOpen(false)} aria-label="RAW-ACADEMY, accueil">
            <img
              className="brand-logo-image"
              src="/raw-academy-logo-header.png"
              alt="RAW-ACADEMY — Apprendre. Comprendre. Progresser."
            />
          </Link>
          <div className="header-tagline">La plateforme de savoirs<br />pour apprendre, progresser et réussir.</div>
          <div className="header-actions">
            <NavLink className="nav-cockpit-link" to="/cockpit" onClick={() => setMenuOpen(false)}>Mon cockpit <span>✦</span></NavLink>
            <Link className="nav-client-link" to="/espace-client" onClick={() => setMenuOpen(false)}>Espace client <span>↗</span></Link>
          </div>
          <button className="mobile-menu-toggle" type="button" aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}>
            <span></span><span></span>
          </button>
        </div>
        <nav className={menuOpen ? "site-nav show" : "site-nav"} aria-label="Navigation principale">
          {navigation.map((item) => (
            <NavLink key={item.path} to={item.path} end={item.path === "/"} onClick={() => setMenuOpen(false)}><span className="nav-icon" aria-hidden="true">{navIcons[item.label]}</span>{item.label}{(item.label === "Nos services" || item.label === "Savoirs") && <span className="nav-chevron">⌄</span>}</NavLink>
          ))}
          <NavLink className="mobile-utility-link nav-cockpit-link" to="/cockpit" onClick={() => setMenuOpen(false)}>Mon cockpit ✦</NavLink>
          <Link className="mobile-utility-link nav-client-link" to="/espace-client" onClick={() => setMenuOpen(false)}>Espace client ↗</Link>
        </nav>
      </header>

      <div key={location.pathname} className="page-transition">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/a-propos" element={<About />} />
          <Route path="/bibliotheque" element={<Library />} />
          <Route path="/commande-livre" element={<BookCheckout />} />
          <Route path="/administration-commandes-livres" element={<BookOrdersAdmin />} />
          <Route path="/savoirs" element={<Knowledge />} />
          <Route path="/communaute" element={<Community />} />
          <Route path="/agenda" element={<Events />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/espace-client" element={<ClientArea />} />
          <Route path="/cockpit" element={<Cockpit />} />
          <Route path="/administration" element={<Admin />} />
          <Route path="*" element={<main className="section"><div className="eyebrow">ERREUR 404</div><h1>Cette page semble introuvable.</h1><p>Revenez à l'accueil pour poursuivre votre exploration.</p><Link className="btn primary" to="/">Retour à l'accueil ↗</Link></main>} />
        </Routes>
      </div>

      {searchOpen && (
        <div className="rawago-search-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
          <section className="rawago-search-panel" role="dialog" aria-modal="true" aria-label="Recherche rapide RAW-ACADEMY">
            <div className="rawago-search-head"><span>RECHERCHE RAPIDE</span><button type="button" onClick={() => setSearchOpen(false)} aria-label="Fermer">×</button></div>
            <input autoFocus type="search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Que recherchez-vous sur RAW-ACADEMY ?" />
            <div className="rawago-search-results">
              {filteredPages.map((item) => <Link key={item.path} to={item.path} onClick={() => setSearchOpen(false)}>{item.label}<span>↗</span></Link>)}
              {filteredPages.length === 0 && <p>Aucun résultat. Essayez un autre mot.</p>}
            </div>
            <small>Astuce : Ctrl / ⌘ + K pour ouvrir la recherche</small>
          </section>
        </div>
      )}
      <div className="rawago-tools-wrap" ref={toolsWrapRef}>
        {toolsOpen && <aside className="rawago-tools-panel" aria-label="Outils de confort RAW-ACADEMY">
          <div className="rawago-tools-title"><span>VOTRE CONFORT</span><button type="button" aria-label="Fermer les outils" onClick={() => setToolsOpen(false)}>×</button></div>
          <div className="rawago-reading-tools"><span>Confort de lecture</span><div><button type="button" aria-label="Réduire la taille du texte" disabled={readingScale <= .9} onClick={() => setReadingScale(v => Math.max(.9, Math.round((v - .05) * 100) / 100))}>A−</button><strong>{Math.round(readingScale * 100)}%</strong><button type="button" aria-label="Augmenter la taille du texte" disabled={readingScale >= 1.2} onClick={() => setReadingScale(v => Math.min(1.2, Math.round((v + .05) * 100) / 100))}>A+</button><button type="button" onClick={() => setReadingScale(1)}>Réinitialiser</button></div></div>
          <div className="rawago-recent"><div className="rawago-recent-head"><span>Pages récemment consultées</span>{recentPages.length > 0 && <button type="button" onClick={() => {setRecentPages([]); try { localStorage.removeItem("rawago-recent-pages"); } catch {} }}>Effacer</button>}</div>{recentPages.length ? recentPages.map(item => <Link key={item.path} to={item.path} onClick={() => setToolsOpen(false)}>{item.label}<b>↗</b></Link>) : <p>Vos pages visitées apparaîtront ici.</p>}</div>
          <div className="rawago-tools-links"><Link to="/bibliotheque" onClick={() => setToolsOpen(false)}>Bibliothèque</Link><Link to="/espace-client" onClick={() => setToolsOpen(false)}>Espace client</Link><Link to="/cockpit" onClick={() => setToolsOpen(false)}>Mon cockpit RAW-ACADEMY</Link><button type="button" onClick={() => {setToolsOpen(false);setSearchOpen(true);setSearchQuery("");}}>Recherche rapide</button></div>
        </aside>}
        <button className="rawago-tools-toggle" type="button" aria-expanded={toolsOpen} onClick={() => setToolsOpen(v => !v)} aria-label={toolsOpen ? "Fermer les outils RAW-ACADEMY" : "Ouvrir les outils RAW-ACADEMY"}><span>Aa</span><small>Outils</small></button>
      </div>
      <footer className="site-footer">
        <div className="footer-main">
          <Link className="brand light" to="/">
            <img
              className="brand-logo-image footer-logo-image"
              src="/raw-academy-logo-header.png"
              alt="RAW-ACADEMY — Apprendre. Comprendre. Progresser."
            />
          </Link>
          <div className="footer-message"><strong>La plateforme de savoirs</strong><p>Apprendre, progresser et réussir.</p></div>
          <Link className="footer-contact" to="/contact">Entrer en contact <span>↗</span></Link>
        </div>
        <div className="footer-socials" aria-label="Retrouvez RAW-ACADEMY sur les réseaux et par e-mail">
          <p className="footer-socials-title">RESTONS EN CONTACT</p>
          <div className="footer-socials-list">
            <a className="footer-social-link" href="https://www.facebook.com/share/1Dpes4dGcQ/?mibextid=wwXIfr" target="_blank" rel="noopener noreferrer" aria-label="RAWAGO sur Facebook" title="Facebook">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.7V3.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.2v2.2H7.7V13h2.7v8h3.1Z" fill="currentColor"/></svg>
            </a>
            <a className="footer-social-link" href="https://www.linkedin.com/in/berger-le-bonheur-rawago?utm_source=share_via&amp;utm_content=profile&amp;utm_medium=member_ios" target="_blank" rel="noopener noreferrer" aria-label="RAWAGO sur LinkedIn" title="LinkedIn">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 8.4a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6ZM5 10h3v9H5v-9Zm5 0h2.9v1.2h.1a3.2 3.2 0 0 1 2.9-1.5c3.1 0 3.7 2 3.7 4.5V19h-3v-4.3c0-1 0-2.4-1.5-2.4s-1.8 1.1-1.8 2.3V19h-3v-9Z" fill="currentColor"/></svg>
            </a>
            <a className="footer-social-link" href="https://wa.me/message/PEENXOZYA5MZN1" target="_blank" rel="noopener noreferrer" aria-label="Contacter RAWAGO sur WhatsApp" title="WhatsApp">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a8.7 8.7 0 0 0-7.5 13.1L3.4 21l5-1.1A8.8 8.8 0 1 0 12 3Zm0 15.8a7 7 0 0 1-3.5-.9l-.3-.2-2.9.7.8-2.8-.2-.3A7 7 0 1 1 12 18.8Zm3.8-5.2c-.2-.1-1.3-.7-1.5-.8-.2-.1-.4-.1-.5.1-.2.2-.6.8-.8.9-.1.2-.3.2-.5.1-.2-.1-.9-.3-1.7-1.1-.6-.5-1-1.2-1.1-1.4-.1-.2 0-.3.1-.5l.4-.4c.1-.1.2-.3.2-.4.1-.2 0-.3 0-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 1.9s.8 2.2.9 2.4c.1.2 1.6 2.5 3.8 3.4.5.2.9.4 1.2.4.5.2 1 .1 1.3.1.4-.1 1.3-.5 1.5-1 .2-.5.2-.9.1-1-.1-.1-.2-.2-.4-.3Z" fill="currentColor"/></svg>
            </a>
            <a className="footer-social-link" href="mailto:rawagobergerlebonheur@outlook.com" aria-label="Envoyer un e-mail à RAWAGO" title="E-mail">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6.5A2.5 2.5 0 0 1 6 4h12a2.5 2.5 0 0 1 2.5 2.5v11A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-11Zm2 .1v.2l6.5 5 6.5-5v-.2a.5.5 0 0 0-.5-.5H6a.5.5 0 0 0-.5.5Zm13 2.7-5.9 4.5a1 1 0 0 1-1.2 0L5.5 9.3v8.2a.5.5 0 0 0 .5.5h12a.5.5 0 0 0 .5-.5V9.3Z" fill="currentColor"/></svg>
            </a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} RAW-ACADEMY · Berger-Le-Bonheur</span>
          <span>Connaissance · Méthode · Accompagnement</span>
        </div>
      </footer>
    </>
  );
}

function App() {
  return <BrowserRouter><SiteShell /></BrowserRouter>;
}

export default App;
