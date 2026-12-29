/*
 * Mock da gateway de pagamento.
 *
 * Este arquivo simula a resposta de um serviço de pagamento
 * para demonstrar o fluxo do checkout.
 *
 * Nenhuma cobrança real é feita. Em um projeto real, a criação
 * da cobrança deve acontecer no servidor, porque a chave secreta
 * da gateway nunca pode ficar exposta no navegador.
 */

export type MockPaymentMethod = 'pix' | 'card'

// Dados mínimos enviados para processar o pagamento.
export interface MockPaymentRequest {
  amount: number
  method: MockPaymentMethod
  cardNumber?: string
}

// Resposta quando o pagamento simulado é aprovado.
export interface MockPaymentApproved {
  status: 'approved'
  transactionId: string
  amount: number
  method: MockPaymentMethod
  message: string
  pixCode?: string
  cardLast4?: string
}

// Resposta quando o pagamento simulado é recusado.
export interface MockPaymentDeclined {
  status: 'declined'
  transactionId: string
  amount: number
  method: MockPaymentMethod
  code: 'card_declined'
  message: string
  cardLast4?: string
}

export type MockPaymentResponse =
  | MockPaymentApproved
  | MockPaymentDeclined

// Cartão de teste que sempre representa uma recusa.
const DECLINED_TEST_CARD = '4000000000000002'

// Tempo usado para simular a espera da rede.
const MOCK_DELAY_IN_MS = 1800

/*
 * Aguarda o tempo da simulação.
 *
 * Se a pessoa cancelar, a espera é interrompida imediatamente.
 */
function waitForMockResponse(signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Pagamento cancelado.', 'AbortError'))
      return
    }

    const timeoutId = window.setTimeout(() => {
      signal?.removeEventListener('abort', handleAbort)
      resolve()
    }, MOCK_DELAY_IN_MS)

    function handleAbort() {
      window.clearTimeout(timeoutId)
      reject(new DOMException('Pagamento cancelado.', 'AbortError'))
    }

    signal?.addEventListener('abort', handleAbort, { once: true })
  })
}

// Identifica se o erro aconteceu porque a pessoa cancelou.
export function isMockPaymentCancelled(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError'
}

/*
 * Processa um pagamento simulado.
 *
 * Pix e cartões válidos são aprovados.
 * O cartão de teste terminado em 0002 é recusado.
 */
export async function processMockPayment(
  request: MockPaymentRequest,
  signal?: AbortSignal,
): Promise<MockPaymentResponse> {
  if (request.amount <= 0) {
    throw new Error('O valor do pagamento deve ser maior que zero.')
  }

  await waitForMockResponse(signal)

  const transactionId = `mock-${crypto.randomUUID()}`
  const cardDigits = request.cardNumber?.replace(/\D/g, '') ?? ''
  const cardLast4 =
    request.method === 'card' && cardDigits.length >= 4
      ? cardDigits.slice(-4)
      : undefined

  if (request.method === 'card' && cardDigits === DECLINED_TEST_CARD) {
    return {
      status: 'declined',
      transactionId,
      amount: request.amount,
      method: request.method,
      code: 'card_declined',
      message:
        'O cartão foi recusado pela instituição financeira. Confira os dados ou tente outro cartão. Nenhuma cobrança foi feita.',
      cardLast4,
    }
  }

  return {
    status: 'approved',
    transactionId,
    amount: request.amount,
    method: request.method,
    message: 'Pagamento de demonstração aprovado.',
    pixCode:
      request.method === 'pix'
        ? `PIX-DEMONSTRACAO-${transactionId}`
        : undefined,
    cardLast4,
  }
}