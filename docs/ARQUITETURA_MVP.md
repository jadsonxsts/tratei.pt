# Tratei.pt — Arquitetura e Especificação do MVP

> **Aviso de Conformidade**: Todos os textos legais, termos de utilização, declarações de não prática de atos reservados e políticas de privacidade/RGPD incluídos no MVP encontram-se explicitamente marcados como **`[A VALIDAR POR ADVOGADO]`**.

---

## 1. Identidade Visual e Conceito de Marca

- **Nome provisório**: **Tratei** (`tratei.pt`) — expressão quotidiana em Portugal que transmite alívio, resolução e confiança ("Já tratei disso").
- **Logótipo minimalista**: Um monograma geométrico em escudo/selo arredondado formando a letra **"T"** integrada com um **visto de verificação (check)** em traço contínuo. Remete simultaneamente a:
  1. **Selo de confiança e verificação profissional** (Ordens profissionais, KYC).
  2. **Ponte / resolução** ("assunto tratado").
- **Paleta de cores**:
  - **Primária — Verde Atlântico Profundo (`#0F4C5C`)**: institucional, confiança, seriedade jurídica/fiscal, com frescor moderno.
  - **Secundária — Esmeralda Verificado (`#0E7C66`)**: selo "Profissional verificado", estados aprovados e resolução.
  - **Acento — Terracota Lisboa (`#D96B43`)**: calor humano, acolhimento a imigrantes, CTAs secundários e identidade portuguesa contemporânea.
  - **Neutros**: Fundo **Pedra Clara (`#F8F7F4`)**, Superfície **Branco Puro (`#FFFFFF`)**, Texto **Ardósia (`#0F172A`)** e **Cinza Mudo (`#475569`)**.
- **Tipografia**: `Plus Jakarta Sans` (títulos e marca — geométrica, acolhedora e moderna) + `Inter` (interface, tabelas e formulários — alta legibilidade).
- **Localização e i18n**: Interface em **Português de Portugal (`pt-PT`)**, com dicionário estruturado em `src/i18n/` pronto para `en` pós-MVP. Valores em **EUR (€)** com indicação explícita de **IVA (23% ou isento art. 53.º CIVA)** e datas no formato PT (`dd/MM/aaaa`).

---

## 2. Modelo de Dados Completo (PostgreSQL / Neon + Prisma)

```mermaid
erDiagram
    User ||--o| ProfessionalProfile : "tem"
    User ||--o{ EmailVerificationToken : "verifica"
    User ||--o{ LegalAcceptance : "aceita"
    User ||--o{ EncryptedDocument : "envia"
    User ||--o{ ServiceRequest : "cria (cliente)"
    User ||--o{ Message : "envia"
    User ||--o{ ModerationReport : "denuncia"

    ProfessionalProfile ||--o{ ProfessionalCategoryApproval : "habilitado em A/B/C"
    ProfessionalProfile ||--o{ ProfessionalReviewLog : "historico admin"
    ProfessionalProfile ||--o{ EncryptedDocument : "comprovativos"
    ProfessionalProfile ||--o{ Proposal : "envia"
    ProfessionalProfile ||--o{ Review : "recebe"

    LegalDocumentVersion ||--o{ LegalAcceptance : "registo imutavel"

    ServiceCatalogItem ||--o{ ServiceRequest : "classifica"
    ServiceRequest ||--o{ Proposal : "recebe"
    ServiceRequest ||--o| Order : "gera"
    ServiceRequest ||--o{ EncryptedDocument : "anexos cifrados"

    Proposal ||--o| Order : "aceite em"
    Order ||--o{ Message : "chat interno"
    Order ||--o| Dispute : "disputa manual"
    Order ||--o| Review : "avaliacao"
```

### Principais Garantias no Modelo de Dados
1. **Isolamento estrito de categorias (`A_FREE`, `B_LEGAL`, `C_ACCOUNTING`)**: `ServiceRequest.categoryGroup` e `ProfessionalCategoryApproval` garantem por query e por validação de domínio que profissionais sem aprovação `APPROVED` em `B_LEGAL` ou `C_ACCOUNTING` nunca veem pedidos nem podem submeter propostas nessas categorias.
2. **Rastreabilidade legal imutável**: `LegalDocumentVersion` + `LegalAcceptance` guardam versão exata, timestamp, IP, `User-Agent` e hash `SHA-256` do texto aceite.
3. **Revalidação anual e expiração**: `ProfessionalProfile.nextRevalidationAt`, `ProfessionalCategoryApproval.licenseExpiresAt` e `insuranceExpiresAt` alimentam a suspensão automática diária e em tempo de execução.
4. **Cifragem de documentos (RGPD)**: `EncryptedDocument` guarda apenas metadados, `storageKey`, `encryptionIv` e `encryptionAuthTag` (AES-256-GCM), com suporte a `deletedAt` para eliminação a pedido.

---

## 3. Fluxos de Ecrã (UI/UX)

### A) Fluxo do Profissional (Fase 1 — Implementado)
1. **Landing Page (`/`)**: Mensagem clara de intermediação ("Encontre advogados, contabilistas certificados e especialistas verificados"), aviso legal visível, catálogo A/B/C (sem NIF/NISS).
2. **Criação de Conta (`/registar`)**: Nome, email, palavra-passe, escolha de perfil (Profissional / Cliente) -> geração de token de verificação de email (`/verificar-email?token=...`).
3. **Onboarding de Verificação em 5 Passos (`/profissional/cadastro`)**:
   - **Passo 1 — Identidade e KYC**: Nome completo, NIF (validação algorítmica PT de 9 dígitos), morada completa, telefone PT e verificação KYC externa (adaptador pronto para Stripe Identity/Sumsub).
   - **Passo 2 — Atividade Fiscal**: ENI (atividade aberta + CAE) ou Sociedade (denominação + CAE), regime de IVA e upload cifrado do comprovativo de atividade.
   - **Passo 3 — Categorias e Habilitações (A / B / C)**:
     - Cat. A: Portfólio (link ou PDF cifrado).
     - Cat. B: Seleção OA ou OSAE, n.º de cédula, validade, upload cifrado da cédula + apólice de seguro de responsabilidade civil (seguradora, n.º apólice, validade, upload cifrado).
     - Cat. C: OCC, n.º de inscrição, validade, upload cifrado do comprovativo + seguro de responsabilidade civil (obrigatório).
   - **Passo 4 — Aceites Legais Obrigatórios**: Leitura e aceite individual das 5 declarações/termos (todos marcados `[A VALIDAR POR ADVOGADO]`), gravados com versão, data, IP e SHA-256.
   - **Passo 5 — Submissão e Estado**: Transição de `DRAFT` para `PENDING`.
4. **Painel do Profissional (`/profissional/painel`)**:
   - Mostra estado atual (`Pendente`, `Aprovado`, `Suspenso`, `Rejeitado`), selo **"Profissional verificado"**, datas de validade de cédula/seguro e alerta de revalidação anual.
   - **Bloqueio rígido**: Enquanto `status !== APPROVED`, o separador de pedidos está bloqueado e explica exatamente o motivo.

### B) Painel de Administração (`/admin` — Fase 1 Implementado + Fases 2-4)
1. **Fila de Profissionais**: Filtros por estado (`PENDING`, `APPROVED`, `SUSPENDED`, `REJECTED`), contagem de expirações próximas e botão de execução manual da verificação de expiração.
2. **Ficha de Verificação Manual (`/admin/profissionais/[id]`)**:
   - Dados fiscais (NIF, CAE, morada), estado KYC, link direto para consulta nos registos públicos da **OA**, **OSAE** e **OCC**.
   - Descarregamento seguro (decifrado em memória apenas para Admin) dos comprovativos: atividade, cédula, seguro, portfólio.
   - Registo de aceites legais (versão, data, hash).
   - Ações com registo em `ProfessionalReviewLog`: **Aprovar (ativar selo)**, **Rejeitar (com motivo)**, **Suspender (com motivo)**.
3. *(Fases 2-4)* Separadores de **Pedidos**, **Disputas** e **Denúncias de Moderação**.

### C) Fluxo do Cliente (Fases 2-4)
1. **Criação de Conta** (email + verificação).
2. **Novo Pedido (`/cliente/pedidos/novo`)**: Seleção de categoria (A, B ou C), descrição, prazo desejado, orçamento opcional (EUR), anexos opcionais cifrados, filtro de moderação de palavras-chave.
3. **Comparação de Propostas (`/cliente/pedidos/[id]`)**: Cartões com preço base + IVA, total em EUR, prazo, âmbito, selo "Profissional verificado" e avaliações. Sem contactos visíveis.
4. **Checkout / Escrow**: Pagamento via Stripe Connect / Mangopay (retido até confirmação da entrega).
5. **Sala do Pedido (`/pedidos/[id]`)**: Chat interno com bloqueio anti-partilha de contactos (regex telefone/email/URLs + aviso), entrega de ficheiros cifrados, confirmação da entrega, abertura de disputa manual ou avaliação (1-5 estrelas).

---

## 4. Lista Completa de Endpoints da API

### Autenticação (Fase 1)
- `POST /api/auth/register` — Registo de conta (Cliente ou Profissional) + envio de token de verificação de email.
- `GET /api/auth/verify-email?token=...` — Valida token e ativa email.
- `POST /api/auth/login` — Autenticação com cookie `HttpOnly` (JWT HS256).
- `POST /api/auth/logout` — Termina sessão.
- `GET /api/auth/me` — Retorna utilizador autenticado e resumo do perfil profissional.

### Profissionais & Verificação Legal (Fase 1)
- `GET /api/legal/documents` — Lista versões ativas dos documentos legais (com flag `needsLawyerReview`).
- `GET /api/professionals/me` — Obtém perfil, categorias habilitadas, documentos, aceites e estado (executa verificação de expiração).
- `PUT /api/professionals/onboarding` — Guarda/submete etapas do cadastro (identidade, NIF, atividade, categorias A/B/C, cédulas, seguros, aceites legais).
- `POST /api/professionals/kyc/verify` — Inicia/conclui verificação KYC junto do fornecedor externo (adaptador).
- `POST /api/documents/upload` — Upload de documento cifrado em AES-256-GCM.
- `GET /api/documents/[id]` — Download autenticado e autorizado (apenas dono, admin ou profissional contratado).
- `DELETE /api/documents/[id]` — Eliminação lógica/física a pedido (RGPD).

### Administração & Conformidade (Fase 1 + Fases 2-4)
- `GET /api/admin/professionals` — Lista profissionais com filtros de estado e categorias.
- `GET /api/admin/professionals/[id]` — Ficha completa de verificação (cédula, seguro, KYC, aceites, logs).
- `POST /api/admin/professionals/[id]/decision` — Aprovar, rejeitar ou suspender profissional (com registo em `ProfessionalReviewLog` e `AuditLog`).
- `POST /api/cron/revalidate-professionals` — Job de revalidação anual: suspende automaticamente profissionais com cédula ou seguro expirados.
- `GET /api/admin/disputes` / `POST /api/admin/disputes/[id]/resolve` *(Fase 3-4)*.
- `GET /api/admin/reports` / `POST /api/admin/reports/[id]/action` *(Fase 4)*.

### Catálogo, Pedidos e Propostas (Fase 2)
- `GET /api/catalog` — Lista serviços ativos agrupados por A, B e C.
- `POST /api/requests` — Cliente cria pedido (com filtro de moderação).
- `GET /api/requests` — Cliente vê os seus pedidos; Profissional **aprovado** vê apenas pedidos abertos das **suas categorias aprovadas** (nunca B/C para A).
- `POST /api/requests/[id]/proposals` — Profissional aprovado envia proposta (bloqueio rígido se não tiver categoria validada + moderação de texto).
- `POST /api/proposals/[id]/accept` — Cliente aceita proposta e inicia pagamento em escrow.

### Pagamentos, Chat, Entregas e Avaliações (Fases 3-4)
- `POST /api/payments/checkout` — Cria PaymentIntent Stripe Connect / Mangopay (escrow).
- `POST /api/payments/webhook` — Processa confirmação de pagamento, desbloqueia chat/contactos e atualiza `Order`.
- `POST /api/orders/[id]/deliver` — Profissional submete entrega cifrada.
- `POST /api/orders/[id]/confirm` — Cliente confirma entrega e liberta pagamento (com retenção da comissão).
- `POST /api/orders/[id]/dispute` — Abre disputa manual (congela libertação).
- `GET /api/orders/[id]/messages` & `POST /api/orders/[id]/messages` — Chat interno com deteção e bloqueio de contactos antes do pagamento.
- `POST /api/orders/[id]/review` — Cliente avalia o profissional após conclusão.
- `POST /api/moderation/reports` — Botão de denúncia de anúncio, pedido ou proposta.

---

## 5. Plano de Desenvolvimento em Fases

| Fase | Objetivo | Entregáveis Principais | Critério de Aceitação |
| :--- | :--- | :--- | :--- |
| **Fase 1** *(Entregue agora)* | **Fundações, Identidade Visual, Cadastro & Verificação de Profissionais** | Schema Neon Postgres, Auth com verificação de email, Cifragem AES-256-GCM, Onboarding 5 passos (KYC, NIF, ENI/Sociedade, A/B/C, cédula OA/OSAE/OCC, seguro), Aceites legais versionados com log, Painel Admin de verificação manual, Revalidação anual e suspensão automática. | Profissional sem aprovação/cédula validada não acede a pedidos; aceites gravados com versão e data; textos marcados `[A VALIDAR POR ADVOGADO]`. |
| **Fase 2** | **Pedidos do Cliente & Propostas Isoladas por Categoria** | Formulário de pedido do cliente com upload cifrado, feed de pedidos filtrado estritamente por A/B/C, envio e comparação de propostas com IVA calculado, moderação automática de palavras-chave proibidas. | Profissional Cat. A nunca vê nem envia proposta em B ou C; expressões proibidas ("garantimos autorização", "sem advogado") bloqueadas/sinalizadas. |
| **Fase 3** | **Pagamentos em Escrow (Stripe Connect / Mangopay)** | Onboarding financeiro do profissional (Connect), checkout EUR com IVA, retenção até entrega, cálculo automático de comissão por categoria, fluxo de disputa manual e reembolso. | Cliente só paga pela plataforma; fundos retidos até confirmação; dados de contacto só visíveis após pagamento. |
| **Fase 4** | **Chat Seguro, Entregas, Avaliações & Moderação** | Chat interno com bloqueio de email/telefone/links pré-pagamento, entrega de ficheiros cifrados, eliminação RGPD a pedido, avaliações verificadas, botão de denúncia e painel admin completo. | Tentativa de partilha de contacto no chat pré-pagamento é bloqueada com aviso; documentos do cliente acessíveis apenas ao profissional contratado. |
| **Fase 5** | **Hardening, Jurídico & Lançamento Beta PT** | Substituição dos textos `[A VALIDAR POR ADVOGADO]` pelas versões finais do escritório, integração de email transacional (Resend), KYC em produção (Stripe Identity), migração de blobs cifrados para R2/S3, testes E2E e lançamento controlado. | Auditoria de segurança, RGPD e conformidade legal concluída antes do tráfego público. |
