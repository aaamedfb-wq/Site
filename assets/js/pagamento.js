/* =========================================================
   Sanguinária · AAAMEDFB — Aba de pagamento da assinatura
   ---------------------------------------------------------
   • Exige conta de membro com a ficha já enviada.
   • Pix: mostra a chave e o valor; a carteirinha só é liberada
     depois de anexar o comprovante em PDF ou PNG (validado no
     navegador com tipo, tamanho, assinatura do arquivo e SHA-256)
     e enviá-lo ao Web App do Apps Script, que salva o arquivo na
     pasta do Google Drive da diretoria.
   • Link digital: abre o InfinitePay em outra aba e libera a
     carteirinha quando o associado confirma que já pagou.
   • Sem backend próprio: só ficam no localStorage deste navegador
     os metadados do comprovante (nome, tamanho, data, hash e ID
     do arquivo no Drive). A diretoria confere a planilha, a pasta
     do Drive e o recebimento.
   ========================================================= */
(() => {
  "use strict";

  const auth = window.AAAMEDFB_AUTH;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  };

  const gate = $("#paymentGate");
  const area = $("#paymentArea");

  if (!auth) {
    if (gate) {
      gate.hidden = false;
      const title = $("[data-pay-gate-title]", gate);
      const text = $("[data-pay-gate-text]", gate);
      const actions = $(".gate-actions", gate);
      if (title) title.textContent = "Contas indisponíveis";
      if (text) text.textContent = "Não foi possível carregar o sistema de contas neste navegador. Recarregue a página para continuar.";
      if (actions) actions.hidden = true;
    }
    return;
  }

  /* ---------- Conteúdo do site (publicado + rascunho local v2) ---------- */
  const DEFAULTS = {
    email: "contato@aaamedfb.com.br",
    instagram: "aaamedfb",
    shopNote: "Pedidos on-line · Retirada na faculdade",
    memberPrice: "R$ 65,00",
    memberPriceNote: "por semestre",
    memberPixKey: "",
    memberPixName: "",
    memberPaymentLink: "https://link.infinitepay.io/vinibaggio/VC1DLUMtSQ-nJjKjQaRES-130,00",
    memberReceiptUploadUrl: "",
  };

  const readDraftSettings = () => {
    try {
      const raw = localStorage.getItem("aaamedfb-conteudo");
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && parsed.version === 2 && parsed.settings) return parsed.settings;
    } catch (_) {
      /* sem rascunho local */
    }
    return null;
  };

  const BASE = window.AAAMEDFB_CONTENT && typeof window.AAAMEDFB_CONTENT === "object" ? window.AAAMEDFB_CONTENT : {};
  const baseSettings = BASE.settings || {};
  const settings = Object.assign({}, DEFAULTS, baseSettings, readDraftSettings() || {});
  /* Rascunho antigo sem a URL do Apps Script não pode desligar o envio publicado. */
  if (!String(settings.memberReceiptUploadUrl || "").trim() && baseSettings.memberReceiptUploadUrl) {
    settings.memberReceiptUploadUrl = baseSettings.memberReceiptUploadUrl;
  }

  const contactEmail = () => String(settings.email || "").trim() || DEFAULTS.email;
  const httpUrl = (value) => {
    const url = String(value || "").trim();
    if (/^https?:\/\/\S+$/i.test(url)) return url;
    return "";
  };
  const payLinkUrl = () => httpUrl(settings.memberPaymentLink);
  const receiptUploadUrl = () => auth.receiptUploadUrl();
  const pixKeyValue = () => String(settings.memberPixKey || "").trim();
  const pixNameValue = () => String(settings.memberPixName || "").trim();

  const planLabelOf = (user, method, kind) => {
    const plan = (user && user.plan) || {};
    const price =
      kind === "renewal"
        ? method === "link"
          ? plan.renewalLinkPrice
          : plan.renewalPixPrice
        : method === "link"
          ? plan.linkPrice
          : method === "pix"
            ? plan.pixPrice
            : plan.price;
    return [price, plan.note].filter(Boolean).join(" · ") || "Assinatura Sanguinária";
  };

  const paymentMethodLabel = (method, kind) => {
    const base = method === "pix" ? "Pix" : method === "link" ? "Link digital" : "Assinatura confirmada";
    return kind === "renewal" ? `Reassociação · ${base}` : base;
  };

  const formatFileSize = (bytes) => {
    const size = Number(bytes) || 0;
    if (size >= 1024 * 1024) {
      return `${(size / (1024 * 1024)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
    }
    if (size >= 1024) return `${Math.round(size / 1024)} KB`;
    return `${size} B`;
  };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Elementos ---------- */
  const el = {
    /* gate */
    gateTitle: $("[data-pay-gate-title]", gate || document),
    gateText: $("[data-pay-gate-text]", gate || document),
    gateAccount: $("[data-pay-gate-account]", gate || document),
    gateEmail: $("[data-pay-gate-email]", gate || document),
    gateCta: $("[data-pay-gate-cta]", gate || document),
    gateCtaLabel: $("[data-pay-gate-cta-label]", gate || document),
    gateLogout: $("[data-logout]", gate || document),
    gateHint: $("[data-pay-gate-hint]", gate || document),

    /* cabeçalho da área */
    name: $("[data-pay-name]", area || document),
    plan: $("[data-pay-plan]", area || document),
    method: $("[data-pay-method]", area || document),

    /* sucesso */
    successSection: $("[data-pay-success]", area || document),
    successTitle: $("[data-pay-success-title]", area || document),
    successText: $("[data-pay-success-text]", area || document),
    successBox: $("[data-pay-success-box]", area || document),

    /* Pix */
    pixSection: $('[data-pay-panel="pix"]', area || document),
    pixPlan: $("[data-pay-pix-plan]", area || document),
    pixReady: $("[data-pay-pix-ready]", area || document),
    pixKey: $("[data-pay-pix-key]", area || document),
    pixCopy: $("[data-pay-pix-copy]", area || document),
    pixName: $("[data-pay-pix-name]", area || document),
    pixValue: $("[data-pay-pix-value]", area || document),
    pixMissing: $("[data-pay-pix-missing]", area || document),
    copyStatus: $("[data-pay-copy-status]", area || document),
    receiptForm: $("[data-pay-receipt-form]", area || document),
    receiptInput: $("[data-pay-receipt-input]", area || document),
    receiptUploadMissing: $("[data-pay-upload-missing]", area || document),
    receiptTrigger: $("[data-pay-receipt-trigger]", area || document),
    receiptFile: $("[data-pay-receipt-file]", area || document),
    receiptErr: $("#pay-receipt-err", area || document),
    receiptSelected: $("[data-pay-receipt-selected]", area || document),
    receiptName: $("[data-pay-receipt-name]", area || document),
    receiptMeta: $("[data-pay-receipt-meta]", area || document),
    receiptSubmit: $("[data-pay-receipt-submit]", area || document),
    receiptSubmitLabel: $("[data-pay-receipt-submit-label]", area || document),
    receiptSubmitError: $("[data-pay-receipt-error]", area || document),

    /* Link digital */
    linkSection: $('[data-pay-panel="link"]', area || document),
    linkPlan: $("[data-pay-link-plan]", area || document),
    linkValue: $("[data-pay-link-value]", area || document),
    linkPay: $("[data-pay-link]", area || document),
    linkConfirm: $("[data-pay-confirm-link]", area || document),
    linkConfirmLabel: $("[data-pay-confirm-label]", area || document),
    linkError: $("[data-pay-link-error]", area || document),
    linkMissing: $("[data-pay-link-missing]", area || document),
  };

  const RECEIPT_SUBMIT_IDLE = "Enviar comprovante e liberar carteirinha";
  const LINK_CONFIRM_IDLE = "Já paguei — liberar minha carteirinha";

  let loadedEmail = null;
  let selectedReceipt = null;
  let selectedReceiptFile = null;
  let receiptBusy = false;
  let confirming = false;

  /* ---------- Utilidades de interface ---------- */
  const setText = (node, value) => {
    if (node) node.textContent = value;
  };

  const setErrorBox = (node, message) => {
    if (!node) return;
    node.textContent = message || "";
    node.hidden = !message;
  };

  const clearReceiptErrors = () => {
    setErrorBox(el.receiptErr, "");
    setErrorBox(el.receiptSubmitError, "");
  };

  const updateReceiptSubmit = () => {
    if (!el.receiptSubmit) return;
    el.receiptSubmit.disabled = confirming || receiptBusy || !selectedReceipt;
    el.receiptSubmit.setAttribute("aria-busy", String(confirming));
    if (el.receiptSubmitLabel) {
      el.receiptSubmitLabel.textContent = confirming ? "Enviando comprovante ao Drive…" : RECEIPT_SUBMIT_IDLE;
    }
  };

  const resetReceiptUI = () => {
    selectedReceipt = null;
    selectedReceiptFile = null;
    receiptBusy = false;
    if (el.receiptInput) {
      el.receiptInput.value = "";
      el.receiptInput.disabled = false;
    }
    if (el.receiptTrigger) {
      el.receiptTrigger.disabled = false;
      el.receiptTrigger.textContent = "Escolher comprovante";
    }
    if (el.receiptFile) el.receiptFile.textContent = "Nenhum arquivo escolhido";
    if (el.receiptSelected) el.receiptSelected.hidden = true;
    setText(el.receiptName, "");
    setText(el.receiptMeta, "");
    clearReceiptErrors();
    updateReceiptSubmit();
  };

  const setCopyStatus = (message) => setText(el.copyStatus, message || "");

  const updateLinkConfirm = () => {
    if (!el.linkConfirm) return;
    const hasLink = Boolean(payLinkUrl());
    el.linkConfirm.disabled = !hasLink || confirming;
    el.linkConfirm.setAttribute("aria-busy", String(confirming));
    if (el.linkConfirmLabel) {
      el.linkConfirmLabel.textContent = confirming
        ? "Confirmando pagamento…"
        : hasLink
          ? LINK_CONFIRM_IDLE
          : "Link digital indisponível";
    }
  };

  const fillContactFallback = (node, message, action) => {
    if (!node) return;
    node.replaceChildren();
    const email = contactEmail();
    if (!action) {
      node.textContent = message;
      return;
    }
    const [before, after] = message.split("{email}");
    if (before) node.append(document.createTextNode(before));
    const link = make("a", "paybox-inline-link", email);
    link.href = `mailto:${email}`;
    node.append(link);
    if (after) node.append(document.createTextNode(after));
  };

  /* ---------- Gate (sem sessão / sem ficha / sem forma de pagamento) ---------- */
  const showGate = ({ title, text, hint, ctaHref, ctaLabel, accountEmail }) => {
    if (area) area.hidden = true;
    if (!gate) return;
    setText(el.gateTitle, title);
    setText(el.gateText, text);
    setText(el.gateHint, hint);
    if (el.gateCta) {
      el.gateCta.href = ctaHref;
      setText(el.gateCtaLabel, ctaLabel);
    }
    if (el.gateAccount) el.gateAccount.hidden = !accountEmail;
    setText(el.gateEmail, accountEmail || "—");
    if (el.gateLogout) el.gateLogout.hidden = !accountEmail;
    gate.hidden = false;
    document.title = "Pagamento da assinatura — Sanguinária · AAAMEDFB";
  };

  /* ---------- Painéis da área de pagamento ---------- */
  const setPanel = (mode) => {
    if (area) area.hidden = !mode;
    if (mode && gate) gate.hidden = true;
    if (!area) return;
    $$("[data-pay-panel]", area).forEach((panel) => {
      panel.hidden = panel.dataset.payPanel !== mode;
    });
    if (el.successSection) el.successSection.hidden = mode !== "success";
  };

  const fillHead = (user) => {
    const name = (user.profile && user.profile.nome) || "Associado";
    setText(el.name, name.split(/\s+/)[0] || "associado");
    setText(el.plan, planLabelOf(user, user.paymentMethod, user.paymentKind));
    setText(el.method, paymentMethodLabel(user.paymentMethod, user.paymentKind));
  };

  const buildPaidSummary = (user) => {
    const container = el.successBox;
    if (!container) return;
    container.replaceChildren();
    const paidPlan =
      [user.paymentPrice, user.plan && user.plan.note].filter(Boolean).join(" · ") ||
      planLabelOf(user, user.paymentMethod, user.paymentKind);
    container.append(
      make(
        "p",
        "paybox-kicker",
        `${user.paymentKind === "renewal" ? "Reassociação confirmada" : "Pagamento confirmado"} · ${paidPlan}`
      )
    );
    container.append(make("p", "paybox-label", paymentMethodLabel(user.paymentMethod, user.paymentKind)));
    const confirmedAt = user.paymentConfirmedAt || user.associatedAt;
    container.append(
      make(
        "p",
        "paybox-text",
        `${user.paymentKind === "renewal" ? "Reassociação confirmada em" : "Pagamento confirmado em"} ${auth.formatDateBR(confirmedAt)}.`
      )
    );
    if (user.paymentMethod === "pix") {
      const receipt = user.pixReceipt;
      if (receipt) {
        container.append(
          make(
            "p",
            "paybox-meta",
            `Comprovante: ${receipt.name} · ${formatFileSize(receipt.size)} · enviado em ${auth.formatDateBR(receipt.uploadedAt)}`
          )
        );
        if (receipt.digest) {
          container.append(make("p", "paybox-meta", `SHA-256 do comprovante: ${receipt.digest.slice(0, 16)}…`));
        }
        container.append(
          make(
            "p",
            "paybox-meta",
            receipt.driveId
              ? "Comprovante salvo na pasta do Google Drive da diretoria."
              : "Comprovante validado neste navegador."
          )
        );
      } else {
        container.append(make("p", "paybox-meta", "Comprovante Pix enviado."));
      }
    } else if (user.paymentMethod === "link") {
      container.append(make("p", "paybox-meta", "Pagamento concluído pelo link digital."));
    }
    container.append(
      make(
        "p",
        "paybox-note",
        "A carteirinha fica salva neste navegador. A diretoria confere a ficha na planilha do Google Forms, os comprovantes na pasta do Drive e o pagamento no Pix ou no InfinitePay."
      )
    );
  };

  const renderSuccess = (user) => {
    const name = (user.profile && user.profile.nome) || "Associado";
    const firstName = name.split(/\s+/)[0] || "associado";
    setText(el.successTitle, `Carteirinha liberada, ${firstName}!`);
    setText(
      el.successText,
      user.paymentKind === "renewal"
        ? `Reassociação confirmada. Sua carteirinha foi renovada e é válida até ${auth.formatDateBR(user.validity && user.validity.iso)}.`
        : "Sua ficha já está na planilha do Google Forms e o pagamento foi confirmado. Sua carteirinha digital de associado já está disponível na área do associado."
    );
    buildPaidSummary(user);
  };

  const renderPixPanel = (user) => {
    const planLabel = planLabelOf(user, "pix");
    setText(el.pixPlan, `Assinatura · ${planLabel}`);

    const key = pixKeyValue();
    const name = pixNameValue();
    if (el.pixReady) el.pixReady.hidden = !key;
    if (el.pixMissing) el.pixMissing.hidden = Boolean(key);
    setText(el.pixKey, key);
    if (el.pixName) {
      el.pixName.textContent = name ? `Recebedor: ${name}` : "";
      el.pixName.hidden = !name;
    }
    setText(el.pixValue, `Valor: ${planLabel}`);
    if (!key) {
      fillContactFallback(
        el.pixMissing,
        "A chave Pix ainda não foi configurada no site. Fale com a diretoria pelo e-mail {email} para receber a chave e depois envie o comprovante aqui.",
        true
      );
    }

    if (el.receiptUploadMissing) {
      const uploadReady = Boolean(receiptUploadUrl());
      el.receiptUploadMissing.hidden = uploadReady;
      if (!uploadReady) {
        fillContactFallback(
          el.receiptUploadMissing,
          "O envio automático do comprovante ao Google Drive ainda não foi configurado. Fale com a diretoria pelo e-mail {email} para enviar o comprovante e liberar a carteirinha.",
          true
        );
      }
    }
  };

  const renderLinkPanel = (user) => {
    const planLabel = planLabelOf(user, "link");
    setText(el.linkPlan, `Assinatura · ${planLabel}`);
    setText(el.linkValue, `Valor: ${planLabel}`);

    const url = payLinkUrl();
    if (el.linkPay) {
      if (url) {
        el.linkPay.href = url;
        el.linkPay.hidden = false;
      } else {
        el.linkPay.removeAttribute("href");
        el.linkPay.hidden = true;
      }
    }
    if (el.linkMissing) {
      el.linkMissing.hidden = Boolean(url);
      if (!url) {
        fillContactFallback(
          el.linkMissing,
          "O link de pagamento digital ainda não foi configurado. Fale com a diretoria pelo e-mail {email} para combinar o pagamento da assinatura.",
          true
        );
      }
    }
    updateLinkConfirm();
  };

  /* ---------- Estado geral ---------- */
  const refresh = () => {
    const user = auth.current();
    if (!user) {
      loadedEmail = null;
      confirming = false;
      resetReceiptUI();
      setCopyStatus("");
      setErrorBox(el.linkError, "");
      showGate({
        title: "Entre para pagar sua assinatura",
        text: "Entre com a mesma conta de membro que enviou a ficha para pagar a assinatura e liberar sua carteirinha digital.",
        hint: "A conta, a ficha e o pagamento ficam salvos neste navegador. Se ainda não tem conta, crie uma na tela de entrada.",
        ctaHref: "conta.html?next=pagamento.html",
        ctaLabel: "Entrar na minha conta",
        accountEmail: "",
      });
      return;
    }

    if (user.email !== loadedEmail) {
      loadedEmail = user.email;
      confirming = false;
      resetReceiptUI();
      setCopyStatus("");
      setErrorBox(el.linkError, "");
      $$("[data-logout]", area || document).forEach((button) => {
        button.hidden = false;
      });
    }

    const name = (user.profile && user.profile.nome) || "Associado";
    const firstName = name.split(/\s+/)[0] || "associado";

    if (user.associated) {
      fillHead(user);
      setPanel("success");
      renderSuccess(user);
      document.title = "Pagamento confirmado — Sanguinária · AAAMEDFB";
      return;
    }

    if (!user.formSubmitted || !user.paymentMethod) {
      setPanel(null);
      if (user.formSubmitted) {
        showGate({
          title: "Escolha a forma de pagamento",
          text: `Sua ficha já foi enviada, ${firstName}. Falta escolher entre Pix e link digital na ficha de assinatura para abrir o pagamento.`,
          hint: "Volte à seção “Assinatura de membro”, edite a ficha e selecione a forma de pagamento.",
          ctaHref: "index.html#membros",
          ctaLabel: "Escolher forma de pagamento",
          accountEmail: user.email,
        });
      } else {
        showGate({
          title: "Envie sua ficha primeiro",
          text: `Sua conta já está pronta, ${firstName}. Antes de pagar, preencha a ficha com foto e escolha a forma de pagamento (Pix ou link digital) na seção “Assinatura de membro”.`,
          hint: "Ao enviar a ficha, as respostas vão automaticamente para o Google Forms e a aba de pagamento abre em seguida.",
          ctaHref: "index.html#membros",
          ctaLabel: "Ir para a assinatura",
          accountEmail: user.email,
        });
      }
      return;
    }

    fillHead(user);
    if (user.paymentMethod === "pix") {
      setPanel("pix");
      renderPixPanel(user);
      updateReceiptSubmit();
    } else {
      setPanel("link");
      renderLinkPanel(user);
    }
    document.title = "Pagar assinatura — Sanguinária · AAAMEDFB";
  };

  const focusSuccess = () => {
    if (!el.successSection || el.successSection.hidden) return;
    try {
      area.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    } catch (_) {
      /* sem scroll suave */
    }
    if (!el.successTitle) return;
    try {
      el.successTitle.focus({ preventScroll: true });
    } catch (_) {
      try {
        el.successTitle.focus();
      } catch (_) {
        /* foco opcional */
      }
    }
  };

  /* ---------- Copiar chave Pix ---------- */
  const copyText = async (text) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {
      /* tenta o método antigo abaixo */
    }
    try {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.top = "-1000px";
      helper.style.opacity = "0";
      document.body.append(helper);
      helper.select();
      const ok = document.execCommand("copy");
      helper.remove();
      return ok;
    } catch (_) {
      return false;
    }
  };

  if (el.pixCopy) {
    el.pixCopy.addEventListener("click", async () => {
      const key = pixKeyValue();
      if (!key) return;
      const copied = await copyText(key);
      const button = el.pixCopy;
      button.textContent = copied ? "Copiado!" : "Copiar chave";
      setCopyStatus(
        copied
          ? "Chave Pix copiada."
          : "Não consegui copiar automaticamente. Selecione a chave e copie manualmente."
      );
      if (copied) {
        window.setTimeout(() => {
          button.textContent = "Copiar chave";
        }, 2200);
      }
    });
  }

  /* ---------- Comprovante Pix (PDF ou PNG, até 5 MB) ---------- */
  const describeReceipt = (receipt) => {
    const type = receipt.mime === "application/pdf" ? "PDF" : "PNG";
    const parts = [type, formatFileSize(receipt.size), `lido em ${auth.formatDateBR(receipt.uploadedAt)}`];
    if (receipt.digest) parts.push(`SHA-256 ${receipt.digest.slice(0, 16)}…`);
    return parts.join(" · ");
  };

  const handleReceiptFile = async (file) => {
    if (!file || receiptBusy || confirming) return;
    clearReceiptErrors();
    selectedReceipt = null;
    selectedReceiptFile = null;
    if (el.receiptSelected) el.receiptSelected.hidden = true;
    updateReceiptSubmit();

    receiptBusy = true;
    if (el.receiptInput) el.receiptInput.disabled = true;
    if (el.receiptTrigger) {
      el.receiptTrigger.disabled = true;
      el.receiptTrigger.textContent = "Lendo comprovante…";
    }
    if (el.receiptFile) el.receiptFile.textContent = "Verificando arquivo…";
    updateReceiptSubmit();

    try {
      const processed = await auth.processReceipt(file);
      if (!auth.current()) {
        refresh();
        return;
      }
      selectedReceipt = processed;
      selectedReceiptFile = file;
      if (el.receiptFile) el.receiptFile.textContent = processed.name;
      setText(el.receiptName, processed.name);
      setText(el.receiptMeta, describeReceipt(processed));
      if (el.receiptSelected) el.receiptSelected.hidden = false;
    } catch (error) {
      if (error && error.code === "no_session") {
        refresh();
        return;
      }
      selectedReceipt = null;
      selectedReceiptFile = null;
      if (el.receiptFile) el.receiptFile.textContent = "Nenhum arquivo escolhido";
      if (el.receiptSelected) el.receiptSelected.hidden = true;
      setErrorBox(
        el.receiptErr,
        (error && error.message) || "Não foi possível validar o comprovante. Escolha um PDF ou PNG de até 5 MB."
      );
    } finally {
      receiptBusy = false;
      if (el.receiptInput) {
        el.receiptInput.disabled = false;
        el.receiptInput.value = "";
      }
      if (el.receiptTrigger) {
        el.receiptTrigger.disabled = false;
        el.receiptTrigger.textContent = "Escolher comprovante";
      }
      updateReceiptSubmit();
    }
  };

  if (el.receiptTrigger && el.receiptInput) {
    el.receiptTrigger.addEventListener("click", () => {
      clearReceiptErrors();
      el.receiptInput.click();
    });
    el.receiptInput.addEventListener("change", () => {
      const file = el.receiptInput.files && el.receiptInput.files[0];
      if (file) handleReceiptFile(file);
    });
  }

  if (el.receiptForm) {
    el.receiptForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (confirming || receiptBusy) return;
      clearReceiptErrors();
      if (!selectedReceipt || !selectedReceiptFile) {
        setErrorBox(el.receiptErr, "Escolha o comprovante do Pix em PDF ou PNG antes de confirmar.");
        if (el.receiptTrigger) el.receiptTrigger.focus();
        return;
      }

      const uploadUrl = receiptUploadUrl();
      if (!uploadUrl) {
        setErrorBox(
          el.receiptSubmitError,
          `O envio de comprovantes ao Google Drive ainda não está configurado. Fale com a diretoria pelo e-mail ${contactEmail()} para enviar o comprovante e liberar a carteirinha.`
        );
        return;
      }

      confirming = true;
      updateReceiptSubmit();
      let confirmedNow = false;
      try {
        let uploaded;
        try {
          uploaded = await auth.uploadReceipt(selectedReceiptFile, selectedReceipt, { kind: "membership" });
        } catch (error) {
          if (error && error.code === "no_session") {
            refresh();
            return;
          }
          setErrorBox(el.receiptSubmitError, auth.receiptUploadErrorMessage(error));
          return;
        }

        try {
          auth.confirmPayment({
            receipt: Object.assign({}, selectedReceipt, {
              driveId: uploaded.id,
              driveName: uploaded.name,
            }),
          });
          confirmedNow = true;
        } catch (error) {
          if (error && error.code === "no_session") {
            refresh();
            return;
          }
          setErrorBox(
            el.receiptSubmitError,
            (error && error.message) || "Não foi possível confirmar o pagamento agora. Tente novamente."
          );
        }
      } finally {
        confirming = false;
        updateReceiptSubmit();
      }

      if (confirmedNow) {
        refresh();
        focusSuccess();
      }
    });
  }

  /* ---------- Link digital: já paguei ---------- */
  if (el.linkConfirm) {
    el.linkConfirm.addEventListener("click", () => {
      if (confirming) return;
      setErrorBox(el.linkError, "");
      if (!payLinkUrl()) {
        setErrorBox(el.linkError, `O link digital ainda não está configurado. Fale com a diretoria pelo e-mail ${contactEmail()}.`);
        return;
      }
      confirming = true;
      updateLinkConfirm();
      let confirmedNow = false;
      try {
        auth.confirmPayment({ confirmed: true });
        confirmedNow = true;
      } catch (error) {
        if (error && error.code === "no_session") {
          refresh();
          return;
        }
        setErrorBox(
          el.linkError,
          (error && error.message) || "Não foi possível confirmar o pagamento agora. Tente novamente."
        );
      } finally {
        confirming = false;
        updateLinkConfirm();
      }
      refresh();
      if (confirmedNow) focusSuccess();
    });
  }

  /* ---------- Sair da conta (gate e rodapé) ---------- */
  $$("[data-logout]").forEach((button) => {
    button.addEventListener("click", () => {
      try {
        auth.logout();
      } catch (_) {
        /* segue para o estado sem sessão */
      }
      refresh();
    });
  });

  /* ---------- Sincroniza com outras abas (storage / aaamedfb:auth) ---------- */
  auth.onChange(refresh);
  refresh();
})();
