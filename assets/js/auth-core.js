/* =========================================================
   Sanguinária · AAAMEDFB — Contas de membro (100% no navegador)
   ---------------------------------------------------------
   • Cadastro e login por e-mail + senha.
   • A senha nunca é guardada: usamos PBKDF2-SHA256 com salt
     aleatório (150.000 iterações) via Web Crypto API.
   • Ficha, foto, envio da ficha e situação de pagamento/associado
     ficam no localStorage DESTE navegador. Não há servidor: para
     contas entre aparelhos é preciso conectar um backend (veja o README).
   • A foto enviada (até 100 MB) é recortada em quadrado e
     otimizada para JPEG 512 px antes de ser salva.
   • A carteirinha só é liberada (associated = true) depois do
     pagamento: comprovante Pix em PDF/PNG enviado ao Drive ou
     confirmação do link.
   • Reassociação: renova a validade (validUntil) com valores
     próprios de Pix/link, mantendo ID, foto e data de entrada.
   ---------------------------------------------------------
   API pública: window.AAAMEDFB_AUTH
   ========================================================= */
(() => {
  "use strict";

  const USERS_KEY = "aaamedfb-contas";
  const SESSION_KEY = "aaamedfb-sessao";
  const AUTH_EVENT = "aaamedfb:auth";
  const PBKDF2_ITERATIONS = 150000;
  const PHOTO_MAX_BYTES = 100 * 1024 * 1024;
  const PHOTO_MAX_MB = 100;
  const PHOTO_SIZE = 512;
  const PHOTO_MAX_DATA_CHARS = 450000;
  const RECEIPT_MAX_BYTES = 5 * 1024 * 1024;
  const RECEIPT_MAX_MB = 5;
  const EMAIL_MAX = 254;
  const PASSWORD_MIN = 8;
  const PASSWORD_MAX = 128;
  const SECURE_MESSAGE =
    "Abra o site por HTTPS (ou localhost) para criar sua conta e entrar: o navegador só libera a proteção da senha em conexão segura.";

  const listeners = new Set();
  const encoder = new TextEncoder();

  /* ---------- Erros com código/campo ---------- */
  const fail = (code, message, field) => {
    const error = new Error(message);
    error.code = code;
    if (field) error.field = field;
    return error;
  };

  const cryptoAvailable = () =>
    typeof window !== "undefined" &&
    Boolean(window.crypto) &&
    Boolean(window.crypto.subtle) &&
    typeof window.crypto.getRandomValues === "function";

  /* ---------- Texto e documentos ---------- */
  const onlyDigits = (value) => String(value || "").replace(/\D+/g, "");
  const cpfDigits = (value) => onlyDigits(value).slice(0, 11);
  const raDigits = (value) => onlyDigits(value).slice(0, 12);
  const normalizeSpaces = (value) => String(value || "").trim().replace(/\s+/g, " ");
  const normalizeEmail = (value) => String(value || "").trim().toLowerCase();
  const normalizeText = (value) =>
    String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const maskCpf = (value) => {
    const d = cpfDigits(value);
    let out = d;
    if (d.length > 3) out = `${d.slice(0, 3)}.${d.slice(3)}`;
    if (d.length > 6) out = `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
    if (d.length > 9) out = `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
    return out;
  };

  const formatCpf = (value) => {
    const d = cpfDigits(value);
    return d.length === 11 ? maskCpf(d) : d;
  };

  const isValidEmail = (value) => {
    const email = normalizeEmail(value);
    return email.length > 0 && email.length <= EMAIL_MAX && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  };

  const isValidCpf = (value) => {
    const d = cpfDigits(value);
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    for (let size = 9; size < 11; size++) {
      let sum = 0;
      for (let i = 0; i < size; i++) sum += Number(d[i]) * (size + 1 - i);
      const digit = ((sum * 10) % 11) % 10;
      if (Number(d[size]) !== digit) return false;
    }
    return true;
  };

  const isValidRa = (value) => /^\d{5,12}$/.test(raDigits(value));
  const isValidName = (value) => {
    const name = normalizeSpaces(value);
    return name.length >= 5 && name.length <= 120 && /^\S+(?:\s+\S+)+$/.test(name);
  };

  const passwordChecks = (value) => {
    const password = String(value || "");
    return {
      length: password.length >= PASSWORD_MIN,
      max: password.length <= PASSWORD_MAX,
      letter: /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(password),
      number: /\d/.test(password),
    };
  };

  const isStrongPassword = (value) => {
    const checks = passwordChecks(value);
    return checks.length && checks.max && checks.letter && checks.number;
  };

  /* ---------- Datas e plano ---------- */
  const pad2 = (number) => String(number).padStart(2, "0");

  const dateFromValue = (value) => {
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    const text = String(value || "").trim();
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (dateOnly) {
      const date = new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
      return Number.isNaN(date.getTime()) ? null : date;
    }
    if (!text) return null;
    const date = new Date(text);
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const formatDateBR = (value) => {
    const date = dateFromValue(value);
    return date ? `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}` : "—";
  };

  const isoDate = (date) => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

  const addMonths = (date, months) => {
    const next = new Date(date.getFullYear(), date.getMonth(), 1, 12, 0, 0, 0);
    next.setMonth(next.getMonth() + months);
    const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    next.setDate(Math.min(date.getDate(), lastDay));
    return next;
  };

  const planFromNote = (note) => {
    const text = normalizeText(note);
    if (/semestre|semestral/.test(text)) return { months: 6, period: "semestral" };
    if (/trimestre|trimestral/.test(text)) return { months: 3, period: "trimestral" };
    if (/bimestre|bimestral/.test(text)) return { months: 2, period: "bimestral" };
    if (/\bmes\b|mensal|por mes/.test(text)) return { months: 1, period: "mensal" };
    if (/ano|anual/.test(text)) return { months: 12, period: "anual" };
    return { months: 12, period: "anual" };
  };

  const validityOf = (associatedAt, note) => {
    const base = dateFromValue(associatedAt);
    if (!base) return null;
    const plan = planFromNote(note);
    const until = addMonths(base, plan.months);
    return { iso: isoDate(until), months: plan.months, period: plan.period };
  };

  /* Validade efetiva: usa a data renovada (validUntil) quando existir; senão,
     calcula a partir da data de associação (registros antigos). */
  const validityFromRecord = (record, note) => {
    const stored = record && record.validUntil ? dateFromValue(record.validUntil) : null;
    if (stored) {
      const plan = planFromNote(note);
      return { iso: isoDate(stored), months: plan.months, period: plan.period };
    }
    return record ? validityOf(record.associatedAt, note) : null;
  };

  /* Conteúdo do site (publicado ou rascunho v2 do painel) para ler o plano. */
  const readDraftSettings = () => {
    try {
      const raw = localStorage.getItem("aaamedfb-conteudo");
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && parsed.version === 2 && parsed.settings) return parsed.settings;
    } catch (_) {
      /* rascunho ausente ou inválido */
    }
    return null;
  };

  const planSettings = () => {
    const base = (window.AAAMEDFB_CONTENT && window.AAAMEDFB_CONTENT.settings) || {};
    const draft = readDraftSettings() || {};
    const pick = (key) => String(draft[key] || base[key] || "").trim();
    const pixPrice = pick("memberPixPrice") || pick("memberPrice");
    const linkPrice = pick("memberLinkPrice") || pixPrice;
    return {
      price: pixPrice,
      pixPrice,
      linkPrice,
      renewalPixPrice: pick("memberRenewalPixPrice") || pixPrice,
      renewalLinkPrice: pick("memberRenewalLinkPrice") || linkPrice,
      note: pick("memberPriceNote"),
      paymentLink: pick("memberPaymentLink"),
      renewalPaymentLink: pick("memberRenewalPaymentLink"),
    };
  };

  const receiptUploadUrl = () => {
    const base = (window.AAAMEDFB_CONTENT && window.AAAMEDFB_CONTENT.settings) || {};
    const draft = readDraftSettings() || {};
    const url = String(draft.memberReceiptUploadUrl || base.memberReceiptUploadUrl || "").trim();
    return /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/(exec|dev)$/i.test(url) ? url : "";
  };

  /* ---------- Armazenamento local ---------- */
  const readUsers = () => {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (_) {
      return {};
    }
  };

  const writeUsers = (users) => {
    try {
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch (_) {
      throw fail(
        "storage",
        "Não foi possível salvar neste navegador. Verifique se o armazenamento local está liberado e se há espaço disponível.",
        "storage"
      );
    }
  };

  const readSession = () => {
    try {
      return normalizeEmail(localStorage.getItem(SESSION_KEY) || "");
    } catch (_) {
      return "";
    }
  };

  const setSession = (email) => {
    try {
      if (email) localStorage.setItem(SESSION_KEY, email);
      else localStorage.removeItem(SESSION_KEY);
    } catch (_) {
      throw fail("storage", "Não foi possível salvar sua sessão neste navegador.", "storage");
    }
  };

  /* ---------- Hash de senha (PBKDF2-SHA256) ---------- */
  const bytesToB64 = (bytes) => {
    let binary = "";
    bytes.forEach((byte) => {
      binary += String.fromCharCode(byte);
    });
    return btoa(binary);
  };

  const b64ToBytes = (value) => {
    const binary = atob(String(value || ""));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  };

  const derivePassword = async (password, saltBytes, iterations) => {
    if (!cryptoAvailable()) throw fail("insecure", SECURE_MESSAGE, "password");
    try {
      const key = await window.crypto.subtle.importKey("raw", encoder.encode(String(password).normalize("NFKC")), "PBKDF2", false, [
        "deriveBits",
      ]);
      const bits = await window.crypto.subtle.deriveBits(
        { name: "PBKDF2", hash: "SHA-256", salt: saltBytes, iterations },
        key,
        256
      );
      return bytesToB64(new Uint8Array(bits));
    } catch (_) {
      throw fail("crypto", "Não foi possível proteger sua senha neste navegador. Tente novamente em outro navegador.", "password");
    }
  };

  const safeEqual = (a, b) => {
    if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  };

  const makeAccountId = () => {
    const bytes = new Uint8Array(8);
    window.crypto.getRandomValues(bytes);
    let hex = "";
    bytes.forEach((byte) => {
      hex += byte.toString(16).padStart(2, "0");
    });
    return `u-${hex}`;
  };

  const makeMemberCode = (users) => {
    const used = new Set(Object.values(users).map((user) => String((user && user.memberCode) || "")));
    for (let attempt = 0; attempt < 40; attempt++) {
      const bytes = new Uint32Array(1);
      window.crypto.getRandomValues(bytes);
      const code = String(1000 + (bytes[0] % 9000));
      if (!used.has(code)) return code;
    }
    return String(1000 + (Date.now() % 9000));
  };

  const emptyProfile = () => ({ nome: "", cpf: "", ra: "" });

  const normalizeProfile = (raw) => {
    const profile = raw && typeof raw === "object" ? raw : {};
    return {
      nome: normalizeSpaces(profile.nome),
      cpf: cpfDigits(profile.cpf),
      ra: raDigits(profile.ra),
    };
  };

  const normalizeReceipt = (raw) => {
    if (!raw || typeof raw !== "object") return null;
    const uploadedAt = String(raw.uploadedAt || "");
    const size = Number(raw.size) || 0;
    const name = normalizeSpaces(raw.name).slice(0, 180);
    const mime = String(raw.mime || "").toLowerCase();
    if (mime !== "application/pdf" && mime !== "image/png") return null;
    if (!name || !uploadedAt || !dateFromValue(uploadedAt) || !(size > 0) || size > RECEIPT_MAX_BYTES) return null;
    const driveId = /^[A-Za-z0-9_-]{10,120}$/.test(String(raw.driveId || "")) ? String(raw.driveId) : "";
    return {
      name,
      mime,
      size,
      uploadedAt,
      digest: /^[0-9a-f]{64}$/i.test(String(raw.digest || "")) ? String(raw.digest).toLowerCase() : "",
      driveId,
      driveName: driveId ? normalizeSpaces(raw.driveName).slice(0, 180) : "",
    };
  };

  /* Converte o registro interno em um objeto público (sem hash/salt). */
  const toPublic = (record) => {
    if (!record || typeof record !== "object") return null;
    const profile = normalizeProfile(record.profile);
    const rawAssociatedAt = record.associated ? String(record.associatedAt || "") : "";
    const associated = Boolean(record.associated && dateFromValue(rawAssociatedAt));
    const associatedAt = associated ? rawAssociatedAt : "";
    const formSubmitted = Boolean((record.formSubmitted && dateFromValue(record.formSubmittedAt)) || associated);
    const formSubmittedAt = formSubmitted ? String(record.formSubmittedAt || associatedAt || "") : "";
    const formMode = formSubmitted ? (record.formMode === "local" ? "local" : "google") : "";
    const paymentMethod = record.paymentMethod === "pix" || record.paymentMethod === "link" ? record.paymentMethod : "";
    const paymentStatus = associated ? "paid" : formSubmitted && paymentMethod ? "pending" : "none";
    const paymentStartedAt = paymentMethod ? String(record.paymentStartedAt || formSubmittedAt || "") : "";
    const paymentConfirmedAt = associated ? String(record.paymentConfirmedAt || associatedAt || "") : "";
    const paymentKind = associated && record.paymentKind === "renewal" ? "renewal" : associated ? "membership" : "";
    const paymentPrice = associated ? String(record.paymentPrice || "") : "";
    const pixReceipt = paymentMethod === "pix" ? normalizeReceipt(record.pixReceipt) : null;
    const plan = planSettings();
    const validity = associated ? validityFromRecord(record, plan.note) : null;
    const rawRenewal = record.renewalPending && typeof record.renewalPending === "object" ? record.renewalPending : null;
    const renewalMethod = rawRenewal && (rawRenewal.method === "pix" || rawRenewal.method === "link") ? rawRenewal.method : "";
    const renewalStartedAt = rawRenewal && dateFromValue(rawRenewal.startedAt) ? String(rawRenewal.startedAt) : "";
    const renewalPending = associated && renewalMethod && renewalStartedAt ? { method: renewalMethod, startedAt: renewalStartedAt } : null;
    const year = associated ? dateFromValue(associatedAt).getFullYear() : null;
    const code = /^\d{4}$/.test(String(record.memberCode || "")) ? String(record.memberCode) : "0000";
    return {
      id: String(record.id || ""),
      email: normalizeEmail(record.email),
      createdAt: String(record.createdAt || ""),
      profile,
      profileComplete: isValidName(profile.nome) && isValidCpf(profile.cpf) && isValidRa(profile.ra),
      photo: typeof record.photo === "string" && record.photo.startsWith("data:image/") ? record.photo : "",
      associated,
      associatedAt,
      memberId: associated ? `SNG-${year}-${code}` : "",
      validity,
      plan,
      formSubmitted,
      formSubmittedAt,
      formMode,
      paymentMethod,
      paymentStatus,
      paymentStartedAt,
      paymentConfirmedAt,
      paymentKind,
      paymentPrice,
      pixReceipt,
      renewal: {
        pending: renewalPending,
        count: Math.max(0, parseInt(record.renewalCount, 10) || 0),
        lastAt: record.lastRenewalAt && dateFromValue(record.lastRenewalAt) ? String(record.lastRenewalAt) : "",
      },
    };
  };

  /* ---------- Eventos para a interface ---------- */
  const emit = () => {
    const user = current();
    listeners.forEach((listener) => {
      try {
        listener(user);
      } catch (_) {
        /* um ouvinte com erro não derruba os demais */
      }
    });
    try {
      window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: user }));
    } catch (_) {
      /* navegador sem CustomEvent */
    }
  };

  /* ---------- Contas ---------- */
  const current = () => {
    const email = readSession();
    if (!email) return null;
    const found = readUsers()[email];
    return found ? toPublic(found) : null;
  };

  const validateSignup = (input) => {
    const email = normalizeEmail(input && input.email);
    const password = String((input && input.password) || "");
    const confirm = input && input.confirm !== undefined ? String(input.confirm) : password;
    if (!email) throw fail("email_required", "Digite seu e-mail.", "email");
    if (!isValidEmail(email)) throw fail("email_invalid", "Digite um e-mail válido (ex.: nome@email.com).", "email");
    if (!password) throw fail("password_required", "Crie uma senha.", "password");
    if (password.length > PASSWORD_MAX) throw fail("password_long", "A senha pode ter no máximo 128 caracteres.", "password");
    if (!isStrongPassword(password)) {
      throw fail("password_weak", "A senha precisa ter pelo menos 8 caracteres, com letras e números.", "password");
    }
    if (confirm !== password) throw fail("confirm_mismatch", "As senhas não coincidem. Confira a confirmação.", "confirm");
    return { email, password };
  };

  const signup = async (input) => {
    const { email, password } = validateSignup(input || {});
    if (!cryptoAvailable()) throw fail("insecure", SECURE_MESSAGE, "password");
    if (readUsers()[email]) {
      throw fail("email_taken", "Já existe uma conta com este e-mail neste navegador. Entre com sua senha.", "email");
    }
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const hash = await derivePassword(password, salt, PBKDF2_ITERATIONS);
    const users = readUsers();
    if (users[email]) {
      throw fail("email_taken", "Já existe uma conta com este e-mail neste navegador. Entre com sua senha.", "email");
    }
    const now = new Date().toISOString();
    users[email] = {
      id: makeAccountId(),
      email,
      salt: bytesToB64(salt),
      hash,
      iterations: PBKDF2_ITERATIONS,
      createdAt: now,
      updatedAt: now,
      profile: emptyProfile(),
      photo: "",
      associated: false,
      associatedAt: "",
      memberCode: makeMemberCode(users),
      formSubmitted: false,
      formSubmittedAt: "",
      formMode: "",
      paymentMethod: "",
      paymentStatus: "none",
      paymentStartedAt: "",
      paymentConfirmedAt: "",
      paymentKind: "",
      paymentPrice: "",
      pixReceipt: null,
      validUntil: "",
      renewalPending: null,
      renewalCount: 0,
      lastRenewalAt: "",
    };
    writeUsers(users);
    setSession(email);
    emit();
    return current();
  };

  const login = async (input) => {
    const email = normalizeEmail(input && input.email);
    const password = String((input && input.password) || "");
    if (!email) throw fail("email_required", "Digite seu e-mail.", "email");
    if (!isValidEmail(email)) throw fail("email_invalid", "Digite um e-mail válido (ex.: nome@email.com).", "email");
    if (!password) throw fail("password_required", "Digite sua senha.", "password");
    if (!cryptoAvailable()) throw fail("insecure", SECURE_MESSAGE, "password");

    const user = readUsers()[email];
    if (!user || !user.salt || !user.hash) {
      /* Deriva com um salt falso para não revelar pelo tempo se o e-mail existe. */
      await derivePassword(password, new Uint8Array(16), PBKDF2_ITERATIONS);
      throw fail("invalid_credentials", "E-mail ou senha incorretos.", "password");
    }
    const actual = await derivePassword(password, b64ToBytes(user.salt), Number(user.iterations) || PBKDF2_ITERATIONS);
    if (!safeEqual(actual, user.hash)) {
      throw fail("invalid_credentials", "E-mail ou senha incorretos.", "password");
    }
    setSession(email);
    emit();
    return current();
  };

  const logout = () => {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (_) {
      /* sem sessão para remover */
    }
    emit();
    return true;
  };

  /* ---------- Ficha, foto e associação ---------- */
  const requireSession = () => {
    const email = readSession();
    const users = readUsers();
    const record = email ? users[email] : null;
    if (!record) throw fail("no_session", "Entre na sua conta para continuar.", "auth");
    return { email, users, record };
  };

  const validateProfile = (input) => {
    const nome = normalizeSpaces(input && input.nome);
    const cpf = cpfDigits(input && input.cpf);
    const ra = raDigits(input && input.ra);
    if (!isValidName(nome)) throw fail("name_invalid", "Digite seu nome completo (nome e sobrenome).", "nome");
    if (cpf.length !== 11) throw fail("cpf_invalid", "Digite os 11 números do CPF.", "cpf");
    if (!isValidCpf(cpf)) throw fail("cpf_invalid", "CPF inválido. Confira os números.", "cpf");
    if (!isValidRa(ra)) throw fail("ra_invalid", "Informe um RA válido (de 5 a 12 números).", "ra");
    return { nome, cpf, ra };
  };

  const saveProfile = (input) => {
    const { email, users, record } = requireSession();
    const profile = validateProfile(input);
    record.profile = profile;
    record.updatedAt = new Date().toISOString();
    users[email] = record;
    writeUsers(users);
    emit();
    return current();
  };

  const setPhoto = (dataUrl) => {
    const { email, users, record } = requireSession();
    const value = String(dataUrl || "");
    if (!value.startsWith("data:image/") || value.length > PHOTO_MAX_DATA_CHARS) {
      throw fail("photo_invalid", "A foto não foi aceita. Escolha uma imagem JPG, PNG ou WebP.", "foto");
    }
    record.photo = value;
    record.updatedAt = new Date().toISOString();
    users[email] = record;
    writeUsers(users);
    emit();
    return current();
  };

  /* Envio da ficha (disparado junto com o POST ao Google Forms e a nova aba de pagamento). */
  const submitAssociation = (input) => {
    const { email, users, record } = requireSession();
    const profile = normalizeProfile(record.profile);
    if (!(isValidName(profile.nome) && isValidCpf(profile.cpf) && isValidRa(profile.ra))) {
      throw fail("profile_incomplete", "Complete sua ficha (nome, CPF e RA) antes de enviar.", "profile");
    }
    if (!(typeof record.photo === "string" && record.photo.startsWith("data:image/"))) {
      throw fail("photo_missing", "Envie sua foto antes de continuar.", "foto");
    }
    const method = String((input && input.paymentMethod) || "").toLowerCase();
    if (method !== "pix" && method !== "link") {
      throw fail("payment_method", "Escolha uma forma de pagamento: Pix ou link digital.", "paymentMethod");
    }
    if (record.associated) return current();

    const now = new Date().toISOString();
    record.formSubmitted = true;
    record.formSubmittedAt = now;
    record.formMode = "google";
    record.paymentMethod = method;
    record.paymentStatus = "pending";
    record.paymentStartedAt = now;
    record.paymentConfirmedAt = "";
    record.pixReceipt = null;
    record.updatedAt = now;
    users[email] = record;
    writeUsers(users);
    emit();
    return current();
  };

  /* Confirma o pagamento e libera a carteirinha:
     - Pix exige o comprovante (PDF/PNG) validado por processReceipt;
     - Link digital exige a confirmação explícita de que o pagamento foi feito. */
  const confirmPayment = (input) => {
    const { email, users, record } = requireSession();
    if (record.associated) return current();
    if (!(record.formSubmitted && dateFromValue(record.formSubmittedAt))) {
      throw fail("form_not_submitted", "Envie sua ficha e sua foto antes de confirmar o pagamento.", "form");
    }
    const method = record.paymentMethod === "pix" || record.paymentMethod === "link" ? record.paymentMethod : "";
    if (!method) {
      throw fail("payment_method", "Escolha uma forma de pagamento na ficha antes de pagar.", "paymentMethod");
    }
    if (method === "pix") {
      const receipt = normalizeReceipt(input && input.receipt);
      if (!receipt) {
        throw fail(
          "receipt_required",
          "Envie o comprovante do Pix em PDF ou PNG (até 5 MB) para liberar a carteirinha.",
          "receipt"
        );
      }
      record.pixReceipt = receipt;
    } else {
      if (!(input && input.confirmed === true)) {
        throw fail("payment_unconfirmed", "Confirme o pagamento no link digital para liberar a carteirinha.", "payment");
      }
      record.pixReceipt = null;
    }
    const nowDate = new Date();
    const now = nowDate.toISOString();
    const plan = planSettings();
    record.associated = true;
    record.associatedAt = now;
    record.paymentStatus = "paid";
    record.paymentConfirmedAt = now;
    record.paymentKind = "membership";
    record.paymentPrice = method === "link" ? plan.linkPrice : plan.pixPrice;
    record.validUntil = isoDate(addMonths(nowDate, planFromNote(plan.note).months));
    record.renewalPending = null;
    record.updatedAt = now;
    users[email] = record;
    writeUsers(users);
    emit();
    return current();
  };

  /* ---------- Reassociação (renovação da assinatura) ---------- */
  const startRenewal = (input) => {
    const method = String((input && input.method) || "").toLowerCase();
    if (method !== "pix" && method !== "link") {
      throw fail("renewal_method", "Escolha Pix ou link digital para a reassociação.", "renewalMethod");
    }
    const { email, users, record } = requireSession();
    if (!record.associated || !dateFromValue(record.associatedAt)) {
      throw fail("not_associated", "Sua assinatura ainda não está ativa. Assine primeiro para depois reassociar.", "renewal");
    }
    const now = new Date().toISOString();
    record.renewalPending = { method, startedAt: now };
    record.updatedAt = now;
    users[email] = record;
    writeUsers(users);
    emit();
    return current();
  };

  const cancelRenewal = () => {
    const { email, users, record } = requireSession();
    record.renewalPending = null;
    record.updatedAt = new Date().toISOString();
    users[email] = record;
    writeUsers(users);
    emit();
    return current();
  };

  /* Confirma a reassociação e estende a validade a partir do fim atual
     (ou de hoje, se a carteirinha já venceu). */
  const confirmRenewal = (input) => {
    const { email, users, record } = requireSession();
    if (!record.associated || !dateFromValue(record.associatedAt)) {
      throw fail("not_associated", "Sua assinatura ainda não está ativa. Assine primeiro para depois reassociar.", "renewal");
    }
    const pending = record.renewalPending && typeof record.renewalPending === "object" ? record.renewalPending : null;
    const method = pending && (pending.method === "pix" || pending.method === "link") ? pending.method : "";
    if (!method) {
      throw fail(
        "renewal_not_started",
        "Escolha a forma de pagamento da reassociação antes de confirmar.",
        "renewal"
      );
    }

    let receipt = null;
    if (method === "pix") {
      receipt = normalizeReceipt(input && input.receipt);
      if (!receipt) {
        throw fail(
          "receipt_required",
          "Envie o comprovante do Pix em PDF ou PNG (até 5 MB) para concluir a reassociação.",
          "receipt"
        );
      }
    } else if (!(input && input.confirmed === true)) {
      throw fail(
        "payment_unconfirmed",
        "Confirme o pagamento no link digital para concluir a reassociação.",
        "payment"
      );
    }

    const nowDate = new Date();
    const now = nowDate.toISOString();
    const plan = planSettings();
    const currentValidity = validityFromRecord(record, plan.note);
    const currentEnd = currentValidity ? dateFromValue(currentValidity.iso) : null;
    const base = currentEnd && currentEnd.getTime() > nowDate.getTime() ? currentEnd : nowDate;

    record.validUntil = isoDate(addMonths(base, planFromNote(plan.note).months));
    record.renewalCount = Math.max(0, parseInt(record.renewalCount, 10) || 0) + 1;
    record.lastRenewalAt = now;
    record.renewalPending = null;
    record.paymentKind = "renewal";
    record.paymentMethod = method;
    record.paymentStatus = "paid";
    record.paymentConfirmedAt = now;
    record.paymentPrice = method === "link" ? plan.renewalLinkPrice : plan.renewalPixPrice;
    record.pixReceipt = receipt;
    record.updatedAt = now;
    users[email] = record;
    writeUsers(users);
    emit();
    return current();
  };

  /* ---------- Comprovante Pix: PDF ou PNG (até 5 MB) ---------- */
  const readFileBytes = async (file) => {
    if (typeof file.arrayBuffer === "function") {
      return new Uint8Array(await file.arrayBuffer());
    }
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(new Uint8Array(reader.result));
      reader.onerror = () => reject(new Error("read"));
      reader.readAsArrayBuffer(file);
    });
  };

  const isPdfBytes = (bytes) =>
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d;

  const isPngBytes = (bytes) =>
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;

  const bytesToHex = (bytes) => {
    let hex = "";
    bytes.forEach((byte) => {
      hex += byte.toString(16).padStart(2, "0");
    });
    return hex;
  };

  const processReceipt = async (file) => {
    if (!file) throw fail("receipt_missing", "Escolha o comprovante do Pix em PDF ou PNG.", "receipt");
    const name = normalizeSpaces(file.name || "").slice(0, 180);
    const extension = /\.pdf$/i.test(name) ? "pdf" : /\.png$/i.test(name) ? "png" : "";
    const declared = String(file.type || "").toLowerCase();
    let kind = "";
    if (declared === "application/pdf") kind = "pdf";
    else if (declared === "image/png") kind = "png";
    else if (!declared || declared === "application/octet-stream") kind = extension;
    if (!kind) {
      throw fail("receipt_type", "O comprovante precisa ser um arquivo PDF ou PNG.", "receipt");
    }
    const size = Number(file.size) || 0;
    if (size <= 0) throw fail("receipt_empty", "O arquivo escolhido está vazio. Escolha outro comprovante.", "receipt");
    if (size > RECEIPT_MAX_BYTES) {
      throw fail("receipt_too_large", "O comprovante pode ter no máximo 5 MB.", "receipt");
    }

    let bytes;
    try {
      bytes = await readFileBytes(file);
    } catch (_) {
      throw fail("receipt_read", "Não consegui ler esse arquivo. Tente escolher o comprovante de novo.", "receipt");
    }

    const pdf = isPdfBytes(bytes);
    const png = isPngBytes(bytes);
    if (!pdf && !png) {
      throw fail(
        "receipt_invalid",
        "Esse arquivo não parece ser um PDF ou PNG válido. Escolha o comprovante original.",
        "receipt"
      );
    }
    const mime = pdf ? "application/pdf" : "image/png";

    let digest = "";
    if (cryptoAvailable()) {
      try {
        const hash = await window.crypto.subtle.digest("SHA-256", bytes);
        digest = bytesToHex(new Uint8Array(hash));
      } catch (_) {
        digest = "";
      }
    }

    return {
      name: name || (pdf ? "comprovante.pdf" : "comprovante.png"),
      mime,
      size,
      uploadedAt: new Date().toISOString(),
      digest,
    };
  };

  /* ---------- Envio do comprovante ao Apps Script (Google Drive) ---------- */
  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || "");
        const comma = result.indexOf(",");
        resolve(comma >= 0 ? result.slice(comma + 1) : result);
      };
      reader.onerror = () => reject(new Error("read"));
      reader.readAsDataURL(file);
    });

  const uploadReceipt = async (file, receipt, options) => {
    const user = current();
    if (!user) throw fail("no_session", "Entre na sua conta para enviar o comprovante.", "auth");
    const data = normalizeReceipt(receipt);
    if (!data || !file) {
      throw fail("receipt_required", "Escolha o comprovante do Pix em PDF ou PNG antes de confirmar.", "receipt");
    }
    const url = receiptUploadUrl();
    if (!url) {
      throw fail(
        "receipt_upload_missing",
        "O envio de comprovantes ao Google Drive ainda não está configurado. Fale com a diretoria.",
        "receipt"
      );
    }

    let base64 = "";
    try {
      base64 = await fileToBase64(file);
    } catch (_) {
      throw fail("receipt_read", "Não consegui ler o comprovante neste navegador. Escolha o arquivo de novo.", "receipt");
    }

    const plan = planSettings();
    const kind = options && options.kind === "renewal" ? "renewal" : "membership";
    const price = kind === "renewal" ? plan.renewalPixPrice : plan.pixPrice;
    const planLabel = [price, plan.note].filter(Boolean).join(" · ");
    const profile = user.profile || {};
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? window.setTimeout(() => controller.abort(), 90000) : 0;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "uploadReceipt",
          file: base64,
          mimeType: data.mime,
          nome: profile.nome || "",
          cpf: profile.cpf || "",
          ra: profile.ra || "",
          email: user.email || "",
          plan: kind === "renewal" ? `Reassociação · ${planLabel}` : planLabel,
          kind,
          digest: data.digest || "",
          uploadedAt: data.uploadedAt || new Date().toISOString(),
        }),
        signal: controller ? controller.signal : undefined,
      });

      if (!response.ok) throw fail("receipt_http", "O serviço de envio respondeu com erro. Tente novamente em instantes.", "receipt");

      let payload;
      try {
        payload = await response.json();
      } catch (_) {
        throw fail("receipt_response", "O envio ao Google Drive respondeu em um formato inesperado. Tente novamente.", "receipt");
      }

      if (!payload || payload.ok !== true || !payload.id) {
        const code = payload && payload.error ? String(payload.error) : "receipt_response";
        throw fail(code, receiptUploadErrorMessage({ code }), "receipt");
      }

      return { id: String(payload.id), name: String(payload.name || "") };
    } catch (error) {
      if (error && (error.code || error.name === "AbortError")) throw error;
      throw fail("receipt_network", "Não consegui falar com o envio do Google Drive. Verifique sua internet e tente novamente.", "receipt");
    } finally {
      if (timer) window.clearTimeout(timer);
    }
  };

  const receiptUploadErrorMessage = (error) => {
    if (!error) return "Não foi possível enviar o comprovante ao Google Drive. Tente novamente.";
    if (error.name === "AbortError") {
      return "O envio do comprovante demorou demais. Confira sua conexão e tente novamente.";
    }
    const messages = {
      read: "Não consegui ler o comprovante neste navegador. Escolha o arquivo de novo.",
      receipt_read: "Não consegui ler o comprovante neste navegador. Escolha o arquivo de novo.",
      receipt_upload_missing:
        "O envio de comprovantes ao Google Drive ainda não está configurado. Fale com a diretoria.",
      receipt_network: "Não consegui falar com o envio do Google Drive. Verifique sua internet e tente novamente.",
      receipt_http: "O serviço de envio respondeu com erro. Tente novamente em instantes.",
      receipt_response: "O envio ao Google Drive respondeu em um formato inesperado. Tente novamente.",
      tipo_invalido: "O Drive recusou o formato do arquivo. Envie o comprovante em PDF ou PNG.",
      conteudo_invalido: "O arquivo não parece ser um comprovante PNG ou PDF válido. Escolha o original.",
      arquivo_vazio: "O arquivo chegou vazio ao Drive. Escolha o comprovante de novo.",
      arquivo_grande: "O comprovante passa de 5 MB. Reduza o arquivo e tente novamente.",
      acao_invalida: "O envio ao Drive recusou a solicitação. Avise a diretoria.",
      falha: "Não foi possível salvar o comprovante no Drive agora. Tente novamente em instantes.",
    };
    return messages[error.code] || "Não foi possível enviar o comprovante ao Google Drive. Tente novamente.";
  };

  /* ---------- Foto: validação + otimização para a carteirinha ---------- */
  const isLikelyImage = (file) => {
    const type = String(file.type || "").toLowerCase();
    if (type.startsWith("image/")) return true;
    if (!type && /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(String(file.name || ""))) return true;
    return false;
  };

  const decodePhoto = async (file) => {
    if ("createImageBitmap" in window) {
      try {
        return await window.createImageBitmap(file, { imageOrientation: "from-image" });
      } catch (_) {
        try {
          return await window.createImageBitmap(file);
        } catch (_) {
          /* tenta pelo elemento de imagem abaixo */
        }
      }
    }
    return await new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("decode"));
      };
      image.src = url;
    });
  };

  const processPhoto = async (file) => {
    if (!file) throw fail("photo_missing", "Escolha uma foto para enviar.", "foto");
    if (!isLikelyImage(file)) {
      throw fail("photo_type", "Escolha um arquivo de imagem (JPG, PNG ou WebP).", "foto");
    }
    if (typeof file.size === "number" && file.size > PHOTO_MAX_BYTES) {
      throw fail("photo_too_large", "A foto precisa ter no máximo 100 MB.", "foto");
    }
    if (typeof file.size === "number" && file.size <= 0) {
      throw fail("photo_empty", "O arquivo escolhido está vazio. Escolha outra foto.", "foto");
    }

    let source;
    try {
      source = await decodePhoto(file);
    } catch (_) {
      throw fail(
        "photo_decode",
        "Não consegui abrir essa foto neste navegador. Use JPG, PNG ou WebP (se veio de iPhone em HEIC, converta ou tire um print antes).",
        "foto"
      );
    }

    const width = Number(source.width || source.naturalWidth || 0);
    const height = Number(source.height || source.naturalHeight || 0);
    if (!width || !height) {
      if (typeof source.close === "function") source.close();
      throw fail("photo_decode", "Não consegui ler as dimensões dessa foto. Escolha outra imagem.", "foto");
    }

    try {
      const side = Math.min(width, height);
      const sx = Math.max(0, (width - side) / 2);
      const sy = Math.max(0, (height - side) / 2);
      const canvas = document.createElement("canvas");
      canvas.width = PHOTO_SIZE;
      canvas.height = PHOTO_SIZE;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas");
      ctx.fillStyle = "#ece9e2";
      ctx.fillRect(0, 0, PHOTO_SIZE, PHOTO_SIZE);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(source, sx, sy, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE);

      let quality = 0.86;
      let dataUrl = canvas.toDataURL("image/jpeg", quality);
      while (dataUrl.length > PHOTO_MAX_DATA_CHARS && quality > 0.5) {
        quality -= 0.08;
        dataUrl = canvas.toDataURL("image/jpeg", quality);
      }
      if (!dataUrl.startsWith("data:image/jpeg") || dataUrl.length > PHOTO_MAX_DATA_CHARS) {
        throw new Error("encode");
      }
      return {
        dataUrl,
        width: PHOTO_SIZE,
        height: PHOTO_SIZE,
        originalBytes: Number(file.size) || 0,
        originalName: String(file.name || "foto"),
      };
    } catch (_) {
      throw fail("photo_process", "Não consegui preparar essa foto. Tente outra imagem (JPG, PNG ou WebP).", "foto");
    } finally {
      if (source && typeof source.close === "function") source.close();
    }
  };

  /* ---------- Observadores ---------- */
  const onChange = (listener) => {
    if (typeof listener !== "function") return () => {};
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  window.addEventListener("storage", (event) => {
    if (event.key === USERS_KEY || event.key === SESSION_KEY || event.key === null) emit();
  });

  /* ---------- API ---------- */
  window.AAAMEDFB_AUTH = Object.freeze({
    STORAGE_KEYS: Object.freeze({ users: USERS_KEY, session: SESSION_KEY }),
    AUTH_EVENT,
    PHOTO_MAX_BYTES,
    PHOTO_MAX_MB,
    PHOTO_SIZE,
    RECEIPT_MAX_BYTES,
    RECEIPT_MAX_MB,
    PASSWORD_MIN,
    PASSWORD_MAX,
    PAYMENT_METHODS: Object.freeze(["pix", "link"]),
    secure: cryptoAvailable,
    secureMessage: SECURE_MESSAGE,

    signup,
    login,
    logout,
    current,

    saveProfile,
    setPhoto,
    submitAssociation,
    confirmPayment,
    startRenewal,
    cancelRenewal,
    confirmRenewal,
    processPhoto,
    processReceipt,
    uploadReceipt,
    receiptUploadErrorMessage,
    receiptUploadUrl,

    onChange,
    isValidEmail,
    isValidCpf,
    isValidName,
    isValidRa,
    isStrongPassword,
    passwordChecks,
    validateProfile,

    cpfDigits,
    raDigits,
    maskCpf,
    formatCpf,
    normalizeSpaces,
    normalizeEmail,
    formatDateBR,
    validityOf,
    planSettings,
  });
})();
