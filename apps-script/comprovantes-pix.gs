/* =========================================================
   Sanguinária · AAAMEDFB — Recebimento de comprovantes Pix
   ---------------------------------------------------------
   Web App do Google Apps Script que salva os comprovantes
   enviados pela aba pagamento.html na pasta do Google Drive
   da diretoria.

   COMO PUBLICAR (conta Google da atlética):
   1. Abra https://script.google.com e crie um "Novo projeto".
   2. Apague o conteúdo do editor e cole este arquivo inteiro.
   3. Implantar → Nova implantação → Tipo: App da Web.
      • Executar como: Eu (a conta da atlética)
      • Quem tem acesso: Qualquer pessoa
   4. Autorize o acesso ao Drive e copie a URL que termina em /exec.
   5. Cole a URL no Painel do moderador → Membros →
      "URL do envio de comprovantes Pix ao Google Drive"
      e publique o content.js.

   A pasta abaixo precisa estar compartilhada com permissão de
   EDITOR para a conta que criar este script.
   ========================================================= */

var FOLDER_ID = "1Qfjt-b2zPswvx_zuPBY6W6dDTGbI-IVM";
var MAX_BYTES = 5 * 1024 * 1024;
var TIMEZONE = "America/Sao_Paulo";
var MIME_EXT = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "application/pdf": "pdf",
};

/* Resposta de status: útil para testar a implantação no navegador. */
function doGet() {
  return jsonResponse_({
    ok: true,
    service: "aaamedfb-comprovantes-pix",
    folderId: FOLDER_ID,
    maxBytes: MAX_BYTES,
  });
}

/* Recebe o comprovante em base64 (JSON no corpo) e salva no Drive. */
function doPost(e) {
  try {
    var body = parseBody_(e);
    var action = String(body.action || "uploadReceipt");
    if (action !== "uploadReceipt") {
      return jsonResponse_({ ok: false, error: "acao_invalida" });
    }

    var mime = String(body.mimeType || "").toLowerCase();
    var ext = MIME_EXT[mime];
    if (!ext) return jsonResponse_({ ok: false, error: "tipo_invalido" });

    var base64 = String(body.file || "").replace(/[^A-Za-z0-9+/=]/g, "");
    if (!base64) return jsonResponse_({ ok: false, error: "arquivo_vazio" });
    if (base64.length > Math.ceil(MAX_BYTES / 3) * 4 + 8) {
      return jsonResponse_({ ok: false, error: "arquivo_grande" });
    }

    var bytes = Utilities.base64Decode(base64);
    if (!bytes || bytes.length === 0) {
      return jsonResponse_({ ok: false, error: "arquivo_vazio" });
    }
    if (bytes.length > MAX_BYTES) {
      return jsonResponse_({ ok: false, error: "arquivo_grande" });
    }
    if (!matchesSignature_(bytes, mime)) {
      return jsonResponse_({ ok: false, error: "conteudo_invalido" });
    }

    var digest = bytesToHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes));
    var now = new Date();
    var slug = slugify_(body.nome) || "associado";
    var stamp = Utilities.formatDate(now, TIMEZONE, "yyyy-MM-dd");
    var fileName = "comprovante-" + stamp + "-" + slug + "-" + digest.slice(0, 10) + "." + ext;

    var folder = DriveApp.getFolderById(FOLDER_ID);

    /* Reenvios do mesmo comprovante (mesmo hash e mesmo dia) não duplicam o arquivo. */
    var existing = folder.getFilesByName(fileName);
    if (existing.hasNext()) {
      var found = existing.next();
      return jsonResponse_({ ok: true, id: found.getId(), name: found.getName(), duplicate: true });
    }

    var blob = Utilities.newBlob(bytes, mime, fileName);
    var file = folder.createFile(blob);
    file.setDescription(describeReceipt_(body, digest, now));

    return jsonResponse_({ ok: true, id: file.getId(), name: file.getName(), duplicate: false });
  } catch (error) {
    return jsonResponse_({
      ok: false,
      error: "falha",
      detail: String((error && error.message) || error).slice(0, 300),
    });
  }
}

function parseBody_(e) {
  if (!e) return {};
  if (e.postData && e.postData.contents) {
    try {
      return JSON.parse(e.postData.contents);
    } catch (_) {
      /* tenta o formato de formulário abaixo */
    }
  }
  if (e.parameter && e.parameter.payload) {
    try {
      return JSON.parse(e.parameter.payload);
    } catch (_) {
      /* corpo inválido */
    }
  }
  return {};
}

function describeReceipt_(body, digest, now) {
  return [
    "Comprovante Pix enviado pelo site da Sanguinária · AAAMEDFB.",
    "Associado: " + text_(body.nome),
    "CPF: " + maskCpf_(body.cpf),
    "RA: " + text_(body.ra),
    "E-mail da conta: " + text_(body.email),
    "Plano: " + text_(body.plan),
    "Enviado em: " + Utilities.formatDate(now, TIMEZONE, "dd/MM/yyyy HH:mm"),
    "SHA-256: " + digest,
  ].join("\n");
}

/* Confere a assinatura do arquivo (mesmo critério usado no navegador). */
function matchesSignature_(bytes, mime) {
  var b = function (index) {
    return bytes[index] < 0 ? bytes[index] + 256 : bytes[index];
  };
  if (mime === "image/png") {
    return (
      bytes.length >= 8 &&
      b(0) === 0x89 &&
      b(1) === 0x50 &&
      b(2) === 0x4e &&
      b(3) === 0x47 &&
      b(4) === 0x0d &&
      b(5) === 0x0a &&
      b(6) === 0x1a &&
      b(7) === 0x0a
    );
  }
  if (mime === "image/jpeg") {
    return bytes.length >= 3 && b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff;
  }
  if (mime === "application/pdf") {
    return bytes.length >= 5 && b(0) === 0x25 && b(1) === 0x50 && b(2) === 0x44 && b(3) === 0x46 && b(4) === 0x2d;
  }
  return false;
}

function text_(value) {
  var text = String(value === undefined || value === null ? "" : value).trim();
  return text ? text.slice(0, 200) : "não informado";
}

function maskCpf_(value) {
  var digits = String(value || "").replace(/\D/g, "");
  if (digits.length !== 11) return text_(value);
  return digits.slice(0, 3) + ".***.***-" + digits.slice(9);
}

function slugify_(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function bytesToHex_(bytes) {
  var hex = "";
  for (var i = 0; i < bytes.length; i++) {
    var value = bytes[i] < 0 ? bytes[i] + 256 : bytes[i];
    hex += (value < 16 ? "0" : "") + value.toString(16);
  }
  return hex;
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}

/* Rode esta função no editor do Apps Script para conferir o acesso à pasta. */
function verificarPasta() {
  var folder = DriveApp.getFolderById(FOLDER_ID);
  Logger.log("Pasta: %s (%s) — %s arquivo(s)", folder.getName(), folder.getId(), folder.getFiles().getCount());
}
