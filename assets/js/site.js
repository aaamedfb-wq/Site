/* =========================================================
   Sanguinária · AAAMEDFB — Conteúdo editável da página inicial
   Lê assets/js/content.js (versão publicada) ou o rascunho local
   salvo pelo Painel do moderador neste navegador.
   ========================================================= */
(() => {
  "use strict";

  const DRAFT_KEY = "aaamedfb-conteudo";
  const BASE = window.AAAMEDFB_CONTENT || {};
  const AUTH = window.AAAMEDFB_AUTH || null;

  const DEFAULT_SETTINGS = {
    email: "contato@aaamedfb.com.br",
    instagram: "aaamedfb",
    shopNote: "Pedidos on-line · Retirada na faculdade",
    membersCount: 0,
    memberPrice: "R$ 110,00",
    memberPixPrice: "R$ 110,00",
    memberLinkPrice: "R$ 130,00",
    memberRenewalPixPrice: "R$ 100,00",
    memberRenewalLinkPrice: "R$ 115,00",
    memberPriceNote: "por semestre",
    memberPixKey: "",
    memberPixName: "",
    memberPaymentLink: "https://link.infinitepay.io/vinibaggio/VC1DLUMtSQ-nJjKjQaRES-130,00",
    memberRenewalPaymentLink: "",
    tickerPhrases: ["SEJA MEMBRO DO LOBÃO", "MedCof", "MEDICINA UNIOESTE - FRANCISCO BELTRÃO"],
    memberFormUrl: "",
    memberEntryName: "",
    memberEntryCpf: "",
    memberEntryRa: "",
    memberEntryPayment: "",
    memberReceiptUploadUrl: "",
  };

  const MONTHS_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const MONTHS_LONG = [
    "janeiro",
    "fevereiro",
    "março",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro",
  ];
  const WEEK_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const WEEK_KICKER = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

  const ICONS = {
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="4" y="10.5" width="16" height="10.5" rx="1.5"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/><path d="M12 14.5v3"/></svg>',
    1: '<svg class="product-icon" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><path d="M44 20 22 30 9 51l14 11 10-11v51h54V51l10 11 14-11-13-21-22-10c-5 12-27 12-32 0Z"/><text x="60" y="68" text-anchor="middle" fill="currentColor" stroke="none">AAAMEDFB</text><path d="M47 76h26"/></svg>',
    2: '<svg class="product-icon" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><path d="M44 28c0-11 6-17 16-17s16 6 16 17l19 8 15 28-14 8-9-14v46H33V58l-9 14-14-8 15-28 19-8Z"/><path d="M44 28c4 14 28 14 32 0"/><path d="M54 37v18M66 37v18"/><circle cx="54" cy="57" r="1.6" fill="currentColor" stroke="none"/><circle cx="66" cy="57" r="1.6" fill="currentColor" stroke="none"/><path d="M40 84h40l-7 17H47l-7-17Z"/><text x="60" y="69" text-anchor="middle" fill="currentColor" stroke="none">SANGUINÁRIA</text></svg>',
    3: '<svg class="product-icon" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><path d="M44 16h32l24 8 6 38-14 4-6-18v60H34V48l-6 18-14-4 6-38 24-8Z"/><path d="M44 16l10 10-4 14 10 6 10-6-4-14 10-10"/><path d="M60 46v62"/><path d="M38 86h14v9H38zM68 86h14v9H68zM68 52h11v10H68z"/><circle cx="60" cy="60" r="1.8" fill="currentColor" stroke="none"/><circle cx="60" cy="74" r="1.8" fill="currentColor" stroke="none"/><circle cx="60" cy="88" r="1.8" fill="currentColor" stroke="none"/></svg>',
    4: '<svg class="product-icon" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><path d="M22 42h60v44c0 12-9 19-20 19H42c-11 0-20-7-20-19V42Z"/><path d="M82 52h8c11 0 16 7 16 15 0 11-7 19-24 18"/><path d="M22 74h60M22 82h60"/><path d="M42 30c-5-7 5-12 0-20M62 30c-5-7 5-12 0-20"/></svg>',
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  };

  const iconNode = (key) => {
    const template = document.createElement("template");
    template.innerHTML = ICONS[key].trim();
    return template.content.firstElementChild;
  };

  const setDelay = (node, index) => {
    if (index > 0) node.style.setProperty("--d", `${Math.min(index, 6) * 0.06}s`);
  };

  /* ---------- Conta de membro: utilidades ---------- */
  const authUser = () => (AUTH ? AUTH.current() : null);

  const accountHref = (next, mode) => {
    const query = [];
    if (mode === "criar") query.push("modo=criar");
    if (next) query.push(`next=${encodeURIComponent(next)}`);
    return `conta.html${query.length ? `?${query.join("&")}` : ""}`;
  };

  const lockedCta = ({ next, ariaLabel, className }) => {
    const cta = make("a", `${className} cta-locked`);
    cta.href = accountHref(next);
    cta.setAttribute("aria-label", ariaLabel);
    cta.dataset.requiresAccount = "true";
    cta.append(iconNode("lock"), make("span", "cta-locked-text", "Entrar para comprar"));
    return cta;
  };

  const refreshAccountLinks = () => {
    const user = authUser();
    $$("[data-account-link]").forEach((link) => {
      link.href = user ? "membro.html" : "conta.html";
    });
    $$("[data-account-label]").forEach((label) => {
      label.textContent = user ? "Minha conta" : "Entrar";
    });
  };

  const pad2 = (number) => String(number).padStart(2, "0");

  const parseDate = (iso) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!match) return null;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const httpUrl = (value) => {
    const url = String(value || "").trim();
    if (!url) return "";
    if (/^https?:\/\//i.test(url)) return url;
    if (/^\/\//.test(url)) return `https:${url}`;
    return "";
  };

  const normalizeTags = (tags) => {
    if (!Array.isArray(tags)) return [];
    return tags
      .map((tag) => {
        if (typeof tag === "string") {
          const hot = tag.trim().startsWith("*");
          const text = tag.trim().replace(/^\*+/, "").trim();
          return { text, hot };
        }
        if (tag && typeof tag === "object") {
          return { text: String(tag.text || "").trim(), hot: Boolean(tag.hot) };
        }
        return null;
      })
      .filter((tag) => tag && tag.text);
  };

  /* ---------- Conteúdo: publicado + rascunho local (formato v2) ---------- */
  const pickContent = (raw) => {
    const src = raw && typeof raw === "object" ? raw : {};
    const baseSettings = BASE.settings || {};
    const settings = Object.assign({}, DEFAULT_SETTINGS, baseSettings, src.settings || {});
    /* Rascunhos antigos não podem apagar a integração publicada (Forms/Drive). */
    ["memberFormUrl", "memberEntryName", "memberEntryCpf", "memberEntryRa", "memberEntryPayment", "memberReceiptUploadUrl"].forEach(
      (key) => {
        if (!String(settings[key] || "").trim() && baseSettings[key]) settings[key] = baseSettings[key];
      }
    );
    return {
      events: Array.isArray(src.events) ? src.events : Array.isArray(BASE.events) ? BASE.events : [],
      products: Array.isArray(src.products) ? src.products : Array.isArray(BASE.products) ? BASE.products : [],
      notices: Array.isArray(src.notices) ? src.notices : Array.isArray(BASE.notices) ? BASE.notices : [],
      games: Array.isArray(src.games) ? src.games : Array.isArray(BASE.games) ? BASE.games : [],
      settings,
    };
  };

  const readDraft = () => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        typeof parsed === "object" &&
        parsed.version === 2 &&
        Array.isArray(parsed.events) &&
        Array.isArray(parsed.products)
      ) {
        return parsed;
      }
    } catch (_) {
      /* sem rascunho local */
    }
    return null;
  };

  const content = pickContent(readDraft() || BASE);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const validEvents = content.events
    .map((event) => ({ event, date: parseDate(event.date) }))
    .filter((entry) => entry.date);

  /* ---------- Contatos e textos gerais ---------- */
  const instagramUser = String(content.settings.instagram || "").replace(/^@+/, "").trim();

  const applySettings = () => {
    const s = content.settings;
    document.querySelectorAll("[data-instagram]").forEach((link) => {
      link.href = `https://www.instagram.com/${instagramUser}`;
    });
    document.querySelectorAll("[data-email]").forEach((link) => {
      link.href = `mailto:${s.email}`;
    });
    document.querySelectorAll("[data-email-text]").forEach((el) => {
      el.textContent = s.email;
    });
    document.querySelectorAll("[data-instagram-text]").forEach((el) => {
      el.textContent = `@${instagramUser}`;
    });
    document.querySelectorAll("[data-shop-note]").forEach((el) => {
      if (s.shopNote) el.textContent = s.shopNote;
      else el.hidden = true;
    });
  };

  /* ---------- Cartaz do hero (primeiro evento da lista) ---------- */
  const renderPoster = () => {
    const wrap = $(".hero-poster-wrap");
    const grid = $(".hero-grid");
    if (!wrap) return;

    const first = validEvents[0];
    if (!first) {
      wrap.hidden = true;
      if (grid) grid.classList.add("hero-grid--single");
      return;
    }

    const { event, date } = first;
    const titleText = String(event.title || "").trim() || "Próximo evento";
    const words = titleText.split(/\s+/);

    const figure = make("figure", "hero-poster");

    const top = make("div", "poster-top");
    top.append(make("span", "", "Próximo evento"), make("span", "", "Cartaz 01"));

    const art = make("div", "poster-art");
    const mascot = document.createElement("img");
    mascot.src = "assets/img/mascote.webp";
    mascot.width = 760;
    mascot.height = 667;
    mascot.alt = "Mascote oficial da Sanguinária: lobo com o letreiro AAAMEDFB e Medicina Unioeste";
    mascot.setAttribute("fetchpriority", "high");
    art.append(mascot);

    const headline = make("div", "poster-headline");
    const kicker = `${WEEK_KICKER[date.getDay()]} · ${date.getDate()} de ${MONTHS_LONG[date.getMonth()]}`;
    headline.append(make("p", "poster-kicker", kicker));

    const title = make("h2", "poster-title");
    if (words.length > 1) {
      title.append(document.createTextNode(`${words.slice(0, -1).join(" ")} `));
      title.append(make("em", "", words[words.length - 1]));
    } else {
      title.textContent = titleText;
    }
    headline.append(title);

    const stub = make("figcaption", "poster-stub");
    const info = make("div", "poster-info");
    info.append(make("span", "poster-venue", `${event.venue || "Local a confirmar"} · ${event.time || "horário a confirmar"}`));
    const price = make("span", "poster-price");
    if (event.lot) price.append(make("small", "", event.lot));
    price.append(document.createTextNode(String(event.price || "Em breve")));
    info.append(price);

    const cta = make("a", "btn btn-small btn-primary");
    cta.href = "#eventos";
    cta.append(document.createTextNode("Garantir "));
    const arrow = make("span", "", "↓");
    arrow.setAttribute("aria-hidden", "true");
    cta.append(arrow);

    stub.append(info, cta);
    figure.append(top, art, headline, stub);
    wrap.replaceChildren(figure);
  };

  /* ---------- Faixa rolante ---------- */
  const renderTicker = () => {
    const track = $(".ticker-track");
    if (!track) return;

    const configured = Array.isArray(content.settings.tickerPhrases)
      ? content.settings.tickerPhrases.map((item) => String(item || "").trim()).filter(Boolean)
      : [];
    const items = configured.length ? configured : DEFAULT_SETTINGS.tickerPhrases;
    if (!items.length) return;

    const buildGroup = (repeat) => {
      const group = make("div", "ticker-group");
      for (let round = 0; round < repeat; round++) {
        items.forEach((item) => {
          group.append(make("span", "", item));
          group.append(document.createElement("i"));
        });
      }
      return group;
    };

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.style.animation = "none";
    track.replaceChildren();

    if (reduceMotion) {
      track.append(buildGroup(1));
      return;
    }

    /* Mede uma repetição e repete o conjunto até cada metade cobrir a tela.
       Duas metades idênticas garantem o laço contínuo (translateX(-50%)). */
    const probe = buildGroup(1);
    track.append(probe);
    const baseWidth = Math.max(1, probe.getBoundingClientRect().width);
    const viewport = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0, 320);
    const repeats = Math.max(1, Math.ceil((viewport + 120) / baseWidth));

    const group = buildGroup(repeats);
    track.replaceChildren(group, group.cloneNode(true));
    const groupWidth = Math.max(1, group.getBoundingClientRect().width);
    const duration = Math.max(30, Math.min(110, groupWidth / 60));

    void track.offsetWidth;
    track.style.animation = "";
    track.style.animationDuration = `${duration.toFixed(1)}s`;
  };

  let tickerResizeTimer = 0;
  window.addEventListener(
    "resize",
    () => {
      window.clearTimeout(tickerResizeTimer);
      tickerResizeTimer = window.setTimeout(renderTicker, 180);
    },
    { passive: true }
  );

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => renderTicker()).catch(() => {});
  }

  /* ---------- Eventos ---------- */
  const renderEvents = () => {
    const grid = $(".event-grid");
    if (!grid) return;
    grid.replaceChildren();

    if (!validEvents.length) {
      grid.append(make("p", "empty-state", "Nenhum evento por enquanto. Acompanhe o Instagram para novidades."));
      return;
    }

    validEvents.forEach(({ event, date }, index) => {
      const card = make("article", "event-card reveal");
      setDelay(card, index);

      const dateBox = make("div", "event-date");
      dateBox.append(
        make("span", "", MONTHS_SHORT[date.getMonth()].charAt(0).toUpperCase() + MONTHS_SHORT[date.getMonth()].slice(1)),
        make("strong", "", pad2(date.getDate())),
        make("span", "", WEEK_SHORT[date.getDay()])
      );

      const body = make("div", "event-body");

      const tags = normalizeTags(event.tags);
      if (tags.length) {
        const tagsBox = make("div", "tags");
        tags.forEach((tag) => tagsBox.append(make("span", tag.hot ? "tag tag-hot" : "tag", tag.text)));
        body.append(tagsBox);
      }

      body.append(make("h3", "", event.title || "Evento"));

      const meta = make("p", "event-meta");
      meta.append(iconNode("pin"));
      meta.append(make("span", "", event.venue || "Local a confirmar"));
      const dot = make("span", "", "·");
      dot.setAttribute("aria-hidden", "true");
      meta.append(dot, make("span", "", event.time || "Horário a confirmar"));
      body.append(meta);

      const foot = make("div", "event-foot");
      const price = make("span", "price", String(event.price || ""));
      if (event.lot) price.append(make("small", "", event.lot));
      foot.append(price);

      const link = httpUrl(event.link);
      if (link) {
        if (authUser()) {
          const cta = make("a", "btn btn-small btn-primary");
          cta.href = link;
          cta.target = "_blank";
          cta.rel = "noopener";
          cta.setAttribute("aria-label", `Comprar ingresso para ${event.title || "o evento"}`);
          cta.append(document.createTextNode("Ingresso "));
          const arrow = make("span", "", "↗");
          arrow.setAttribute("aria-hidden", "true");
          cta.append(arrow);
          foot.append(cta);
        } else {
          foot.append(
            lockedCta({
              next: "index.html#eventos",
              ariaLabel: `Entrar para comprar ingresso para ${event.title || "o evento"}`,
              className: "btn btn-small btn-primary",
            })
          );
        }
      }
      body.append(foot);

      card.append(dateBox, body);
      grid.append(card);
    });
  };

  /* ---------- Loja ---------- */
  const productCta = (product) => {
    if (!authUser()) return { type: "locked" };
    const custom = httpUrl(product.link);
    if (custom) return { type: "link", href: custom };
    const email = String(content.settings.email || "").trim();
    if (!email) return { type: "disabled" };
    const subject = `Pedido: ${product.name} (AAAMEDFB)`;
    const body = `Oi! Quero comprar: ${product.name}${product.price ? ` (${product.price})` : ""}.\n\nMeu nome: \nRetirada: na faculdade\n`;
    return {
      type: "mail",
      href: `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
      email,
    };
  };

  const renderProducts = () => {
    const grid = $(".shop-grid");
    if (!grid) return;
    grid.replaceChildren();

    const products = content.products.filter((product) => product && String(product.name || "").trim());
    if (!products.length) {
      grid.append(make("p", "empty-state empty-state-dark", "Nenhum produto cadastrado no momento."));
      return;
    }

    products.forEach((product, index) => {
      const art = Math.min(4, Math.max(1, parseInt(product.art, 10) || 1));
      const name = String(product.name).trim();

      const card = make("article", "product reveal");
      setDelay(card, index);

      const artBox = make("div", `product-art product-art-${art}`);
      const num = make("span", "product-num", pad2(index + 1));
      num.setAttribute("aria-hidden", "true");
      artBox.append(num);
      if (product.badge) artBox.append(make("span", "badge", String(product.badge)));
      artBox.append(iconNode(String(art)));

      const info = make("div", "product-info");
      info.append(make("h3", "", name));
      info.append(make("p", "product-desc", String(product.desc || "")));

      const foot = make("div", "product-foot");
      foot.append(make("span", "price", String(product.price || "")));

      const ctaInfo = productCta(product);
      let cta;
      if (ctaInfo.type === "locked") {
        cta = lockedCta({
          next: "index.html#loja",
          ariaLabel: `Entrar para comprar ${name}`,
          className: "btn btn-small btn-light",
        });
      } else if (ctaInfo.type === "disabled") {
        cta = make("span", "btn btn-small btn-light cta-disabled", "Indisponível");
        cta.setAttribute("aria-disabled", "true");
      } else {
        cta = make("a", "btn btn-small btn-light");
        cta.href = ctaInfo.href;
        if (ctaInfo.type === "link") {
          cta.target = "_blank";
          cta.rel = "noopener";
        }
        cta.setAttribute(
          "aria-label",
          ctaInfo.type === "mail" ? `Pedir ${name} por e-mail para ${ctaInfo.email}` : `Comprar ${name}`
        );
        cta.append(document.createTextNode(ctaInfo.type === "mail" ? "Pedir por e-mail " : "Comprar "));
        const arrow = make("span", "", "↗");
        arrow.setAttribute("aria-hidden", "true");
        cta.append(arrow);
      }
      foot.append(cta);

      info.append(foot);
      card.append(artBox, info);
      grid.append(card);
    });
  };

  /* ---------- Avisos ---------- */
  const renderNotices = () => {
    const list = $(".notice-list");
    if (!list) return;
    list.replaceChildren();

    const notices = content.notices
      .map((notice) => ({ notice, date: parseDate(notice.date) }))
      .filter((entry) => entry.date && String(entry.notice.title || "").trim());

    if (!notices.length) {
      list.append(make("p", "empty-state", "Nenhum aviso publicado por enquanto."));
      return;
    }

    notices.forEach(({ notice, date }, index) => {
      const article = make("article", "notice reveal");
      setDelay(article, index);

      const time = make("time");
      time.dateTime = notice.date;
      time.append(make("strong", "", pad2(date.getDate())));
      time.append(make("span", "", `${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`));

      const body = make("div", "notice-body");
      body.append(make("h3", "", String(notice.title).trim()));
      body.append(make("p", "", String(notice.text || "")));

      article.append(time, body);
      list.append(article);
    });
  };

  /* ---------- Próximos jogos ---------- */
  const renderGames = () => {
    const list = $(".games-list");
    if (!list) return;
    list.replaceChildren();

    const games = content.games.filter((game) => game && (String(game.sport || "").trim() || String(game.match || "").trim()));
    if (!games.length) {
      list.append(make("li", "games-empty", "Nenhum jogo agendado no momento."));
      return;
    }

    games.forEach((game) => {
      const item = document.createElement("li");

      const dateBox = make("span", "game-date");
      dateBox.append(make("strong", "", String(game.date || "—")));
      dateBox.append(make("small", "", String(game.time || "")));

      const info = document.createElement("div");
      info.append(make("strong", "", String(game.sport || "Jogo")));
      info.append(make("span", "", String(game.match || "")));

      item.append(dateBox, info);
      list.append(item);
    });
  };

  /* ---------- Números da home (contabilizados a partir dos registros) ---------- */
  const normalizeModality = (value) =>
    String(value || "")
      .trim()
      .toLocaleLowerCase("pt-BR")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ");

  const renderStats = () => {
    const modalities = new Set();
    content.games.forEach((game) => {
      const key = normalizeModality(game && game.sport);
      if (key) modalities.add(key);
    });
    const members = Math.max(0, parseInt(content.settings.membersCount, 10) || 0);
    const stats = {
      events: validEvents.length,
      members,
      modalities: modalities.size,
    };
    $$("[data-stat]").forEach((el) => {
      const key = el.dataset.stat;
      if (Object.prototype.hasOwnProperty.call(stats, key)) el.textContent = String(stats[key]);
    });
  };

/* ---------- Assinatura de membro (conta + ficha + Google Forms) ---------- */
  const googleFormViewUrl = (value) => {
    const raw = String(value || "").trim();
    if (!raw) return "";
    try {
      const url = new URL(raw);
      if (url.protocol !== "https:" || url.hostname !== "docs.google.com") return "";
      const match = /^\/forms\/(d\/e\/[A-Za-z0-9_-]+|d\/[A-Za-z0-9_-]+)(?:\/(?:viewform|formResponse))?\/?$/.exec(
        url.pathname
      );
      if (!match) return "";
      return `https://docs.google.com/forms/${match[1]}/viewform`;
    } catch (_) {
      return "";
    }
  };

  const entryId = (value) => {
    const raw = String(value || "").trim();
    if (/^entry\.\d{3,20}$/.test(raw)) return raw;
    if (/^\d{3,20}$/.test(raw)) return `entry.${raw}`;
    return "";
  };

  const formResponseUrl = (value) => {
    const view = googleFormViewUrl(value);
    return view ? view.replace(/\/viewform$/, "/formResponse") : "";
  };

  const formEntryIds = (s) => ({
    name: entryId(s.memberEntryName),
    cpf: entryId(s.memberEntryCpf),
    ra: entryId(s.memberEntryRa),
    payment: entryId(s.memberEntryPayment),
  });

  const autoFormReady = (s) => {
    if (!formResponseUrl(s.memberFormUrl)) return false;
    const ids = formEntryIds(s);
    return Boolean(ids.name && ids.cpf && ids.ra && ids.payment);
  };

  const paymentMethodLabel = (method, kind) => {
    const base = method === "pix" ? "Pix" : method === "link" ? "Link digital" : "";
    return kind === "renewal" && base ? `Reassociação · ${base}` : base;
  };

  const planLabelFor = (plan, method) => {
    const p = plan || {};
    const price = method === "link" ? p.linkPrice : method === "pix" ? p.pixPrice : p.price;
    return [price, p.note].filter(Boolean).join(" · ") || "Assinatura Sanguinária";
  };

  /* Dispara as respostas para o Google Forms sem sair da página (form oculto + iframe). */
  const sendToGoogleForm = (s, user, method) => {
    const action = formResponseUrl(s.memberFormUrl);
    const ids = formEntryIds(s);
    if (!action || !ids.name || !ids.cpf || !ids.ra || !ids.payment) return false;
    const profile = (user && user.profile) || { nome: "", cpf: "", ra: "" };

    const frameName = `aaamedfb-forms-${Date.now()}`;
    const frame = document.createElement("iframe");
    frame.name = frameName;
    frame.hidden = true;
    frame.tabIndex = -1;
    frame.setAttribute("aria-hidden", "true");
    frame.title = "Envio ao Google Forms";
    frame.style.display = "none";

    const form = document.createElement("form");
    form.method = "POST";
    form.action = action;
    form.target = frameName;
    form.acceptCharset = "UTF-8";
    form.hidden = true;
    form.style.display = "none";

    const fields = [
      [ids.name, profile.nome],
      [ids.cpf, AUTH.formatCpf(profile.cpf)],
      [ids.ra, profile.ra],
      [ids.payment, method === "link" ? "Link digital" : "Pix"],
    ];
    fields.forEach(([name, value]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = String(value || "");
      form.append(input);
    });

    document.body.append(frame, form);
    try {
      form.submit();
    } catch (_) {
      /* o envio é silencioso: a diretoria confere na planilha */
    }
    window.setTimeout(() => {
      form.remove();
      frame.remove();
    }, 20000);
    return true;
  };

  const formatFileSize = (bytes) => {
    const size = Number(bytes) || 0;
    if (size >= 1024 * 1024) {
      return `${(size / (1024 * 1024)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
    }
    if (size >= 1024) return `${Math.round(size / 1024)} KB`;
    return `${size} B`;
  };

  const renderMembers = () => {
    const section = document.getElementById("membros");
    if (!section) return;

    const s = content.settings;
    const card = $(".member-card", section);
    const off = $("[data-member-off]", section);
    const onboarding = $("[data-member-onboarding]", section);
    const done = $("[data-member-done]", section);
    if (!off || !onboarding || !done) return;

    const pixPrice = String(s.memberPixPrice || s.memberPrice || "").trim();
    const linkPrice = String(s.memberLinkPrice || pixPrice || "").trim();
    const priceNote = String(s.memberPriceNote || "").trim();
    $$("[data-member-price]", section).forEach((el) => {
      el.textContent = pixPrice || "Consulte";
    });
    $$("[data-member-price-note]", section).forEach((el) => {
      const note = ["no Pix", priceNote].filter(Boolean).join(" · ");
      el.textContent = note;
      el.hidden = !note;
    });
    $$("[data-member-link-price]", section).forEach((el) => {
      el.textContent = linkPrice || "Consulte";
    });

    const loginLink = $("[data-member-login-link]", section);
    const signupLink = $("[data-member-signup-link]", section);
    if (loginLink) loginLink.href = accountHref("index.html#membros");
    if (signupLink) signupLink.href = accountHref("index.html#membros", "criar");

    /* Sem o script de contas, explica o problema no lugar do formulário. */
    if (!AUTH) {
      off.hidden = false;
      onboarding.hidden = true;
      done.hidden = true;
      const offTitle = $(".member-off-title", off);
      const offText = $(".member-off-text", off);
      const offActions = $(".member-off-actions", off);
      const offNote = $(".member-off-note", off);
      if (offTitle) offTitle.textContent = "Contas indisponíveis";
      if (offText) offText.textContent = "Não foi possível carregar o sistema de contas neste navegador. Recarregue a página para continuar.";
      if (offActions) offActions.hidden = true;
      if (offNote) offNote.hidden = true;
      return;
    }

    /* Etapas, ficha e pagamento */
    const stepFicha = $('[data-member-step="ficha"]', onboarding);
    const stepForm = $('[data-member-step="form"]', onboarding);
    const form = $("[data-member-form]", section);
    const nomeInput = $("#m-nome", section);
    const cpfInput = $("#m-cpf", section);
    const raInput = $("#m-ra", section);
    const formError = $("#m-form-err", section);
    const paymentInputs = $$("[data-member-payment]", section);
    const paymentError = $("#m-payment-err", section);
    const submitBtn = $("[data-member-submit]", section);
    const submitLabel = $("[data-member-submit-label]", section);
    const submitIdleLabel = submitLabel ? submitLabel.textContent : "Enviar ficha e abrir pagamento";
    const photoInput = $("[data-member-photo-input]", section);
    const photoTrigger = $("[data-member-photo-trigger]", section);
    const photoFile = $("[data-member-photo-file]", section);
    const photoImg = $("[data-member-photo-img]", section);
    const photoPlaceholder = $("[data-member-photo-placeholder]", section);
    const accountEmail = $("[data-member-account-email]", onboarding);
    const summaryBox = $("[data-member-summary]", section);
    const pendingTitle = $("[data-member-pending-title]", section);
    const pendingText = $("[data-member-pending-text]", section);
    const pendingLink = $("[data-member-pending-link]", section);
    const popupNote = $("[data-member-popup-note]", section);
    const payboxDone = $("[data-member-paybox-done]", section);
    const mini = $("[data-member-mini]", section);
    const doneTitle = $("[data-member-done-title]", section);
    const doneText = $("[data-member-done-text]", section);
    const editStepBtn = $("[data-member-edit-step]", stepForm);
    const fichaTitle = stepFicha ? $(".member-step-title", stepFicha) : null;
    const formStepTitle = stepForm ? $(".member-step-title", stepForm) : null;

    if (!stepFicha || !stepForm || !form || !nomeInput || !cpfInput || !raInput) return;

    const errorEls = {
      nome: $("#m-nome-err", section),
      cpf: $("#m-cpf-err", section),
      ra: $("#m-ra-err", section),
      foto: $("#m-foto-err", section),
    };
    const fieldInputs = { nome: nomeInput, cpf: cpfInput, ra: raInput, foto: photoInput };

    let loadedEmail = null;
    let currentStep = "ficha";
    let pendingPhoto = null;
    let photoBusy = false;
    let saving = false;
    let popupBlocked = false;

    const focusKeepingScroll = (el) => {
      if (!el || typeof el.focus !== "function") return;
      if (!el.hasAttribute("tabindex") && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
        el.setAttribute("tabindex", "-1");
      }
      try {
        el.focus({ preventScroll: true });
      } catch (_) {
        el.focus();
      }
    };

    const scrollToCard = () => {
      if (!card) return;
      try {
        card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      } catch (_) {
        card.scrollIntoView();
      }
    };

    const setFieldError = (field, message) => {
      const errorEl = errorEls[field];
      if (errorEl) {
        errorEl.textContent = message || "";
        errorEl.hidden = !message;
      }
      const input = fieldInputs[field];
      if (input) {
        if (message) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
      }
    };

    const setBoxError = (el, message) => {
      if (!el) return;
      el.textContent = message || "";
      el.hidden = !message;
    };

    const clearFichaErrors = () => {
      ["nome", "cpf", "ra", "foto"].forEach((field) => setFieldError(field, ""));
      setBoxError(formError, "");
      setBoxError(paymentError, "");
    };

    const selectedPayment = () => {
      const checked = paymentInputs.find((input) => input.checked);
      return checked ? checked.value : "";
    };

    const setSelectedPayment = (method) => {
      paymentInputs.forEach((input) => {
        input.checked = input.value === method;
      });
    };

    const setSaving = (busy) => {
      saving = busy;
      if (submitBtn) {
        submitBtn.disabled = busy || photoBusy;
        submitBtn.setAttribute("aria-busy", String(busy));
      }
      if (submitLabel) submitLabel.textContent = busy ? "Salvando ficha…" : submitIdleLabel;
    };

    const setPanels = (mode) => {
      off.hidden = mode !== "off";
      onboarding.hidden = mode !== "onboarding";
      done.hidden = mode !== "done";
    };

    const setStep = (step) => {
      currentStep = step === "form" ? "form" : "ficha";
      stepFicha.hidden = currentStep !== "ficha";
      stepForm.hidden = currentStep !== "form";
    };

    const fillInputsFromUser = (user) => {
      nomeInput.value = (user.profile && user.profile.nome) || "";
      cpfInput.value = user.profile && user.profile.cpf ? AUTH.maskCpf(user.profile.cpf) : "";
      raInput.value = (user.profile && user.profile.ra) || "";
    };

    const setPhotoPreview = (dataUrl) => {
      if (!photoImg || !photoPlaceholder) return;
      if (dataUrl) {
        photoImg.src = dataUrl;
        photoImg.alt = "Prévia da foto da carteirinha";
        photoImg.hidden = false;
        photoPlaceholder.hidden = true;
      } else {
        photoImg.hidden = true;
        photoImg.removeAttribute("src");
        photoImg.alt = "";
        photoPlaceholder.hidden = false;
      }
    };

    const updatePhotoFileLabel = (pending) => {
      if (!photoFile) return;
      if (pending && pending.originalName) {
        photoFile.textContent = `${pending.originalName} · ${formatFileSize(pending.originalBytes)}`;
        return;
      }
      const user = AUTH.current();
      photoFile.textContent = user && user.photo ? "Foto atual salva na ficha" : "Nenhuma foto escolhida";
    };

    /* ---------- Resumo da ficha, pagamento pendente e painel de sucesso ---------- */
    const renderSummary = (user) => {
      if (!summaryBox) return;
      summaryBox.replaceChildren();
      const photoBox = make("div", "member-summary-photo");
      if (user.photo) {
        const img = document.createElement("img");
        img.src = user.photo;
        img.alt = `Foto de ${user.profile.nome || "associado"}`;
        img.width = 64;
        img.height = 64;
        photoBox.append(img);
      } else {
        photoBox.append(make("span", "", "SNG"));
      }
      const info = make("div", "member-summary-info");
      info.append(
        make("span", "member-summary-kicker", "Ficha salva"),
        make("strong", "member-summary-name", user.profile.nome || "Associado"),
        make(
          "span",
          "member-summary-meta",
          `RA ${user.profile.ra} · CPF ${AUTH.formatCpf(user.profile.cpf)} · ${user.email}`
        )
      );
      summaryBox.append(photoBox, info);
    };

    const renderPending = (user) => {
      const method = user.paymentMethod;
      const methodLabel = paymentMethodLabel(method);
      const methodPrice = user.plan ? (method === "link" ? user.plan.linkPrice : user.plan.pixPrice) : "";
      if (pendingTitle) {
        pendingTitle.textContent = methodLabel
          ? `Pagamento pendente · ${methodLabel}${methodPrice ? ` · ${methodPrice}` : ""}`
          : "Pagamento pendente";
      }
      if (pendingText) {
        if (method === "pix") {
          pendingText.textContent =
            "Sua ficha e sua foto já foram enviadas ao Google Forms. Falta pagar o Pix e enviar o comprovante em PDF ou PNG na aba de pagamento; ele vai para a pasta da diretoria no Google Drive e libera a carteirinha.";
        } else if (method === "link") {
          pendingText.textContent =
            "Sua ficha e sua foto já foram enviadas ao Google Forms. Falta concluir o pagamento no link digital e confirmar na aba de pagamento para liberar a carteirinha.";
        } else {
          pendingText.textContent =
            "Sua ficha e sua foto já foram enviadas ao Google Forms. Falta concluir o pagamento na aba de pagamento para liberar a carteirinha.";
        }
      }
      if (pendingLink) pendingLink.href = "pagamento.html";
      if (popupNote) popupNote.hidden = !popupBlocked;
    };

    const renderPaidSummary = (user) => {
      if (!payboxDone) return;
      payboxDone.replaceChildren();
      const fallbackPrice =
        user.paymentKind === "renewal"
          ? user.paymentMethod === "link"
            ? user.plan && user.plan.renewalLinkPrice
            : user.plan && user.plan.renewalPixPrice
          : user.paymentMethod === "link"
            ? user.plan && user.plan.linkPrice
            : user.plan && user.plan.pixPrice;
      const paidPrice = user.paymentPrice || fallbackPrice;
      const paidLabel = [paidPrice, user.plan && user.plan.note].filter(Boolean).join(" · ") || planLabelFor(user.plan, user.paymentMethod);
      payboxDone.append(
        make(
          "p",
          "paybox-kicker",
          `${user.paymentKind === "renewal" ? "Reassociação confirmada" : "Pagamento confirmado"} · ${paidLabel}`
        )
      );
      payboxDone.append(
        make("p", "paybox-label", paymentMethodLabel(user.paymentMethod, user.paymentKind) || "Assinatura confirmada")
      );
      const confirmedAt = user.paymentConfirmedAt || user.associatedAt;
      payboxDone.append(
        make(
          "p",
          "paybox-text",
          `${user.paymentKind === "renewal" ? "Reassociação confirmada em" : "Pagamento confirmado em"} ${AUTH.formatDateBR(confirmedAt)}.`
        )
      );
      if (user.paymentMethod === "pix") {
        const receipt = user.pixReceipt;
        if (receipt) {
          payboxDone.append(
            make(
              "p",
              "paybox-meta",
              `Comprovante: ${receipt.name} · ${formatFileSize(receipt.size)} · enviado em ${AUTH.formatDateBR(receipt.uploadedAt)}`
            )
          );
          if (receipt.digest) {
            payboxDone.append(make("p", "paybox-meta", `SHA-256 do comprovante: ${receipt.digest.slice(0, 16)}…`));
          }
          payboxDone.append(
            make(
              "p",
              "paybox-meta",
              receipt.driveId
                ? "Comprovante salvo na pasta do Google Drive da diretoria."
                : "Comprovante validado neste navegador."
            )
          );
        } else {
          payboxDone.append(make("p", "paybox-meta", "Comprovante Pix enviado."));
        }
      } else if (user.paymentMethod === "link") {
        payboxDone.append(make("p", "paybox-meta", "Pagamento concluído pelo link digital."));
      }
      payboxDone.append(
        make(
          "p",
          "paybox-note",
          "A carteirinha fica salva neste navegador. A diretoria confere a ficha na planilha do Google Forms, os comprovantes na pasta do Drive e o pagamento no Pix ou no InfinitePay."
        )
      );
    };

    const renderDone = (user) => {
      const nome = (user.profile && user.profile.nome) || "Associado";
      const firstName = nome.split(/\s+/)[0] || "associado";
      const validBR = user.validity ? AUTH.formatDateBR(user.validity.iso) : "—";
      if (doneTitle) doneTitle.textContent = `Carteirinha liberada, ${firstName}!`;
      if (doneText) {
        doneText.textContent =
          user.paymentKind === "renewal"
            ? `Reassociação confirmada. Sua carteirinha foi renovada e é válida até ${validBR}.`
            : `Pagamento confirmado e ficha enviada à diretoria. Sua carteirinha digital é válida até ${validBR}.`;
      }
      if (mini) {
        mini.replaceChildren();
        const photoBox = make("div", "member-mini-photo");
        if (user.photo) {
          const img = document.createElement("img");
          img.src = user.photo;
          img.alt = `Foto de ${nome}`;
          img.width = 56;
          img.height = 56;
          photoBox.append(img);
        } else {
          photoBox.append(make("span", "", "SNG"));
        }
        const info = make("div", "member-mini-info");
        info.append(
          make("span", "member-mini-kicker", `Associado · ${user.memberId}`),
          make("strong", "member-mini-name", nome),
          make("span", "member-mini-meta", `RA ${user.profile.ra} · válida até ${validBR}`)
        );
        mini.append(photoBox, info);
      }
      renderPaidSummary(user);
    };

    /* ---------- Estado geral da seção ---------- */
    const refresh = () => {
      const user = AUTH.current();
      if (!user) {
        loadedEmail = null;
        pendingPhoto = null;
        popupBlocked = false;
        currentStep = "ficha";
        setPanels("off");
        return;
      }

      if (user.email !== loadedEmail) {
        loadedEmail = user.email;
        pendingPhoto = null;
        popupBlocked = false;
        currentStep = user.formSubmitted && !user.associated ? "form" : "ficha";
        fillInputsFromUser(user);
        setSelectedPayment(user.paymentMethod || "");
        setPhotoPreview(user.photo || "");
        updatePhotoFileLabel(null);
        clearFichaErrors();
        setSaving(false);
        if (photoFile) photoFile.textContent = user.photo ? "Foto atual salva na ficha" : "Nenhuma foto escolhida";
        if (photoInput) photoInput.value = "";
      }

      if (accountEmail) accountEmail.textContent = user.email;

      if (user.associated) {
        renderDone(user);
        setPanels("done");
        return;
      }

      if (currentStep === "form") {
        renderSummary(user);
        renderPending(user);
        setStep("form");
      } else {
        setStep("ficha");
      }
      setPanels("onboarding");
    };

    /* ---------- Eventos da ficha ---------- */
    nomeInput.addEventListener("input", () => {
      setFieldError("nome", "");
      setBoxError(formError, "");
    });
    cpfInput.addEventListener("input", () => {
      cpfInput.value = AUTH.maskCpf(cpfInput.value);
      setFieldError("cpf", "");
      setBoxError(formError, "");
    });
    raInput.addEventListener("input", () => {
      raInput.value = AUTH.raDigits(raInput.value);
      setFieldError("ra", "");
      setBoxError(formError, "");
    });

    const handlePhotoFile = async (file) => {
      if (!file || photoBusy) return;
      setFieldError("foto", "");
      setBoxError(formError, "");
      photoBusy = true;
      if (photoInput) photoInput.disabled = true;
      if (photoTrigger) {
        photoTrigger.disabled = true;
        photoTrigger.textContent = "Otimizando foto…";
      }
      if (submitBtn) submitBtn.disabled = true;
      if (photoFile) photoFile.textContent = "Preparando a foto…";
      try {
        const processed = await AUTH.processPhoto(file);
        if (!AUTH.current()) {
          refresh();
          return;
        }
        pendingPhoto = processed;
        setPhotoPreview(processed.dataUrl);
        updatePhotoFileLabel(processed);
      } catch (error) {
        if (error && error.code === "no_session") {
          refresh();
          return;
        }
        const user = AUTH.current();
        setPhotoPreview(pendingPhoto ? pendingPhoto.dataUrl : (user && user.photo) || "");
        updatePhotoFileLabel(pendingPhoto);
        setFieldError("foto", (error && error.message) || "Não foi possível usar essa foto. Escolha outra imagem.");
        if (photoTrigger) photoTrigger.focus();
      } finally {
        photoBusy = false;
        if (photoInput) {
          photoInput.disabled = false;
          photoInput.value = "";
        }
        if (photoTrigger) {
          photoTrigger.disabled = false;
          photoTrigger.textContent = "Escolher foto";
        }
        if (submitBtn) submitBtn.disabled = saving;
      }
    };

    if (photoTrigger && photoInput) {
      photoTrigger.addEventListener("click", () => {
        setFieldError("foto", "");
        setBoxError(formError, "");
        photoInput.click();
      });
      photoInput.addEventListener("change", () => {
        const file = photoInput.files && photoInput.files[0];
        if (file) handlePhotoFile(file);
      });
    }

    paymentInputs.forEach((input) => {
      input.addEventListener("change", () => {
        setBoxError(paymentError, "");
        setBoxError(formError, "");
      });
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (saving || photoBusy) return;

      const before = AUTH.current();
      if (!before) {
        refresh();
        return;
      }

      clearFichaErrors();
      let profile;
      try {
        profile = AUTH.validateProfile({
          nome: nomeInput.value,
          cpf: cpfInput.value,
          ra: raInput.value,
        });
      } catch (error) {
        if (error && error.field && errorEls[error.field]) {
          setFieldError(error.field, error.message);
          const target = fieldInputs[error.field];
          if (target && target !== photoInput) target.focus();
        } else {
          setBoxError(formError, (error && error.message) || "Confira os dados da ficha.");
        }
        return;
      }

      if (!pendingPhoto && !before.photo) {
        setFieldError("foto", "Envie uma foto para a carteirinha (JPG, PNG ou WebP, até 100 MB).");
        if (photoTrigger) photoTrigger.focus();
        return;
      }

      const method = selectedPayment();
      if (method !== "pix" && method !== "link") {
        setBoxError(paymentError, "Escolha uma forma de pagamento: Pix ou link digital.");
        if (paymentInputs[0]) paymentInputs[0].focus();
        return;
      }

      if (!autoFormReady(s)) {
        const message = formResponseUrl(s.memberFormUrl)
          ? "O envio automático ainda não está configurado: faltam os códigos entry.* do Google Forms no painel. Fale com a diretoria ou tente novamente mais tarde."
          : "O envio automático ainda não está configurado: falta o link público do Google Forms. Fale com a diretoria ou tente novamente mais tarde.";
        setBoxError(formError, message);
        focusKeepingScroll(formError);
        return;
      }

      /* Tudo daqui até abrir a aba é síncrono para o navegador não bloquear a nova aba. */
      saving = true;
      setSaving(true);
      let updated;
      try {
        if (pendingPhoto) {
          const photo = pendingPhoto;
          AUTH.setPhoto(photo.dataUrl);
          pendingPhoto = null;
          updatePhotoFileLabel(null);
        }
        AUTH.saveProfile(profile);
        updated = AUTH.submitAssociation({ paymentMethod: method });
      } catch (error) {
        saving = false;
        setSaving(false);
        if (error && error.code === "no_session") {
          refresh();
          return;
        }
        if (error && error.code === "photo_invalid") {
          setFieldError("foto", error.message);
        } else {
          setBoxError(formError, (error && error.message) || "Não foi possível salvar sua ficha. Tente novamente.");
        }
        return;
      }

      let payWindow = null;
      try {
        payWindow = window.open("pagamento.html", "_blank");
      } catch (_) {
        payWindow = null;
      }
      popupBlocked = !payWindow;
      if (payWindow) {
        try {
          payWindow.opener = null;
        } catch (_) {
          /* a aba já fica isolada por noopener em navegadores modernos */
        }
        try {
          payWindow.focus();
        } catch (_) {
          /* foco opcional */
        }
      }
      sendToGoogleForm(s, updated, method);

      currentStep = "form";
      saving = false;
      setSaving(false);
      refresh();
      scrollToCard();
      focusKeepingScroll(formStepTitle);
    });

    if (editStepBtn) {
      editStepBtn.addEventListener("click", () => {
        const user = AUTH.current();
        if (!user) {
          refresh();
          return;
        }
        clearFichaErrors();
        fillInputsFromUser(user);
        setSelectedPayment(user.paymentMethod || "");
        pendingPhoto = null;
        setPhotoPreview(user.photo || "");
        updatePhotoFileLabel(null);
        currentStep = "ficha";
        refresh();
        scrollToCard();
        focusKeepingScroll(fichaTitle);
      });
    }

    AUTH.onChange(refresh);
    refresh();
  };

  /* ---------- Conta: sincroniza links e botões de compra ---------- */
  if (AUTH) {
    let lastAuthEmail = "";
    const initialUser = authUser();
    lastAuthEmail = initialUser ? initialUser.email : "";
    AUTH.onChange(() => {
      refreshAccountLinks();
      const user = authUser();
      const email = user ? user.email : "";
      if (email !== lastAuthEmail) {
        lastAuthEmail = email;
        renderEvents();
        renderProducts();
        if (typeof window.AAAMEDFB_REVEAL === "function") {
          window.AAAMEDFB_REVEAL();
        } else {
          $$(".reveal:not(.visible)").forEach((el) => el.classList.add("visible"));
        }
      }
    });
  }

  applySettings();
  refreshAccountLinks();
  renderPoster();
  renderTicker();
  renderEvents();
  renderStats();
  renderMembers();
  renderProducts();
  renderNotices();
  renderGames();
})();
