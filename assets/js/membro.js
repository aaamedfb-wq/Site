/* =========================================================
   Sanguinária · AAAMEDFB — Área exclusiva do associado
   Só entra quem tem conta criada E associação concluída.
   Inclui a reassociação (renovação da validade) na própria área.
   Depende de assets/js/auth-core.js.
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

  const gate = $("#memberGate");
  const area = $("#memberArea");
  let redirecting = false;

  const redirectToLogin = () => {
    if (redirecting) return;
    redirecting = true;
    window.location.replace("conta.html?next=membro.html");
  };

  if (!auth) {
    if (gate) {
      gate.hidden = false;
      const title = $("#gate-title", gate);
      const text = $(".gate-text", gate);
      const actions = $(".gate-actions", gate);
      if (title) title.textContent = "Contas indisponíveis";
      if (text) text.textContent = "Não foi possível carregar o sistema de contas neste navegador. Recarregue a página.";
      if (actions) actions.hidden = true;
    }
    return;
  }

  const initialUser = auth.current();
  if (!initialUser) {
    redirectToLogin();
    return;
  }

  /* ---------- Conteúdo do site (publicado + rascunho local v2) ---------- */
  const DEFAULTS = {
    email: "contato@aaamedfb.com.br",
    instagram: "aaamedfb",
    shopNote: "Pedidos on-line · Retirada na faculdade",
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
  const settings = Object.assign({}, DEFAULTS, BASE.settings || {}, readDraftSettings() || {});

  /* ---------- Resumo do pagamento confirmado ---------- */
  const contactEmail = () => String(settings.email || "").trim() || DEFAULTS.email;
  const httpUrl = (value) => {
    const url = String(value || "").trim();
    return /^https?:\/\/\S+$/i.test(url) ? url : "";
  };

  const paymentMethodLabel = (method, kind) => {
    const base = method === "pix" ? "Pix" : method === "link" ? "Link digital" : "Assinatura confirmada";
    return kind === "renewal" ? `Reassociação · ${base}` : base;
  };

  const planLabelFor = (plan, method) => {
    const p = plan || {};
    const price = method === "link" ? p.linkPrice : method === "pix" ? p.pixPrice : p.price;
    return [price, p.note].filter(Boolean).join(" · ") || "Assinatura Sanguinária";
  };

  const planOptionsLabel = (plan) => {
    const p = plan || {};
    const parts = [];
    if (p.pixPrice) parts.push(`Pix ${p.pixPrice}`);
    if (p.linkPrice) parts.push(`Link ${p.linkPrice}`);
    return [parts.join(" · "), p.note].filter(Boolean).join(" · ") || "Assinatura Sanguinária";
  };

  const fillContactFallback = (node, message) => {
    if (!node) return;
    node.replaceChildren();
    const email = contactEmail();
    const [before, after] = String(message).split("{email}");
    if (before) node.append(document.createTextNode(before));
    const link = make("a", "paybox-inline-link", email);
    link.href = `mailto:${email}`;
    node.append(link);
    if (after) node.append(document.createTextNode(after));
  };

  const formatFileSize = (bytes) => {
    const size = Number(bytes) || 0;
    if (size >= 1024 * 1024) {
      return `${(size / (1024 * 1024)).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
    }
    if (size >= 1024) return `${Math.round(size / 1024)} KB`;
    return `${size} B`;
  };

  const buildPaymentSummary = (container, user) => {
    if (!container) return;
    container.replaceChildren();
    const fallbackPrice =
      user.paymentKind === "renewal"
        ? user.paymentMethod === "link"
          ? user.plan && user.plan.renewalLinkPrice
          : user.plan && user.plan.renewalPixPrice
        : user.paymentMethod === "link"
          ? user.plan && user.plan.linkPrice
          : user.plan && user.plan.pixPrice;
    const paidPrice = user.paymentPrice || fallbackPrice;
    const planLabel = [paidPrice, user.plan && user.plan.note].filter(Boolean).join(" · ") || planLabelFor(user.plan, user.paymentMethod);
    const kicker = user.paymentKind === "renewal" ? "Reassociação confirmada" : "Pagamento confirmado";
    container.append(make("p", "paybox-kicker", `${kicker} · ${planLabel}`));
    container.append(make("p", "paybox-label", paymentMethodLabel(user.paymentMethod, user.paymentKind)));
    const confirmedAt = user.paymentConfirmedAt || user.associatedAt;
    container.append(
      make(
        "p",
        "paybox-text",
        `${user.paymentKind === "renewal" ? "Reassociação confirmada em" : "Pagamento confirmado em"} ${auth.formatDateBR(confirmedAt)}.`
      )
    );
    if (user.paymentKind === "renewal" && user.validity) {
      container.append(make("p", "paybox-meta", `Nova validade: ${auth.formatDateBR(user.validity.iso)}.`));
    }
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
        "A diretoria confere a ficha na planilha do Google Forms, os comprovantes na pasta do Drive e o pagamento no Pix ou no InfinitePay. Em caso de dúvida, fale pelo e-mail cadastrado."
      )
    );
  };

  /* ---------- Referências da área do associado ---------- */
  let renderMember = null;

  if (area) {
    const refs = {
      firstName: $("[data-member-firstname]", area),
      photo: $("[data-member-photo]", area),
      photoEmpty: $("[data-member-photo-empty]", area),
      name: $("[data-member-name]", area),
      ra: $("[data-member-ra]", area),
      id: $("[data-member-id]", area),
      valid: $("[data-member-valid]", area),
      nome: $("[data-member-nome]", area),
      email: $("[data-member-email]", area),
      cpf: $("[data-member-cpf]", area),
      ra2: $("[data-member-ra2]", area),
      since: $("[data-member-since]", area),
      plan: $("[data-member-plan]", area),
      valid2: $("[data-member-valid2]", area),
      id2: $("[data-member-id2]", area),
      plan2: $("[data-member-plan2]", area),
      emailLink: $("[data-member-email-link]", area),
      paybox: $("[data-member-paybox]", area),
    };

    const setText = (el, value) => {
      if (el) el.textContent = value === undefined || value === null || value === "" ? "—" : String(value);
    };

    const renderUser = (user) => {
      const profile = user.profile || { nome: "", cpf: "", ra: "" };
      const name = profile.nome || "Associado da Alcateia";
      const firstName = name.split(/\s+/)[0] || "associado";
      const planLabel = planOptionsLabel(user.plan);
      const planPaid =
        [user.paymentPrice, user.plan && user.plan.note].filter(Boolean).join(" · ") ||
        planLabelFor(user.plan, user.paymentMethod);
      const validBR = user.validity ? auth.formatDateBR(user.validity.iso) : "—";
      const sinceBR = user.associatedAt ? auth.formatDateBR(user.associatedAt) : "—";
      const cpfBR = profile.cpf ? auth.formatCpf(profile.cpf) : "—";

      setText(refs.firstName, firstName);
      setText(refs.name, name);
      setText(refs.ra, profile.ra);
      setText(refs.id, user.memberId);
      setText(refs.valid, validBR);
      setText(refs.nome, name);
      setText(refs.email, user.email);
      setText(refs.cpf, cpfBR);
      setText(refs.ra2, profile.ra);
      setText(refs.since, sinceBR);
      setText(refs.plan, planLabel);
      setText(refs.valid2, validBR);
      setText(refs.id2, user.memberId);
      setText(refs.plan2, planPaid);

      if (refs.photo) {
        if (user.photo) {
          refs.photo.src = user.photo;
          refs.photo.alt = `Foto de ${name}`;
          refs.photo.hidden = false;
          if (refs.photoEmpty) refs.photoEmpty.hidden = true;
        } else {
          refs.photo.hidden = true;
          refs.photo.removeAttribute("src");
          refs.photo.alt = "";
          if (refs.photoEmpty) refs.photoEmpty.hidden = false;
        }
      }

      if (refs.emailLink) {
        const label = String(settings.email || "").trim() || "contato@aaamedfb.com.br";
        refs.emailLink.textContent = label;
        refs.emailLink.href = `mailto:${label}`;
      }

      if (refs.paybox) buildPaymentSummary(refs.paybox, user);
      renderRenewal(user);
    };

    renderMember = renderUser;

    /* ---------- Reassociação ---------- */
    const renewal = {
      section: $("#reassociacao", area),
      validity: $("[data-renewal-validity]", area),
      pixPrice: $("[data-renewal-pix-price]", area),
      linkPrice: $("[data-renewal-link-price]", area),
      radios: $$("[data-renewal-method]", area),
      pixPanel: $('[data-renewal-panel="pix"]', area),
      linkPanel: $('[data-renewal-panel="link"]', area),
      pixPlan: $("[data-renewal-pix-plan]", area),
      pixReady: $("[data-renewal-pix-ready]", area),
      pixKey: $("[data-renewal-pix-key]", area),
      pixName: $("[data-renewal-pix-name]", area),
      pixValue: $("[data-renewal-pix-value]", area),
      pixMissing: $("[data-renewal-pix-missing]", area),
      copy: $("[data-renewal-pix-copy]", area),
      copyStatus: $("[data-renewal-copy-status]", area),
      receiptForm: $("[data-renewal-receipt-form]", area),
      receiptInput: $("[data-renewal-receipt-input]", area),
      receiptTrigger: $("[data-renewal-receipt-trigger]", area),
      receiptFile: $("[data-renewal-receipt-file]", area),
      receiptErr: $("[data-renewal-receipt-err]", area),
      receiptSelected: $("[data-renewal-receipt-selected]", area),
      receiptName: $("[data-renewal-receipt-name]", area),
      receiptMeta: $("[data-renewal-receipt-meta]", area),
      receiptSubmit: $("[data-renewal-receipt-submit]", area),
      receiptSubmitLabel: $("[data-renewal-receipt-submit-label]", area),
      uploadMissing: $("[data-renewal-upload-missing]", area),
      link: $("[data-renewal-link]", area),
      linkMissing: $("[data-renewal-link-missing]", area),
      confirm: $("[data-renewal-confirm]", area),
      confirmLabel: $("[data-renewal-confirm-label]", area),
      error: $("[data-renewal-error]", area),
      actions: $("[data-renewal-actions]", area),
      cancel: $("[data-renewal-cancel]", area),
      status: $("[data-renewal-status]", area),
    };

    let renewalSelected = null;
    let renewalFile = null;
    let renewalBusy = false;
    let renewalNotice = "";

    const renewalMethod = (user) => {
      const pending = user && user.renewal && user.renewal.pending;
      return pending && (pending.method === "pix" || pending.method === "link") ? pending.method : "";
    };

    const renewalPlanLabel = (user, method) => {
      const plan = (user && user.plan) || {};
      const price = method === "link" ? plan.renewalLinkPrice : plan.renewalPixPrice;
      return [price, plan.note].filter(Boolean).join(" · ") || "Reassociação";
    };

    const setRenewalError = (message) => {
      if (!renewal.error) return;
      renewal.error.textContent = message || "";
      renewal.error.hidden = !message;
    };

    const setRenewalStatus = (message) => {
      if (renewal.status) renewal.status.textContent = message || "";
    };

    const updateRenewalControls = () => {
      const user = auth.current();
      const method = renewalMethod(user);
      const plan = (user && user.plan) || {};
      const linkUrl = httpUrl(plan.renewalPaymentLink || settings.memberRenewalPaymentLink);
      const ready = Boolean(renewalSelected && renewalFile);

      if (renewal.receiptSubmit) {
        renewal.receiptSubmit.disabled = renewalBusy || method !== "pix" || !ready;
        renewal.receiptSubmit.setAttribute("aria-busy", String(renewalBusy));
      }
      if (renewal.receiptSubmitLabel) {
        renewal.receiptSubmitLabel.textContent = renewalBusy
          ? "Enviando comprovante…"
          : "Enviar comprovante e renovar";
      }
      if (renewal.confirm) {
        renewal.confirm.disabled = renewalBusy || method !== "link" || !linkUrl;
        renewal.confirm.setAttribute("aria-busy", String(renewalBusy));
      }
      if (renewal.confirmLabel) {
        renewal.confirmLabel.textContent = renewalBusy
          ? "Confirmando reassociação…"
          : linkUrl
            ? "Já paguei — renovar carteirinha"
            : "Link da reassociação indisponível";
      }
    };

    const describeRenewalReceipt = (receipt) => {
      const type = receipt.mime === "application/pdf" ? "PDF" : "PNG";
      const parts = [type, formatFileSize(receipt.size), `lido em ${auth.formatDateBR(receipt.uploadedAt)}`];
      if (receipt.digest) parts.push(`SHA-256 ${receipt.digest.slice(0, 16)}…`);
      return parts.join(" · ");
    };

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

    function renderRenewal(user) {
      if (!renewal.section) return;
      const plan = user.plan || {};
      const method = renewalMethod(user);
      const validBR = user.validity ? auth.formatDateBR(user.validity.iso) : "—";

      setText(renewal.validity, validBR);
      if (renewal.pixPrice) renewal.pixPrice.textContent = plan.renewalPixPrice || "Consulte";
      if (renewal.linkPrice) renewal.linkPrice.textContent = plan.renewalLinkPrice || "Consulte";
      renewal.radios.forEach((input) => {
        input.checked = input.value === method;
      });

      if (renewal.pixPanel) renewal.pixPanel.hidden = method !== "pix";
      if (renewal.receiptForm) renewal.receiptForm.hidden = method !== "pix";
      if (renewal.linkPanel) renewal.linkPanel.hidden = method !== "link";
      if (renewal.actions) renewal.actions.hidden = !method;

      setRenewalStatus(
        renewalNotice ||
          (method
            ? `Reassociação pendente via ${method === "pix" ? "Pix" : "link digital"}.`
            : "Escolha Pix ou link digital para renovar sua carteirinha.")
      );

      const key = String(settings.memberPixKey || "").trim();
      const pixName = String(settings.memberPixName || "").trim();
      const pixLabel = renewalPlanLabel(user, "pix");
      setText(renewal.pixPlan, `Reassociação · ${pixLabel}`);
      setText(renewal.pixValue, `Valor: ${pixLabel}`);
      setText(renewal.pixKey, key || "—");
      if (renewal.pixReady) renewal.pixReady.hidden = !key;
      if (renewal.pixMissing) {
        renewal.pixMissing.hidden = Boolean(key);
        if (!key) {
          fillContactFallback(
            renewal.pixMissing,
            "A chave Pix ainda não foi configurada no site. Fale com a diretoria pelo e-mail {email} para receber a chave da reassociação."
          );
        }
      }
      if (renewal.pixName) {
        renewal.pixName.textContent = pixName ? `Recebedor: ${pixName}` : "";
        renewal.pixName.hidden = !pixName;
      }

      const uploadReady = Boolean(auth.receiptUploadUrl());
      if (renewal.uploadMissing) {
        renewal.uploadMissing.hidden = uploadReady;
        if (!uploadReady) {
          fillContactFallback(
            renewal.uploadMissing,
            "O envio do comprovante ao Google Drive ainda não está configurado. Fale com a diretoria pelo e-mail {email} para concluir a reassociação."
          );
        }
      }

      if (renewal.receiptSelected && renewal.receiptName && renewal.receiptMeta) {
        if (renewalSelected && renewalFile && method === "pix") {
          renewal.receiptName.textContent = renewalSelected.name;
          renewal.receiptMeta.textContent = describeRenewalReceipt(renewalSelected);
          renewal.receiptSelected.hidden = false;
          if (renewal.receiptFile) renewal.receiptFile.textContent = renewalSelected.name;
        } else {
          renewal.receiptSelected.hidden = true;
          if (renewal.receiptFile) renewal.receiptFile.textContent = "Nenhum arquivo escolhido";
        }
      }

      const linkUrl = httpUrl(plan.renewalPaymentLink || settings.memberRenewalPaymentLink);
      if (renewal.link) {
        if (linkUrl) {
          renewal.link.href = linkUrl;
          renewal.link.hidden = false;
        } else {
          renewal.link.removeAttribute("href");
          renewal.link.hidden = true;
        }
      }
      if (renewal.linkMissing) {
        renewal.linkMissing.hidden = Boolean(linkUrl);
        if (!linkUrl) {
          fillContactFallback(
            renewal.linkMissing,
            `O link digital da reassociação (${plan.renewalLinkPrice || "valor configurado"}) ainda não foi configurado. Fale com a diretoria pelo e-mail {email} ou pague pelo Pix.`
          );
        }
      }

      updateRenewalControls();
    }

    const handleRenewalReceipt = async (file) => {
      if (!file || renewalBusy) return;
      setRenewalError("");
      renewalSelected = null;
      renewalFile = null;
      if (renewal.receiptSelected) renewal.receiptSelected.hidden = true;
      updateRenewalControls();

      renewalBusy = true;
      if (renewal.receiptInput) renewal.receiptInput.disabled = true;
      if (renewal.receiptTrigger) {
        renewal.receiptTrigger.disabled = true;
        renewal.receiptTrigger.textContent = "Lendo comprovante…";
      }
      if (renewal.receiptFile) renewal.receiptFile.textContent = "Verificando arquivo…";
      updateRenewalControls();

      try {
        const processed = await auth.processReceipt(file);
        if (!auth.current()) {
          redirectToLogin();
          return;
        }
        renewalSelected = processed;
        renewalFile = file;
        if (renewal.receiptFile) renewal.receiptFile.textContent = processed.name;
        if (renewal.receiptName) renewal.receiptName.textContent = processed.name;
        if (renewal.receiptMeta) renewal.receiptMeta.textContent = describeRenewalReceipt(processed);
        if (renewal.receiptSelected) renewal.receiptSelected.hidden = false;
      } catch (error) {
        renewalSelected = null;
        renewalFile = null;
        if (renewal.receiptFile) renewal.receiptFile.textContent = "Nenhum arquivo escolhido";
        if (renewal.receiptSelected) renewal.receiptSelected.hidden = true;
        if (renewal.receiptErr) {
          renewal.receiptErr.textContent =
            (error && error.message) || "Não foi possível validar o comprovante. Escolha um PDF ou PNG de até 5 MB.";
          renewal.receiptErr.hidden = false;
        }
      } finally {
        renewalBusy = false;
        if (renewal.receiptInput) {
          renewal.receiptInput.disabled = false;
          renewal.receiptInput.value = "";
        }
        if (renewal.receiptTrigger) {
          renewal.receiptTrigger.disabled = false;
          renewal.receiptTrigger.textContent = "Escolher comprovante";
        }
        updateRenewalControls();
      }
    };

    renewal.radios.forEach((input) => {
      input.addEventListener("change", () => {
        if (!input.checked) return;
        renewalSelected = null;
        renewalFile = null;
        renewalNotice = "";
        setRenewalError("");
        try {
          auth.startRenewal({ method: input.value });
        } catch (error) {
          if (error && error.code === "no_session") {
            redirectToLogin();
            return;
          }
          setRenewalError((error && error.message) || "Não foi possível iniciar a reassociação.");
          const user = auth.current();
          if (user) renderRenewal(user);
        }
      });
    });

    if (renewal.cancel) {
      renewal.cancel.addEventListener("click", () => {
        renewalSelected = null;
        renewalFile = null;
        renewalNotice = "";
        setRenewalError("");
        try {
          auth.cancelRenewal();
        } catch (error) {
          if (error && error.code === "no_session") {
            redirectToLogin();
            return;
          }
          setRenewalError((error && error.message) || "Não foi possível cancelar a reassociação.");
        }
      });
    }

    if (renewal.copy) {
      renewal.copy.addEventListener("click", async () => {
        const key = String(settings.memberPixKey || "").trim();
        if (!key) return;
        const copied = await copyText(key);
        renewal.copy.textContent = copied ? "Copiado!" : "Copiar chave";
        if (renewal.copyStatus) {
          renewal.copyStatus.textContent = copied
            ? "Chave Pix da reassociação copiada."
            : "Não consegui copiar automaticamente. Selecione a chave e copie manualmente.";
        }
        if (copied) {
          window.setTimeout(() => {
            renewal.copy.textContent = "Copiar chave";
          }, 2200);
        }
      });
    }

    if (renewal.receiptTrigger && renewal.receiptInput) {
      renewal.receiptTrigger.addEventListener("click", () => {
        setRenewalError("");
        if (renewal.receiptErr) renewal.receiptErr.hidden = true;
        renewal.receiptInput.click();
      });
      renewal.receiptInput.addEventListener("change", () => {
        const file = renewal.receiptInput.files && renewal.receiptInput.files[0];
        if (file) handleRenewalReceipt(file);
      });
    }

    if (renewal.receiptForm) {
      renewal.receiptForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (renewalBusy) return;
        setRenewalError("");
        if (renewal.receiptErr) renewal.receiptErr.hidden = true;

        const user = auth.current();
        if (!user) {
          redirectToLogin();
          return;
        }
        if (renewalMethod(user) !== "pix") {
          setRenewalError("Escolha o Pix como forma de pagamento da reassociação.");
          return;
        }
        if (!renewalSelected || !renewalFile) {
          if (renewal.receiptErr) {
            renewal.receiptErr.textContent = "Escolha o comprovante do Pix em PDF ou PNG antes de confirmar.";
            renewal.receiptErr.hidden = false;
          }
          return;
        }
        if (!auth.receiptUploadUrl()) {
          setRenewalError(
            "O envio de comprovantes ao Google Drive ainda não está configurado. Fale com a diretoria para concluir a reassociação."
          );
          return;
        }

        renewalBusy = true;
        updateRenewalControls();
        let confirmed = null;
        try {
          let uploaded;
          try {
            uploaded = await auth.uploadReceipt(renewalFile, renewalSelected, { kind: "renewal" });
          } catch (error) {
            if (error && error.code === "no_session") {
              redirectToLogin();
              return;
            }
            setRenewalError(auth.receiptUploadErrorMessage(error));
            return;
          }

          confirmed = auth.confirmRenewal({
            receipt: Object.assign({}, renewalSelected, {
              driveId: uploaded.id,
              driveName: uploaded.name,
            }),
          });
          renewalSelected = null;
          renewalFile = null;
          if (renewal.receiptInput) renewal.receiptInput.value = "";
          renewalNotice = `Reassociação confirmada. Nova validade: ${auth.formatDateBR(confirmed.validity.iso)}.`;
          if (auth.current()) renderUser(auth.current());
        } catch (error) {
          if (error && error.code === "no_session") {
            redirectToLogin();
            return;
          }
          setRenewalError((error && error.message) || "Não foi possível concluir a reassociação. Tente novamente.");
        } finally {
          renewalBusy = false;
          updateRenewalControls();
        }
      });
    }

    if (renewal.confirm) {
      renewal.confirm.addEventListener("click", () => {
        if (renewalBusy) return;
        setRenewalError("");
        const user = auth.current();
        if (!user) {
          redirectToLogin();
          return;
        }
        if (renewalMethod(user) !== "link") {
          setRenewalError("Escolha o link digital como forma de pagamento da reassociação.");
          return;
        }
        const linkUrl = httpUrl((user.plan && user.plan.renewalPaymentLink) || settings.memberRenewalPaymentLink);
        if (!linkUrl) {
          setRenewalError(
            "O link digital da reassociação ainda não foi configurado. Fale com a diretoria ou pague pelo Pix."
          );
          return;
        }

        renewalBusy = true;
        updateRenewalControls();
        try {
          const confirmed = auth.confirmRenewal({ confirmed: true });
          renewalNotice = `Reassociação confirmada. Nova validade: ${auth.formatDateBR(confirmed.validity.iso)}.`;
          if (auth.current()) renderUser(auth.current());
        } catch (error) {
          if (error && error.code === "no_session") {
            redirectToLogin();
            return;
          }
          setRenewalError((error && error.message) || "Não foi possível concluir a reassociação. Tente novamente.");
        } finally {
          renewalBusy = false;
          updateRenewalControls();
        }
      });
    }

    /* ---------- Trocar foto ---------- */
    const photoInput = $("[data-photo-input]", area);
    const photoButton = $("[data-photo-button]", area);
    const photoStatus = $("[data-photo-status]", area);
    const photoError = $("[data-photo-error]", area);
    let photoBusy = false;

    const setPhotoStatus = (message) => {
      if (photoStatus) photoStatus.textContent = message || "";
    };
    const setPhotoError = (message) => {
      if (!photoError) return;
      photoError.textContent = message || "";
      photoError.hidden = !message;
    };

    const handlePhotoFile = async (file) => {
      if (!file || photoBusy) return;
      setPhotoError("");
      setPhotoStatus("Preparando e otimizando a foto…");
      photoBusy = true;
      if (photoButton) {
        photoButton.disabled = true;
        photoButton.setAttribute("aria-busy", "true");
      }
      try {
        const processed = await auth.processPhoto(file);
        auth.setPhoto(processed.dataUrl);
        setPhotoStatus("Foto atualizada na carteirinha.");
      } catch (error) {
        setPhotoStatus("");
        if (error && error.code === "no_session") {
          redirectToLogin();
          return;
        }
        setPhotoError((error && error.message) || "Não foi possível atualizar a foto. Tente novamente.");
      } finally {
        photoBusy = false;
        if (photoButton) {
          photoButton.disabled = false;
          photoButton.removeAttribute("aria-busy");
        }
        if (photoInput) photoInput.value = "";
      }
    };

    if (photoButton && photoInput) {
      photoButton.addEventListener("click", () => {
        setPhotoError("");
        setPhotoStatus("");
        photoInput.click();
      });
      photoInput.addEventListener("change", () => {
        const file = photoInput.files && photoInput.files[0];
        if (file) handlePhotoFile(file);
      });
    }

    /* ---------- Editar dados ---------- */
    const edit = {
      open: $("[data-edit-open]", area),
      form: $("[data-edit-form]", area),
      nome: $("#edit-nome", area),
      cpf: $("#edit-cpf", area),
      ra: $("#edit-ra", area),
      nomeErr: $("#edit-nome-err", area),
      cpfErr: $("#edit-cpf-err", area),
      raErr: $("#edit-ra-err", area),
      formErr: $("#edit-form-err", area),
      cancel: $("[data-edit-cancel]", area),
      status: $("[data-edit-status]", area),
    };

    const clearEditErrors = () => {
      [
        [edit.nome, edit.nomeErr],
        [edit.cpf, edit.cpfErr],
        [edit.ra, edit.raErr],
      ].forEach(([input, errorEl]) => {
        if (errorEl) {
          errorEl.textContent = "";
          errorEl.hidden = true;
        }
        if (input) input.removeAttribute("aria-invalid");
      });
      if (edit.formErr) {
        edit.formErr.textContent = "";
        edit.formErr.hidden = true;
      }
    };

    const setEditError = (field, message) => {
      const map = {
        nome: [edit.nome, edit.nomeErr],
        cpf: [edit.cpf, edit.cpfErr],
        ra: [edit.ra, edit.raErr],
      };
      const entry = map[field];
      if (!entry) return;
      if (entry[1]) {
        entry[1].textContent = message;
        entry[1].hidden = false;
      }
      if (entry[0]) entry[0].setAttribute("aria-invalid", "true");
      if (entry[0]) entry[0].focus();
    };

    const closeEdit = () => {
      if (!edit.form) return;
      edit.form.hidden = true;
      clearEditErrors();
      if (edit.open) {
        edit.open.setAttribute("aria-expanded", "false");
        edit.open.textContent = "Editar dados";
      }
    };

    const openEdit = () => {
      const user = auth.current();
      if (!user || !edit.form) return;
      clearEditErrors();
      if (edit.status) edit.status.textContent = "";
      edit.nome.value = user.profile.nome || "";
      edit.cpf.value = auth.maskCpf(user.profile.cpf || "");
      edit.ra.value = user.profile.ra || "";
      edit.form.hidden = false;
      if (edit.open) {
        edit.open.setAttribute("aria-expanded", "true");
        edit.open.textContent = "Fechar edição";
      }
      edit.nome.focus();
    };

    if (edit.open && edit.form) {
      edit.open.addEventListener("click", () => {
        if (edit.form.hidden) openEdit();
        else {
          closeEdit();
          edit.open.focus();
        }
      });
    }

    if (edit.cancel) {
      edit.cancel.addEventListener("click", () => {
        closeEdit();
        if (edit.open) edit.open.focus();
      });
    }

    [
      [edit.nome, "nome"],
      [edit.cpf, "cpf"],
      [edit.ra, "ra"],
    ].forEach(([input, field]) => {
      if (!input) return;
      input.addEventListener("input", () => {
        if (field === "cpf") input.value = auth.maskCpf(input.value);
        if (field === "ra") input.value = auth.raDigits(input.value);
        input.removeAttribute("aria-invalid");
        const errEl = field === "nome" ? edit.nomeErr : field === "cpf" ? edit.cpfErr : edit.raErr;
        if (errEl) {
          errEl.textContent = "";
          errEl.hidden = true;
        }
        if (edit.formErr) {
          edit.formErr.textContent = "";
          edit.formErr.hidden = true;
        }
      });
    });

    if (edit.form) {
      edit.form.addEventListener("submit", (event) => {
        event.preventDefault();
        clearEditErrors();
        let profile;
        try {
          profile = auth.validateProfile({
            nome: edit.nome.value,
            cpf: edit.cpf.value,
            ra: edit.ra.value,
          });
        } catch (error) {
          if (error && error.field) {
            setEditError(error.field, error.message);
          } else if (edit.formErr) {
            edit.formErr.textContent = (error && error.message) || "Confira os dados e tente novamente.";
            edit.formErr.hidden = false;
          }
          return;
        }
        try {
          auth.saveProfile(profile);
          closeEdit();
          if (edit.status) edit.status.textContent = "Dados atualizados na carteirinha.";
          if (edit.open) edit.open.focus();
        } catch (error) {
          if (error && error.code === "no_session") {
            redirectToLogin();
            return;
          }
          if (edit.formErr) {
            edit.formErr.textContent = (error && error.message) || "Não foi possível salvar agora. Tente novamente.";
            edit.formErr.hidden = false;
          }
        }
      });
    }
  }

  /* ---------- Alternância entre gate, área e login ---------- */
  const showGate = (user) => {
    if (area) area.hidden = true;
    if (!gate) return;
    const emailEl = $("[data-gate-email]", gate);
    const nameEl = $("[data-gate-name]", gate);
    const cta = $("[data-gate-cta]", gate);
    const ctaLabel = $("[data-gate-cta-label]", gate);
    const name = (user.profile && user.profile.nome) || "";
    const firstName = name ? name.split(/\s+/)[0] : "membro";
    const pending = Boolean(user.formSubmitted && user.paymentStatus === "pending");
    if (emailEl) emailEl.textContent = user.email;
    if (nameEl) nameEl.textContent = firstName;
    if (cta) cta.href = pending ? "pagamento.html" : "index.html#membros";
    if (ctaLabel) ctaLabel.textContent = pending ? "Continuar pagamento" : "Ir para a assinatura";
    $$("[data-gate-state]", gate).forEach((el) => {
      el.hidden = el.dataset.gateState !== (pending ? "pending" : "new");
    });
    gate.hidden = false;
    document.title = pending
      ? "Pagamento pendente — Sanguinária · AAAMEDFB"
      : "Assinatura de membro — Sanguinária · AAAMEDFB";
  };

  const showArea = (user) => {
    if (gate) gate.hidden = true;
    if (!area) return;
    if (typeof renderMember === "function") renderMember(user);
    area.hidden = false;
    document.title = "Minha carteirinha — Sanguinária · AAAMEDFB";
  };

  /* ---------- Sair ---------- */
  $$("[data-logout]").forEach((button) => {
    button.addEventListener("click", () => {
      try {
        auth.logout();
      } catch (_) {
        /* segue para o login */
      }
      redirectToLogin();
    });
  });

  /* ---------- Reação a mudanças de sessão (inclusive em outras abas) ---------- */
  const applyUser = (user) => {
    if (!user) {
      redirectToLogin();
      return;
    }
    if (!user.associated) {
      showGate(user);
      return;
    }
    showArea(user);
  };

  auth.onChange(applyUser);
  applyUser(initialUser);
})();
