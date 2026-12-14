# Mesa de Presentes — Escolha de Presente por Cartas Embaralhadas

Experiência interativa e emocional de escolha de presente em família: o criador monta a cena com fotos e dicas reais, gera um link único para o presenteado, recebe o gabarito secreto no e-mail assim que as cartas são embaralhadas no servidor e acompanha a revelação definitiva.

## Como rodar localmente

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie o arquivo de exemplo de ambiente (opcional em desenvolvimento local):
   ```bash
   cp .env.example .env
   ```
3. Inicie o servidor completo (Express + Vite na porta 3000):
   ```bash
   npm run dev
   ```
4. Para gerar o build de produção e executar:
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## Variáveis de ambiente e serviços externos

Consulte `.env.example`:

- `APP_URL`: URL pública da aplicação (ex.: `https://sua-mesa.com.br`), usada na geração dos links de acesso por e-mail.
- `SESSION_SECRET`: Chave secreta longa e aleatória usada para assinar tokens temporários de mídia no servidor.
- **Envio real de e-mails** (configure **uma** das duas opções em produção):
  - **Resend**: `RESEND_API_KEY` e `EMAIL_FROM`
  - **SMTP (Nodemailer)**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` e `EMAIL_FROM`
  - *Nota*: Sem provedor de e-mail configurado, o sistema opera em modo de demonstração local (registrando o link de acesso na tela de entrada e os e-mails de Gabarito/Resultado na aba **Minhas rodadas** do criador).
- `STRICT_FRAME_OPTIONS=true`: Em produção HTTPS fora de iframe, ativa `X-Frame-Options: SAMEORIGIN` e `frame-ancestors 'self'` na CSP para nota A+ em avaliadores de cabeçalhos HTTP.

## Como adicionar uma nova skin (ocasião)

O motor do jogo (`server/routes.ts`, `RecipientPlayView.tsx` e `TactileCard.tsx`) é independente da ocasião. Para adicionar uma nova skin (por exemplo, `aniversario` ou `casamento`):

1. Adicione o identificador e os metadados de e-mail em `src/shared/skinsMeta.ts` (`SkinId` e `SKINS_META`).
2. Adicione as texturas da mesa e do verso da carta em `src/assets/images/` (ou caminhos locais estáticos).
3. Registre o pacote visual, sonoro, de ritmo e de textos em `src/skins/registry.ts` (`SKIN_REGISTRY`).

Não é necessário alterar a lógica de embaralhamento, envio de gabarito, travamento de escolha única ou rotas da API.

## Como o embaralhamento selado impede manipulação no navegador

- **Permutação no servidor**: Ao clicar em *Embaralhar as cartas*, a ordem final das posições é sorteada exclusivamente no servidor usando `crypto.randomInt` (Fisher-Yates imparcial) dentro de uma transação SQLite.
- **Posições opacas após o embaralhamento**: No estado `SHUFFLED`, `GET /api/play/:slug` retorna apenas índices numéricos (`slots: [0..N-1]`), sem nomes, dicas, identificadores ou URLs de fotos.
- **Bloqueio de fotos durante a escolha**: Durante o estado `SHUFFLED`, o endpoint `/api/media/:uploadId` recusa acessos via `roundSlug` (retornando `403`), impedindo associação por URL antes da escolha.
- **Gabarito exclusivo e escolha idempotente**: A escolha só é liberada após o registro/envio do gabarito ao criador. Cliques duplos, atualização de página ou envio manual de requisições para outra carta retornam o resultado já escolhido (ou `409 Conflict`), sem jamais trocar o presente nem reembaralhar.
- **Validação de uploads e tokens**: Fotos enviadas passam por checagem de *magic bytes* (apenas JPEG, PNG ou WebP reais) e são gravadas fora da pasta pública com IDs aleatórios de 192 bits. Tokens de login e sessão são armazenados no banco apenas como hashes SHA-256.

## Limitações reais de infraestrutura

- **E-mail**: Sem domínio verificado e credenciais SMTP/Resend válidas, os e-mails ficam restritos à prévia interna do criador.
- **Armazenamento persistente**: O banco SQLite (`data/app.db`) e as fotos privadas (`data/uploads/`) usam sistema de arquivos local; em plataformas *serverless* sem disco persistente, monte um volume persistente em `/data` ou adapte a camada de armazenamento.
