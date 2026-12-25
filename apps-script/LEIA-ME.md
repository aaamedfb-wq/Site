# Comprovantes Pix no Google Drive

Este Web App do **Google Apps Script** recebe os comprovantes de Pix enviados pela página `pagamento.html` e pela **reassociação** em `membro.html`, e salva os arquivos na pasta do Google Drive da diretoria:

**Pasta de destino:** https://drive.google.com/drive/folders/1Qfjt-b2zPswvx_zuPBY6W6dDTGbI-IVM

> O ID da pasta já está no arquivo `comprovantes-pix.gs`. Se a pasta mudar, troque a constante `FOLDER_ID` e publique uma nova versão.

## O que ele faz

- Recebe um POST em JSON (`text/plain`) com o arquivo em base64, o tipo (PNG, JPG ou PDF), o nome do associado, CPF, RA, e-mail, plano e o SHA-256 calculado no navegador.
- Confere o tipo e o tamanho (até **5 MB**), calcula o SHA-256 no servidor e salva o arquivo na pasta.
- Nome do arquivo: `comprovante-AAAA-MM-DD-nome-do-associado-<10 primeiros dígitos do hash>.png` (ou `.jpg` / `.pdf`).
- Descrição do arquivo: nome, CPF mascarado, RA, e-mail, plano (associação ou reassociação), data/hora (America/Sao_Paulo) e SHA-256 completo.
- A mesma URL atende associação e reassociação; os comprovantes de reassociação chegam com `Plano: Reassociação · ...` na descrição.
- Se o mesmo comprovante for reenviado no mesmo dia (mesmo hash), devolve o arquivo que já existe em vez de criar uma duplicata.
- Responde JSON: `{ "ok": true, "id": "...", "name": "..." }` ou `{ "ok": false, "error": "..." }`.

## Publicar (uma vez, com a conta Google da atlética)

1. Confirme que a pasta de destino está compartilhada com a conta Google que vai publicar o script, com permissão de **Editor**. Sem isso o script não consegue criar arquivos.
2. Abra **https://script.google.com** e clique em **Novo projeto**.
3. Apague o conteúdo do editor e cole todo o arquivo [`comprovantes-pix.gs`](comprovantes-pix.gs). Salve (Ctrl+S).
4. (Opcional) No editor, escolha a função **`verificarPasta`** e clique em **Executar**. Autorize o acesso ao Drive quando o Google pedir. No log deve aparecer o nome e o ID da pasta — é o teste de permissão.
5. Clique em **Implantar → Nova implantação**.
   - Tipo: **App da Web**
   - Descrição: `Comprovantes Pix AAAMEDFB`
   - **Executar como: Eu (seu e-mail)**
   - **Quem tem acesso: Qualquer pessoa**
6. Clique em **Implantar**, autorize novamente se pedir e copie a **URL do App da Web** (termina em `/exec`).
7. Abra essa URL no navegador: deve aparecer um JSON parecido com
   `{"ok":true,"service":"aaamedfb-comprovantes-pix","folderId":"1Qfjt-...","maxBytes":5242880}`.
8. No site, abra o **Painel do moderador → aba Membros**, cole a URL no campo **URL do envio de comprovantes Pix ao Google Drive**, clique em **Salvar membros** e publique o `content.js` atualizado.

## Teste de ponta a ponta

1. Entre no site com uma conta de teste, envie a ficha escolhendo **Pix**.
2. Na aba de pagamento, anexe um comprovante **PNG** ou **PDF** de até 5 MB e clique em **Enviar comprovante e liberar carteirinha**.
3. Confira:
   - a carteirinha foi liberada;
   - o arquivo apareceu na pasta do Drive com o nome `comprovante-...`;
   - a descrição do arquivo tem os dados do associado e o SHA-256.
4. Apague o arquivo de teste e a linha de teste na planilha do Google Forms.

## Se o envio falhar

- **“O envio ao Google Drive ainda não foi configurado”** — a URL não está no `content.js` publicado (aba Membros → Salvar → Baixar `content.js` → substituir e publicar).
- **“Não consegui falar com o envio do Google Drive”** — confira a internet, se a URL colada termina em `/exec` e se a implantação está como **Qualquer pessoa**. Se você alterou o código, publique uma **nova versão** em **Implantar → Gerenciar implantações → Editar → Nova versão**.
- **Erro de permissão / “falha”** — a conta que publicou o script não tem acesso de editor à pasta do Drive, ou a autorização do Drive não foi concluída. Rode `verificarPasta` no editor para confirmar.
- **Arquivo grande** — o comprovante precisa ter no máximo 5 MB. A validação acontece no navegador e no script.
- **Drive recusou o formato** — só PNG, JPG e PDF são aceitos. A página de pagamento já valida PDF/PNG antes de enviar.

## Privacidade

- O comprovante é um dado financeiro: mantenha a pasta restrita à diretoria (não deixe como “qualquer pessoa com o link”).
- O Web App só cria arquivos na pasta fixa definida no código; ele não lista, não lê nem apaga arquivos.
- Como o acesso é “Qualquer pessoa”, alguém que descubra a URL poderia tentar enviar arquivos. Por isso o script limita tipo e tamanho e ignora qualquer nome de pasta enviado pelo cliente. Se quiser endurecer, acrescente um token compartilhado no código e no site.
