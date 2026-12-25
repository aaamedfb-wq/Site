# 🐺 Sanguinária · AAAMEDFB — Site oficial

Site estático (HTML + CSS + JS puro, sem frameworks e sem build) feito para a **Associação Atlética Acadêmica de Medicina de Francisco Beltrão**. Funciona em qualquer celular/computador e pode ser hospedado **de graça**.

Além da home institucional, o site agora tem **conta de membro** (e-mail + senha), **assinatura em duas etapas** com envio automático das respostas ao Google Forms da atlética, **nova aba de pagamento** (Pix com comprovante em PDF/PNG enviado à pasta da diretoria no Google Drive, ou link digital InfinitePay), **área exclusiva do associado com carteirinha digital** e **compras de ingressos e produtos restritas a quem está logado**. O contato público é só por **e-mail e Instagram** (sem telefone nem WhatsApp).

## Direção visual

O visual segue a linha **editorial impresso / cartaz de atlética**: papel quente com textura sutil, tinta azul-marinho, azul royal como cor de destaque e prata nas seções escuras. Cantos retos, contornos grossos, sombras duras, cartaz de festa com canhoto picotado, etiquetas monoespaçadas e tipografia condensada de cartaz.

- **Tipografia:** `Big Shoulders Display` (títulos), `IBM Plex Sans` (texto) e `IBM Plex Mono` (etiquetas), carregadas do Google Fonts com fontes de reserva locais.
- **Cores oficiais:** azul-marinho `#0b1c33` / `#08182d`, azul royal `#0f43d6` (o mesmo do mascote) e prata `#d2d3d5`, sobre papel `#ece9e2`.
- **Ícones:** SVGs desenhados no próprio código (sem emojis na interface).

## O que já vem pronto

- ✅ Identidade oficial aplicada: lobo, azul-marinho, azul royal e prata (logos enviados pela diretoria)
- ✅ Home com o título **"Bem-vindos, Alcateia"**, cartaz do próximo evento (gerado a partir da agenda), **faixa rolante editável** (aba **Faixa**) e **números calculados a partir dos registros**: eventos cadastrados, modalidades diferentes nos jogos e membros registrados (definidos no painel)
- ✅ **Conta de membro** (`conta.html`): cadastro e login com **e-mail + senha**, senha protegida com hash **PBKDF2-SHA256** (150.000 iterações + salt aleatório) e nunca guardada em texto puro
- ✅ **Compras e assinatura só para membros logados**: ingressos e produtos mostram um botão com cadeado ("Entrar para comprar") para visitantes e levam à página de conta; depois do login a pessoa volta para a seção certa
- ✅ **Assinatura de membro** (`#membros`, na home) em **2 etapas**: ficha local (nome, CPF, RA, foto de até 100 MB e forma de pagamento Pix ou link digital) → envio automático ao **Google Forms** em segundo plano + abertura de uma **nova aba de pagamento** (`pagamento.html`) → carteirinha liberada só depois que o comprovante Pix em PDF/PNG é validado e salvo na pasta do Google Drive da diretoria, ou depois de confirmar o pagamento no link InfinitePay
- ✅ **Aba de pagamento** (`pagamento.html`): exige conta com ficha enviada; no **Pix** mostra chave, recebedor e valor (R$ 110,00 no exemplo atual) e só libera depois que o comprovante em PDF ou PNG (até 5 MB, validado no navegador com assinatura do arquivo e SHA-256) é aceito pelo envio ao Google Drive; no **link digital** abre o InfinitePay (R$ 130,00 no exemplo atual) em outra aba e libera após o botão "Já paguei — liberar minha carteirinha"
- ✅ **Reassociação** (`membro.html#reassociacao`): associado já ativo renova a carteirinha com valores próprios (R$ 100,00 no Pix e R$ 115,00 no link, no exemplo atual), mantendo ID, foto e histórico. A validade é estendida a partir do fim atual (ou de hoje, se já venceu).
- ✅ **Área exclusiva do associado** (`membro.html`): só entra quem tem conta criada E pagamento confirmado; mostra carteirinha digital com foto, nome, RA, ID `SNG-AAAA-XXXX` e validade, dados da ficha, resumo do pagamento confirmado (método, data e comprovante Pix salvo no Drive), reassociação, troca de foto, edição de dados e saída da conta
- ✅ **Faixa rolante editável** (aba **Faixa** do painel): frases livres, uma por linha, exibidas exatamente como digitadas (maiúsculas e minúsculas). O site repete o conjunto até preencher a largura da tela e reinicia sem emenda, em laço contínuo. No conteúdo atual: **SEJA MEMBRO DO LOBÃO**, **MedCof** e **MEDICINA UNIOESTE - FRANCISCO BELTRÃO**.
- ✅ **Página de parceria MedCof** (`medcof.html`): apresenta a parceria com o Grupo MedCof, une as duas marcas no visual da Sanguinária e destaca as frentes de estudo para a residência, esporte e vida acadêmica, além das qualidades da MedCof, com links para o Instagram e o site oficial da parceira.
- ✅ Seção de **próximos eventos** em cartões-ingresso com botão de compra (link externo para logados; cadeado para visitantes)
- ✅ **Loja oficial** (seção escura) com ilustrações em SVG: logado, o produto usa o link próprio ou abre um **e-mail de pedido já preenchido**; sem e-mail cadastrado, mostra "Indisponível"
- ✅ **Mural de avisos** + próximos jogos em quadro de placar
- ✅ **Painel do moderador** (`admin.html`): login restrito para editar eventos, assinatura de membro (link público do Google Forms + 4 códigos `entry.*`, valores de associação e reassociação, Pix, links InfinitePay e envio de comprovantes ao Drive), faixa rolante, loja, avisos, jogos e contatos (e-mail, Instagram e frase da loja)
- ✅ **Conteúdo separado do layout** em `assets/js/content.js` (formato v2, fácil de atualizar e versionar)
- ✅ **PWA**: dá para instalar no celular como um app (ícones com o lobo e favicon com o "S - GARRA"), com cache offline
- ✅ 100% responsivo (celular de 320 px a desktop), com menu mobile acessível
- ✅ Animação de entrada ao rolar e respeito ao modo de movimento reduzido
- ✅ Estados vazios e de configuração cuidados: se uma seção ficar sem itens ou o envio automático ainda não estiver conectado, o site avisa em vez de quebrar

## Ver o site no seu computador

**Opção 1 (simples):** dê dois cliques em `index.html`. A home funciona, mas **conta, login do painel e service worker precisam de `http(s)`** — em `file://` o navegador não libera `crypto.subtle` nem o modo offline.

**Opção 2 (recomendada):** abra o terminal na pasta do site e rode:

```bash
python -m http.server 8080
```

Depois acesse **http://localhost:8080** no navegador. (O Python já está instalado na sua máquina.)

---

## 👤 Conta de membro, assinatura e carteirinha

### Como a conta funciona (`conta.html` + `assets/js/auth-core.js`)

- O cadastro pede **e-mail**, **senha** (mínimo 8 caracteres, com pelo menos uma letra e um número) e confirmação da senha.
- A senha nunca é gravada: o navegador deriva um hash **PBKDF2-SHA256 com 150.000 iterações e salt aleatório de 16 bytes** (`crypto.subtle`) e guarda só o hash e o salt em `localStorage` (`aaamedfb-contas`).
- A sessão ativa fica em `aaamedfb-sessao` (também no `localStorage` deste navegador). Abas do mesmo navegador ficam sincronizadas pelo evento `aaamedfb:auth` e pelo evento `storage`.
- **Limitação importante:** sem servidor/banco de dados, a conta existe **somente neste navegador/dispositivo**. Trocar de celular, usar outro navegador ou limpar os dados do site faz a conta "sumir" — será preciso criar de novo. Também não há recuperação de senha por e-mail.
- O login e o cadastro exigem **HTTPS ou localhost** (o `crypto.subtle` não funciona em `file://`). Em conexão insegura, a página mostra um aviso.
- Usuário já logado que abre `conta.html` é redirecionado direto para a área do associado.
- O parâmetro `next` só aceita páginas do próprio site (`index.html`, `membro.html`, `pagamento.html` e seus `#hash`), para evitar redirecionamentos para fora.

### O que exige login

- **Assinatura de membro (`#membros`)**: visitante deslogado vê o cartão "Entre para assinar" com botões para entrar ou criar conta.
- **Ingressos de eventos**: logado, o botão abre o link do ingresso em outra aba; deslogado, aparece "🔒 Entrar para comprar" levando a `conta.html?next=index.html%23eventos`.
- **Produtos da loja**: logado, usa o link próprio do produto (se houver) ou um link `mailto:` com assunto e corpo já prontos; sem link e sem e-mail cadastrado, o botão fica "Indisponível". Deslogado, aparece "🔒 Entrar para comprar" levando a `conta.html?next=index.html%23loja`.

### Assinatura em 2 etapas (Google Forms + aba de pagamento)

1. **Etapa 1 — ficha do associado (no site):** nome completo, CPF (validado com os dígitos verificadores e máscara `000.000.000-00`), RA (5 a 12 números), **foto** (JPG, PNG ou WebP de até 100 MB) e **forma de pagamento** (`Pix` ou `Link digital`). A foto é recortada no centro em quadrado, reduzida para **512 × 512 px** e salva como JPEG otimizado no `localStorage` — o arquivo original **não** é guardado pelo site.
2. **Envio automático + nova aba:** ao clicar em **"Enviar ficha e abrir pagamento"**, o site:
   - valida a ficha, a foto e a forma de pagamento;
   - envia em segundo plano, por um formulário oculto, as respostas **Nome completo**, **CPF**, **RA** e **Forma de pagamento** (`Pix` ou `Link digital`) para o `/formResponse` do Google Forms configurado no painel;
   - abre **uma nova aba** com `pagamento.html` (se o navegador bloquear a aba, a etapa 2 mostra um botão **"Abrir aba de pagamento"** que abre a mesma página);
   - grava a ficha como enviada com pagamento **pendente** (`associated` continua `false`).
   - Se o link do Google Forms ou algum dos 4 códigos `entry.*` ainda não estiver configurado no painel, o envio é **bloqueado com um aviso claro** (nada é marcado como enviado).
3. **Etapa 2 — pagamento (`pagamento.html`):**
   - **Pix:** a aba mostra a chave Pix (com botão **Copiar chave**), o nome do recebedor e o valor configurado para o Pix (R$ 110,00 no exemplo atual). A carteirinha só é liberada depois que o **comprovante em PDF ou PNG (até 5 MB)** é validado no navegador (tipo, tamanho, assinatura do arquivo `%PDF-`/PNG e **SHA-256**) e aceito pelo Web App do Apps Script, que salva o arquivo na pasta do Google Drive da diretoria. No navegador ficam guardados só nome, tamanho, data, hash e o ID do arquivo no Drive.
   - **Link digital (InfinitePay):** a aba mostra o valor configurado para o link (R$ 130,00 no exemplo atual) e o botão que leva ao link `https://link.infinitepay.io/...` em outra aba; depois de pagar, o associado clica em **"Já paguei — liberar minha carteirinha"**. O InfinitePay usa **um link por valor**, então o link de associação e o de reassociação são campos separados no painel.
   - Ao concluir, o site marca o pagamento como confirmado (`associated = true`) e mostra o atalho **Abrir minha carteirinha** (`membro.html`). A home, a área do associado e a aba de pagamento se sincronizam pelo evento `storage`/`aaamedfb:auth`.

> **Declarativo, não verificado:** como o site é estático, ele **não lê as respostas do Google Forms** nem confirma o recebimento bancário do Pix ou do InfinitePay. O comprovante Pix é realmente enviado ao Google Drive (pelo Web App do Apps Script), mas a liberação da carteirinha no Pix continua sendo uma decisão do navegador depois que o envio é aceito; no link digital, é uma declaração “Já paguei” do associado. Quem confere ficha, comprovante e recebimento é a diretoria, na planilha do Drive, na pasta de comprovantes e na conta do Pix/InfinitePay. Se a chave Pix, o link ou o envio ao Drive não estiverem configurados, a aba avisa e orienta falar pelo e-mail da diretoria.

### Reassociação (`membro.html#reassociacao`)

- Aparece só para quem já tem a assinatura ativa.
- Mostra a validade atual e duas opções: **Pix** (R$ 100,00 no exemplo atual) e **link digital** (R$ 115,00 no exemplo atual). Os valores vêm do painel (aba **Membros**).
- **Pix:** o membro copia a chave, paga, anexa o comprovante em PDF/PNG; o arquivo vai para a pasta do Google Drive (descrição com “Reassociação”) e a validade é estendida.
- **Link digital:** abre o link de reassociação do InfinitePay; depois de pagar, o membro clica em **“Já paguei — renovar carteirinha”**.
- A renovação parte do **fim da validade atual** (ou de hoje, se já venceu), mantém o ID `SNG-AAAA-XXXX`, a foto e a data de “Associado desde”. O resumo do pagamento passa a indicar **Reassociação** e a nova validade aparece na carteirinha.
- Se o link de reassociação ainda não estiver configurado no painel, a opção de link avisa e oferece o Pix; o site não cobra o valor errado.

### Área do associado (`membro.html`)

- **Deslogado:** redireciona para `conta.html?next=membro.html`; depois do login volta para `membro.html`.
- **Logado, sem ficha enviada:** mostra o portal (*Falta só assinar*) com o nome/e-mail da conta, botão **Ir para a assinatura** e botão para sair.
- **Logado, com pagamento pendente:** o portal explica que a ficha já foi enviada e mostra o botão **Continuar pagamento** apontando para `pagamento.html` (além de **Sair**).
- **Associado (pagamento confirmado):** mostra a área exclusiva com:
  - **carteirinha digital** (foto, nome completo, RA, ID `SNG-AAAA-XXXX`, validade estimada e selo SNG/AAAMEDFB);
  - **dados do associado** (nome, e-mail da conta, CPF mascarado, RA, associado desde, plano contratado, validade estimada, ID) com **Editar dados** (mesmas validações de nome/CPF/RA);
  - **trocar foto** (mesmas regras: imagem de até 100 MB, recorte quadrado e JPEG 512 px);
  - **pagamento confirmado**: método (Pix ou link digital InfinitePay), data de confirmação e, no Pix, nome, tamanho, data, prefixo do SHA-256 e indicação de que o comprovante foi salvo na pasta do Drive; link de e-mail da diretoria para dúvidas;
  - **Reassociação**: validade atual, valores de Pix e link, envio de comprovante (Pix) ou confirmação no InfinitePay (link), com a nova validade refletida na carteirinha;
  - **Sair**.

### Como o ID e a validade são calculados

- `ID`: `SNG-` + ano em que o pagamento foi confirmado + código de 4 dígitos único entre as contas do navegador (ex.: `SNG-2026-1945`).
- **Validade** calculada pelo complemento do valor (`memberPriceNote`) configurado no painel:
  - contém `semestre`/`semestral` → 6 meses; `trimestre`/`trimestral` → 3; `bimestre`/`bimestral` → 2; `mês`/`mensal` → 1; `ano`/`anual` → 12; **qualquer outro texto (ou vazio) → 12 meses**.
  - No pagamento inicial, o site grava a data final (`validUntil`) no navegador do associado. Registros antigos, sem essa data, continuam calculando a partir da data de associação.
- **Reassociação:** a nova validade parte do **fim da validade atual** (ou de hoje, se já venceu) e avança o mesmo período. O ID, a foto e a data de “Associado desde” não mudam; o contador de reassociações e a data da última renovação ficam salvos no navegador.
- A validade é uma referência exibida na carteirinha; não há cobrança automática nem bloqueio por vencimento. A renovação é sempre uma ação manual do associado (Pix ou link).

---

## 🤝 Parceria MedCof (`medcof.html`)

A página **`medcof.html`** apresenta a parceria institucional entre a Sanguinária e o **Grupo MedCof**. Ela é uma página estática separada, com o mesmo cabeçalho, rodapé e direção visual da home, e está linkada no menu e no rodapé do site.

- **Hero:** as duas marcas lado a lado (escudo AAAMEDFB + lockup MedCof), com a mensagem “Duas equipes. O mesmo objetivo: chegar mais longe.”
- **Frentes da parceria:** estudo para a residência, esporte e vida acadêmica.
- **Quem é a MedCof:** método direcionado às bancas, QBank Prime, IA/revisão e comunidade, com números públicos divulgados pela própria MedCof (site oficial, 2026).
- **CTA:** Instagram [@grupomedcof](https://www.instagram.com/grupomedcof/) e site [grupomedcof.com.br](https://www.grupomedcof.com.br/).
- **Imagens:** `assets/img/medcof.webp` (lockup), `assets/img/medcof-icon.webp` (ícone) e `assets/img/medcof-branco.webp` (versão branca), geradas a partir do arquivo enviado pela parceira. O escudo da atlética usa `logo-oficial.webp`.
- A página está no cache do `sw.js`; ao trocar logos ou textos, suba a versão do cache e publique a pasta inteira.
- Os textos, números da MedCof, links e contatos do rodapé são **estáticos** em `medcof.html` (o painel do moderador edita a faixa rolante e as demais seções do site, não esta página).

> Os números e recursos da MedCof citados na página são públicos e foram conferidos no site oficial da parceira em 2026. Se a MedCof atualizar os números, revise o texto em `medcof.html` (não há integração automática com o site deles).

---

## 🔐 Painel do moderador (centro editável)

O painel fica em **`admin.html`** (há um link discreto "Painel do moderador" no rodapé da home).

### Como funciona o login

- O acesso é feito com **usuário + senha**. O painel guarda apenas os **hashes SHA-256** em `assets/js/admin.js` (`USER_HASH` e `PASS_HASH`) — as credenciais não aparecem em texto no código nem neste README.
- A sessão fica em `sessionStorage`: ao fechar a aba/navegador ou clicar em **Sair**, é preciso entrar de novo.
- O login usa `crypto.subtle`, que o navegador só libera em **https** ou **localhost**. Em `file://` ele não funciona — use o servidor local ou a hospedagem com HTTPS.
- ⚠️ **Proteção leve:** como o site é 100% estático, a verificação acontece no navegador. Ela evita mexer por acidente, mas não é uma barreira de segurança forte. **Quem publica de verdade é quem tem acesso à hospedagem**, e o conteúdo só chega aos visitantes depois que o `content.js` é substituído no servidor.

### Como trocar usuário ou senha do painel

1. Gere o hash SHA-256 do novo usuário e da nova senha no PowerShell:

```powershell
$s='SEU_NOVO_USUARIO'; $b=[Text.Encoding]::UTF8.GetBytes($s); $h=[Security.Cryptography.SHA256]::Create().ComputeHash($b); -join ($h | ForEach-Object {$_.ToString('x2')})
$s='SUA_NOVA_SENHA'; $b=[Text.Encoding]::UTF8.GetBytes($s); $h=[Security.Cryptography.SHA256]::Create().ComputeHash($b); -join ($h | ForEach-Object {$_.ToString('x2')})
```

2. Copie os resultados e substitua os valores de `USER_HASH` e `PASS_HASH` em `assets/js/admin.js`.
3. Suba a versão do cache em `sw.js` (ex.: `aaamedfb-v17` → `aaamedfb-v18`) para quem já visitou o site receber o novo `admin.js`.

### O que dá para editar no painel

| Aba | O que edita | Detalhes |
|---|---|---|
| **Eventos** | Título, data, horário, local, preço, lote, etiquetas e link do ingresso | O **primeiro evento da lista vira o cartaz principal** da home. Use ↑ ↓ para mudar a ordem. Etiquetas separadas por vírgula; use `*` antes para destacar em azul (ex.: `*Lote 1`). Sem link, o cartão fica sem botão de ingresso. |
| **Membros** | Link público do Google Forms (`/viewform`), códigos `entry.*` de Nome, CPF, RA e Forma de pagamento, valores de associação (Pix e link), valores de reassociação (Pix e link), complemento, chave Pix, nome do recebedor, links InfinitePay (associação e reassociação), URL do envio de comprovantes ao Drive e total de membros registrados | A situação da inscrição on-line mostra se o link do formulário, os 4 códigos `entry.*`, o envio ao Drive, o link da reassociação e as formas de pagamento já estão configurados. O painel aceita link `/viewform` ou `/formResponse` e guarda sempre em `/viewform`; os códigos aceitam `entry.1234567890` ou só os números. Sem link ou sem os 4 códigos, o envio automático fica bloqueado com aviso. O InfinitePay usa um link por valor: o link de associação e o de reassociação são campos separados. |
| **Faixa** | Frases da faixa rolante da home, uma por linha | O texto aparece exatamente como digitado (maiúsculas e minúsculas). Linhas vazias e repetidas são ignoradas; até 12 frases. Se ficar vazio, o painel restaura as três frases padrão. O site repete o conjunto quantas vezes forem necessárias para cobrir a tela e o laço reinicia sem emenda. |
| **Loja** | Nome, preço, descrição curta, ilustração (camiseta, moletom, jaleco ou caneca), selo e link de compra | Logado, o botão **Comprar** usa o link próprio; se ficar vazio, abre um e-mail para o endereço da aba **Contato** com assunto e corpo prontos. Sem e-mail cadastrado, o botão fica "Indisponível". |
| **Avisos** | Título, data e texto dos avisos + **Próximos jogos** (data, horário, modalidade e confronto) | Avisos e jogos aparecem juntos na seção "Fica ligado". As modalidades diferentes dos jogos alimentam o número "modalidades" da home. |
| **Contato** | E-mail, Instagram e a frase da loja (`shopNote`) | Atualiza os links do rodapé, o e-mail de pedidos e os avisos de contato do site. O Instagram aceita com ou sem `@` (o `@` é removido ao salvar). Não existem campos de telefone/WhatsApp. |

Também dá para **reordenar** e **excluir** qualquer item (com confirmação). Itens novos entram no fim da lista.

### Como as mudanças chegam aos visitantes (importante)

Por ser um site estático (sem servidor/banco de dados), o painel **não consegue gravar direto na hospedagem**. O fluxo é:

1. **Edite e salve** no painel. As mudanças ficam em um **rascunho local** (`localStorage`, chave `aaamedfb-conteudo`, formato v2) e a home já mostra o resultado **neste mesmo navegador** (abra `index.html` para conferir).
2. Clique em **Baixar content.js**. O painel gera o arquivo `content.js` com todo o conteúdo atualizado.
3. **Substitua `assets/js/content.js`** na pasta do site pelo arquivo baixado (renomeie para `content.js` se o navegador tiver salvado como `content (1).js`).
4. **Publique de novo** a pasta na hospedagem (no Netlify Drop, por exemplo, é só arrastar a pasta atualizada; no GitHub Pages, envie o arquivo novo). Pronto: todos os visitantes passam a ver o conteúdo novo.

Detalhes úteis:

- **Importar arquivo:** carrega um `content.js` (ou `.json` no mesmo formato) exportado antes — útil para continuar editando em outro computador ou restaurar um backup. Arquivos antigos (v1, com campos de telefone/WhatsApp) são convertidos para o formato v2 e os campos antigos são descartados; se `shopNote` citar WhatsApp, o painel troca pelo texto padrão "Pedidos on-line · Retirada na faculdade".
- **Descartar rascunho local:** joga fora o rascunho deste navegador e volta a exibir o `content.js` publicado.
- **Rascunhos v1 são ignorados:** se houver um rascunho antigo (versão 1) no `localStorage`, o site e o painel o ignoram e usam o `content.js` publicado.
- O `sw.js` busca `content.js` **direto da rede** (com cache de reserva offline). Assim, ao substituir o arquivo na hospedagem, a atualização aparece na próxima visita **sem precisar trocar a versão do cache**. Já mudanças em HTML/CSS/JS continuam exigindo subir a versão em `sw.js`.
- **Números da home:** "eventos registrados" é o total de eventos com data válida cadastrados na aba Eventos; "modalidades" é o total de modalidades diferentes (ignorando maiúsculas/minúsculas e acentos) entre os jogos cadastrados; "membros registrados" é o número manual definido na aba Membros. Os textos de apresentação e o restante do layout continuam editáveis direto em `index.html`.

---

## 🎟️ Assinatura de membro, Google Forms e pagamento

O site **envia as respostas automaticamente** para o `/formResponse` do Google Forms configurado no painel (nome, CPF, RA e forma de pagamento) e abre a aba `pagamento.html` para o Pix (comprovante em PDF/PNG enviado à pasta do Drive) ou o link digital InfinitePay. Quem recebe e guarda as fichas é o Google Forms, vinculado a uma planilha do Google Drive da atlética.

### O que fazer uma vez (com a conta Google da atlética)

1. Crie/ajuste o formulário no Google Forms com **quatro perguntas obrigatórias** (sem upload de arquivo):
   - **Nome completo** — resposta curta
   - **CPF** — resposta curta
   - **RA** — resposta curta
   - **Forma de pagamento** — múltipla escolha com as opções exatas `Pix` e `Link digital`
   - A **foto** não entra no formulário: ela é recortada/otimizada e fica na carteirinha local. Não use perguntas de upload de arquivo (o POST oculto não consegue anexar arquivos e o Google exigiria login).
2. Na aba **Respostas**, clique em **Vincular ao Planilhas Google**. Todas as fichas ficam guardadas na planilha criada no Drive da atlética.
3. Em **Configurações → Respostas**, deixe o formulário aceitar respostas **de qualquer pessoa com o link** (não restrinja a um domínio) e **não** ative "Limitar a 1 resposta".
4. No formulário, clique em **Enviar → ícone de link** e copie o endereço. Cole no campo **Link público do formulário do Google** da aba **Membros** do painel (pode colar `/viewform` ou `/formResponse`: o painel guarda sempre `/viewform` e o site envia para `/formResponse`).
5. Descubra os códigos `entry.*` das 4 perguntas: no formulário, abra **⋮ → Receber link pré-preenchido**, preencha uma resposta de exemplo em cada pergunta, clique em **Copiar link** e veja no fim do endereço os parâmetros `entry.123456789=...`. Cole cada código no campo correspondente da aba **Membros** (pode digitar `entry.1234567890` ou só os números).
6. Configure o pagamento na mesma aba:
   - **Valor no Pix · associação** (ex.: `R$ 110,00`), **Valor no link · associação** (ex.: `R$ 130,00`), **Valor no Pix · reassociação** (ex.: `R$ 100,00`) e **Valor no link · reassociação** (ex.: `R$ 115,00`);
   - **Complemento do valor** (ex.: `por ano` — também define o período da validade: 12 meses);
   - **Chave Pix** e **nome do recebedor** (opcional; sem a chave, o Pix fica indisponível e a aba de pagamento orienta falar pelo e-mail da diretoria);
   - **Link de pagamento digital (InfinitePay)** — já vem preenchido com `https://link.infinitepay.io/vinibaggio/VC1DLUMtSQ-nJjKjQaRES-130,00`; troque se a diretoria usar outro link (sem link, o pagamento digital fica indisponível e a aba orienta pelo e-mail);
   - **Link de pagamento digital · reassociação** — o InfinitePay usa **um link por valor**, então crie um link de `R$ 115,00` e cole aqui. Sem ele, a reassociação avisa e oferece o Pix (o site não reaproveita o link de R$ 130,00 para não cobrar o valor errado).
7. Configure o envio dos comprovantes Pix ao Google Drive (uma vez, com a conta Google da atlética):
   - abra **script.google.com** → **Novo projeto** e cole o conteúdo de [`apps-script/comprovantes-pix.gs`](apps-script/comprovantes-pix.gs) — o arquivo já aponta para a pasta de comprovantes da diretoria;
   - **Implantar → Nova implantação → App da Web**, com **Executar como: Eu** e **Quem tem acesso: Qualquer pessoa**; autorize o acesso ao Drive e copie a URL que termina em `/exec`;
   - cole a URL no campo **URL do envio de comprovantes Pix ao Google Drive** da aba **Membros**.
   A pasta do Drive precisa estar compartilhada como **editor** para a conta que criou o script. Sem essa URL, o Pix avisa que o envio ainda não está configurado e não libera a carteirinha.
8. Clique em **Salvar membros** → **Baixar content.js** → substitua `assets/js/content.js` pelo arquivo baixado → publique de novo.
9. Faça uma assinatura de teste pela home (com uma conta de teste): confira se a nova linha apareceu na planilha do Drive, se o comprovante apareceu na pasta de comprovantes do Drive, teste o link InfinitePay e depois apague os arquivos/linhas de teste. Atualize **Membros registrados** na aba **Membros** com o total real de assinaturas confirmadas.

### O que o site faz e o que não faz (importante)

- **Envio automático via `/formResponse`:** o site monta um formulário oculto e um `iframe` e faz um POST direto para o Google com Nome completo, CPF (mascarado), RA e Forma de pagamento. O Google não devolve a resposta ao site (CORS/iframe), então o site **não consegue confirmar** se a linha entrou na planilha; a diretoria confere no Drive.
- **Sem link ou sem os 4 códigos `entry.*`:** o envio é bloqueado e a pessoa vê um aviso claro em vez de abrir a aba de pagamento. Nada é marcado como enviado.
- **Não lê respostas nem verifica pagamento de verdade:** a carteirinha é liberada localmente na aba `pagamento.html` — no Pix, depois que o comprovante PDF/PNG passa na validação (assinatura de arquivo e SHA-256) e é salvo no Google Drive; no link, após o associado declarar "Já paguei". A diretoria confere a planilha, a pasta de comprovantes e o recebimento na conta do Pix/InfinitePay.
- **O comprovante vai para a pasta do Google Drive da diretoria:** o navegador valida o PDF/PNG (tipo, tamanho, assinatura e SHA-256) e envia o arquivo ao Web App do Apps Script, que salva na pasta configurada. No `localStorage` ficam apenas nome, tipo, tamanho, data, hash e o ID do arquivo no Drive. Se o envio falhar, o site mostra o erro e **não** libera a carteirinha.
- **O envio ao Drive depende do Apps Script:** é preciso publicar `apps-script/comprovantes-pix.gs` como App da Web (acesso “Qualquer pessoa”) e colar a URL no painel. Sem isso, o Pix fica bloqueado com um aviso claro, em vez de perder o comprovante. Os arquivos ficam na conta Google da atlética; backup, exclusão e organização são feitos na própria pasta do Drive.
- **Reassociação é uma renovação local:** a área do membro mostra os valores próprios de Pix e link, mas o site não cobra automaticamente. No Pix, o comprovante vai ao Google Drive antes de estender a validade; no link, o associado declara “Já paguei”. O InfinitePay usa um link por valor, então o link de reassociação é um campo separado do link de associação (sem ele, a opção de link avisa e oferece o Pix).
- **A foto fica só na carteirinha local:** não vai para o Google Forms nem para o `content.js`. Se precisar de foto para a diretoria, combine outro meio de envio.
- **Dados pessoais ficam no navegador do associado:** CPF, RA, nome, foto e situação de pagamento são guardados no `localStorage` daquele navegador; **nunca vão para o `content.js` publicado nem para o rascunho do painel**. O `content.js` guarda só as configurações públicas (link do Forms, códigos entry, valor, Pix e link).
- **"Membros registrados" é uma contagem manual:** como o site não acessa o Drive, o número exibido na home é o valor digitado na aba Membros. Atualize conforme as assinaturas forem confirmadas.
- **Sem backend, sem validação forte:** qualquer pessoa com acesso ao navegador consegue inspecionar/alterar o `localStorage`. Isso é aceitável para a operação da atlética (que confere tudo na planilha e no recebimento), mas não substitui um sistema com servidor.

---

## 🛡️ Privacidade e limitações (leia antes de divulgar)

- **Contas locais:** e-mail, hash da senha, ficha, foto e situação de pagamento ficam no `localStorage` do navegador usado. Não há sincronização entre celular e computador nem entre navegadores. Se a pessoa limpar os dados do site, trocar de aparelho ou usar aba anônima, perde o acesso àquela conta/carteirinha.
- **Pagamento declaratório:** sem backend, o site não confirma automaticamente o recebimento no Pix nem no InfinitePay. No Pix, o comprovante é validado e enviado à pasta do Drive antes de liberar a carteirinha; no link, a liberação é uma declaração "Já paguei". Isso vale também para a reassociação. A diretoria confere o recebimento no Pix/InfinitePay, a ficha na planilha e os comprovantes no Drive.
- **Comprovante Pix:** o arquivo é enviado para a pasta do Google Drive da diretoria e a descrição do arquivo inclui nome, CPF mascarado, RA, e-mail da conta, plano (associação ou reassociação), data e SHA-256. O site guarda no navegador do associado só os metadados e o ID do arquivo.
- **Reassociação:** a data da última renovação, o contador de reassociações e a nova validade ficam no `localStorage` do associado, junto com o restante da conta.
- **Sem recuperação de senha:** se esquecer a senha, não há e-mail de recuperação (seria preciso apagar os dados do site naquele navegador e criar outra conta; a diretoria continua com a ficha na planilha do Drive).
- **Sessão aberta:** quem usa o mesmo aparelho depois de a pessoa sair continua logado. Em computadores compartilhados (laboratório, biblioteca), oriente clicar em **Sair**.
- **Carteirinha não é documento oficial de identificação:** é um cartão digital de referência da associação, sem assinatura digital nem validação on-line.
- **Senhas:** nunca são gravadas em texto puro; use senhas exclusivas e não reutilize a senha de outros sites.
- **Painel do moderador:** os hashes SHA-256 em `admin.js` são visíveis no código-fonte; a proteção real é o acesso à hospedagem e o cuidado com as credenciais do painel.
- **Recomendação para o futuro:** se a atlética precisar de contas entre aparelhos, recuperação de senha, confirmação real de pagamento e carteirinha com verificação, o próximo passo é um backend pequeno (veja "Próximos passos").

---

## 🚀 Publicar de graça

### Opção A — Netlify Drop (mais rápida, ~2 minutos)

1. Acesse **https://app.netlify.com/drop**
2. Arraste a pasta **`aaamedfb-site`** inteira para a página.
3. Pronto: você recebe um link tipo `https://nome-aleatorio.netlify.app`.
4. Crie uma conta grátis para renomear (ex.: `sanguinaria-aaamedfb.netlify.app`) e atualizar quando quiser — basta arrastar a pasta de novo (ou enviar só o `content.js` novo em *Deploys*).

### Opção B — GitHub Pages

1. Crie uma conta no **GitHub** e um repositório público (ex.: `site-sanguinaria`).
2. Envie os arquivos (pelo site: *Add file → Upload files*).
3. Vá em **Settings → Pages → Source: Deploy from a branch → Branch: `main` / root → Save**.
4. O link fica `https://seu-usuario.github.io/site-sanguinaria/`.

### Opção C — Vercel

1. **https://vercel.com** → *Add New → Project* → importe do GitHub ou arraste a pasta.
2. O link fica `https://site-sanguinaria.vercel.app`.

### Domínio próprio (opcional)

Um domínio `.com.br` custa cerca de **R$ 40/ano** no [Registro.br](https://registro.br). Depois é só configurar no painel da Netlify/Vercel. O **HTTPS é grátis** em todas as opções acima (e é necessário para conta, login do painel e service worker funcionarem).

---

## 📱 Instalar como app (PWA)

- **Android/Chrome:** abra o site → menu **⋮** → *Instalar aplicativo* (ou *Adicionar à tela inicial*).
- **iPhone/Safari:** botão **Compartilhar** → *Adicionar à Tela de Início*.

O site abre em tela cheia, como um app, com o ícone do lobo e a barra do sistema em azul-marinho (`#0b1c33`). Depois da primeira visita, também funciona offline (service worker) — a conta e a carteirinha continuam salvas no aparelho.

> Ao publicar mudanças de HTML/CSS/JS, troque a versão do cache em `sw.js` (atualmente **`aaamedfb-v17`**; ex.: v17 → v18) para os usuários receberem a atualização. Só o `content.js` não precisa disso: ele já é buscado primeiro na rede.

---

## ✏️ Personalizar

### Onde fica cada coisa

| O que | Onde editar |
|---|---|
| Eventos, assinatura de membro (Google Forms + pagamento), produtos, avisos, jogos e contatos | **Painel do moderador** (`admin.html`) → exportar `assets/js/content.js` |
| Total de "membros registrados" exibido na home | Painel do moderador → aba **Membros** → campo **Membros registrados** |
| Textos de apresentação, textos fixos da home e itens do layout | `index.html` (os números de eventos, modalidades e membros são preenchidos pelo `site.js`) |
| Página de login/cadastro e textos da conta | `conta.html` (comportamento em `assets/js/conta.js`) |
| Aba de pagamento (Pix + comprovante e link InfinitePay) | `pagamento.html` e `assets/js/pagamento.js` |
| Envio dos comprovantes Pix ao Google Drive | `apps-script/comprovantes-pix.gs` (Web App do Apps Script) + campo de URL no painel → aba Membros |
| Valores de associação e reassociação, links InfinitePay e frases da faixa | Painel do moderador → abas **Membros** e **Faixa** → exportar `content.js` |
| Área do associado, carteirinha, resumo do pagamento e reassociação | `membro.html` (comportamento em `assets/js/membro.js`) |
| Página de parceria com o Grupo MedCof | `medcof.html` + `assets/img/medcof*.webp` |
| Regras de conta, senha, ficha, foto, envio ao Forms, comprovante e validade | `assets/js/auth-core.js` |
| Cores e fontes | `assets/css/style.css` (bloco `:root`) |
| Usuário e senha do painel | `assets/js/admin.js` (somente hashes SHA-256) |
| Favicon, ícones do app e manifest | `assets/img/`, `manifest.webmanifest` |
| Cache offline / arquivos pré-carregados | `sw.js` |
| Textos do login, dos formulários e da configuração do Google Forms no painel | `admin.html` |

### Cores e fontes

No topo de `assets/css/style.css`, no bloco `:root`:

```css
--paper: #ece9e2;      /* fundo de papel (textura sutil via SVG no body) */
--ink: #0b1c33;        /* tinta azul-marinho (texto, bordas, sombras) */
--navy: #08182d;       /* rodapé e seções escuras */
--royal: #0f43d6;      /* azul royal (botões, destaques, faixas) */
--royal-deep: #0b32aa; /* azul royal escuro (estados de hover) */
--blue-light: #8eb0ff; /* azul claro para textos sobre fundo escuro */
--silver: #d2d3d5;     /* prata oficial */
--muted: #4c5a6e;      /* texto secundário sobre papel */
--muted-dark: #a9b8cc; /* texto secundário sobre azul */
```

As fontes ficam nas variáveis `--font-display`, `--font-body` e `--font-mono` e são carregadas pelo `<link>` do Google Fonts no `<head>` de `index.html`, `conta.html`, `membro.html`, `pagamento.html` e `admin.html`. Se quiser trocar de fonte, ajuste esses lugares.

### Imagens e ícones oficiais

Os arquivos em **`assets/img/`** já foram gerados a partir dos logos que vocês enviaram (veja os detalhes em `assets/img/LEIA-ME.txt`):

| Arquivo | Onde aparece |
|---|---|
| `mascote.webp` | Arte do cartaz principal (hero) da home |
| `logo-oficial.webp` | Emblema das telas de login (conta e painel do moderador) |
| `lobo.webp` | Marca do topo (header) da home, da conta, da aba de pagamento e do painel |
| `wordmark.webp` | Letreiro AAAMEDFB no rodapé |
| `medcof.webp` | Lockup da MedCof na página de parceria (fundo transparente) |
| `medcof-icon.webp` | Ícone da MedCof no cartão de CTA da parceria |
| `medcof-branco.webp` | Versão branca do lockup da MedCof, para fundos escuros |
| `s-garra.webp` | Reserva / origem dos favicons (não aparece nas páginas) |
| `favicon-32.png`, `favicon-16.png` | Ícone da aba do navegador |
| `apple-touch-icon.png` | Ícone no iPhone/iPad (180 × 180) |
| `icon-192.png`, `icon-512.png` | Ícone do app (lobo no azul) |
| `icon-maskable-512.png` | Ícone adaptativo do Android (zona de segurança) |

Para trocar alguma imagem, mantenha o mesmo nome de arquivo (ou atualize as referências em `index.html`, `conta.html`, `membro.html`, `pagamento.html`, `admin.html`, `assets/css/style.css`, `manifest.webmanifest` e `sw.js`).

### Formato do `assets/js/content.js` (v2)

O arquivo apenas define `window.AAAMEDFB_CONTENT = { ... };`. O painel cuida de gerar tudo; se precisar editar à mão, a estrutura é:

```js
window.AAAMEDFB_CONTENT = {
  version: 2,
  settings: {
    email: "contato@aaamedfb.com.br",
    instagram: "aaamedfb",                   // sem @
    shopNote: "Pedidos on-line · Retirada na faculdade",
    membersCount: 0,                         // "membros registrados" na home (contagem manual)
    memberPrice: "R$ 110,00",                // legado; acompanha o valor do Pix
    memberPixPrice: "R$ 110,00",             // associação no Pix
    memberLinkPrice: "R$ 130,00",            // associação no link digital
    memberRenewalPixPrice: "R$ 100,00",      // reassociação no Pix
    memberRenewalLinkPrice: "R$ 115,00",     // reassociação no link digital
    memberPriceNote: "por ano",              // complemento do valor; define a validade (12 meses)
    memberPixKey: "",                        // chave Pix (sem ela, o Pix fica indisponível)
    memberPixName: "",                       // nome do recebedor do Pix (opcional)
    memberPaymentLink: "https://link.infinitepay.io/vinibaggio/VC1DLUMtSQ-nJjKjQaRES-130,00", // link InfinitePay da associação
    memberRenewalPaymentLink: "",            // link InfinitePay da reassociação (crie um de R$ 115,00)
    tickerPhrases: ["SEJA MEMBRO DO LOBÃO", "MedCof", "MEDICINA UNIOESTE - FRANCISCO BELTRÃO"], // faixa rolante
    memberFormUrl: "https://docs.google.com/forms/d/e/SEU_ID/viewform", // link público do Google Forms
    memberEntryName: "entry.1234567890",     // código da pergunta "Nome completo"
    memberEntryCpf: "entry.1234567891",      // código da pergunta "CPF"
    memberEntryRa: "entry.1234567892",       // código da pergunta "RA"
    memberEntryPayment: "entry.1234567893",  // código da pergunta "Forma de pagamento" (Pix / Link digital)
    memberReceiptUploadUrl: "https://script.google.com/macros/s/SEU_ID/exec" // Web App que salva o comprovante Pix no Drive
  },
  events: [{ id, title, date: "AAAA-MM-DD", venue, time, price, lot, tags: [{ text, hot }], link }],
  products: [{ id, name, desc, price, art: 1, badge, link }],  // art: 1 camiseta, 2 moletom, 3 jaleco, 4 caneca
  notices: [{ id, date: "AAAA-MM-DD", title, text }],
  games: [{ id, date: "20/01", time, sport, match }]
};
```

- `version` precisa ser `2`. Rascunhos v1 no navegador são ignorados; ao importar um arquivo v1 no painel, ele é convertido para v2.
- `date` de eventos e avisos usa o formato ISO (`2027-02-26`).
- `link` vazio em produto = e-mail de pedido para o `email` cadastrado; `link` vazio em evento = cartão sem botão de ingresso.
- Só links `http://`, `https://` ou `//` são aceitos nos botões (links vazios ou inválidos são ignorados).
- `memberFormUrl` precisa ser um endereço `https://docs.google.com/forms/...` (o painel normaliza `/formResponse` ou `/viewform` para `/viewform`; o site envia o POST para `/formResponse`).
- Os 4 códigos `memberEntry*` aceitam `entry.1234567890` ou só os números; o painel normaliza para `entry.1234567890`. Sem o link e os 4 códigos, o envio automático fica bloqueado e a pessoa vê um aviso claro.
- `memberReceiptUploadUrl` é a URL `/exec` do Web App do Apps Script (`apps-script/comprovantes-pix.gs`) que recebe os comprovantes Pix e salva na pasta do Google Drive. Vazia, o Pix fica bloqueado com aviso (o site não libera a carteirinha sem o comprovante arquivado).
- Os valores `memberPixPrice`, `memberLinkPrice`, `memberRenewalPixPrice` e `memberRenewalLinkPrice` são textos exibidos (ex.: `R$ 110,00`). Se ficarem vazios, o site usa o valor anterior/`memberPrice` como reserva.
- `memberRenewalPaymentLink` é o link InfinitePay da reassociação. O InfinitePay usa **um link por valor** (o link de R$ 130,00 não cobra R$ 115,00), então crie um link novo para a reassociação, cole no painel e publique. Se ficar vazio, a reassociação avisa e oferece o Pix.
- `tickerPhrases` é uma lista de frases da faixa rolante (o painel grava uma por linha). O texto é exibido exatamente como digitado e o site repete a lista para o efeito contínuo.
- `memberPaymentLink` é um link `http(s)` (padrão: o InfinitePay acima); `memberPixKey` vazia deixa o Pix indisponível, com orientação pelo e-mail cadastrado.
- **Contato só com e-mail e Instagram:** não há `whatsapp`, `phone` nem telefone no arquivo nem na interface. O `shopNote` é só a frase exibida na loja.
- **Não coloque CPF, RA, foto, comprovante, senha ou outros dados pessoais de membros no `content.js`**: a ficha fica no navegador do associado e o envio oficial vai pelo Google Forms.
- Toda a saída de texto do conteúdo é inserida na página como texto (nunca como HTML), então não há risco de tags escapando pelo conteúdo editado.

---

## 🎟️ Venda de ingressos de graça

Plataformas sem mensalidade (cobram taxa só por ingresso vendido):

- **Cheers** — a do exemplo: https://cheers.com.br/criar-pagina
- **Sympla** — https://www.sympla.com.br/criar-evento
- **Ingresse** — https://www.ingresse.com
- **Zig** — https://zig.tickets

Fluxo recomendado: crie o evento na plataforma, copie o link e cole no campo **Link do ingresso** do evento no painel. Pagamento (Pix/cartão) e controle de ingressos ficam por conta da plataforma. No site, o botão de ingresso só aparece como link para quem está logado; visitantes veem o cadeado e são levados ao login.

---

## ✅ Checklist antes de publicar

- [x] Colocar a logo oficial (lobo, cores, favicon e ícones do app)
- [x] Aplicar a direção visual (editorial impresso / cartaz)
- [x] Trocar o título da home para "Bem-vindos, Alcateia" e calcular os números a partir dos registros
- [x] Criar conta de membro, login, área do associado e carteirinha digital
- [x] Restringir assinatura, ingressos e produtos a membros logados
- [x] Retirar telefone e WhatsApp da interface e do conteúdo
- [x] Separar o conteúdo em `assets/js/content.js` (v2)
- [x] Implementar envio automático ao Google Forms, aba de pagamento (Pix com comprovante PDF/PNG enviado ao Drive + link InfinitePay) e liberação da carteirinha só após o pagamento
- [ ] Conferir o Google Forms da associação: **4 perguntas obrigatórias** (sem upload de arquivo) — **Nome completo** (resposta curta), **CPF** (resposta curta), **RA** (resposta curta) e **Forma de pagamento** (múltipla escolha com `Pix` e `Link digital`) — vinculado ao Planilhas Google
- [ ] Deixar o formulário público (qualquer pessoa com o link), sem "Limitar a 1 resposta"
- [ ] Colar o link público do formulário e os **4 códigos `entry.*`** na aba **Membros** do painel e configurar os valores de associação e reassociação, o complemento, a chave Pix e os links InfinitePay
- [ ] Publicar o Web App de comprovantes (`apps-script/comprovantes-pix.gs`), colar a URL `/exec` no campo de envio ao Google Drive da aba **Membros** e conferir a permissão de editor na pasta do Drive
- [ ] Criar no InfinitePay o link de **R$ 115,00** da reassociação e colar em **Link de pagamento digital · reassociação** na aba **Membros** (o link de R$ 130,00 não cobra R$ 115,00)
- [ ] Fazer uma assinatura de teste com conta de teste, conferir a linha na planilha do Drive, o comprovante Pix (PDF/PNG) na pasta do Drive e os links InfinitePay de associação e reassociação; testar a reassociação por Pix e por link; apagar os arquivos/linhas de teste e atualizar **Membros registrados**
- [ ] Colocar os links reais dos eventos (aba **Eventos**)
- [ ] Revisar datas, preços, avisos, jogos e produtos
- [ ] Trocar usuário/senha do painel (hashes em `assets/js/admin.js`) se ainda forem os de exemplo
- [ ] Testar no celular (320 px e 390 px): login, cadastro, ficha com foto, aba de pagamento (Pix e link), área do associado e reassociação
- [ ] Revisar as frases da faixa rolante na aba **Faixa** (texto exibido exatamente como digitado)
- [ ] Publicar e colocar o link na bio do Instagram
- [ ] Revisar a página de parceria MedCof (logos, textos, links do Instagram e do site oficial) e publicar os novos assets `medcof*.webp`
- [ ] Sempre que editar CSS/JS/HTML (fora o `content.js`), subir a versão do cache em `sw.js` (`aaamedfb-v17` → v18)

---

## 📁 Estrutura do projeto

```
aaamedfb-site/
├── index.html                ← home (eventos, assinatura de membro, loja, avisos, jogos, contato)
├── medcof.html               ← página de parceria com o Grupo MedCof
├── conta.html                ← entrar / criar conta de membro
├── pagamento.html            ← aba de pagamento da assinatura (Pix com comprovante + link InfinitePay)
├── membro.html               ← área exclusiva do associado + carteirinha digital
├── admin.html                ← painel do moderador (login + centro editável)
├── manifest.webmanifest
├── sw.js                     ← service worker (cache atual: aaamedfb-v17)
├── README.md
├── apps-script/
│   ├── comprovantes-pix.gs   ← Web App que salva os comprovantes Pix na pasta do Google Drive
│   └── LEIA-ME.md            ← passo a passo da publicação do Apps Script
└── assets/
    ├── css/style.css         ← visual oficial + estilos de conta, pagamento, associado e carteirinha
    ├── js/
    │   ├── content.js        ← conteúdo editável v2 (eventos, loja, avisos, jogos, assinatura e contato)
    │   ├── auth-core.js      ← contas locais (PBKDF2), ficha, foto, envio e situação de pagamento
    │   ├── site.js           ← renderiza conteúdo, números, compras, assinatura e POST ao Google Forms
    │   ├── conta.js          ← abas de login/cadastro e validações
    │   ├── pagamento.js      ← Pix (chave + comprovante PDF/PNG enviado ao Drive) e link InfinitePay
    │   ├── membro.js         ← carteirinha, dados, resumo do pagamento confirmado, troca de foto e edição
    │   ├── admin.js          ← login do painel, edição e configuração do Google Forms/pagamento
    │   └── main.js           ← menu mobile, animação de entrada, PWA
    └── img/                  ← logos oficiais, favicons, ícones do app e logos da MedCof
```

## 💡 Próximos passos possíveis

- **Backend de contas** (ex.: Firebase Authentication + Firestore ou Supabase): contas entre celular e computador, recuperação de senha, ficha/foto sincronizadas e carteirinha validável por QR Code
- **Confirmação real de assinatura e pagamento** (ex.: Mercado Pago, Asaas ou InfinitePay com webhook via Netlify/Vercel Functions): liberar a carteirinha só depois do pagamento confirmado pelo servidor, receber o comprovante e ler as respostas do Google Forms/planilha automaticamente
- Fotos reais das festas, dos jogos e da diretoria (deixa o site muito mais forte)
- Página de patrocinadores
- Domínio próprio
- Publicar direto do painel sem baixar arquivo (ex.: Netlify Functions + banco)

Feito com 🐺 para a Sanguinária. Qualquer ajuste, é só chamar!
