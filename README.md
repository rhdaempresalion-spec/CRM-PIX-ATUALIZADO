# PIX Webhook Backend

Backend para geração automática de PIX via API DHR Tecnologia com integração CRM via webhook.

## Funcionalidades

- Recebe webhooks do CRM DataCrazy
- Gera PIX de R$ 12,90 automaticamente via API DHR Tecnologia
- Retorna o código PIX copia e cola para o CRM
- Verifica status de pagamento
- Recebe postbacks de confirmação de pagamento da DHR
- Página de demonstração com geração de PIX visual

## Endpoints

| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/` | Health check e lista de endpoints |
| GET | `/health` | Status detalhado do servidor |
| POST | `/webhook` | Recebe webhook do CRM e gera PIX |
| POST | `/api/gerar-pix` | Gera PIX via API direta |
| GET | `/api/status/:id` | Verifica status de pagamento |
| POST | `/webhook/dhr-postback` | Recebe postback da DHR |

## Deploy no Railway

1. Faça push do código para o GitHub
2. Acesse [railway.app](https://railway.app)
3. Crie um novo projeto e conecte o repositório GitHub
4. Configure as variáveis de ambiente:

```
DHR_PUBLIC_KEY=sua_public_key
DHR_SECRET_KEY=sua_secret_key
DHR_API_URL=https://api.dhrtecnologialtda.com/v1
CRM_WEBHOOK_URL=https://api.datacrazy.io/v1/crm/api/crm/flows/webhooks/SEU_ID/SEU_WEBHOOK
PIX_VALOR=1290
PIX_EXPIRACAO_DIAS=1
PORT=3000
NODE_ENV=production
```

5. O Railway fará o deploy automaticamente

## Integração JavaScript

Inclua o script `script-integracao.js` na sua página:

```html
<script>
  window.PIX_BACKEND_URL = 'https://seu-app.up.railway.app';
</script>
<script src="https://seu-app.up.railway.app/script-integracao.js"></script>
```

Depois use:

```javascript
// Gerar PIX
const resultado = await window.PixIntegracao.gerarPix({
  nome: 'João Silva',
  email: 'joao@email.com',
  telefone: '11999999999',
  documento: '12345678900'
});

if (resultado.sucesso) {
  console.log('Código PIX:', resultado.pixCopiaCola);
}
```

## Desenvolvimento Local

```bash
npm install
cp .env.example .env
# Edite o .env com suas credenciais
npm start
```

## Licença

ISC
