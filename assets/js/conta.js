/* =========================================================
   Sanguinária · AAAMEDFB — Página de conta (entrar / criar)
   Usa window.AAAMEDFB_AUTH (assets/js/auth-core.js).
   ========================================================= */
(() => {
  "use strict";

  const auth = window.AAAMEDFB_AUTH;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  if (!auth) {
    const main = $(".account-main");
    if (main) {
      const warning = document.createElement("p");
      warning.className = "auth-error";
      warning.setAttribute("role", "alert");
      warning.textContent = "Não foi possível carregar o sistema de contas. Recarregue a página.";
      main.prepend(warning);
    }
    return;
  }

  const params = new URLSearchParams(window.location.search);

  /* Só aceita de volta as páginas do próprio site (sem domínio externo). */
  const sanitizeNext = (value) => {
    const raw = String(value || "").trim();
    if (!raw) return "";
    if (!/^(index\.html|membro\.html|pagamento\.html)(#[A-Za-z0-9_-]+)?$/.test(raw)) return "";
    return raw;
  };

  const nextParam = sanitizeNext(params.get("next"));
  const destination = nextParam || "membro.html";
  const initialTab = params.get("modo") === "criar" ? "criar" : "entrar";

  /* Já logado: segue direto para o destino permitido. */
  if (auth.current()) {
    window.location.replace(destination);
    return;
  }

  const nextNote = $("[data-next-note]");
  if (nextNote && nextParam) {
    nextNote.textContent = "Depois de entrar, você volta direto para a página que estava vendo.";
    nextNote.hidden = false;
  }

  const insecureNote = $("[data-insecure]");
  if (insecureNote && !auth.secure()) {
    insecureNote.textContent = auth.secureMessage;
    insecureNote.hidden = false;
  }

  /* ---------- Abas Entrar / Criar conta ---------- */
  const tabs = $$("[data-account-tab]");
  const panels = $$("[data-account-panel]");

  const clearAllErrors = () => {
    $$(".account-field-error", $(".account-main") || document).forEach((el) => {
      el.textContent = "";
      el.hidden = true;
    });
    $$(".auth-error", $(".account-main") || document).forEach((el) => {
      el.textContent = "";
      el.hidden = true;
    });
    $$(".auth-input", $(".account-main") || document).forEach((input) => input.removeAttribute("aria-invalid"));
  };

  const syncUrlMode = (name) => {
    try {
      const url = new URL(window.location.href);
      if (name === "criar") url.searchParams.set("modo", "criar");
      else url.searchParams.delete("modo");
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    } catch (_) {
      /* histórico indisponível: segue sem atualizar a URL */
    }
  };

  const activateTab = (name, options = {}) => {
    const target = name === "criar" ? "criar" : "entrar";
    tabs.forEach((tab) => {
      const active = tab.dataset.accountTab === target;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.accountPanel !== target;
    });
    if (options.clear !== false) clearAllErrors();
    if (options.updateUrl !== false) syncUrlMode(target);
    if (options.focus) {
      const first = $(`[data-account-panel="${target}"] input`);
      if (first) first.focus();
    }
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
      if (tab.classList.contains("is-active")) return;
      activateTab(tab.dataset.accountTab);
    });

    tab.addEventListener("keydown", (event) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      let nextIndex = index;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else nextIndex = tabs.length - 1;
      const nextTab = tabs[nextIndex];
      activateTab(nextTab.dataset.accountTab);
      nextTab.focus();
    });
  });

  $$("[data-goto-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      activateTab(button.dataset.gotoTab, { focus: true });
    });
  });

  activateTab(initialTab, { updateUrl: false });

  /* ---------- Mostrar/ocultar senha ---------- */
  $$(".auth-eye", $(".account-main") || document).forEach((button) => {
    const input = document.getElementById(button.dataset.eye || "");
    if (!input) return;
    button.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      button.classList.toggle("is-visible", show);
      button.setAttribute("aria-pressed", String(show));
      button.setAttribute("aria-label", show ? "Ocultar senha" : "Mostrar senha");
      input.focus();
    });
  });

  /* ---------- Utilidades de erro e envio ---------- */
  const setFieldError = (input, errorEl, message) => {
    if (errorEl) {
      errorEl.textContent = message || "";
      errorEl.hidden = !message;
    }
    if (input) {
      if (message) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
  };

  const clearFieldError = (input, errorEl) => {
    setFieldError(input, errorEl, "");
  };

  const setFormError = (errorEl, message) => {
    if (!errorEl) return;
    errorEl.textContent = message || "";
    errorEl.hidden = !message;
  };

  const setBusy = (form, busy, busyLabel) => {
    const button = $("[data-submit]", form);
    const label = $("[data-submit-label]", form);
    if (button) {
      button.disabled = busy;
      button.setAttribute("aria-busy", String(busy));
    }
    if (label) {
      if (!label.dataset.idle) label.dataset.idle = label.textContent;
      label.textContent = busy ? busyLabel : label.dataset.idle;
    }
  };

  const finishLogin = () => {
    window.location.replace(destination);
  };

  /* ---------- Entrar ---------- */
  const loginForm = $("#loginForm");
  const loginEmail = $("#login-email");
  const loginPass = $("#login-pass");
  const loginEmailErr = $("#login-email-err");
  const loginPassErr = $("#login-pass-err");
  const loginError = $("#loginError");
  let loginBusy = false;

  if (loginForm && loginEmail && loginPass) {
    loginEmail.addEventListener("input", () => {
      clearFieldError(loginEmail, loginEmailErr);
      setFormError(loginError, "");
    });
    loginPass.addEventListener("input", () => {
      clearFieldError(loginPass, loginPassErr);
      setFormError(loginError, "");
    });

    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (loginBusy) return;
      clearFieldError(loginEmail, loginEmailErr);
      clearFieldError(loginPass, loginPassErr);
      setFormError(loginError, "");

      if (!loginEmail.value.trim()) {
        setFieldError(loginEmail, loginEmailErr, "Digite seu e-mail.");
        loginEmail.focus();
        return;
      }
      if (!loginPass.value) {
        setFieldError(loginPass, loginPassErr, "Digite sua senha.");
        loginPass.focus();
        return;
      }

      loginBusy = true;
      setBusy(loginForm, true, "Entrando…");
      try {
        await auth.login({ email: loginEmail.value, password: loginPass.value });
        finishLogin();
      } catch (error) {
        loginBusy = false;
        setBusy(loginForm, false);
        const field = error && error.field;
        if (field === "email") {
          setFieldError(loginEmail, loginEmailErr, error.message);
          loginEmail.focus();
        } else if (field === "password" && error.code === "password_required") {
          setFieldError(loginPass, loginPassErr, error.message);
          loginPass.focus();
        } else if (error && error.code === "invalid_credentials") {
          setFormError(loginError, error.message);
          setFieldError(loginPass, loginPassErr, "");
          loginPass.setAttribute("aria-invalid", "true");
          loginPass.focus();
          loginPass.select();
        } else {
          setFormError(loginError, (error && error.message) || "Não foi possível entrar agora. Tente novamente.");
        }
      }
    });
  }

  /* ---------- Criar conta ---------- */
  const signupForm = $("#signupForm");
  const signupEmail = $("#signup-email");
  const signupPass = $("#signup-pass");
  const signupConfirm = $("#signup-confirm");
  const signupEmailErr = $("#signup-email-err");
  const signupPassErr = $("#signup-pass-err");
  const signupConfirmErr = $("#signup-confirm-err");
  const signupError = $("#signupError");
  const rules = $("#passwordRules");
  const ruleItems = rules ? $$("[data-rule]", rules) : [];
  let signupBusy = false;

  const updateRules = () => {
    if (!rules || !signupPass) return;
    const checks = auth.passwordChecks(signupPass.value);
    const map = { length: checks.length, letter: checks.letter, number: checks.number };
    ruleItems.forEach((item) => {
      const ok = Boolean(map[item.dataset.rule]);
      item.classList.toggle("is-ok", ok);
    });
  };

  [signupEmail, signupPass, signupConfirm].forEach((input) => {
    if (!input) return;
    input.addEventListener("input", () => {
      if (input === signupEmail) clearFieldError(signupEmail, signupEmailErr);
      if (input === signupPass) {
        updateRules();
        clearFieldError(signupPass, signupPassErr);
      }
      if (input === signupConfirm) clearFieldError(signupConfirm, signupConfirmErr);
      setFormError(signupError, "");
    });
  });

  if (signupForm && signupEmail && signupPass && signupConfirm) {
    updateRules();

    signupForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (signupBusy) return;
      clearFieldError(signupEmail, signupEmailErr);
      clearFieldError(signupPass, signupPassErr);
      clearFieldError(signupConfirm, signupConfirmErr);
      setFormError(signupError, "");

      /* Validação local rápida antes do hash (mesmas regras do auth-core). */
      if (!signupEmail.value.trim()) {
        setFieldError(signupEmail, signupEmailErr, "Digite seu e-mail.");
        signupEmail.focus();
        return;
      }
      if (!auth.isValidEmail(signupEmail.value)) {
        setFieldError(signupEmail, signupEmailErr, "Digite um e-mail válido (ex.: nome@email.com).");
        signupEmail.focus();
        return;
      }
      if (!signupPass.value) {
        setFieldError(signupPass, signupPassErr, "Crie uma senha.");
        signupPass.focus();
        return;
      }
      if (!auth.isStrongPassword(signupPass.value)) {
        const long = signupPass.value.length > auth.PASSWORD_MAX;
        setFieldError(
          signupPass,
          signupPassErr,
          long
            ? "A senha pode ter no máximo 128 caracteres."
            : "A senha precisa ter pelo menos 8 caracteres, com letras e números."
        );
        signupPass.focus();
        return;
      }
      if (signupConfirm.value !== signupPass.value) {
        setFieldError(signupConfirm, signupConfirmErr, "As senhas não coincidem. Confira a confirmação.");
        signupConfirm.focus();
        return;
      }

      signupBusy = true;
      setBusy(signupForm, true, "Criando conta…");
      try {
        await auth.signup({ email: signupEmail.value, password: signupPass.value, confirm: signupConfirm.value });
        finishLogin();
      } catch (error) {
        signupBusy = false;
        setBusy(signupForm, false);
        const field = error && error.field;
        if (field === "email") {
          setFieldError(signupEmail, signupEmailErr, error.message);
          signupEmail.focus();
        } else if (field === "password") {
          setFieldError(signupPass, signupPassErr, error.message);
          signupPass.focus();
        } else if (field === "confirm") {
          setFieldError(signupConfirm, signupConfirmErr, error.message);
          signupConfirm.focus();
        } else {
          setFormError(signupError, (error && error.message) || "Não foi possível criar a conta agora. Tente novamente.");
        }
      }
    });
  }
})();
