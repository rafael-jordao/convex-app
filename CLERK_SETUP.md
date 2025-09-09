# Configuração JWT Template para Convex

Para resolver o erro "No JWT template exists with name: convex", siga estes passos:

## 1. Configurar JWT Template no Clerk Dashboard

1. **Acesse**: https://dashboard.clerk.com
2. **Selecione sua aplicação**: vital-buzzard-27
3. **Navegue para**: Configure → JWT Templates
4. **Clique em**: "New template"
5. **Configure os campos**:
   - **Name**: `convex` (exatamente assim, case-sensitive)
   - **Token lifetime**: 3600 (1 hora)
   - **Custom signing key**: Deixe vazio (usar padrão)
   - **Claims**: Use este JSON exato:

```json
{
  "iss": "https://vital-buzzard-27.clerk.accounts.dev",
  "sub": "{{user.id}}",
  "aud": "convex",
  "exp": {{exp}},
  "iat": {{iat}},
  "nbf": {{nbf}},
  "azp": "convex",
  "email": "{{user.primary_email_address.email_address}}",
  "email_verified": {{user.primary_email_address.verification.status == "verified"}},
  "family_name": "{{user.last_name}}",
  "given_name": "{{user.first_name}}",
  "name": "{{user.full_name}}",
  "picture": "{{user.image_url}}",
  "username": "{{user.username}}"
}
```

6. **Salve o template**

## 2. Configurar Google OAuth

1. **No Clerk Dashboard**: Configure → SSO Connections
2. **Adicione Google**:
   - Ative o provider Google
   - Configure Client ID e Client Secret do Google Cloud Console
3. **Configure as URLs de redirecionamento** no Google Cloud Console:
   - `https://vital-buzzard-27.clerk.accounts.dev/v1/oauth_callback`

## 3. Configurar Webhook (se necessário)

1. **No Clerk Dashboard**: Configure → Webhooks
2. **Endpoint URL**: `https://adjoining-dove-900.convex.cloud/clerk-webhook`
3. **Events**: Selecione `user.created`, `user.updated`, `user.deleted`
4. **Copie o Signing Secret** e adicione no `.env.local` como `CLERK_WEBHOOK_SECRET`

## 4. Variáveis de Ambiente no Convex Dashboard

No dashboard do Convex (https://dashboard.convex.dev/d/adjoining-dove-900), configure:

- `CLERK_JWT_ISSUER_DOMAIN=https://vital-buzzard-27.clerk.accounts.dev`
- `CLERK_WEBHOOK_SECRET=whsec_o9QyvuqBpjvzDWwLFmIKdEIWazFsl1CS`

## 5. Teste a Configuração

Após configurar tudo, teste visitando:

- `https://adjoining-dove-900.convex.cloud/test-auth` (deve retornar erro 401 se não logado)
- Faça login e teste novamente

## Problemas Comuns:

1. **Nome do template incorreto**: Deve ser exatamente `convex`
2. **Issuer incorreto**: Deve corresponder ao domínio do Clerk
3. **Audience incorreta**: Deve ser `convex`
4. **Variáveis de ambiente**: Devem estar tanto no `.env.local` quanto no Convex Dashboard
