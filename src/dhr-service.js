const axios = require('axios');

/**
 * Gera uma cobrança PIX via API DHR Tecnologia
 * 
 * @param {Object} params - Parâmetros da cobrança
 * @param {number} params.valor - Valor em centavos (ex: 1290 = R$ 12,90)
 * @param {string} params.nome - Nome do cliente
 * @param {string} params.email - Email do cliente
 * @param {string} params.telefone - Telefone do cliente
 * @param {string} params.documento - CPF/CNPJ do cliente
 * @param {string} params.referencia - Referência externa
 * @returns {Object} Resultado da operação
 */
async function gerarPixDHR({ valor, nome, email, telefone, documento, referencia }) {
  const PUBLIC_KEY = process.env.DHR_PUBLIC_KEY;
  const SECRET_KEY = process.env.DHR_SECRET_KEY;
  const API_URL = process.env.DHR_API_URL || 'https://api.dhrtecnologialtda.com/v1';
  const EXPIRACAO_DIAS = parseInt(process.env.PIX_EXPIRACAO_DIAS) || 1;

  // Validar credenciais
  if (!PUBLIC_KEY || !SECRET_KEY) {
    return {
      sucesso: false,
      erro: 'Credenciais da API DHR não configuradas. Verifique as variáveis de ambiente.'
    };
  }

  // Limpar documento (apenas números)
  const docLimpo = (documento || '00000000000').replace(/[^0-9]/g, '');
  const tipoDoc = docLimpo.length === 11 ? 'cpf' : 'cnpj';

  // Limpar telefone (apenas números)
  const telLimpo = (telefone || '11999999999').replace(/[^0-9]/g, '');

  // Gerar referência única
  const externalRef = `PIXAUTO-${referencia}-${Date.now()}`;

  // Montar payload da transação
  const payload = {
    amount: valor,
    paymentMethod: 'pix',
    pix: {
      expiresInDays: EXPIRACAO_DIAS
    },
    items: [
      {
        title: `Pagamento PIX - ${referencia}`,
        unitPrice: valor,
        quantity: 1,
        tangible: false
      }
    ],
    customer: {
      name: nome || 'Cliente',
      email: email || 'cliente@email.com',
      phone: telLimpo,
      document: {
        number: docLimpo,
        type: tipoDoc
      }
    },
    externalRef: externalRef,
    metadata: JSON.stringify({
      referencia: referencia,
      tipo: 'PIX_AUTOMATICO',
      gerado_em: new Date().toISOString()
    })
  };

  // Configurar autenticação Basic
  const auth = Buffer.from(`${PUBLIC_KEY}:${SECRET_KEY}`).toString('base64');

  console.log('[DHR] Enviando requisição para API DHR...');
  console.log('[DHR] URL:', `${API_URL}/transactions`);
  console.log('[DHR] Valor:', `R$ ${(valor / 100).toFixed(2)}`);
  console.log('[DHR] Cliente:', nome);

  try {
    const response = await axios.post(
      `${API_URL}/transactions`,
      payload,
      {
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        timeout: 30000
      }
    );

    const data = response.data;
    console.log('[DHR] Resposta recebida. Status HTTP:', response.status);
    console.log('[DHR] Transaction ID:', data.id);
    console.log('[DHR] Status:', data.status);

    // Verificar se o PIX foi gerado com sucesso
    if (data.pix && data.pix.qrcode) {
      const pixCode = data.pix.qrcode;
      const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(pixCode)}`;

      console.log('[DHR] PIX gerado com sucesso!');
      console.log('[DHR] Código PIX (primeiros 50 chars):', pixCode.substring(0, 50) + '...');

      return {
        sucesso: true,
        dados: {
          transactionId: data.id,
          status: data.status,
          pixCopiaCola: pixCode,
          qrcodeUrl: qrCodeUrl,
          expirationDate: data.pix.expirationDate || null,
          fee: data.fee ? data.fee.amount : 0,
          externalRef: externalRef
        }
      };
    } else {
      console.error('[DHR] Resposta sem código PIX:', JSON.stringify(data));
      return {
        sucesso: false,
        erro: 'API DHR não retornou o código PIX',
        detalhes: data
      };
    }
  } catch (error) {
    let mensagemErro = 'Erro ao conectar com a API DHR';
    let detalhes = {};

    if (error.response) {
      // Erro da API
      const status = error.response.status;
      const errorData = error.response.data;

      console.error('[DHR] Erro HTTP:', status);
      console.error('[DHR] Resposta:', JSON.stringify(errorData));

      if (status === 401) {
        mensagemErro = 'Credenciais de API inválidas. Verifique suas chaves DHR.';
      } else if (status === 400) {
        mensagemErro = errorData.message || errorData.error || 'Dados inválidos enviados à API.';
      } else if (status === 422) {
        mensagemErro = errorData.message || 'Dados de validação inválidos.';
      } else {
        mensagemErro = errorData.message || errorData.error || `Erro HTTP ${status}`;
      }
      detalhes = errorData;
    } else if (error.code === 'ECONNABORTED') {
      mensagemErro = 'Timeout ao conectar com a API DHR';
    } else {
      mensagemErro = error.message;
    }

    console.error('[DHR] Erro final:', mensagemErro);

    return {
      sucesso: false,
      erro: mensagemErro,
      detalhes: detalhes
    };
  }
}

module.exports = { gerarPixDHR };
