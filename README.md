# Academia Pumangol · Plataforma de formação

Site de apoio às formações da Academia Pumangol: slides para download, conteúdo interactivo por dia,
questionários ao vivo em tempo real, perguntas de estudo rotativas, repositório de anexos e backoffice.

- **Participantes:** entram com o código de acesso da formação e identificam-se (nome, função, posto).
- **Gestão:** `#/admin` (conta autorizada na tabela `ap_admins`).
- **Ecrã do formador:** `#/ecra/<id-da-sessão>`, aberto a partir do backoffice.

## Tecnologia
React + Vite (GitHub Pages) · Supabase (base de dados, tempo real, ficheiros).
O esquema da base de dados está em `supabase/`. As perguntas e respostas ficam só na base de dados.

## Desenvolvimento
```
npm install
npm run dev
```
Cada `push` para `main` publica automaticamente no GitHub Pages.
