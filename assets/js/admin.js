/* =========================================================
   AAAMEDFB — Painel do moderador (centro editável)
   Login leve no navegador + edição de eventos, loja, avisos,
   jogos e contatos. O rascunho fica salvo no localStorage e o
   arquivo content.js exportado é o que publica as mudanças.

   ⚠ Proteção apenas no navegador: quem publica de verdade é
   quem tem acesso à hospedagem. Não use para dados sensíveis.
   Para trocar usuário/senha, gere novos hashes SHA-256 e troque
   USER_HASH e PASS_HASH (veja o README.md).
   ========================================================= */
(() => {
  "use strict";

  const USER_HASH = "2db76f8affa83064b91d929357608e9041a83279bda62cd22c3a448f2f860247";
  const PASS_HASH = "a81f21b2e94aa16212d2af1af0ff44631064b33a3876be62544349fa60c772dd";
  const SESSION_KEY = "aaamedfb-moderador";
  const DRAFT_KEY = "aaamedfb-conteudo";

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
    memberPriceNote: "por ano",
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

  const gate = document.getElementById("gate");
  const dash = document.getElementById("dash");
  const authForm = document.getElementById("authForm");
  const userInput = document.getElementById("usuario");
  const passInput = document.getElementById("senha");
  const authError = document.getElementById("authError");
  const togglePass = document.getElementById("togglePass");
  const authCard = document.querySelector(".auth-card");

  if (!gate || !dash || !authForm || !userInput || !passInput || !authError) return;

  /* ---------- Utilidades ---------- */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const pad2 = (number) => String(number).padStart(2, "0");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fieldOf = (form, name) => form.elements.namedItem(name);
  const setField = (form, name, value) => {
    const field = fieldOf(form, name);
    if (field) field.value = value === undefined || value === null ? "" : String(value);
  };

  const uid = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  const parseDate = (iso) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!match) return null;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const formatDateBR = (iso) => {
    const date = parseDate(iso);
    return date ? `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}` : String(iso || "sem data");
  };

  const truncate = (text, max = 88) => {
    const value = String(text || "");
    return value.length > max ? `${value.slice(0, max - 1)}…` : value;
  };

  const sha256 = async (text) => {
    const data = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
  };

  /* ---------- Toast ---------- */
  const toastEl = document.getElementById("toast");
  let toastTimer = 0;
  const toast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
    }, 3600);
  };

  /* ---------- Normalização dos dados ---------- */
  const asText = (value, fallback = "") => {
    if (value === undefined || value === null) return fallback;
    return String(value).trim();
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
          return { text: asText(tag.text), hot: Boolean(tag.hot) };
        }
        return null;
      })
      .filter((tag) => tag && tag.text);
  };

  const parseTagsInput = (value) =>
    String(value || "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const hot = part.startsWith("*");
        return { text: part.replace(/^\*+/, "").trim(), hot };
      })
      .filter((tag) => tag.text);

  const normalizeGoogleFormUrl = (value) => {
    const raw = asText(value);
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

  const ENTRY_FIELDS = ["memberEntryName", "memberEntryCpf", "memberEntryRa", "memberEntryPayment"];

  const normalizeEntryId = (value) => {
    const raw = asText(value).toLowerCase();
    if (!raw) return "";
    if (/^entry\.\d{3,20}$/.test(raw)) return raw;
    if (/^\d{3,20}$/.test(raw)) return `entry.${raw}`;
    return "";
  };

  const normalizeHttpUrl = (value) => {
    const raw = asText(value);
    return /^https?:\/\/\S+$/i.test(raw) ? raw : "";
  };

  const normalizeTickerPhrases = (value) => {
    const list = Array.isArray(value) ? value : String(value || "").split(/\r?\n/);
    const seen = new Set();
    return list
      .map((item) => asText(item).replace(/\s+/g, " ").slice(0, 90))
      .filter((item) => {
        if (!item) return false;
        const key = item.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 12);
  };

  /* URL do Web App do Apps Script que recebe os comprovantes Pix e salva no Drive. */
  const normalizeReceiptUploadUrl = (value) => {
    const raw = asText(value);
    if (!raw) return "";
    try {
      const url = new URL(raw);
      if (url.protocol !== "https:" || url.hostname !== "script.google.com") return "";
      const match = /^\/macros\/s\/[A-Za-z0-9_-]+\/(exec|dev)\/?$/.exec(url.pathname);
      if (!match) return "";
      return `https://script.google.com/macros/s/${url.pathname.split("/")[3]}/exec`;
    } catch (_) {
      return "";
    }
  };

  const normalizeState = (raw) => {
    const src = raw && typeof raw === "object" ? raw : {};
    const usedIds = new Set();
    const nextId = (prefix, candidate) => {
      let id = asText(candidate);
      if (!id || usedIds.has(id)) id = uid(prefix);
      usedIds.add(id);
      return id;
    };

    const settingsSrc = src.settings && typeof src.settings === "object" ? src.settings : {};
    /* Formato v2: contato só com e-mail e Instagram; sem campos legados de telefone; códigos entry.* validados. */
    const legacyPrice = asText(settingsSrc.memberPrice, DEFAULT_SETTINGS.memberPrice);
    const memberPixPrice = asText(settingsSrc.memberPixPrice) || legacyPrice;
    const memberLinkPrice = asText(settingsSrc.memberLinkPrice) || memberPixPrice;
    const tickerPhrases = normalizeTickerPhrases(settingsSrc.tickerPhrases);
    const settings = {
      email: asText(settingsSrc.email, DEFAULT_SETTINGS.email),
      instagram: asText(settingsSrc.instagram, DEFAULT_SETTINGS.instagram).replace(/^@+/, ""),
      shopNote: /whats/i.test(asText(settingsSrc.shopNote)) ? DEFAULT_SETTINGS.shopNote : asText(settingsSrc.shopNote, DEFAULT_SETTINGS.shopNote),
      membersCount: Math.min(999999, Math.max(0, parseInt(settingsSrc.membersCount, 10) || 0)),
      memberPrice: memberPixPrice,
      memberPixPrice,
      memberLinkPrice,
      memberRenewalPixPrice: asText(settingsSrc.memberRenewalPixPrice) || memberPixPrice,
      memberRenewalLinkPrice: asText(settingsSrc.memberRenewalLinkPrice) || memberLinkPrice,
      memberPriceNote: asText(settingsSrc.memberPriceNote, DEFAULT_SETTINGS.memberPriceNote),
      memberPixKey: asText(settingsSrc.memberPixKey, DEFAULT_SETTINGS.memberPixKey),
      memberPixName: asText(settingsSrc.memberPixName, DEFAULT_SETTINGS.memberPixName),
      memberPaymentLink:
        normalizeHttpUrl(settingsSrc.memberPaymentLink) || DEFAULT_SETTINGS.memberPaymentLink,
      memberRenewalPaymentLink: normalizeHttpUrl(settingsSrc.memberRenewalPaymentLink),
      tickerPhrases: tickerPhrases.length ? tickerPhrases : DEFAULT_SETTINGS.tickerPhrases.slice(),
      memberFormUrl: normalizeGoogleFormUrl(settingsSrc.memberFormUrl),
      memberEntryName: normalizeEntryId(settingsSrc.memberEntryName),
      memberEntryCpf: normalizeEntryId(settingsSrc.memberEntryCpf),
      memberEntryRa: normalizeEntryId(settingsSrc.memberEntryRa),
      memberEntryPayment: normalizeEntryId(settingsSrc.memberEntryPayment),
      memberReceiptUploadUrl: normalizeReceiptUploadUrl(settingsSrc.memberReceiptUploadUrl),
    };

    const events = (Array.isArray(src.events) ? src.events : []).map((item) => {
      const e = item && typeof item === "object" ? item : {};
      return {
        id: nextId("ev", e.id),
        title: asText(e.title),
        date: asText(e.date),
        venue: asText(e.venue),
        time: asText(e.time),
        price: asText(e.price),
        lot: asText(e.lot),
        tags: normalizeTags(e.tags),
        link: asText(e.link),
      };
    });

    const products = (Array.isArray(src.products) ? src.products : []).map((item) => {
      const p = item && typeof item === "object" ? item : {};
      const art = Math.min(4, Math.max(1, parseInt(p.art, 10) || 1));
      return {
        id: nextId("pr", p.id),
        name: asText(p.name),
        desc: asText(p.desc),
        price: asText(p.price),
        art,
        badge: asText(p.badge),
        link: asText(p.link),
      };
    });

    const notices = (Array.isArray(src.notices) ? src.notices : []).map((item) => {
      const n = item && typeof item === "object" ? item : {};
      return {
        id: nextId("no", n.id),
        date: asText(n.date),
        title: asText(n.title),
        text: asText(n.text),
      };
    });

    const games = (Array.isArray(src.games) ? src.games : []).map((item) => {
      const g = item && typeof item === "object" ? item : {};
      return {
        id: nextId("jg", g.id),
        date: asText(g.date),
        time: asText(g.time),
        sport: asText(g.sport),
        match: asText(g.match),
      };
    });

    return { version: 2, settings, events, products, notices, games };
  };

  const DEFAULT_RAW = window.AAAMEDFB_CONTENT && typeof window.AAAMEDFB_CONTENT === "object" ? window.AAAMEDFB_CONTENT : {};
  const DEFAULT_STATE = normalizeState(clone(DEFAULT_RAW));

  const readDraft = () => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      /* Só aceita rascunho no formato v2; rascunhos antigos (v1, com campos legados) são ignorados. */
      if (
        parsed &&
        typeof parsed === "object" &&
        parsed.version === 2 &&
        ["events", "products", "notices", "games"].every((key) => Array.isArray(parsed[key]))
      ) {
        return parsed;
      }
    } catch (_) {
      /* rascunho inválido ou armazenamento indisponível */
    }
    return null;
  };

  const draftAtStart = readDraft();
  let hasDraft = Boolean(draftAtStart);
  let state = draftAtStart ? normalizeState(draftAtStart) : clone(DEFAULT_STATE);

  /* Rascunhos antigos podem ter os campos do Google Forms/Drive vazios:
     nesse caso, mantém a configuração já publicada em content.js. */
  if (draftAtStart) {
    ["memberFormUrl", "memberEntryName", "memberEntryCpf", "memberEntryRa", "memberEntryPayment", "memberReceiptUploadUrl"].forEach(
      (key) => {
        if (!state.settings[key] && DEFAULT_STATE.settings[key]) state.settings[key] = DEFAULT_STATE.settings[key];
      }
    );
    /* Campos novos que o rascunho antigo não conhecia vêm do content.js publicado. */
    const draftSettings = (draftAtStart && draftAtStart.settings) || {};
    ["memberPixPrice", "memberLinkPrice", "memberRenewalPixPrice", "memberRenewalLinkPrice", "memberRenewalPaymentLink", "tickerPhrases"].forEach(
      (key) => {
        if (!(key in draftSettings) && DEFAULT_STATE.settings[key] !== undefined) {
          state.settings[key] = clone(DEFAULT_STATE.settings[key]);
        }
      }
    );
  }

  const saveDraft = () => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(state));
      hasDraft = true;
      return true;
    } catch (_) {
      toast("Não foi possível salvar neste navegador (armazenamento indisponível).");
      return false;
    }
  };

  /* ---------- Elementos do painel ---------- */
  const statusEl = document.getElementById("draftStatus");
  const settingsForm = document.getElementById("form-settings");
  const tabs = $$(".admin-tab");
  const panels = $$(".admin-panel");

  const KINDS = {
    events: {
      prefix: "ev",
      singular: "evento",
      label: "Evento",
      empty: "Nenhum evento cadastrado. Clique em “+ Novo evento” para começar.",
      formId: "form-events",
    },
    products: {
      prefix: "pr",
      singular: "produto",
      label: "Produto",
      empty: "Nenhum produto cadastrado. Clique em “+ Novo produto” para começar.",
      formId: "form-products",
    },
    notices: {
      prefix: "no",
      singular: "aviso",
      label: "Aviso",
      empty: "Nenhum aviso publicado. Clique em “+ Novo aviso” para escrever o primeiro.",
      formId: "form-notices",
    },
    games: {
      prefix: "jg",
      singular: "jogo",
      label: "Jogo",
      empty: "Nenhum jogo na agenda. Clique em “+ Novo jogo” para adicionar.",
      formId: "form-games",
    },
  };

  const editors = {};
  Object.keys(KINDS).forEach((kind) => {
    const form = document.getElementById(KINDS[kind].formId);
    editors[kind] = {
      form,
      editingId: null,
      titleEl: form ? form.querySelector("[data-editor-title]") : null,
    };
  });

  /* ---------- Formulários: preencher e ler ---------- */
  const fillForm = (kind, form, item) => {
    if (kind === "events") {
      setField(form, "title", item ? item.title : "");
      setField(form, "date", item ? item.date : "");
      setField(form, "time", item ? item.time : "");
      setField(form, "venue", item ? item.venue : "");
      setField(form, "price", item ? item.price : "");
      setField(form, "lot", item ? item.lot : "");
      setField(form, "tags", item ? (item.tags || []).map((tag) => `${tag.hot ? "*" : ""}${tag.text}`).join(", ") : "");
      setField(form, "link", item ? item.link : "");
    } else if (kind === "products") {
      setField(form, "name", item ? item.name : "");
      setField(form, "price", item ? item.price : "");
      setField(form, "desc", item ? item.desc : "");
      setField(form, "art", item ? String(item.art || 1) : "1");
      setField(form, "badge", item ? item.badge : "");
      setField(form, "link", item ? item.link : "");
    } else if (kind === "notices") {
      setField(form, "date", item ? item.date : "");
      setField(form, "title", item ? item.title : "");
      setField(form, "text", item ? item.text : "");
    } else if (kind === "games") {
      setField(form, "date", item ? item.date : "");
      setField(form, "time", item ? item.time : "");
      setField(form, "sport", item ? item.sport : "");
      setField(form, "match", item ? item.match : "");
    }
  };

  const readForm = (kind, form) => {
    const val = (name) => String(fieldOf(form, name).value || "").trim();
    const editor = editors[kind];
    const id = editor.editingId || uid(KINDS[kind].prefix);

    if (kind === "events") {
      return {
        id,
        title: val("title"),
        date: val("date"),
        venue: val("venue"),
        time: val("time"),
        price: val("price"),
        lot: val("lot"),
        tags: parseTagsInput(val("tags")),
        link: val("link"),
      };
    }
    if (kind === "products") {
      return {
        id,
        name: val("name"),
        desc: val("desc"),
        price: val("price"),
        art: Math.min(4, Math.max(1, parseInt(val("art"), 10) || 1)),
        badge: val("badge"),
        link: val("link"),
      };
    }
    if (kind === "notices") {
      return { id, date: val("date"), title: val("title"), text: val("text") };
    }
    return { id, date: val("date"), time: val("time"), sport: val("sport"), match: val("match") };
  };

  const openEditor = (kind, item) => {
    const editor = editors[kind];
    if (!editor || !editor.form) return;
    editor.editingId = item ? item.id : null;
    if (editor.titleEl) {
      editor.titleEl.textContent = item ? `Editar ${KINDS[kind].singular}` : `Novo ${KINDS[kind].singular}`;
    }
    editor.form.reset();
    fillForm(kind, editor.form, item || null);
    editor.form.hidden = false;
    editor.form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
    const firstField = editor.form.querySelector("input, select, textarea");
    if (firstField) firstField.focus({ preventScroll: true });
  };

  const closeEditor = (kind) => {
    const editor = editors[kind];
    if (!editor || !editor.form) return;
    editor.form.hidden = true;
    editor.form.reset();
    editor.editingId = null;
  };

  const closeAllEditors = () => Object.keys(editors).forEach((kind) => closeEditor(kind));

  /* ---------- Listas de itens ---------- */
  const describeItem = (kind, item) => {
    if (kind === "events") {
      const priceInfo = [item.price, item.lot ? `(${item.lot})` : ""].filter(Boolean).join(" ");
      return {
        label: item.title || "Evento sem título",
        meta: [formatDateBR(item.date), item.venue, item.time, priceInfo].filter(Boolean).join(" · "),
      };
    }
    if (kind === "products") {
      const artNames = { 1: "Camiseta", 2: "Moletom", 3: "Jaleco", 4: "Caneca" };
      return {
        label: item.name || "Produto sem nome",
        meta: [
          item.price,
          item.desc,
          `arte: ${artNames[item.art] || "Camiseta"}`,
          item.badge ? `selo: ${item.badge}` : "",
          item.link ? "link próprio" : "pedido por e-mail",
        ]
          .filter(Boolean)
          .join(" · "),
      };
    }
    if (kind === "notices") {
      return {
        label: item.title || "Aviso sem título",
        meta: [formatDateBR(item.date), truncate(item.text)].filter(Boolean).join(" · "),
      };
    }
    return {
      label: `${item.sport || "Jogo"}${item.match ? ` — ${item.match}` : ""}`,
      meta: [item.date, item.time].filter(Boolean).join(" · "),
    };
  };

  const buildItem = (kind, item, index, total) => {
    const { label, meta } = describeItem(kind, item);

    const row = document.createElement("article");
    row.className = "admin-item";
    row.dataset.id = item.id;

    const main = document.createElement("div");
    main.className = "admin-item-main";

    const titleLine = document.createElement("div");
    titleLine.className = "admin-item-title";
    const strong = document.createElement("strong");
    strong.textContent = label;
    titleLine.append(strong);

    if (kind === "events" && index === 0) {
      const flag = document.createElement("span");
      flag.className = "item-flag";
      flag.textContent = "Cartaz da home";
      titleLine.append(flag);
    }

    const metaEl = document.createElement("span");
    metaEl.className = "admin-item-meta";
    metaEl.textContent = meta;
    main.append(titleLine, metaEl);

    const actions = document.createElement("div");
    actions.className = "item-actions";

    const makeBtn = (action, text, ariaLabel, extraClass) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `item-btn${extraClass ? ` ${extraClass}` : ""}`;
      btn.dataset.action = action;
      btn.textContent = text;
      btn.setAttribute("aria-label", ariaLabel);
      if (action === "up" && index === 0) btn.disabled = true;
      if (action === "down" && index === total - 1) btn.disabled = true;
      return btn;
    };

    actions.append(
      makeBtn("up", "↑", `Mover ${label} para cima`, "item-btn-move"),
      makeBtn("down", "↓", `Mover ${label} para baixo`, "item-btn-move"),
      makeBtn("edit", "Editar", `Editar ${label}`, "item-btn-edit"),
      makeBtn("delete", "Excluir", `Excluir ${label}`, "item-btn-danger")
    );

    row.append(main, actions);
    return row;
  };

  const renderList = (kind) => {
    const listEl = document.querySelector(`[data-list="${kind}"]`);
    if (!listEl) return;
    listEl.replaceChildren();
    const items = state[kind];
    if (!items.length) {
      const empty = document.createElement("p");
      empty.className = "admin-empty";
      empty.textContent = KINDS[kind].empty;
      listEl.append(empty);
      return;
    }
    items.forEach((item, index) => listEl.append(buildItem(kind, item, index, items.length)));
  };

  const fillSettingsForm = () => {
    const s = state.settings;
    if (settingsForm) {
      setField(settingsForm, "email", s.email);
      setField(settingsForm, "instagram", s.instagram);
      setField(settingsForm, "shopNote", s.shopNote);
    }
    const membersForm = document.getElementById("form-members");
    if (membersForm) {
      [
        "memberFormUrl",
        "memberEntryName",
        "memberEntryCpf",
        "memberEntryRa",
        "memberEntryPayment",
        "memberPrice",
        "memberPixPrice",
        "memberLinkPrice",
        "memberRenewalPixPrice",
        "memberRenewalLinkPrice",
        "memberPriceNote",
        "memberPixKey",
        "memberPixName",
        "memberPaymentLink",
        "memberRenewalPaymentLink",
        "memberReceiptUploadUrl",
      ].forEach((name) => {
        setField(membersForm, name, s[name]);
        const field = fieldOf(membersForm, name);
        if (field) field.setCustomValidity("");
      });
      setField(membersForm, "membersCount", s.membersCount);
    }
    const tickerForm = document.getElementById("form-ticker");
    if (tickerForm) setField(tickerForm, "tickerPhrases", (s.tickerPhrases || []).join("\n"));
  };

  const updateMemberSetup = () => {
    const box = document.getElementById("memberSetup");
    if (!box) return;
    const s = state.settings;
    const formOk = Boolean(normalizeGoogleFormUrl(s.memberFormUrl));
    const entryIds = ENTRY_FIELDS.map((name) => normalizeEntryId(s[name]));
    const entriesOk = entryIds.every(Boolean);
    const receiptOk = Boolean(normalizeReceiptUploadUrl(s.memberReceiptUploadUrl));
    const renewalLinkOk = Boolean(normalizeHttpUrl(s.memberRenewalPaymentLink));
    const hasPix = Boolean(asText(s.memberPixKey));
    const hasLink = Boolean(normalizeHttpUrl(s.memberPaymentLink));
    const email = asText(s.email) || DEFAULT_SETTINGS.email;

    const setRow = (name, ok, text) => {
      const row = box.querySelector(`[data-setup="${name}"]`);
      if (!row) return;
      row.classList.toggle("is-ok", ok);
      row.classList.toggle("is-pending", !ok);
      const label = row.querySelector("[data-setup-text]");
      if (label) label.textContent = text;
    };

    setRow(
      "form",
      formOk,
      formOk
        ? "Link do Google Forms conectado — o site envia as respostas automaticamente para o /formResponse."
        : "Link do Google Forms pendente — sem ele o envio automático fica bloqueado e a pessoa vê um aviso."
    );
    const missingEntries = entryIds.filter((id) => !id).length;
    setRow(
      "entries",
      entriesOk,
      entriesOk
        ? "Códigos entry.* configurados nas 4 perguntas (nome, CPF, RA e forma de pagamento)."
        : `Códigos entry.* pendentes — ${missingEntries} de 4 perguntas sem código; o envio automático fica bloqueado.`
    );

    setRow(
      "receipt",
      receiptOk,
      receiptOk
        ? "Comprovantes Pix: envio automático para a pasta do Google Drive configurado."
        : "Comprovantes Pix: envio ao Google Drive pendente — o Pix fica bloqueado até configurar o Web App do Apps Script."
    );

    setRow(
      "renewal-link",
      renewalLinkOk,
      renewalLinkOk
        ? "Reassociação: link digital (InfinitePay) configurado."
        : `Reassociação: link digital pendente — crie um link de ${asText(s.memberRenewalLinkPrice) || "R$ 115,00"} no InfinitePay e cole no campo abaixo.`
    );

    const priceText = `Assinatura: Pix ${asText(s.memberPixPrice) || "—"} · link ${asText(s.memberLinkPrice) || "—"}. Reassociação: Pix ${asText(s.memberRenewalPixPrice) || "—"} · link ${asText(s.memberRenewalLinkPrice) || "—"}.`;
    let paymentText = `${priceText} Nem Pix nem link digital configurados; o site orienta falar pelo e-mail ${email}.`;
    if (hasPix && hasLink) paymentText = `${priceText} Chave Pix e link digital (InfinitePay) configurados.`;
    else if (hasPix) paymentText = `${priceText} Chave Pix configurada; sem link digital, o site orienta falar pelo e-mail ${email}.`;
    else if (hasLink) paymentText = `${priceText} Link digital configurado; sem chave Pix, o Pix fica indisponível.`;
    setRow("payment", hasPix || hasLink, paymentText);
  };

  const updateStatus = () => {
    if (!statusEl) return;
    statusEl.classList.toggle("is-draft", hasDraft);
    statusEl.textContent = hasDraft
      ? "Rascunho local ativo — o site neste navegador já mostra estas alterações."
      : "Sem alterações locais — exibindo o conteúdo publicado em content.js.";
  };

  const renderAll = () => {
    Object.keys(KINDS).forEach(renderList);
    $$("[data-count]").forEach((el) => {
      const key = el.dataset.count;
      if (Array.isArray(state[key])) el.textContent = String(state[key].length);
    });
    updateMemberSetup();
  };

  const commit = (message) => {
    if (!saveDraft()) return false;
    renderAll();
    updateStatus();
    if (message) toast(message);
    return true;
  };

  /* ---------- Abas ---------- */
  const activateTab = (name) => {
    tabs.forEach((tab) => {
      const active = tab.dataset.tab === name;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.panel !== name;
    });
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
      if (tab.classList.contains("is-active")) return;
      closeAllEditors();
      activateTab(tab.dataset.tab);
    });

    tab.addEventListener("keydown", (event) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      let nextIndex = index;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      const next = tabs[nextIndex];
      closeAllEditors();
      activateTab(next.dataset.tab);
      next.focus();
    });
  });

  /* ---------- Botões "Novo" e ações nas listas ---------- */
  $$("[data-new]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openEditor(btn.dataset.new, null);
    });
  });

  $$(".admin-list").forEach((listEl) => {
    listEl.addEventListener("click", (event) => {
      const btn = event.target.closest("button[data-action]");
      if (!btn || btn.disabled) return;
      const row = btn.closest(".admin-item");
      const kind = listEl.dataset.list;
      if (!row) return;

      const list = state[kind];
      const index = list.findIndex((item) => item.id === row.dataset.id);
      if (index < 0) return;

      const action = btn.dataset.action;
      if (action === "up" && index > 0) {
        [list[index - 1], list[index]] = [list[index], list[index - 1]];
        commit("Ordem atualizada.");
      } else if (action === "down" && index < list.length - 1) {
        [list[index + 1], list[index]] = [list[index], list[index + 1]];
        commit("Ordem atualizada.");
      } else if (action === "edit") {
        openEditor(kind, list[index]);
      } else if (action === "delete") {
        const { label } = describeItem(kind, list[index]);
        if (!window.confirm(`Excluir “${label}”? Essa ação não pode ser desfeita.`)) return;
        list.splice(index, 1);
        if (editors[kind].editingId === row.dataset.id) closeEditor(kind);
        commit("Item excluído.");
      }
    });
  });

  /* ---------- Salvar formulários dos editores ---------- */
  Object.keys(editors).forEach((kind) => {
    const editor = editors[kind];
    const form = editor.form;
    if (!form) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = readForm(kind, form);
      const list = state[kind];
      if (editor.editingId) {
        const index = list.findIndex((item) => item.id === editor.editingId);
        if (index >= 0) list[index] = data;
        else list.push(data);
      } else {
        list.push(data);
      }
      closeEditor(kind);
      commit(`${KINDS[kind].label} salvo.`);
    });

    const cancel = form.querySelector("[data-cancel]");
    if (cancel) cancel.addEventListener("click", () => closeEditor(kind));
  });

  /* ---------- Contato ---------- */
  if (settingsForm) {
    settingsForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const val = (name) => String(fieldOf(settingsForm, name).value || "").trim();
      state.settings = Object.assign({}, state.settings, {
        email: val("email"),
        instagram: val("instagram").replace(/^@+/, ""),
        shopNote: val("shopNote"),
      });
      fillSettingsForm();
      commit("Contato atualizado.");
    });
  }

  /* ---------- Membros (Google Forms + pagamento) ---------- */
  const membersForm = document.getElementById("form-members");
  if (membersForm) {
    const customFields = ["memberFormUrl", "memberPaymentLink", "memberRenewalPaymentLink", "memberReceiptUploadUrl"].concat(ENTRY_FIELDS);
    customFields.forEach((name) => {
      const field = fieldOf(membersForm, name);
      if (field) field.addEventListener("input", () => field.setCustomValidity(""));
    });

    membersForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const val = (name) => String(fieldOf(membersForm, name).value || "").trim();

      const formUrlRaw = val("memberFormUrl");
      const formUrl = formUrlRaw ? normalizeGoogleFormUrl(formUrlRaw) : "";
      if (formUrlRaw && !formUrl) {
        const field = fieldOf(membersForm, "memberFormUrl");
        field.setCustomValidity("Link inválido. Use o endereço docs.google.com/forms/... do seu formulário.");
        field.reportValidity();
        return;
      }

      let entryInvalid = "";
      const entries = {};
      ENTRY_FIELDS.forEach((name) => {
        const raw = val(name);
        const normalized = raw ? normalizeEntryId(raw) : "";
        if (raw && !normalized && !entryInvalid) entryInvalid = name;
        entries[name] = normalized;
      });
      if (entryInvalid) {
        const field = fieldOf(membersForm, entryInvalid);
        field.setCustomValidity("Código entry inválido. Use entry.1234567890 (ou só os números).");
        field.reportValidity();
        return;
      }

      const payLinkRaw = val("memberPaymentLink");
      const payLink = payLinkRaw ? normalizeHttpUrl(payLinkRaw) : "";
      if (payLinkRaw && !payLink) {
        const field = fieldOf(membersForm, "memberPaymentLink");
        field.setCustomValidity("Use um link http:// ou https://.");
        field.reportValidity();
        return;
      }

      const renewalLinkRaw = val("memberRenewalPaymentLink");
      const renewalLink = renewalLinkRaw ? normalizeHttpUrl(renewalLinkRaw) : "";
      if (renewalLinkRaw && !renewalLink) {
        const field = fieldOf(membersForm, "memberRenewalPaymentLink");
        field.setCustomValidity("Use o link http:// ou https:// do InfinitePay para a reassociação.");
        field.reportValidity();
        return;
      }

      const receiptUrlRaw = val("memberReceiptUploadUrl");
      const receiptUrl = receiptUrlRaw ? normalizeReceiptUploadUrl(receiptUrlRaw) : "";
      if (receiptUrlRaw && !receiptUrl) {
        const field = fieldOf(membersForm, "memberReceiptUploadUrl");
        field.setCustomValidity("URL inválida. Use o endereço https://script.google.com/macros/s/.../exec do App da Web.");
        field.reportValidity();
        return;
      }

      state.settings = Object.assign(
        {},
        state.settings,
        {
          membersCount: Math.min(999999, Math.max(0, parseInt(val("membersCount"), 10) || 0)),
          memberPrice: val("memberPixPrice") || asText(state.settings.memberPixPrice, DEFAULT_SETTINGS.memberPixPrice),
          memberPixPrice: val("memberPixPrice") || asText(state.settings.memberPixPrice, DEFAULT_SETTINGS.memberPixPrice),
          memberLinkPrice: val("memberLinkPrice") || asText(state.settings.memberLinkPrice, DEFAULT_SETTINGS.memberLinkPrice),
          memberRenewalPixPrice:
            val("memberRenewalPixPrice") || asText(state.settings.memberRenewalPixPrice, DEFAULT_SETTINGS.memberRenewalPixPrice),
          memberRenewalLinkPrice:
            val("memberRenewalLinkPrice") || asText(state.settings.memberRenewalLinkPrice, DEFAULT_SETTINGS.memberRenewalLinkPrice),
          memberPriceNote: val("memberPriceNote"),
          memberPixKey: val("memberPixKey"),
          memberPixName: val("memberPixName"),
          memberPaymentLink: payLink,
          memberRenewalPaymentLink: renewalLink,
          memberReceiptUploadUrl: receiptUrl,
          memberFormUrl: formUrl,
        },
        entries
      );
      fillSettingsForm();
      commit("Membros atualizado.");
    });
  }

  /* ---------- Faixa rolante ---------- */
  const tickerForm = document.getElementById("form-ticker");
  if (tickerForm) {
    tickerForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const raw = String(fieldOf(tickerForm, "tickerPhrases").value || "");
      const phrases = normalizeTickerPhrases(raw);
      state.settings.tickerPhrases = phrases.length ? phrases : DEFAULT_SETTINGS.tickerPhrases.slice();
      fillSettingsForm();
      commit(phrases.length ? "Faixa rolante atualizada." : "Faixa vazia: frases padrão restauradas.");
    });
  }

  /* ---------- Exportar / importar / descartar ---------- */
  const buildExportText = () => {
    const data = clone(state);
    data.version = 2;
    const stamp = new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
    return [
      "/* =========================================================",
      "   Sanguinária · AAAMEDFB — Conteúdo editável do site (formato v2)",
      `   Gerado pelo Painel do moderador em ${stamp}.`,
      "   Substitua assets/js/content.js por este arquivo para publicar.",
      "   Contém só conteúdo público: sem telefone, redes de mensagem ou dados de membros.",
      "   ========================================================= */",
      `window.AAAMEDFB_CONTENT = ${JSON.stringify(data, null, 2)};`,
      "",
    ].join("\n");
  };

  const exportBtn = document.getElementById("exportBtn");
  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      const blob = new Blob([buildExportText()], { type: "text/javascript;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "content.js";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2500);
      toast("content.js gerado. Substitua assets/js/content.js e publique de novo.");
    });
  }

  const importBtn = document.getElementById("importBtn");
  const importFile = document.getElementById("importFile");
  if (importBtn && importFile) {
    importBtn.addEventListener("click", () => importFile.click());
    importFile.addEventListener("change", async () => {
      const file = importFile.files && importFile.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const start = text.indexOf("{");
        const end = text.lastIndexOf("}");
        if (start < 0 || end <= start) throw new Error("Formato inválido");
        const parsed = JSON.parse(text.slice(start, end + 1));
        const valid =
          parsed &&
          typeof parsed === "object" &&
          ["events", "products", "notices", "games"].every((key) => Array.isArray(parsed[key]));
        if (!valid) throw new Error("Conteúdo inválido");
        state = normalizeState(parsed);
        closeAllEditors();
        fillSettingsForm();
        commit("Arquivo importado. Confira as abas antes de publicar.");
      } catch (_) {
        toast("Não consegui ler esse arquivo. Use um content.js exportado pelo painel.");
      } finally {
        importFile.value = "";
      }
    });
  }

  const discardBtn = document.getElementById("discardBtn");
  if (discardBtn) {
    discardBtn.addEventListener("click", () => {
      if (!hasDraft) {
        toast("Não há rascunho local para descartar.");
        return;
      }
      if (!window.confirm("Descartar as alterações locais e voltar ao conteúdo publicado em content.js?")) return;
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch (_) {
        /* ignora */
      }
      hasDraft = false;
      state = clone(DEFAULT_STATE);
      closeAllEditors();
      fillSettingsForm();
      renderAll();
      updateStatus();
      toast("Rascunho local descartado.");
    });
  }

  /* ---------- Login / sessão ---------- */
  const markAuthInvalid = (invalid) => {
    [userInput, passInput].forEach((input) => {
      if (invalid) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    });
  };

  [userInput, passInput].forEach((input) => {
    input.addEventListener("input", () => {
      authError.hidden = true;
      markAuthInvalid(false);
    });
  });

  if (togglePass) {
    togglePass.addEventListener("click", () => {
      const show = passInput.type === "password";
      passInput.type = show ? "text" : "password";
      togglePass.classList.toggle("is-visible", show);
      togglePass.setAttribute("aria-label", show ? "Ocultar senha" : "Mostrar senha");
      togglePass.setAttribute("aria-pressed", String(show));
      passInput.focus();
    });
  }

  const showGate = () => {
    dash.hidden = true;
    gate.hidden = false;
    document.title = "Painel do moderador — Sanguinária · AAAMEDFB";
    window.scrollTo(0, 0);
  };

  const showDash = () => {
    gate.hidden = true;
    dash.hidden = false;
    document.title = "Painel do moderador — AAAMEDFB";
    window.scrollTo(0, 0);
  };

  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    authError.hidden = true;
    markAuthInvalid(false);

    const user = userInput.value.trim();
    const pass = passInput.value;
    if (!user) {
      userInput.focus();
      return;
    }
    if (!pass) {
      passInput.focus();
      return;
    }

    if (!window.crypto || !window.crypto.subtle) {
      authError.textContent = "Abra o site por https (ou localhost) para usar o login.";
      authError.hidden = false;
      return;
    }

    try {
      const [userHash, passHash] = await Promise.all([sha256(user), sha256(pass)]);
      if (userHash === USER_HASH && passHash === PASS_HASH) {
        try {
          sessionStorage.setItem(SESSION_KEY, "ok");
        } catch (_) {
          /* segue sem lembrar a sessão */
        }
        authForm.reset();
        passInput.type = "password";
        if (togglePass) {
          togglePass.classList.remove("is-visible");
          togglePass.setAttribute("aria-label", "Mostrar senha");
          togglePass.setAttribute("aria-pressed", "false");
        }
        showDash();
        return;
      }
    } catch (_) {
      /* trata como credenciais inválidas */
    }

    authError.textContent = "Usuário ou senha incorretos. Tenta de novo!";
    authError.hidden = false;
    markAuthInvalid(true);
    if (authCard) {
      authCard.classList.remove("shake");
      void authCard.offsetWidth;
      authCard.classList.add("shake");
    }
    passInput.select();
  });

  const logoutBtn = document.getElementById("logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      try {
        sessionStorage.removeItem(SESSION_KEY);
      } catch (_) {
        /* ignora */
      }
      closeAllEditors();
      authForm.reset();
      passInput.type = "password";
      if (togglePass) {
        togglePass.classList.remove("is-visible");
        togglePass.setAttribute("aria-label", "Mostrar senha");
        togglePass.setAttribute("aria-pressed", "false");
      }
      authError.hidden = true;
      markAuthInvalid(false);
      showGate();
    });
  }

  /* ---------- Início ---------- */
  renderAll();
  fillSettingsForm();
  updateStatus();

  let logged = false;
  try {
    logged = sessionStorage.getItem(SESSION_KEY) === "ok";
  } catch (_) {
    /* sessão indisponível */
  }

  if (logged) showDash();
  else showGate();
})();
