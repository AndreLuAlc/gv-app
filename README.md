# Geração de Valor | nstech

Aplicação web do time de Geração de Valor, com três abas:

- **Roteiro:** o conceito de Geração de Valor e o passo a passo para conduzir a agenda com o cliente.
- **Perguntas e Respostas:** o roteiro da agenda de valor, salvo por cliente, com impressão em PDF.
- **Clientes:** o painel por etapa. Os cards são arrastáveis, têm os marcos P/C/T e abrem uma ficha com resumo, jornada, cronograma, checklist Pré Go-Live, tarefas, apontamentos e agenda de valor.

Todos os dados ficam num banco Postgres e são compartilhados entre todos que entram com a senha do time. O painel se atualiza sozinho a cada 15 segundos.

## Estrutura

```
public/            front-end estático (index.html, login.html, app.js, app.css)
api/               funções serverless da Vercel (uma por rota)
api/_lib/          banco, autenticação, validação e dados iniciais
dev-server.mjs     servidor local que imita a Vercel
vercel.json        cabeçalhos de segurança e URLs limpas
```

## Publicar na Vercel

1. **Coloque o projeto num repositório Git.** Use GitHub, GitLab ou Bitbucket e suba todos os arquivos desta pasta. Não suba `node_modules` nem `.data`: o `.gitignore` já exclui os dois.
2. **Importe o repositório na Vercel.** Em **Add New → Project**, importe o repositório.
   - Framework Preset: **Other**.
   - Build Command: vazio.
   - A Vercel serve a pasta `public` e transforma `api/` em funções automaticamente.
3. **Crie o banco.** No projeto, abra a aba **Storage** e crie um banco **Postgres (Neon)** conectado a este projeto. A Vercel cria sozinha a variável `DATABASE_URL`.
4. **Configure as variáveis.** Em **Settings → Environment Variables**:
   - `APP_PASSWORD`: a senha que o time vai usar para entrar.
   - `SESSION_SECRET`: uma chave aleatória longa. Para gerar uma, rode `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
   - `SEED_DEMO` (opcional): `false` para começar com o painel vazio. Sem essa variável, o painel começa com os 29 clientes do quadro de 25/11/2026.
5. **Publique de novo.** Faça um **Redeploy** para as variáveis valerem.
6. **Teste o acesso.** Abra o endereço do projeto, entre com seu nome e a senha do time, e compartilhe o link com o time.

As tabelas são criadas sozinhas no primeiro acesso.

## Trazer os dados da versão em HTML

Se o time já usou o arquivo HTML anterior:

1. Abra o HTML antigo e use **Exportar dados** na aba Clientes.
2. No aplicativo, use **Importar dados** e escolha esse arquivo.

A importação substitui todos os clientes, apontamentos e agendas do banco pelos do arquivo.

## Rodar no computador

```bash
npm install
cp .env.example .env.local   # ajuste APP_PASSWORD e SESSION_SECRET
npm run dev                  # http://localhost:3000
```

Sem `DATABASE_URL`, o servidor local usa um banco embutido na pasta `.data/`. Com `DATABASE_URL`, ele usa o Neon.

## Segurança

- O acesso é por uma senha única do time.
  - A sessão fica num cookie `httpOnly` assinado, válido por 30 dias.
  - Trocar o `SESSION_SECRET` desconecta todo mundo.
  - O login bloqueia um IP por 15 minutos depois de 10 tentativas erradas.
- Todas as rotas da API exigem sessão.
  - As alterações exigem JSON e um cabeçalho próprio, o que protege contra CSRF.
  - Os campos são validados no servidor.
  - As consultas ao banco são parametrizadas.
- O front-end escapa todo texto antes de exibir. O `vercel.json` aplica CSP, HSTS e outros cabeçalhos de segurança.
- Faça backups pelo botão **Exportar backup**, além dos backups automáticos do Neon.

Se mais tarde vocês precisarem de logins individuais ou de permissões diferentes por pessoa (por exemplo, só líderes excluírem clientes), a autenticação está concentrada em `api/_lib/auth.js` e pode ser trocada por um provedor como Microsoft Entra ID ou Google.
