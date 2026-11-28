
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabase";

import "../rawago-editorial-theme.css";
const defaultCategories = [
  { number: "01", title: 'Philosophie et religions', description: 'Philosophie, religions, spiritualités et grands courants de pensée.' },
  { number: "02", title: 'Droit et sciences politiques', description: 'Droit, institutions, gouvernance et relations politiques.' },
  { number: "03", title: 'Développement personnel et ressources professionnelles', description: 'Leadership, confiance en soi, compétences et vie professionnelle.' },
  { number: "04", title: 'Éducation et sciences sociales', description: 'Éducation, sciences humaines et compréhension des sociétés.' },
  { number: "05", title: 'Culture générale et savoirs du monde', description: 'Histoire des idées, géopolitique, société et connaissance du monde.' },
  { number: "06", title: 'Romans et littérature', description: 'Romans, récits et littérature francophone et internationale.' },
  { number: "07", title: 'Économie et finances', description: 'Économie, gestion, finances et développement.' },
  { number: "08", title: 'Arts, santé et bien-être', description: 'Arts, santé, équilibre personnel et bien-être.' },
  { number: "09", title: 'Psychologie et développement personnel', description: 'Psychologie, comportement et connaissance de soi.' },
  { number: "10", title: 'Éducation et pédagogie', description: 'Pédagogie, apprentissage et pratiques éducatives.' },
  { number: "11", title: 'Histoire africaine', description: 'Histoire des peuples, royaumes et sociétés africaines.' },
  { number: "12", title: 'Sociologie et anthropologie', description: 'Sociétés, cultures, groupes humains et transformations sociales.' },
  { number: "13", title: 'Philosophie', description: 'Philosophie, éthique et pensée critique.' },
  { number: "14", title: 'Littérature classique', description: 'Œuvres classiques et grands textes littéraires.' },
  { number: "15", title: 'Environnement et développement durable', description: 'Écologie, climat, biodiversité et développement durable.' },
  { number: "16", title: 'Méthodologie et recherche', description: 'Méthodologie universitaire, recherche, mémoire et rédaction.' },
  { number: "17", title: 'Religion, spiritualités et sociétés', description: 'Religions, spiritualités et faits religieux dans les sociétés.' },
  { number: "18", title: 'Littérature contemporaine', description: 'Littérature contemporaine et écritures actuelles.' },
  { number: "19", title: 'Histoire générale', description: 'Histoire mondiale, périodes et événements historiques.' },
  { number: "20", title: 'Biographies et autobiographies', description: 'Parcours de vie, témoignages et mémoires.' },
  { number: "21", title: 'Romans africains et francophones', description: 'Romans africains et littératures francophones.' },
  { number: "22", title: 'Arts, culture et créativité', description: 'Arts visuels, patrimoine, musique et création.' },
  { number: "23", title: 'Sciences et technologie', description: 'Sciences, innovations et technologies.' },
  { number: "24", title: 'Droit et citoyenneté', description: 'Droits, libertés, citoyenneté et vie publique.' },
  { number: "25", title: 'Poésie', description: 'Poésie classique, moderne et contemporaine.' },
  { number: "26", title: 'Théâtre', description: 'Théâtre, dramaturgie et textes de scène.' },
  { number: "27", title: 'Économie et entrepreneuriat', description: 'Entrepreneuriat, économie des organisations et innovation.' },
  { number: "28", title: 'Technologie et ingénierie', description: 'Ingénierie, technologies et applications techniques.' },
  { number: "29", title: 'Histoire et géographie', description: 'Territoires, géographie et histoire des espaces.' }
];

function authorsList(value) {
  if (Array.isArray(value)) return value.filter(Boolean).map(String);
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed.filter(Boolean).map(String);
    } catch {}
    return trimmed.split(/[;,]/).map(item => item.trim()).filter(Boolean);
  }
  return [];
}


function normalizeCoverText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function titleMatchScore(candidate, wanted) {
  const a = new Set(normalizeCoverText(candidate).split(" ").filter(Boolean));
  const b = new Set(normalizeCoverText(wanted).split(" ").filter(Boolean));
  if (!a.size || !b.size) return 0;
  const intersection = [...b].filter(word => a.has(word)).length;
  // Le titre doit être le critère principal, sans exiger une égalité parfaite.
  return intersection / b.size;
}

function editorialEscape(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function makeEditorialCover(book) {
  const title = String(book.title || "Ouvrage");
  const author = authorsList(book.authors).join(", ") || "Auteur non renseigné";
  const text = `${title} ${book.description || ""}`.toLowerCase();
  const seed = [...`${title}|${author}`].reduce((n, c) => (n * 33 + c.charCodeAt(0)) >>> 0, 5381);
  const palettes = [
    ["#C72F36", "#F5E1DE", "#252525"], ["#2357A6", "#E0EAF7", "#222831"],
    ["#D36A28", "#F5E5D8", "#292522"], ["#26765D", "#E0EEE7", "#202B26"],
    ["#704CA3", "#EAE2F2", "#2B2632"], ["#B08A16", "#F3EDCF", "#302B1F"],
    ["#087E88", "#DCEDEF", "#202B2C"], ["#B33B72", "#F3E0E9", "#2A2227"],
    ["#30343B", "#E8E9EA", "#25282D"], ["#A34D2B", "#F2E3DA", "#2D2521"]
  ];
  const [accent, pale, ink] = palettes[seed % palettes.length];
  const words = title.split(/\s+/);
  const titleLines = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length > 24 && line) { titleLines.push(line); line = word; }
    else line = candidate;
  }
  if (line) titleLines.push(line);
  const shownLines = titleLines.slice(0, 4);
  if (titleLines.length > 4) shownLines[3] = `${shownLines[3].slice(0, 20)}…`;
  const titleSvg = shownLines.map((t, i) =>
    `<text x="58" y="${152 + i * 43}" font-family="Georgia,serif" font-size="36" font-weight="700" fill="${accent}">${editorialEscape(t)}</text>`
  ).join("");

  // Le sujet est choisi à partir du titre ET du résumé, jamais uniquement de la catégorie.
  let art = "";
  if (/sisyphe|absurde|montagne|rocher|pierre|mythe/.test(text)) {
    art = `<path d="M85 610 L205 455 L260 510 L355 360 L510 610Z" fill="${pale}" stroke="${accent}" stroke-width="7"/><path d="M120 610 Q210 580 280 610 Q390 575 490 610" fill="none" stroke="${ink}" stroke-width="6"/><circle cx="320" cy="485" r="48" fill="${accent}"/><path d="M320 438 L350 470 L340 520 L300 532 L280 490Z" fill="${pale}" stroke="${ink}" stroke-width="5"/>`;
  } else if (/cerveau|psych|folie|mémoire|conscience|identité|émotion/.test(text)) {
    art = `<path d="M280 345 C205 320 155 390 180 455 C125 505 180 580 245 560 C275 610 350 590 355 545 C430 565 465 490 420 445 C445 375 370 325 330 360Z" fill="${pale}" stroke="${accent}" stroke-width="8"/><path d="M300 365 C270 415 330 430 285 470 C250 500 300 520 270 555 M345 375 C390 410 335 435 390 465 C420 490 370 520 390 540" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/><circle cx="250" cy="430" r="14" fill="${accent}"/><circle cx="370" cy="490" r="12" fill="${accent}"/>`;
  } else if (/justice|droit|loi|citoyen|constitution|politique|pouvoir|état/.test(text)) {
    art = `<path d="M300 335 V585 M160 405 H440 M300 335 L260 380 H340Z" fill="none" stroke="${ink}" stroke-width="9" stroke-linecap="round"/><path d="M205 405 L155 510 H255Z M395 405 L345 510 H445Z" fill="${pale}" stroke="${accent}" stroke-width="7"/><path d="M140 515 Q205 555 270 515 M330 515 Q395 555 460 515" fill="none" stroke="${accent}" stroke-width="7"/><path d="M235 590 H365 M260 565 H340" stroke="${ink}" stroke-width="9" stroke-linecap="round"/>`;
  } else if (/économie|finance|monnaie|capital|marché|entrepreneur|entreprise|travail|société/.test(text)) {
    art = `<path d="M125 590 V455 H190 V590 M235 590 V365 H300 V590 M345 590 V420 H410 V590" fill="${pale}" stroke="${accent}" stroke-width="7"/><path d="M105 595 H440" stroke="${ink}" stroke-width="8"/><path d="M135 410 L245 325 L325 390 L430 285" fill="none" stroke="${ink}" stroke-width="8"/><path d="M395 285 H430 V320" fill="none" stroke="${accent}" stroke-width="8"/>`;
  } else if (/école|éducation|enseignement|pédagog|apprentissage|université|reproduction/.test(text)) {
    art = `<path d="M115 390 Q210 345 300 410 Q390 345 485 390 V575 Q390 530 300 590 Q210 530 115 575Z" fill="${pale}" stroke="${accent}" stroke-width="7"/><path d="M300 410 V590 M150 435 Q220 410 270 450 M330 450 Q390 410 450 435 M150 490 Q220 465 270 505 M330 505 Q390 465 450 490" fill="none" stroke="${ink}" stroke-width="6"/>`;
  } else if (/histoire|afrique|royaume|colonial|guerre|révolution|peuple|civilisation|biographie/.test(text)) {
    art = `<circle cx="310" cy="455" r="155" fill="${pale}"/><path d="M100 590 H500 M140 590 V445 H210 V590 M240 590 V370 H315 V590 M345 590 V430 H415 V590 M440 590 V475 H485 V590" fill="none" stroke="${accent}" stroke-width="9"/><path d="M240 370 L277 315 L315 370 M140 445 L175 400 L210 445" fill="none" stroke="${ink}" stroke-width="7"/><circle cx="420" cy="325" r="38" fill="${accent}"/>`;
  } else if (/roman|littérature|poésie|théâtre|conte|pagnol|enfance|famille|récit/.test(text)) {
    art = `<path d="M125 570 Q205 500 285 555 Q365 500 475 565 L475 600 Q365 540 285 600 Q205 540 125 600Z" fill="${pale}" stroke="${accent}" stroke-width="7"/><path d="M285 555 V600 M160 470 Q220 405 275 455 M325 455 Q390 405 445 470" fill="none" stroke="${ink}" stroke-width="6"/><path d="M330 370 Q400 300 455 350 Q420 410 330 370Z" fill="${accent}"/><path d="M145 390 Q180 330 225 360 Q205 420 145 390Z" fill="${pale}" stroke="${accent}" stroke-width="5"/>`;
  } else if (/peinture|art|artiste|musique|culture|créativ|design|photograph/.test(text)) {
    art = `<path d="M150 535 C95 455 165 345 285 350 C405 355 470 440 420 530 C385 595 300 595 250 555 C220 530 190 575 150 535Z" fill="${pale}" stroke="${accent}" stroke-width="7"/><circle cx="225" cy="430" r="24" fill="${accent}"/><circle cx="305" cy="400" r="20" fill="${ink}"/><circle cx="365" cy="445" r="23" fill="${accent}"/><path d="M350 320 L455 245" stroke="${ink}" stroke-width="13" stroke-linecap="round"/><path d="M440 230 L470 250 L455 270Z" fill="${accent}"/>`;
  } else if (/nature|environnement|écologie|climat|eau|forêt|animal|biodiversité/.test(text)) {
    art = `<path d="M300 600 V385" stroke="${ink}" stroke-width="14" stroke-linecap="round"/><path d="M300 465 C170 455 145 360 175 320 C260 320 300 375 300 465Z M300 430 C310 310 405 280 455 315 C450 405 380 450 300 430Z M300 520 C210 480 175 520 175 560 C235 600 280 570 300 520Z" fill="${pale}" stroke="${accent}" stroke-width="7"/><path d="M300 430 L210 350 M300 430 L405 330 M300 520 L210 545" stroke="${accent}" stroke-width="5"/>`;
  } else if (/science|technologie|robot|informatique|physique|mathématique|numérique/.test(text)) {
    art = `<circle cx="300" cy="455" r="48" fill="${accent}"/><ellipse cx="300" cy="455" rx="175" ry="75" fill="none" stroke="${ink}" stroke-width="7"/><ellipse cx="300" cy="455" rx="175" ry="75" fill="none" stroke="${accent}" stroke-width="7" transform="rotate(60 300 455)"/><ellipse cx="300" cy="455" rx="175" ry="75" fill="none" stroke="${accent}" stroke-width="7" transform="rotate(-60 300 455)"/><circle cx="300" cy="455" r="17" fill="#fff"/>`;
  } else if (/religion|spiritual|upanishad|hindou|bible|islam|christ|foi|dieu/.test(text)) {
    art = `<path d="M150 590 V450 C150 350 220 300 300 300 C380 300 450 350 450 450 V590" fill="${pale}" stroke="${accent}" stroke-width="8"/><circle cx="300" cy="425" r="72" fill="none" stroke="${ink}" stroke-width="7"/><path d="M300 325 V525 M200 425 H400 M230 355 L370 495 M370 355 L230 495" stroke="${accent}" stroke-width="6"/><circle cx="300" cy="425" r="20" fill="${accent}"/>`;
  } else {
    // Illustration abstraite unique par ouvrage, avec motif déterminé par son titre.
    const x = 155 + (seed % 290), y = 365 + ((seed >>> 4) % 150);
    const r = 70 + ((seed >>> 7) % 55);
    art = `<circle cx="${x}" cy="${y}" r="${r}" fill="${pale}" stroke="${accent}" stroke-width="7"/><path d="M115 580 Q210 ${430 + (seed % 70)} 300 520 T485 390" fill="none" stroke="${ink}" stroke-width="9"/><path d="M${x-r/2} ${y} L${x+r/2} ${y} M${x} ${y-r/2} L${x} ${y+r/2}" stroke="${accent}" stroke-width="7"/><circle cx="${x}" cy="${y}" r="17" fill="${accent}"/>`;
  }

  const category = String(book.category || "Bibliothèque RAW-ACADEMY").toUpperCase().slice(0, 42);
  const authorLabel = author.length > 56 ? `${author.slice(0, 53)}…` : author;
  const uniqueDetail = seed % 3 === 0
    ? `<circle cx="${115 + seed % 360}" cy="${365 + seed % 210}" r="12" fill="none" stroke="${accent}" stroke-width="5"/>`
    : seed % 3 === 1
      ? `<path d="M${140 + seed % 300} 345 l35 35 m0 -35 l-35 35" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>`
      : `<rect x="${130 + seed % 340}" y="360" width="22" height="22" fill="${pale}" stroke="${accent}" stroke-width="4" transform="rotate(45 ${141 + seed % 340} 371)"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="870" viewBox="0 0 600 870">
    <rect width="600" height="870" fill="#fff"/>
    <text x="58" y="68" fill="${ink}" font-family="Arial,sans-serif" font-size="17" font-weight="600">${editorialEscape(authorLabel)}</text>
    <circle cx="520" cy="62" r="16" fill="#C72F36"/><circle cx="520" cy="62" r="5" fill="#fff"/>
    ${titleSvg}
    <path d="M58 335 H118" stroke="${accent}" stroke-width="7"/>
    <g>${art}${uniqueDetail}</g>
    <path d="M58 700 H542" stroke="#D9D9D9" stroke-width="2"/>
    <text x="58" y="742" fill="${ink}" font-family="Arial,sans-serif" font-size="13" letter-spacing="1.4">${editorialEscape(category)}</text>
    <text x="58" y="790" fill="#777" font-family="Arial,sans-serif" font-size="12" letter-spacing="2">RAW-ACADEMY · SAVOIR &amp; TRANSMISSION</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function BookCover({ book, onResolved }) {
  const initialCover =
    typeof book.cover_url === "string" &&
    /^https?:\/\//i.test(book.cover_url.trim())
      ? book.cover_url.trim()
      : "";

  const [currentUrl, setCurrentUrl] = useState(initialCover);
  const [imageFailed, setImageFailed] = useState(false);
  const fallbackCover = makeEditorialCover(book);

  function handleImageError() {
    setImageFailed(true);
  }

  function handleImageLoad() {
    if (currentUrl) onResolved?.(book, currentUrl);
  }

  return (
    <div className="library-book-cover">
      {!imageFailed && currentUrl ? (
        <img
          src={currentUrl}
          alt={`Couverture de ${book.title}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={handleImageError}
          onLoad={handleImageLoad}
        />
      ) : (
        <img
          src={fallbackCover}
          alt={`Couverture éditoriale illustrée de ${book.title}`}
          loading="lazy"
          decoding="async"
        />
      )}
    </div>
  );
}

function Library() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState(defaultCategories);
  const [activeCategory, setActiveCategory] = useState(defaultCategories[0]);
  const [search, setSearch] = useState("");
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [resolvedCovers, setResolvedCovers] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const booksPerPage = 24;

  async function rememberResolvedCover(book, coverUrl) {
    setResolvedCovers((current) => ({ ...current, [book.id]: coverUrl }));
    const { error: updateError } = await supabase
      .from("books_catalog")
      .update({ cover_url: coverUrl })
      .eq("id", book.id);
    if (updateError) console.warn("Couverture trouvée mais non enregistrée dans Supabase:", updateError.message);
  }

  // Charge tout le catalogue actif une seule fois.
  // Les catégories sont construites depuis Supabase afin de correspondre
  // exactement aux valeurs réellement enregistrées dans books_catalog.
  useEffect(() => {
    let cancelled = false;

    async function loadBooks() {
      setLoading(true);
      setError("");

      // Supabase limite souvent les réponses à 1 000 lignes : on lit le catalogue par lots.
      const pageSize = 500;
      let loadedBooks = [];
      let offset = 0;
      let fetchError = null;

      while (true) {
        const { data, error: batchError } = await supabase
          .from("books_catalog")
          .select("id, title, authors, description, publisher, published_date, isbn, cover_url, category, reference_price, reference_currency, created_at")
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .range(offset, offset + pageSize - 1);

        if (batchError) { fetchError = batchError; break; }
        const batch = data || [];
        loadedBooks = loadedBooks.concat(batch);
        if (batch.length < pageSize) break;
        offset += pageSize;
      }

      if (cancelled) return;

      if (fetchError) {
        setBooks([]);
        setError(fetchError.message);
        setLoading(false);
        return;
      }
      setBooks(loadedBooks);

      const categoryNames = [...new Set(
        loadedBooks
          .map((book) => (book.category || "").trim())
          .filter(Boolean)
      )].sort((a, b) => a.localeCompare(b, "fr"));

      // Les 29 rubriques restent visibles même lorsqu'une rubrique est momentanément vide.
      const extraCategories = categoryNames
        .filter(title => !defaultCategories.some(category => category.title === title))
        .map((title, index) => ({
          number: String(defaultCategories.length + index + 1).padStart(2, "0"),
          title,
          description: "Découvrez les ouvrages et références de cette thématique."
        }));
      const allCategories = [...defaultCategories, ...extraCategories];
      setCategories(allCategories);
      setActiveCategory(current => allCategories.find(category => category.title === current.title) || allCategories[0]);

      setLoading(false);
    }

    loadBooks();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredBooks = books.filter((book) => {
    if ((book.category || "").trim() !== activeCategory.title) return false;

    const term = search.trim().toLowerCase();

    if (!term) return true;

    const searchableText = [
      book.title,
      ...authorsList(book.authors),
      book.publisher,
      book.description,
      book.isbn
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return searchableText.includes(term);
  });

  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / booksPerPage));
  const visibleBooks = filteredBooks.slice((currentPage - 1) * booksPerPage, currentPage * booksPerPage);

  function requestBook(book) {
    navigate("/commande-livre", {
      state: {
        book: {
          id: book.id,
          title: book.title || "Ouvrage sans titre",
          authors: authorsList(book.authors),
          publisher: book.publisher || "",
          published_date: book.published_date || "",
          isbn: book.isbn || "",
          category: book.category || activeCategory.title,
          description: book.description || "",
          cover_url: resolvedCovers[book.id] || book.cover_url || "",
          reference_price: book.reference_price ?? null,
          reference_currency: book.reference_currency || "XOF"
        }
      }
    });
  }

  return (
    <main className="section library-page">
      <style>{`
        .library-page {
          --library-ink: #172f35;
          --library-muted: #64777b;
          --library-line: #e5ecea;
          --library-accent: #16877f;
          --library-soft: #f3f8f6;
          color: var(--library-ink);
        }
        .library-page .library-hero {
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(280px, .95fr);
          align-items: center;
          gap: clamp(28px, 5vw, 64px);
          max-width: 1180px;
          margin: 0 auto 48px;
        }
        .library-page .section-head {
          max-width: 650px;
          margin: 0;
          text-align: left;
        }
        .library-page .library-hero-visual {
          position: relative;
          min-height: 310px;
          overflow: hidden;
          border-radius: 22px;
          background: #e7eee9;
          box-shadow: 0 18px 45px rgba(23, 59, 61, .13);
        }
        .library-page .library-hero-visual img {
          display: block; width: 100%; height: 100%; min-height: 310px;
          object-fit: cover; object-position: center;
        }
        .library-page .library-hero-visual::after {
          content: ""; position: absolute; inset: 45% 0 0;
          background: linear-gradient(180deg, transparent, rgba(15, 39, 39, .48));
          pointer-events: none;
        }
        .library-page .library-hero-caption {
          position: absolute; z-index: 1; left: 22px; bottom: 20px;
          color: #fff; font-size: 11px; font-weight: 750;
          letter-spacing: .16em; text-transform: uppercase;
        }
        .library-page .section-head .eyebrow,
        .library-page .eyebrow {
          color: var(--library-accent);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: .17em;
        }
        .library-page .section-head h1 {
          display: block;
          width: 100%;
          max-width: 100%;
          min-width: 0;
          box-sizing: border-box;
          margin: 14px 0 12px;
          color: var(--library-ink);
          font-size: clamp(34px, 5vw, 56px);
          line-height: 1.08;
          letter-spacing: -.045em;
          font-weight: 750;
          white-space: normal;
          overflow-wrap: anywhere;
          word-break: normal;
        }
        .library-page .library-pagination {
          position: static !important;
          inset: auto !important;
          float: none !important;
          clear: both !important;
          transform: none !important;
          z-index: auto !important;
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          width: 100%;
          box-sizing: border-box;
          margin: 34px 0 38px !important;
        }
        .library-page .library-pagination button:disabled {
          opacity: .42;
          cursor: not-allowed;
          transform: none;
        }
        .library-page .section-head p {
          max-width: 650px;
          margin: 0 auto;
          color: var(--library-muted);
          font-size: 16px;
          line-height: 1.8;
        }
        .library-page .library-category-section { margin: 24px 0 28px; }
        .library-page .library-category-heading {
          display: flex; align-items: center; justify-content: space-between;
          gap: 12px; margin-bottom: 16px;
        }
        .library-page .library-category-heading h2 {
          margin: 0; color: var(--library-ink); font-size: clamp(20px, 2vw, 25px);
          letter-spacing: -.025em;
        }
        .library-page .library-category-count {
          color: var(--library-muted); font-size: 12px; white-space: nowrap;
          padding: 7px 11px; border: 1px solid var(--library-line); border-radius: 99px;
          background: #fff;
        }
        .library-page .library-category-nav {
          display: flex; gap: 9px; overflow-x: auto; overflow-y: hidden;
          width: 100%; max-width: 100%; box-sizing: border-box;
          padding: 5px 2px 12px; scroll-padding-inline: 12px;
          scrollbar-width: none; -ms-overflow-style: none; -webkit-overflow-scrolling: touch;
          overscroll-behavior-x: contain; scroll-snap-type: x proximity;
        }
        .library-page .library-category-nav::-webkit-scrollbar { display: none; }
        .library-page .library-category-chip {
          flex: 0 0 auto; min-height: 42px; display: inline-flex; align-items: center;
          scroll-snap-align: start; gap: 8px; padding: 10px 13px; border: 1px solid var(--library-line);
          border-radius: 12px; background: #fff; color: #40565a !important;
          font: inherit; font-size: 12px; font-weight: 650; white-space: nowrap;
          cursor: pointer; transition: all .2s ease;
        }
        .library-page .library-category-chip:hover {
          border-color: #a9d2cb; background: #f7fbfa; transform: translateY(-1px);
        }
        .library-page .library-category-nav > button.library-category-chip[aria-pressed="true"] {
          color: #fff !important;
          border: 1px solid #173b3d !important;
          background: linear-gradient(135deg, #173b3d 0%, #205b57 100%) !important;
          box-shadow: 0 8px 20px rgba(23,59,61,.20);
        }
        .library-page .library-category-nav > button.library-category-chip[aria-pressed="true"] span {
          color: #fff !important;
        }
        .library-page .library-category-nav > button.library-category-chip[aria-pressed="true"] .library-category-chip-number {
          color: #a9e0d5 !important;
        }
        .library-page .library-category-nav > button.library-category-chip[aria-pressed="true"]:hover {
          background: linear-gradient(135deg, #1b4a4b 0%, #26736b 100%) !important;
          border-color: #1b4a4b !important;
        }
        .library-page .library-category-chip:focus-visible,
        .library-page .library-search:focus-visible {
          outline: 3px solid rgba(22,135,127,.2); outline-offset: 2px;
        }
        .library-page .library-category-chip-number {
          color: #9aa9a9; font-size: 9px; font-weight: 800; letter-spacing: .08em;
        }
        .library-page .library-category-chip[aria-pressed="true"] .library-category-chip-number { color: #9dd7cd; }
        .library-page .library-catalog-heading { margin-bottom: 22px; }
        .library-page .library-catalog-heading h2 {
          margin: 8px 0 7px; color: var(--library-ink);
          font-size: clamp(24px, 3vw, 32px); letter-spacing: -.035em;
        }
        .library-page .library-catalog-heading p { margin: 0; color: var(--library-muted); line-height: 1.65; }
        .library-page .library-search-wrap {
          position: relative; width: 100%; max-width: 560px; margin: 0 0 28px;
        }
        .library-page .library-search-icon {
          position: absolute; left: 16px; top: 50%; transform: translateY(-50%);
          width: 19px; height: 19px; color: #748787; pointer-events: none;
          display: block; z-index: 1;
        }
        .library-page .library-search {
          display: block; width: 100%; min-width: 0; box-sizing: border-box;
          padding: 15px 16px 15px 48px; border-radius: 13px;
          border: 1px solid #dfe8e5; background: #fff;
          color: var(--library-ink); font: inherit; font-size: 14px;
          margin: 0; appearance: none; -webkit-appearance: none;
          box-shadow: 0 4px 16px rgba(25,55,55,.035);
          transition: border-color .2s ease, box-shadow .2s ease, background-color .2s ease;
        }
        .library-page .library-search::-webkit-search-decoration,
        .library-page .library-search::-webkit-search-cancel-button,
        .library-page .library-search::-webkit-search-results-button,
        .library-page .library-search::-webkit-search-results-decoration { -webkit-appearance: none; }
        .library-page .library-search::placeholder { color: #91a0a0; opacity: 1; }
        .library-page .library-search:focus {
          outline: none; border-color: #16877f;
          box-shadow: 0 0 0 4px rgba(22,135,127,.11), 0 10px 24px rgba(25,55,55,.06);
        }
        .library-page .library-book-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
          gap: 20px; align-items: stretch;
        }
        .library-page .library-book-card {
          display: flex; flex-direction: column; min-width: 0; gap: 0;
          padding: 13px; border: 1px solid #e6eeeb; border-radius: 20px;
          background: linear-gradient(180deg, #fff 0%, #fffefa 100%);
          box-shadow: 0 7px 24px rgba(25,55,55,.045);
          transition: transform .22s ease, box-shadow .22s ease, border-color .22s ease;
        }
        .library-page .library-book-card:hover {
          transform: translateY(-5px); border-color: #c9ded9;
          box-shadow: 0 16px 34px rgba(25,55,55,.10);
        }
        .library-page .library-book-card .library-book-cover {
          height: 205px; margin-bottom: 17px; border-radius: 13px;
          overflow: hidden; background: linear-gradient(145deg,#f5f7f5,#eaf0ed);
          box-shadow: inset 0 0 0 1px rgba(23,59,61,.035);
        }
        .library-page .library-book-card .library-book-cover img {
          width: 100%; height: 100%; object-fit: contain; display: block;
          padding: 10px; box-sizing: border-box;
        }
        .library-page .library-book-title {
          margin: 0 0 8px; color: var(--library-ink);
          font-size: 17px; line-height: 1.32; letter-spacing: -.025em;
          font-weight: 750; display: -webkit-box; -webkit-line-clamp: 2;
          -webkit-box-orient: vertical; overflow: hidden; min-height: 2.64em;
        }
        .library-page .library-book-author {
          margin: 0 0 6px; color: #47666a; font-size: 13px; font-weight: 650;
          line-height: 1.5;
        }
        .library-page .library-book-publisher {
          margin: 0 0 12px; color: #8a9999; font-size: 11px; line-height: 1.45;
        }
        .library-page .library-book-description {
          margin: 0 0 17px; color: #65777a; font-size: 12px; line-height: 1.75;
          display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical;
          overflow: hidden; min-height: 5.25em;
        }
        .library-page .library-book-bottom { margin-top: auto; padding-top: 13px; border-top: 1px solid #edf1ef; }
        .library-page .library-format-label {
          display: inline-flex; align-items: center; gap: 7px; margin-bottom: 11px;
          color: #53696c; font-size: 11px; font-weight: 700;
        }
        .library-page .library-format-label::before {
          content: ""; width: 7px; height: 7px; border-radius: 50%; background: #20a18f;
          box-shadow: 0 0 0 3px #e5f4ef;
        }
        .library-page .library-format-text { margin: 0 0 14px; color: #8a9999; font-size: 11px; }
        .library-page .library-book-card .library-order-button {
          width: 100%; min-height: 44px; display: flex; align-items: center;
          justify-content: center; gap: 8px; padding: 11px 14px;
          border: 1px solid #173b3d; border-radius: 10px; background: #173b3d;
          color: #fff; font: inherit; font-size: 12px; font-weight: 700;
          cursor: pointer; transition: background .2s ease, transform .2s ease, box-shadow .2s ease;
        }
        .library-page .library-book-card .library-order-button:hover {
          background: #1d7770; border-color: #1d7770;
          box-shadow: 0 7px 16px rgba(23,119,112,.18); transform: translateY(-1px);
        }
        .library-page .library-note { color: #879595; font-size: 11px; line-height: 1.6; margin-top: 22px; }
        .library-page .about-copy { color: var(--library-muted); line-height: 1.8; }
        .library-page .about-copy h2 { color: var(--library-ink); letter-spacing: -.03em; }
        .library-page .library-request-panel {
          position: relative; overflow: hidden; margin-top: 48px;
          padding: clamp(28px, 5vw, 54px); border-radius: 22px;
          background: radial-gradient(circle at 88% 12%, rgba(89,180,160,.22), transparent 28%), linear-gradient(125deg,#142f35 0%,#1b4948 100%);
          color: #fff; text-align: left; box-shadow: 0 18px 42px rgba(20,47,53,.16);
        }
        .library-page .library-request-panel .eyebrow { color: #a6ddd0; }
        .library-page .library-request-panel h2 {
          max-width: 620px; margin: 12px 0; color: #fff;
          font-size: clamp(27px, 4vw, 42px); line-height: 1.12; letter-spacing: -.04em;
        }
        .library-page .library-request-panel p {
          max-width: 620px; margin: 0 0 24px; color: rgba(255,255,255,.76);
          font-size: 14px; line-height: 1.8;
        }
        .library-page .library-request-panel .library-contact-button {
          display: inline-flex; align-items: center; justify-content: center;
          min-height: 46px; padding: 12px 19px; border: 0; border-radius: 10px;
          background: #fff; color: #173b3d; font: inherit; font-size: 13px;
          font-weight: 750; cursor: pointer; transition: transform .2s ease, background .2s ease;
        }
        .library-page .library-request-panel .library-contact-button:hover { transform: translateY(-2px); background: #eaf5f1; }
        @media (max-width: 680px) {
          .library-page .library-hero {
            display: grid;
            grid-template-columns: minmax(0, 1fr);
            gap: 20px;
            margin-bottom: 28px;
          }
          .library-page .section-head {
            width: 100%;
            max-width: 100%;
            min-width: 0;
            margin-bottom: 0;
            text-align: left;
          }
          .library-page .section-head h1 {
            font-size: clamp(29px, 8vw, 38px);
            line-height: 1.1;
            letter-spacing: -.04em;
            max-width: 100%;
          }
          .library-page .section-head .eyebrow {
            font-size: 9px;
            letter-spacing: .13em;
            line-height: 1.6;
          }
          .library-page .section-head p { font-size: 14px; line-height: 1.7; }
          .library-page .library-hero-visual,
          .library-page .library-hero-visual img { min-height: 220px; }
          .library-page .library-hero-visual { border-radius: 18px; }
          .library-page .library-category-section { margin: 20px 0 24px; }
          .library-page .library-category-chip { min-height: 39px; padding: 9px 12px; font-size: 11px; }
          .library-page .library-book-grid { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 12px; }
          .library-page .library-search-wrap { max-width: none; margin-bottom: 22px; }
          .library-page .library-category-heading { align-items: flex-start; flex-wrap: wrap; }
          .library-page .library-category-nav { gap: 8px; margin-inline: -2px; }
          .library-page .library-category-chip { max-width: 82vw; overflow: hidden; text-overflow: ellipsis; }
          .library-page .library-book-card { padding: 10px; border-radius: 16px; }
          .library-page .library-book-card .library-book-cover { height: 165px; margin-bottom: 13px; }
          .library-page .library-book-title { font-size: 14px; }
          .library-page .library-book-author { font-size: 11px; }
          .library-page .library-book-description { font-size: 11px; }
          .library-page .library-book-card .library-order-button { min-height: 41px; padding: 9px 7px; font-size: 10px; }
          .library-page .library-pagination {
            position: static !important;
            inset: auto !important;
            transform: none !important;
            z-index: auto !important;
            display: grid;
            grid-template-columns: auto minmax(0, 1fr) auto;
            align-items: center;
            gap: 7px;
            width: 100%;
            margin: 22px 0;
          }
          .library-page .library-pagination .library-category-chip {
            min-height: 38px;
            padding: 8px 9px;
            font-size: 10px;
            gap: 4px;
          }
          .library-page .library-pagination span {
            min-width: 0;
            text-align: center;
            font-size: 10px !important;
            line-height: 1.35;
            white-space: normal;
          }
          .library-page .library-note { margin-top: 16px; }
        }
        @media (max-width: 540px) {
          .library-page { min-width: 0; }
          .library-page .library-book-grid { grid-template-columns: minmax(0,1fr); gap: 14px; }
          .library-page .library-book-card { display: grid; grid-template-columns: minmax(0, 112px) minmax(0,1fr); column-gap: 14px; align-items: start; }
          .library-page .library-book-card .library-book-cover { grid-column: 1; grid-row: 1 / span 5; height: 170px; margin: 0; }
          .library-page .library-book-title, .library-page .library-book-author, .library-page .library-book-publisher, .library-page .library-book-description, .library-page .library-book-bottom { grid-column: 2; min-width: 0; }
          .library-page .library-book-title { min-height: 0; font-size: 15px; }
          .library-page .library-book-description { min-height: 0; -webkit-line-clamp: 3; margin-bottom: 10px; }
          .library-page .library-book-bottom { margin-top: 0; padding-top: 8px; }
          .library-page .library-format-label { margin-bottom: 7px; }
          .library-page .library-format-text { margin-bottom: 9px; }
          .library-page .library-book-card .library-order-button { font-size: 11px; min-height: 42px; }
          .library-page .library-search { font-size: 16px; min-height: 50px; padding-left: 45px; }
          .library-page .library-search-icon { left: 14px; }
          .library-page .library-request-panel { padding: 24px 20px; border-radius: 18px; }
          .library-page .library-pagination { grid-template-columns: minmax(0,1fr) auto minmax(0,1fr); }
          .library-page .library-pagination button:last-child { justify-self: end; }
        }
        @media (max-width: 380px) {
          .library-page .library-book-card { grid-template-columns: minmax(0, 92px) minmax(0,1fr); column-gap: 10px; }
          .library-page .library-book-card .library-book-cover { height: 148px; }
          .library-page .library-book-card .library-order-button { padding-inline: 5px; font-size: 10px; }
        }

        /* Couvertures éditoriales RAWAGO — fond blanc et proportions homogènes */
        .library-page .library-book-grid {
          grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
          align-items: stretch !important;
          grid-auto-rows: 1fr !important;
          gap: 24px 22px !important;
        }
        .library-page .library-book-card {
          display: flex !important;
          flex-direction: column !important;
          height: 100% !important;
          min-width: 0 !important;
          padding: 0 !important;
          border: 0 !important;
          border-radius: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
        }
        .library-page .library-book-card:hover {
          transform: translateY(-3px) !important;
          border: 0 !important;
          box-shadow: none !important;
        }
        .library-page .library-book-card .library-book-cover {
          width: 100% !important;
          height: auto !important;
          aspect-ratio: 600 / 870 !important;
          margin: 0 0 17px !important;
          padding: 12px !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          overflow: hidden !important;
          background: #fff !important;
          border: 1px solid #ededed !important;
          border-radius: 2px !important;
          box-shadow: 0 7px 18px rgba(25,31,35,.10), 0 1px 3px rgba(25,31,35,.05) !important;
          position: relative !important;
        }
        .library-page .library-book-card .library-book-cover img {
          display: block !important;
          width: 100% !important;
          height: 100% !important;
          max-height: 100% !important;
          object-fit: contain !important;
          padding: 0 !important;
          margin: 0 !important;
          background: #fff !important;
        }
        .library-page .library-book-title {
          min-height: 0 !important;
          margin: 0 0 7px !important;
          color: #20272b !important;
          font: 750 15px/1.35 Arial, Helvetica, sans-serif !important;
          letter-spacing: -.018em !important;
          display: -webkit-box !important;
          -webkit-line-clamp: 3 !important;
          -webkit-box-orient: vertical !important;
          overflow: hidden !important;
        }
        .library-page .library-book-author {
          margin: 0 0 5px !important;
          color: #687178 !important;
          font: 500 11px/1.5 Arial, Helvetica, sans-serif !important;
          text-transform: uppercase !important;
          letter-spacing: .045em !important;
        }
        .library-page .library-book-publisher {
          margin: 0 0 9px !important;
          color: #92999d !important;
          font-size: 10px !important;
        }
        .library-page .library-book-description {
          margin: 0 0 12px !important;
          color: #687178 !important;
          font-size: 11px !important;
          line-height: 1.65 !important;
          -webkit-line-clamp: 3 !important;
          min-height: 0 !important;
        }
        .library-page .library-book-bottom {
          margin-top: auto !important;
          padding-top: 11px !important;
          border-top: 1px solid #e8e9ea !important;
        }
        .library-page .library-format-label {
          color: #737c81 !important;
          font-size: 9px !important;
          letter-spacing: .08em !important;
          text-transform: uppercase !important;
        }
        .library-page .library-book-card .library-order-button {
          min-height: 38px !important;
          padding: 9px 10px !important;
          border: 1px solid #20272b !important;
          border-radius: 4px !important;
          background: #20272b !important;
          color: #fff !important;
          font-size: 10px !important;
        }
        .library-page .library-book-card .library-order-button:hover {
          border-color: #ff7514 !important;
          background: #ff7514 !important;
          color: #20272b !important;
        }
        .library-page .library-cover-loading {
          position: absolute !important;
          inset: 12px !important;
          pointer-events: none !important;
          background: linear-gradient(90deg, transparent, rgba(0,0,0,.035), transparent) !important;
          animation: rawagoCoverShimmer 1.5s ease-in-out infinite !important;
        }
        @keyframes rawagoCoverShimmer {
          from { opacity: .2; }
          50% { opacity: .8; }
          to { opacity: .2; }
        }
        @media (max-width: 1180px) {
          .library-page .library-book-grid { grid-template-columns: repeat(4,minmax(0,1fr)) !important; align-items: stretch !important; }
        }
        @media (max-width: 850px) {
          .library-page .library-book-grid { grid-template-columns: repeat(3,minmax(0,1fr)) !important; align-items: stretch !important; gap: 22px 18px !important; }
        }
        @media (max-width: 600px) {
          .library-page .library-book-grid { grid-template-columns: repeat(2,minmax(0,1fr)) !important; align-items: stretch !important; gap: 18px 14px !important; }
          .library-page .library-book-card .library-book-cover { padding: 8px !important; margin-bottom: 12px !important; }
          .library-page .library-book-title { font-size: 13px !important; }
          .library-page .library-book-description { display: none !important; }
        }


        /* RAWAGO — finition éditoriale navy & orange : priorité aux règles locales */
        .library-page {
          --library-ink: #1A1A2E !important;
          --library-muted: #686879 !important;
          --library-line: #E8E8EF !important;
          --library-accent: #F97316 !important;
          --library-soft: #F7F7FA !important;
          color: #25253A !important;
          background: #fff !important;
        }
        .library-page .section-head .eyebrow,
        .library-page .eyebrow,
        .library-page .library-catalog-heading .eyebrow {
          color: #F97316 !important;
          letter-spacing: .16em !important;
          font-weight: 800 !important;
        }
        .library-page .section-head h1,
        .library-page .library-category-heading h2,
        .library-page .library-catalog-heading h2,
        .library-page .about-copy h2 {
          color: #1A1A2E !important;
          font-family: Inter, "DM Sans", Arial, sans-serif !important;
          font-weight: 800 !important;
          letter-spacing: -.045em !important;
        }
        .library-page .section-head p,
        .library-page .library-catalog-heading p,
        .library-page .about-copy,
        .library-page .library-note { color: #686879 !important; }
        .library-page .library-hero-visual {
          border-radius: 18px !important;
          background: #F7F7FA !important;
          box-shadow: 0 18px 44px rgba(26,26,46,.12) !important;
        }
        .library-page .library-hero-visual::after {
          background: linear-gradient(180deg, transparent 38%, rgba(26,26,46,.72)) !important;
        }
        .library-page .library-hero-caption { color: #fff !important; }
        .library-page .library-category-count {
          color: #686879 !important;
          border-color: #E8E8EF !important;
          background: #F7F7FA !important;
        }
        .library-page .library-category-nav > button.library-category-chip {
          color: #343449 !important;
          border: 1px solid #E8E8EF !important;
          border-radius: 7px !important;
          background: #fff !important;
          box-shadow: none !important;
          font-weight: 650 !important;
        }
        .library-page .library-category-nav > button.library-category-chip:hover {
          color: #1A1A2E !important;
          border-color: #F97316 !important;
          background: #FFF7F1 !important;
          transform: translateY(-1px) !important;
        }
        .library-page .library-category-nav > button.library-category-chip[aria-pressed="true"] {
          color: #fff !important;
          border-color: #1A1A2E !important;
          background: #1A1A2E !important;
          box-shadow: inset 0 -3px #F97316 !important;
        }
        .library-page .library-category-nav > button.library-category-chip[aria-pressed="true"] span,
        .library-page .library-category-nav > button.library-category-chip[aria-pressed="true"] .library-category-chip-number {
          color: #fff !important;
        }
        .library-page .library-category-nav > button.library-category-chip[aria-pressed="true"] .library-category-chip-number {
          color: #FF9B5B !important;
        }
        .library-page .library-search {
          border: 1px solid #E8E8EF !important;
          border-radius: 8px !important;
          color: #25253A !important;
          background: #F7F7FA !important;
          box-shadow: none !important;
        }
        .library-page .library-search:focus {
          border-color: #F97316 !important;
          box-shadow: 0 0 0 3px rgba(249,115,22,.13) !important;
        }
        .library-page .library-search-icon { color: #686879 !important; }
        .library-page .library-book-grid {
          grid-template-columns: repeat(5, minmax(0,1fr)) !important;
          grid-auto-rows: auto !important;
          align-items: start !important;
          gap: 28px 22px !important;
        }
        .library-page .library-book-card {
          height: auto !important;
          padding: 0 !important;
          border: 0 !important;
          border-radius: 0 !important;
          background: transparent !important;
          box-shadow: none !important;
        }
        .library-page .library-book-card:hover {
          transform: translateY(-3px) !important;
          border: 0 !important;
          box-shadow: none !important;
        }
        .library-page .library-book-card .library-book-cover {
          aspect-ratio: 600 / 870 !important;
          height: auto !important;
          margin: 0 0 15px !important;
          padding: 10px !important;
          border: 1px solid #E8E8EF !important;
          border-radius: 3px !important;
          background: #F7F7FA !important;
          box-shadow: 0 8px 20px rgba(26,26,46,.09) !important;
        }
        .library-page .library-book-title {
          color: #1A1A2E !important;
          font-family: Georgia, "Times New Roman", serif !important;
          font-size: 16px !important;
          font-weight: 700 !important;
          line-height: 1.35 !important;
        }
        .library-page .library-book-author { color: #F97316 !important; font-weight: 700 !important; }
        .library-page .library-book-publisher,
        .library-page .library-book-description { color: #686879 !important; }
        .library-page .library-book-bottom { border-top: 1px solid #E8E8EF !important; }
        .library-page .library-format-label { color: #686879 !important; }
        .library-page .library-format-label::before {
          background: #F97316 !important;
          box-shadow: 0 0 0 3px #FFF0E5 !important;
        }
        .library-page .library-format-text { color: #888899 !important; }
        .library-page .library-book-card .library-order-button {
          color: #fff !important;
          border: 1px solid #1A1A2E !important;
          border-radius: 7px !important;
          background: #1A1A2E !important;
          font-weight: 750 !important;
        }
        .library-page .library-book-card .library-order-button:hover {
          color: #fff !important;
          border-color: #F97316 !important;
          background: #F97316 !important;
          box-shadow: 0 7px 18px rgba(249,115,22,.2) !important;
        }
        .library-page .library-pagination .library-category-chip {
          color: #1A1A2E !important;
          border-color: #E8E8EF !important;
          background: #fff !important;
        }
        .library-page .library-pagination .library-category-chip:hover:not(:disabled) {
          border-color: #F97316 !important;
          background: #FFF7F1 !important;
        }
        .library-page .library-request-panel {
          border-radius: 16px !important;
          background: #1A1A2E !important;
          box-shadow: 0 18px 42px rgba(26,26,46,.14) !important;
        }
        .library-page .library-request-panel .eyebrow { color: #FF9B5B !important; }
        .library-page .library-request-panel .library-contact-button {
          color: #fff !important;
          border-radius: 7px !important;
          background: #F97316 !important;
        }
        .library-page .library-request-panel .library-contact-button:hover { background: #E9650C !important; }
        @media (max-width: 1180px) {
          .library-page .library-book-grid { grid-template-columns: repeat(4,minmax(0,1fr)) !important; }
        }
        @media (max-width: 850px) {
          .library-page .library-book-grid { grid-template-columns: repeat(3,minmax(0,1fr)) !important; gap: 22px 18px !important; }
        }
        @media (max-width: 600px) {
          .library-page .library-book-grid { grid-template-columns: repeat(2,minmax(0,1fr)) !important; gap: 18px 14px !important; }
          .library-page .library-book-card .library-book-cover { padding: 7px !important; margin-bottom: 11px !important; }
          .library-page .library-book-title { font-size: 13px !important; }
          .library-page .library-book-description { display: none !important; }
        }


        /* Correctifs finaux : couvertures visibles et cartes parfaitement alignees */
        .library-page .library-book-grid {
          align-items: stretch !important;
          grid-auto-rows: 1fr !important;
          row-gap: 30px !important;
        }
        .library-page .library-book-card {
          display: flex !important;
          flex-direction: column !important;
          min-height: 100% !important;
          height: 100% !important;
        }
        .library-page .library-book-card .library-book-cover {
          display: block !important;
          position: relative !important;
          width: 100% !important;
          aspect-ratio: 600 / 870 !important;
          height: auto !important;
          min-height: 0 !important;
          overflow: hidden !important;
          background: #f4f3f1 !important;
        }
        .library-page .library-book-card .library-book-cover img {
          display: block !important;
          width: 100% !important;
          height: 100% !important;
          min-height: 0 !important;
          object-fit: contain !important;
          object-position: center !important;
          background: #fff !important;
        }
        .library-page .library-book-title {
          min-height: 4.05em !important;
          max-height: 4.05em !important;
          overflow: hidden !important;
          display: -webkit-box !important;
          -webkit-box-orient: vertical !important;
          -webkit-line-clamp: 3 !important;
        }
        .library-page .library-book-author,
        .library-page .library-book-publisher {
          min-height: 1.5em !important;
        }
        .library-page .library-book-description {
          display: -webkit-box !important;
          min-height: 4.95em !important;
          max-height: 4.95em !important;
          overflow: hidden !important;
          -webkit-box-orient: vertical !important;
          -webkit-line-clamp: 3 !important;
        }
        .library-page .library-book-bottom {
          display: flex !important;
          flex-direction: column !important;
          margin-top: auto !important;
          min-height: 116px !important;
          padding-top: 13px !important;
        }
        .library-page .library-book-card .library-order-button {
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          width: 100% !important;
          min-height: 44px !important;
          margin-top: auto !important;
          box-sizing: border-box !important;
        }
        @media (max-width: 600px) {
          .library-page .library-book-title { min-height: 3.6em !important; max-height: 3.6em !important; }
          .library-page .library-book-description { display: none !important; min-height: 0 !important; }
          .library-page .library-book-bottom { min-height: 100px !important; }
        }

        /* RAWAGO — hero bibliothèque harmonisé avec les pages Services et About */
        .library-page .library-hero {
          position: relative !important;
          isolation: isolate !important;
          max-width: 100% !important;
          box-sizing: border-box !important;
          padding: clamp(38px, 5.2vw, 76px) clamp(28px, 4vw, 64px) !important;
          margin: 0 auto 48px !important;
          border-radius: 18px !important;
          overflow: hidden !important;
          color: #fff !important;
          background: #1A1A2E !important;
          box-shadow: 0 20px 48px rgba(26,26,46,.13) !important;
        }
        .library-page .library-hero .section-head {
          position: relative !important;
          z-index: 2 !important;
          max-width: 760px !important;
        }
        .library-page .section-head .eyebrow {
          color: #FF9B5B !important;
          font-size: 11px !important;
          font-weight: 800 !important;
          letter-spacing: .17em !important;
        }
        .library-page .section-head h1 {
          max-width: 760px !important;
          margin: 18px 0 24px !important;
          color: #fff !important;
          font-family: Inter, "DM Sans", Arial, sans-serif !important;
          font-size: clamp(48px, 6.1vw, 92px) !important;
          font-weight: 850 !important;
          line-height: .99 !important;
          letter-spacing: -.065em !important;
          text-wrap: balance !important;
          overflow-wrap: normal !important;
        }
        .library-page .section-head h1 .library-title-accent {
          color: #FF9B5B !important;
        }
        .library-page .section-head p {
          max-width: 680px !important;
          margin: 0 !important;
          color: rgba(255,255,255,.78) !important;
          font-size: clamp(15px, 1.25vw, 18px) !important;
          line-height: 1.85 !important;
        }
        .library-page .library-hero-visual {
          z-index: 1 !important;
          min-height: 330px !important;
          border-radius: 22px !important;
          background: #25253A !important;
          box-shadow: 0 18px 42px rgba(0,0,0,.22) !important;
        }
        .library-page .library-hero-visual img {
          min-height: 330px !important;
        }
        .library-page .library-hero-visual::after {
          background: linear-gradient(180deg, transparent 35%, rgba(15,15,28,.72)) !important;
        }
        .library-page .library-hero-caption {
          color: #fff !important;
          font-size: 11px !important;
          letter-spacing: .16em !important;
        }
        @media (max-width: 680px) {
          .library-page .library-hero {
            padding: 34px 22px 24px !important;
            gap: 24px !important;
            margin-bottom: 32px !important;
            border-radius: 14px !important;
          }
          .library-page .section-head h1 {
            font-size: clamp(42px, 10.5vw, 62px) !important;
            line-height: 1.01 !important;
            letter-spacing: -.06em !important;
            margin: 15px 0 18px !important;
          }
          .library-page .section-head p {
            font-size: 14px !important;
            line-height: 1.75 !important;
          }
          .library-page .library-hero-visual,
          .library-page .library-hero-visual img {
            min-height: 220px !important;
          }
        }

      `}</style>

      <section className="library-hero" aria-label="Présentation de la bibliothèque">
        <div className="section-head">
          <div className="eyebrow">
            SAVOIR · DOCUMENTATION · TRANSMISSION
          </div>

          <h1>
              Bibliothèque et{" "}
              <span className="library-title-accent">ressources.</span>
            </h1>

          <p>
            Découvrez une sélection d'ouvrages et de références
            pour approfondir vos connaissances, nourrir votre curiosité
            et enrichir votre parcours.
          </p>
        </div>

        <div className="library-hero-visual">
          <img
            src="https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1400&q=85"
            alt="Grande bibliothèque avec des rayonnages de livres"
            loading="eager"
          />
          <span className="library-hero-caption">Un espace dédié au savoir</span>
        </div>
      </section>

      <section className="library-category-section" aria-label="Domaines de la bibliothèque">
        <div className="library-category-heading">
          <h2>Explorer les domaines</h2>
          <span className="library-category-count">{categories.length} thématiques</span>
        </div>

        <div className="library-category-nav">
          {categories.map((category) => (
            <button
              key={category.number}
              type="button"
              className="library-category-chip"
              onClick={(event) => {
                setActiveCategory(category);
                setCurrentPage(1);
                setSearch("");
                event.currentTarget.scrollIntoView({
                  behavior: "smooth",
                  block: "nearest",
                  inline: "center"
                });
              }}
              aria-pressed={activeCategory.number === category.number}
            >
              <span className="library-category-chip-number">{category.number}</span>
              <span>{category.title}</span>
            </button>
          ))}
        </div>
      </section>

      <section style={{ marginTop: "8px" }}>
        <div className="library-catalog-heading">
          <div className="eyebrow">CATALOGUE DOCUMENTAIRE</div>
          <h2>{activeCategory.title}</h2>
          <p>{activeCategory.description}</p>
        </div>

        <div className="library-search-wrap">
          <svg className="library-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input
          type="search"
          value={search}
          onChange={(event) => { setSearch(event.target.value); setCurrentPage(1); }}
          placeholder="Rechercher un titre ou un auteur..."
          aria-label="Rechercher un ouvrage"
          className="library-search"
          />
        </div>


        {loading && <p>Chargement des ouvrages...</p>}

        {error && (
          <p role="alert" style={{ color: "#b42318" }}>
            Erreur Supabase : {error}
          </p>
        )}

        {!loading && !error && filteredBooks.length === 0 && (
          <p>
            {search.trim()
              ? "Aucun ouvrage ne correspond à votre recherche."
              : "Aucun ouvrage n'est disponible dans cette rubrique pour le moment."}
          </p>
        )}

        {!loading && !error && filteredBooks.length > 0 && (
          <div className="library-book-grid">
            {visibleBooks.map((book) => {
              const authors =
                authorsList(book.authors).join(", ") || "Auteur non renseigné";

              return (
                <article
                  key={book.id}
                  className="library-book-card"
                >
                  <BookCover book={book} onResolved={rememberResolvedCover} />

                  <h3 className="library-book-title">{book.title}</h3>

                  <p className="library-book-author">{authors}</p>

                  <p className="library-book-publisher">
                    {book.publisher || "Éditeur non renseigné"}
                  </p>

                  {book.description && (
                    <p className="library-book-description">
                      {book.description}
                    </p>
                  )}

                  <div className="library-book-bottom">
                    <div className="library-format-label">Documents numériques</div>
                    <p className="library-format-text">Disponibles en PDF et EPUB.</p>
                    <button
                      className="library-order-button"
                      type="button"
                      onClick={() => requestBook(book)}
                    >
                      Obtenir ce livre <span aria-hidden="true">↗</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading && !error && filteredBooks.length > booksPerPage && (
          <nav className="library-pagination" aria-label="Pagination du catalogue">
            <button
              type="button"
              className="library-category-chip"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
            >
              <span aria-hidden="true">←</span> Précédent
            </button>
            <span style={{ color: "#52686a", fontSize: "13px" }}>
              Page {currentPage} sur {totalPages} · {filteredBooks.length} ouvrages
            </span>
            <button
              type="button"
              className="library-category-chip"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
            >
              Suivant <span aria-hidden="true">→</span>
            </button>
          </nav>
        )}

        <p className="library-note">
          Les références présentées sont soumises à vérification de disponibilité et des droits applicables.
        </p>
      </section>

      <section className="about-copy" style={{ marginTop: "55px" }}>
        <h2>Une bibliothèque tournée vers le partage</h2>

        <p>
          RAW-ACADEMY souhaite mettre à votre disposition une sélection
          de références documentaires dans différents domaines
          du savoir, de la littérature et de la culture.
        </p>

        <p>
          Les documents numériques sont proposés en PDF et EPUB, sous réserve
          de disponibilité et des droits applicables.
        </p>
      </section>

      <section
        className="library-request-panel"
        aria-labelledby="library-request-title"
      >
        <div className="eyebrow">RECHERCHE PERSONNALISÉE</div>
        <h2 id="library-request-title" style={{ marginTop: "10px" }}>
          Vous ne trouvez pas votre livre ?
        </h2>
        <p style={{ maxWidth: "650px", margin: "12px auto 22px" }}>
          Vous recherchez un ouvrage absent du catalogue ? Je peux le chercher
          pour vous. Contactez-moi en précisant le titre et, si possible,
          le nom de l’auteur : je vous accompagnerai dans votre recherche.
        </p>
        <button
          className="library-contact-button"
          type="button"
          onClick={() => navigate("/contact")}
        >
          Me contacter <span aria-hidden="true">↗</span>
        </button>
      </section>
    </main>
  );
}

export default Library;
