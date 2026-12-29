import './App.css'
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react'
import {
  isMockPaymentCancelled,
  processMockPayment,
  type MockPaymentResponse,
} from './services/mockPaymentGateway'
import { lookupAddressByPostalCode } from './services/addressLookup'
import {
  BRAZILIAN_STATES,
  fetchCitiesByState,
} from './services/locationLookup'

/*
 * Checkout de demonstração.
 *
 * O pagamento é processado por um mock, apenas para demonstrar o fluxo.
 * Nenhuma cobrança real é feita e nenhum dado de cartão deve ser usado.
 */

type Theme = 'light' | 'dark'

// Na primeira visita, o tema acompanha a preferência do sistema.
function getInitialTheme(): Theme {
  try {
    const savedTheme = window.localStorage.getItem('checkout-theme')

    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme
    }
  } catch {
    // Se o navegador bloquear o armazenamento, usa a preferência do sistema.
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

// Recupera o tamanho de fonte escolhido anteriormente.
function getInitialFontScale() {
  try {
    const savedFontScale = Number(
      window.localStorage.getItem('checkout-font-scale'),
    )

    if (savedFontScale >= 0.8 && savedFontScale <= 1.4) {
      return savedFontScale
    }
  } catch {
    // Se o navegador bloquear o armazenamento, usa o tamanho padrão.
  }

  return 1
}

// Produto fixo usado para demonstrar o fluxo de compra.
const product = {
  name: 'Fone de ouvido Bluetooth',
  description: 'Som imersivo e bateria de longa duração',
  price: 199.99,
  imageUrl:
    'https://images.pexels.com/photos/3945667/pexels-photo-3945667.jpeg?auto=compress&w=1260&h=750&dpr=1',
  imageAlt:
    'Fone de ouvido Bluetooth preto, modelo over-ear, sobre fundo branco',
}

// Formatador criado uma única vez e reutilizado em toda a tela.
const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function formatCurrency(value: number) {
  return currencyFormatter.format(value)
}

/*
 * Máscaras de entrada.
 *
 * Elas organizam o valor enquanto a pessoa digita.
 * A conferência final continua sendo feita pela validação do formulário.
 */
function formatPostalCode(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 8)

  if (digits.length > 5) {
    return `${digits.slice(0, 5)}-${digits.slice(5)}`
  }

  return digits
}

function formatCardNumber(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 16)
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ')
}

function formatCardExpiry(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 4)

  if (digits.length > 2) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`
  }

  return digits
}

function formatCardCvc(value: string) {
  return value.replace(/\D/g, '').slice(0, 4)
}

// Cada campo pode ter uma mensagem de erro ou ficar sem erro.
type FormErrors = {
  customerName?: string
  customerEmail?: string
  postalCode?: string
  streetAddress?: string
  streetNumber?: string
  neighborhood?: string
  city?: string
  addressState?: string
  cardNumber?: string
  cardName?: string
  cardExpiry?: string
  cardCvc?: string
}

// O pagamento fica em apenas um destes estados por vez.
type PaymentStatus =
  | 'idle'
  | 'processing'
  | 'success'
  | 'failure'
  | 'cancelled'

// Estado da busca automática de endereço pelo CEP.
type AddressLookupStatus = 'idle' | 'loading' | 'success' | 'error'

/*
 * Regras de validação de cada campo.
 *
 * A mesma função é usada durante a digitação e no envio,
 * para a regra existir em um único lugar.
 */
function getFieldError(
  field: keyof FormErrors,
  value: string,
): string | undefined {
  switch (field) {
    case 'customerName':
      if (!value.trim()) return 'Informe seu nome completo.'
      if (value.trim().length < 3) {
        return 'O nome precisa ter pelo menos 3 letras.'
      }
      return undefined

    case 'customerEmail':
      if (!value.trim()) return 'Informe seu e-mail.'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
        return 'Informe um e-mail válido.'
      }
      return undefined

    case 'postalCode': {
      const digits = value.replace(/\D/g, '')
      if (!digits) return 'Informe seu CEP.'
      if (digits.length !== 8) {
        return 'Informe um CEP válido, com 8 dígitos.'
      }
      return undefined
    }

    case 'streetAddress':
      if (value.trim().length < 3) {
        return 'Informe o nome da rua.'
      }
      return undefined

    case 'streetNumber':
      if (!value.trim()) {
        return 'Informe o número do endereço.'
      }
      return undefined

    case 'neighborhood':
      if (value.trim().length < 2) {
        return 'Informe o bairro.'
      }
      return undefined

    case 'city':
      if (!value.trim()) return 'Selecione sua cidade.'
      return undefined

    case 'addressState':
      if (!/^[A-Z]{2}$/.test(value.trim())) {
        return 'Selecione seu estado.'
      }
      return undefined

    case 'cardNumber': {
      const digits = value.replace(/\D/g, '')
      if (digits.length < 13 || digits.length > 19) {
        return 'Informe um número de cartão válido.'
      }
      return undefined
    }

    case 'cardName':
      if (value.trim().length < 3) {
        return 'Informe o nome impresso no cartão.'
      }
      return undefined

    case 'cardExpiry': {
      const expiryMatch = value.match(/^(0[1-9]|1[0-2])\/(\d{2})$/)

      if (!expiryMatch) {
        return 'Informe a validade no formato MM/AA.'
      }

      const expiryMonth = Number(expiryMatch[1])
      const expiryYear = 2000 + Number(expiryMatch[2])
      const now = new Date()
      const currentYear = now.getFullYear()
      const currentMonth = now.getMonth() + 1

      if (
        expiryYear < currentYear ||
        (expiryYear === currentYear && expiryMonth < currentMonth)
      ) {
        return 'Este cartão está vencido.'
      }

      return undefined
    }

    case 'cardCvc': {
      const digits = value.replace(/\D/g, '')
      if (digits.length < 3 || digits.length > 4) {
        return 'Informe o CVC com 3 ou 4 dígitos.'
      }
      return undefined
    }
  }
}

export default function App() {
  // Preferências de acessibilidade e aparência.
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const [fontScale, setFontScale] = useState(getInitialFontScale)

  // Quantidade do produto.
  const [quantity, setQuantity] = useState(1)

  // Dados de entrega.
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [streetAddress, setStreetAddress] = useState('')
  const [streetNumber, setStreetNumber] = useState('')
  const [neighborhood, setNeighborhood] = useState('')
  const [city, setCity] = useState('')
  const [addressState, setAddressState] = useState('')
  const [addressLookupStatus, setAddressLookupStatus] =
    useState<AddressLookupStatus>('idle')

  // Cidades do estado selecionado, vindas do IBGE.
  const [cities, setCities] = useState<string[]>([])
  const [citiesLoading, setCitiesLoading] = useState(false)
  const [citiesError, setCitiesError] = useState(false)

  // Forma de pagamento e dados do cartão de demonstração.
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'card'>('pix')
  const [cardNumber, setCardNumber] = useState('')
  const [cardName, setCardName] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvc, setCardCvc] = useState('')

  // Erros do formulário e resultado do pagamento.
  const [errors, setErrors] = useState<FormErrors>({})
  const [formErrorSummary, setFormErrorSummary] = useState('')
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('idle')
  const [paymentMessage, setPaymentMessage] = useState('')
  const [paymentResult, setPaymentResult] =
    useState<MockPaymentResponse | null>(null)
  const [pixCodeCopied, setPixCodeCopied] = useState(false)

  // Guarda o controlador usado para cancelar o pagamento em andamento.
  const paymentAbortControllerRef = useRef<AbortController | null>(null)

  // Permite levar o foco para o resultado do pagamento.
  const paymentFeedbackRef = useRef<HTMLDivElement | null>(null)

  // Valores calculados a partir da quantidade escolhida.
  const shippingPrice = 19.9
  const subtotal = product.price * quantity
  const total = subtotal + shippingPrice
  const isProcessing = paymentStatus === 'processing'
  const isPaymentLocked = isProcessing || paymentStatus === 'success'
  const fontScalePercentage = Math.round(fontScale * 100)

  // Aplica e salva o tema escolhido.
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.body.dataset.theme = theme
    document.documentElement.style.colorScheme = theme

    try {
      window.localStorage.setItem('checkout-theme', theme)
    } catch {
      // A troca de tema continua funcionando mesmo sem armazenamento.
    }
  }, [theme])

  // Salva o tamanho de fonte escolhido.
  useEffect(() => {
    try {
      window.localStorage.setItem(
        'checkout-font-scale',
        String(fontScale),
      )
    } catch {
      // O ajuste de fonte continua funcionando mesmo sem armazenamento.
    }
  }, [fontScale])

  /*
   * Carrega o VLibras uma única vez.
   *
   * O script oficial cria o botão flutuante azul na lateral da tela.
   */
  useEffect(() => {
    if (document.querySelector('#vlibras-plugin-script')) {
      return
    }

    const script = document.createElement('script')
    script.id = 'vlibras-plugin-script'
    script.src = 'https://vlibras.gov.br/app/vlibras-plugin.js'
    script.async = true
    document.body.appendChild(script)
  }, [])

  // Cancela a operação se a tela for fechada durante o processamento.
  useEffect(() => {
    return () => {
      paymentAbortControllerRef.current?.abort()
    }
  }, [])

  /*
   * Quando o pagamento termina, o foco vai para o resultado.
   * Assim, quem usa teclado ou leitor de tela não perde a resposta.
   */
  useEffect(() => {
    if (
      paymentStatus === 'success' ||
      paymentStatus === 'failure' ||
      paymentStatus === 'cancelled'
    ) {
      paymentFeedbackRef.current?.focus()
    }
  }, [paymentStatus])

  /*
   * Busca o endereço quando o CEP fica completo.
   *
   * Se a pessoa alterar o CEP durante a busca,
   * a consulta anterior é cancelada.
   */
  useEffect(() => {
    const digits = postalCode.replace(/\D/g, '')

    if (digits.length !== 8) {
      setAddressLookupStatus('idle')
      return
    }

    const abortController = new AbortController()

    setAddressLookupStatus('loading')

    lookupAddressByPostalCode(postalCode, abortController.signal)
      .then((result) => {
        if (abortController.signal.aborted) {
          return
        }

        if (!result) {
          setAddressLookupStatus('error')
          return
        }

        if (result.street) {
          setStreetAddress(result.street)
        }

        if (result.neighborhood) {
          setNeighborhood(result.neighborhood)
        }

        if (result.city) {
          setCity(result.city)
        }

        if (result.state) {
          setAddressState(result.state)
        }

        // Os campos preenchidos automaticamente deixam de ter erro.
        setErrors((currentErrors) => {
          const nextErrors = { ...currentErrors }

          if (result.street) delete nextErrors.streetAddress
          if (result.neighborhood) delete nextErrors.neighborhood
          if (result.city) delete nextErrors.city
          if (result.state) delete nextErrors.addressState

          return nextErrors
        })

        setAddressLookupStatus('success')

        // Depois do preenchimento, o próximo dado necessário é o número.
        if (result.street) {
          window.setTimeout(() => {
            document.getElementById('street-number')?.focus()
          }, 0)
        }
      })
      .catch((error: unknown) => {
        if (
          error instanceof DOMException &&
          error.name === 'AbortError'
        ) {
          return
        }

        setAddressLookupStatus('error')
      })

    return () => {
      abortController.abort()
    }
  }, [postalCode])

  /*
   * Carrega as cidades sempre que o estado muda,
   * seja pela seleção manual ou pelo preenchimento via CEP.
   */
  useEffect(() => {
    if (!addressState) {
      setCities([])
      setCitiesLoading(false)
      setCitiesError(false)
      return
    }

    const abortController = new AbortController()

    setCitiesLoading(true)
    setCitiesError(false)

    fetchCitiesByState(addressState, abortController.signal)
      .then((cityNames) => {
        if (abortController.signal.aborted) {
          return
        }

        setCities(cityNames)
      })
      .catch((error: unknown) => {
        if (
          error instanceof DOMException &&
          error.name === 'AbortError'
        ) {
          return
        }

        setCities([])
        setCitiesError(true)
      })
      .finally(() => {
        if (!abortController.signal.aborted) {
          setCitiesLoading(false)
        }
      })

    return () => {
      abortController.abort()
    }
  }, [addressState])

  // Alterna entre os modos claro e escuro.
  function toggleTheme() {
    setTheme((currentTheme) =>
      currentTheme === 'dark' ? 'light' : 'dark',
    )
  }

  // A fonte fica entre 80% e 140%, em passos de 10%.
  function decreaseFontSize() {
    setFontScale((currentScale) =>
      Math.max(0.8, Math.round((currentScale - 0.1) * 10) / 10),
    )
  }

  function resetFontSize() {
    setFontScale(1)
  }

  function increaseFontSize() {
    setFontScale((currentScale) =>
      Math.min(1.4, Math.round((currentScale + 0.1) * 10) / 10),
    )
  }

  // Remove um aviso antigo quando a pessoa altera os dados.
  function clearPaymentFeedback() {
    if (paymentStatus === 'failure' || paymentStatus === 'cancelled') {
      setPaymentStatus('idle')
      setPaymentMessage('')
      setPaymentResult(null)
      setPixCodeCopied(false)
    }
  }

  // A quantidade fica sempre entre 1 e 10.
  function decreaseQuantity() {
    clearPaymentFeedback()
    setQuantity((currentQuantity) => Math.max(1, currentQuantity - 1))
  }

  function increaseQuantity() {
    clearPaymentFeedback()
    setQuantity((currentQuantity) => Math.min(10, currentQuantity + 1))
  }

  /*
   * Valida o campo durante a digitação.
   *
   * O valor novo é recebido por parâmetro porque o estado
   * ainda não foi atualizado neste momento.
   */
  function updateFieldError(field: keyof FormErrors, value: string) {
    clearPaymentFeedback()
    setFormErrorSummary('')

    const message = getFieldError(field, value)

    setErrors((currentErrors) => {
      const nextErrors = { ...currentErrors }

      if (message) {
        nextErrors[field] = message
      } else {
        delete nextErrors[field]
      }

      return nextErrors
    })
  }

  // Ao trocar o estado manualmente, a cidade anterior não vale mais.
  function handleAddressStateChange(stateCode: string) {
    clearPaymentFeedback()
    setFormErrorSummary('')
    setAddressState(stateCode)
    setCity('')
    updateFieldError('addressState', stateCode)

    setErrors((currentErrors) => {
      const nextErrors = { ...currentErrors }
      delete nextErrors.city
      return nextErrors
    })
  }

  function handlePaymentMethodChange(method: 'pix' | 'card') {
    clearPaymentFeedback()
    setFormErrorSummary('')
    setPaymentMethod(method)

    // Quem escolhe Pix não deve continuar vendo erros do cartão.
    if (method === 'pix') {
      setErrors((currentErrors) => {
        const nextErrors = { ...currentErrors }
        delete nextErrors.cardNumber
        delete nextErrors.cardName
        delete nextErrors.cardExpiry
        delete nextErrors.cardCvc
        return nextErrors
      })
    }
  }

  function cancelPayment() {
    // Interrompe a chamada ao mock da gateway.
    paymentAbortControllerRef.current?.abort()

    setPaymentStatus('cancelled')
    setPaymentMessage(
      'O pagamento foi cancelado e nenhuma cobrança foi feita.',
    )
    setPaymentResult(null)
    setPixCodeCopied(false)
  }

  // Volta todos os campos para o estado inicial.
  function resetCheckout() {
    paymentAbortControllerRef.current?.abort()
    paymentAbortControllerRef.current = null

    setQuantity(1)
    setCustomerName('')
    setCustomerEmail('')
    setPostalCode('')
    setStreetAddress('')
    setStreetNumber('')
    setNeighborhood('')
    setCity('')
    setAddressState('')
    setAddressLookupStatus('idle')
    setCities([])
    setCitiesLoading(false)
    setCitiesError(false)
    setPaymentMethod('pix')
    setCardNumber('')
    setCardName('')
    setCardExpiry('')
    setCardCvc('')
    setErrors({})
    setFormErrorSummary('')
    setPaymentStatus('idle')
    setPaymentMessage('')
    setPaymentResult(null)
    setPixCodeCopied(false)
  }

  // Copia o código Pix de demonstração para a área de transferência.
  async function copyPixCode() {
    if (paymentResult?.status !== 'approved' || !paymentResult.pixCode) {
      return
    }

    try {
      await navigator.clipboard.writeText(paymentResult.pixCode)
      setPixCodeCopied(true)
    } catch {
      setPixCodeCopied(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    // Evita envio duplicado durante o processamento ou após a aprovação.
    if (isProcessing || paymentStatus === 'success') {
      return
    }

    const values: Record<keyof FormErrors, string> = {
      customerName,
      customerEmail,
      postalCode,
      streetAddress,
      streetNumber,
      neighborhood,
      city,
      addressState,
      cardNumber,
      cardName,
      cardExpiry,
      cardCvc,
    }

    // Os campos do cartão só são validados quando ele é a forma escolhida.
    const fieldsToValidate: Array<keyof FormErrors> = [
      'customerName',
      'customerEmail',
      'postalCode',
      'streetAddress',
      'streetNumber',
      'neighborhood',
      'addressState',
      'city',
    ]

    if (paymentMethod === 'card') {
      fieldsToValidate.push('cardNumber', 'cardName', 'cardExpiry', 'cardCvc')
    }

    const newErrors: FormErrors = {}

    for (const field of fieldsToValidate) {
      const message = getFieldError(field, values[field])

      if (message) {
        newErrors[field] = message
      }
    }

    setErrors(newErrors)

    if (Object.keys(newErrors).length > 0) {
      const errorCount = Object.keys(newErrors).length

      setFormErrorSummary(
        errorCount === 1
          ? 'Confira 1 campo destacado antes de continuar.'
          : `Confira ${errorCount} campos destacados antes de continuar.`,
      )

      const fieldIds: Record<keyof FormErrors, string> = {
        customerName: 'customer-name',
        customerEmail: 'customer-email',
        postalCode: 'postal-code',
        streetAddress: 'street-address',
        streetNumber: 'street-number',
        neighborhood: 'neighborhood',
        city: 'city',
        addressState: 'address-state',
        cardNumber: 'card-number',
        cardName: 'card-name',
        cardExpiry: 'card-expiry',
        cardCvc: 'card-cvc',
      }

      const firstErrorField = fieldsToValidate.find(
        (field) => newErrors[field],
      )

      // Leva a pessoa direto para o primeiro campo que precisa de correção.
      if (firstErrorField) {
        document.getElementById(fieldIds[firstErrorField])?.focus()
      }

      return
    }

    setFormErrorSummary('')

    const abortController = new AbortController()
    paymentAbortControllerRef.current = abortController

    setPaymentStatus('processing')
    setPaymentMessage(
      paymentMethod === 'pix'
        ? 'Gerando a cobrança Pix de demonstração...'
        : 'Enviando o pagamento de demonstração...',
    )
    setPaymentResult(null)
    setPixCodeCopied(false)

    try {
      // A tela envia apenas os dados necessários para o mock.
      const response = await processMockPayment(
        {
          amount: total,
          method: paymentMethod,
          cardNumber: paymentMethod === 'card' ? cardNumber : undefined,
        },
        abortController.signal,
      )

      setPaymentResult(response)

      if (response.status === 'declined') {
        setPaymentStatus('failure')
        setPaymentMessage(response.message)
        return
      }

      setPaymentStatus('success')
      setPaymentMessage(
        `Pedido de demonstração confirmado no valor de ${formatCurrency(response.amount)} via ${
          response.method === 'pix' ? 'Pix' : 'cartão de crédito'
        }. Nenhum pagamento real foi feito.`,
      )
    } catch (error) {
      // O cancelamento já mostrou sua própria mensagem.
      if (isMockPaymentCancelled(error)) {
        return
      }

      setPaymentStatus('failure')
      setPaymentMessage(
        'Não foi possível processar o pagamento agora. Tente novamente em alguns instantes. Nenhuma cobrança foi feita.',
      )
      setPaymentResult(null)
    } finally {
      if (paymentAbortControllerRef.current === abortController) {
        paymentAbortControllerRef.current = null
      }
    }
  }

  return (
    <>
      {/* Atalho para quem navega pelo teclado. */}
      <a className="skip-link" href="#checkout-title">
        Pular para o checkout
      </a>

      <main
        className="App"
        data-theme={theme}
        style={{ '--font-scale': fontScale } as CSSProperties}
      >
        {/* Barra superior discreta de acessibilidade. */}
        <div
          className="accessibility-bar"
          role="group"
          aria-label="Ferramentas de acessibilidade"
        >
          <span className="accessibility-label">Acessibilidade</span>

          <div className="accessibility-controls">
            <div
              className="font-controls"
              role="group"
              aria-label="Tamanho da fonte"
            >
              <button
                type="button"
                onClick={decreaseFontSize}
                disabled={fontScale <= 0.8}
                aria-label="Diminuir tamanho da fonte"
              >
                A−
              </button>

              <button
                type="button"
                onClick={resetFontSize}
                aria-label="Voltar ao tamanho padrão da fonte"
              >
                A
              </button>

              <button
                type="button"
                onClick={increaseFontSize}
                disabled={fontScale >= 1.4}
                aria-label="Aumentar tamanho da fonte"
              >
                A+
              </button>

              <output
                aria-live="polite"
                aria-label={`Fonte em ${fontScalePercentage} por cento`}
              >
                {fontScalePercentage}%
              </output>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={theme === 'dark'}
              aria-label={
                theme === 'dark'
                  ? 'Ativar modo claro'
                  : 'Ativar modo escuro'
              }
            >
              {theme === 'dark' ? '☀ Claro' : '🌙 Escuro'}
            </button>
          </div>
        </div>

        <h1 className="page-title">Minha loja</h1>

        {/* Produto com foto quadrada ao lado das informações. */}
        <section className="product" aria-labelledby="product-title">
          <div className="product-layout">
            <img
              className="product-photo"
              src={product.imageUrl}
              alt={product.imageAlt}
              width="1260"
              height="750"
            />

            <div className="product-details">
              <h2 id="product-title">{product.name}</h2>
              <p>{product.description}</p>
              <p className="price">{formatCurrency(product.price)}</p>

              <div className="quantity">
                <button
                  type="button"
                  onClick={decreaseQuantity}
                  disabled={quantity === 1 || isPaymentLocked}
                  aria-label="Diminuir quantidade"
                >
                  -
                </button>

                <output
                  aria-live="polite"
                  aria-label={`Quantidade selecionada: ${quantity}`}
                >
                  {quantity}
                </output>

                <button
                  type="button"
                  onClick={increaseQuantity}
                  disabled={quantity === 10 || isPaymentLocked}
                  aria-label="Aumentar quantidade"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Dados de entrega e pagamento */}
        <section className="checkout" aria-labelledby="checkout-title">
          <h2 id="checkout-title" tabIndex={-1}>
            Dados para entrega
          </h2>

          {formErrorSummary && (
            <p className="form-error-summary" role="alert">
              {formErrorSummary}
            </p>
          )}

          <form id="checkout-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="customer-name">Nome completo</label>
              <input
                id="customer-name"
                name="customerName"
                type="text"
                value={customerName}
                onChange={(event) => {
                  setCustomerName(event.target.value)
                  updateFieldError('customerName', event.target.value)
                }}
                autoComplete="name"
                placeholder="Seu nome completo"
                disabled={isPaymentLocked}
                aria-required="true"
                aria-invalid={Boolean(errors.customerName)}
                aria-describedby={
                  errors.customerName ? 'customer-name-error' : undefined
                }
              />
              {errors.customerName && (
                <p className="field-error" id="customer-name-error">
                  {errors.customerName}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="customer-email">E-mail</label>
              <input
                id="customer-email"
                name="customerEmail"
                type="email"
                value={customerEmail}
                onChange={(event) => {
                  setCustomerEmail(event.target.value)
                  updateFieldError('customerEmail', event.target.value)
                }}
                autoComplete="email"
                placeholder="Seu e-mail"
                disabled={isPaymentLocked}
                aria-required="true"
                aria-invalid={Boolean(errors.customerEmail)}
                aria-describedby={
                  errors.customerEmail ? 'customer-email-error' : undefined
                }
              />
              {errors.customerEmail && (
                <p className="field-error" id="customer-email-error">
                  {errors.customerEmail}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="postal-code">CEP</label>
              <input
                id="postal-code"
                name="postalCode"
                type="text"
                value={postalCode}
                onChange={(event) => {
                  const formattedValue = formatPostalCode(event.target.value)
                  setPostalCode(formattedValue)
                  updateFieldError('postalCode', formattedValue)
                }}
                autoComplete="postal-code"
                inputMode="numeric"
                maxLength={9}
                placeholder="00000-000"
                disabled={isPaymentLocked}
                aria-required="true"
                aria-invalid={Boolean(errors.postalCode)}
                aria-describedby={
                  errors.postalCode ? 'postal-code-error' : undefined
                }
              />
              {errors.postalCode && (
                <p className="field-error" id="postal-code-error">
                  {errors.postalCode}
                </p>
              )}

              {addressLookupStatus !== 'idle' && (
                <p
                  className={`address-lookup-status address-lookup-status--${addressLookupStatus}`}
                  aria-live="polite"
                >
                  {addressLookupStatus === 'loading' &&
                    'Buscando endereço pelo CEP...'}
                  {addressLookupStatus === 'success' &&
                    'Endereço preenchido automaticamente. Confira os dados e informe o número.'}
                  {addressLookupStatus === 'error' &&
                    'Não foi possível buscar esse CEP. Você pode preencher o endereço manualmente.'}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="street-address">Rua</label>
              <input
                id="street-address"
                name="streetAddress"
                type="text"
                value={streetAddress}
                onChange={(event) => {
                  setStreetAddress(event.target.value)
                  updateFieldError('streetAddress', event.target.value)
                }}
                autoComplete="street-address"
                placeholder="Nome da rua"
                disabled={isPaymentLocked}
                aria-required="true"
                aria-invalid={Boolean(errors.streetAddress)}
                aria-describedby={
                  errors.streetAddress ? 'street-address-error' : undefined
                }
              />
              {errors.streetAddress && (
                <p className="field-error" id="street-address-error">
                  {errors.streetAddress}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="street-number">Número</label>
              <input
                id="street-number"
                name="streetNumber"
                type="text"
                value={streetNumber}
                onChange={(event) => {
                  setStreetNumber(event.target.value)
                  updateFieldError('streetNumber', event.target.value)
                }}
                autoComplete="off"
                placeholder="Número ou S/N"
                disabled={isPaymentLocked}
                aria-required="true"
                aria-invalid={Boolean(errors.streetNumber)}
                aria-describedby={
                  errors.streetNumber ? 'street-number-error' : undefined
                }
              />
              {errors.streetNumber && (
                <p className="field-error" id="street-number-error">
                  {errors.streetNumber}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="neighborhood">Bairro</label>
              <input
                id="neighborhood"
                name="neighborhood"
                type="text"
                value={neighborhood}
                onChange={(event) => {
                  setNeighborhood(event.target.value)
                  updateFieldError('neighborhood', event.target.value)
                }}
                autoComplete="address-level3"
                placeholder="Seu bairro"
                disabled={isPaymentLocked}
                aria-required="true"
                aria-invalid={Boolean(errors.neighborhood)}
                aria-describedby={
                  errors.neighborhood ? 'neighborhood-error' : undefined
                }
              />
              {errors.neighborhood && (
                <p className="field-error" id="neighborhood-error">
                  {errors.neighborhood}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="address-state">Estado</label>
              <select
                id="address-state"
                name="addressState"
                value={addressState}
                onChange={(event) =>
                  handleAddressStateChange(event.target.value)
                }
                autoComplete="address-level1"
                disabled={isPaymentLocked}
                aria-required="true"
                aria-invalid={Boolean(errors.addressState)}
                aria-describedby={
                  errors.addressState ? 'address-state-error' : undefined
                }
              >
                <option value="">Selecione o estado</option>
                {BRAZILIAN_STATES.map((state) => (
                  <option key={state.code} value={state.code}>
                    {state.code} · {state.name}
                  </option>
                ))}
              </select>
              {errors.addressState && (
                <p className="field-error" id="address-state-error">
                  {errors.addressState}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="city">Cidade</label>

              {citiesError ? (
                <input
                  id="city"
                  name="city"
                  type="text"
                  value={city}
                  onChange={(event) => {
                    setCity(event.target.value)
                    updateFieldError('city', event.target.value)
                  }}
                  autoComplete="address-level2"
                  placeholder="Digite sua cidade"
                  disabled={isPaymentLocked}
                  aria-required="true"
                  aria-invalid={Boolean(errors.city)}
                  aria-describedby={errors.city ? 'city-error' : undefined}
                />
              ) : (
                <select
                  id="city"
                  name="city"
                  value={city}
                  onChange={(event) => {
                    setCity(event.target.value)
                    updateFieldError('city', event.target.value)
                  }}
                  autoComplete="address-level2"
                  disabled={isPaymentLocked || !addressState || citiesLoading}
                  aria-required="true"
                  aria-invalid={Boolean(errors.city)}
                  aria-describedby={errors.city ? 'city-error' : undefined}
                >
                  <option value="">
                    {!addressState
                      ? 'Selecione primeiro o estado'
                      : citiesLoading
                        ? 'Carregando cidades...'
                        : 'Selecione a cidade'}
                  </option>

                  {/* Mantém a cidade do CEP visível enquanto a lista carrega. */}
                  {city && !cities.includes(city) && (
                    <option value={city}>{city}</option>
                  )}

                  {cities.map((cityName) => (
                    <option key={cityName} value={cityName}>
                      {cityName}
                    </option>
                  ))}
                </select>
              )}

              {citiesError && (
                <p className="address-lookup-status address-lookup-status--success">
                  Não foi possível carregar a lista de cidades. Digite a sua
                  manualmente.
                </p>
              )}

              {errors.city && (
                <p className="field-error" id="city-error">
                  {errors.city}
                </p>
              )}
            </div>

            {/* Escolha da forma de pagamento */}
            <fieldset className="payment-methods">
              <legend>Forma de pagamento</legend>

              <label>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="pix"
                  checked={paymentMethod === 'pix'}
                  onChange={() => handlePaymentMethodChange('pix')}
                  disabled={isPaymentLocked}
                />
                Pix
              </label>

              <label>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="card"
                  checked={paymentMethod === 'card'}
                  onChange={() => handlePaymentMethodChange('card')}
                  disabled={isPaymentLocked}
                />
                Cartão de crédito
              </label>
            </fieldset>

            {/* Conteúdo exibido conforme a forma de pagamento */}
            {paymentMethod === 'pix' ? (
              <p className="payment-note">
                O código Pix será gerado na confirmação do pedido. Ambiente de
                demonstração, nenhum pagamento real será feito.
              </p>
            ) : (
              <>
                <div className="field">
                  <label htmlFor="card-number">Número do cartão</label>
                  <input
                    id="card-number"
                    name="cardNumber"
                    type="text"
                    value={cardNumber}
                    onChange={(event) => {
                      const formattedValue = formatCardNumber(
                        event.target.value,
                      )
                      setCardNumber(formattedValue)
                      updateFieldError('cardNumber', formattedValue)
                    }}
                    autoComplete="off"
                    inputMode="numeric"
                    maxLength={19}
                    placeholder="0000 0000 0000 0000"
                    disabled={isPaymentLocked}
                    aria-required="true"
                    aria-invalid={Boolean(errors.cardNumber)}
                    aria-describedby={
                      errors.cardNumber ? 'card-number-error' : undefined
                    }
                  />
                  {errors.cardNumber && (
                    <p className="field-error" id="card-number-error">
                      {errors.cardNumber}
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="card-name">Nome impresso no cartão</label>
                  <input
                    id="card-name"
                    name="cardName"
                    type="text"
                    value={cardName}
                    onChange={(event) => {
                      setCardName(event.target.value)
                      updateFieldError('cardName', event.target.value)
                    }}
                    autoComplete="off"
                    placeholder="Nome do titular"
                    disabled={isPaymentLocked}
                    aria-required="true"
                    aria-invalid={Boolean(errors.cardName)}
                    aria-describedby={
                      errors.cardName ? 'card-name-error' : undefined
                    }
                  />
                  {errors.cardName && (
                    <p className="field-error" id="card-name-error">
                      {errors.cardName}
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="card-expiry">Validade</label>
                  <input
                    id="card-expiry"
                    name="cardExpiry"
                    type="text"
                    value={cardExpiry}
                    onChange={(event) => {
                      const formattedValue = formatCardExpiry(
                        event.target.value,
                      )
                      setCardExpiry(formattedValue)
                      updateFieldError('cardExpiry', formattedValue)
                    }}
                    autoComplete="off"
                    inputMode="numeric"
                    maxLength={5}
                    placeholder="MM/AA"
                    disabled={isPaymentLocked}
                    aria-required="true"
                    aria-invalid={Boolean(errors.cardExpiry)}
                    aria-describedby={
                      errors.cardExpiry ? 'card-expiry-error' : undefined
                    }
                  />
                  {errors.cardExpiry && (
                    <p className="field-error" id="card-expiry-error">
                      {errors.cardExpiry}
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="card-cvc">CVC</label>
                  <input
                    id="card-cvc"
                    name="cardCvc"
                    type="text"
                    value={cardCvc}
                    onChange={(event) => {
                      const formattedValue = formatCardCvc(event.target.value)
                      setCardCvc(formattedValue)
                      updateFieldError('cardCvc', formattedValue)
                    }}
                    autoComplete="off"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="123"
                    disabled={isPaymentLocked}
                    aria-required="true"
                    aria-invalid={Boolean(errors.cardCvc)}
                    aria-describedby={
                      errors.cardCvc ? 'card-cvc-error' : undefined
                    }
                  />
                  {errors.cardCvc && (
                    <p className="field-error" id="card-cvc-error">
                      {errors.cardCvc}
                    </p>
                  )}
                </div>

                <p className="payment-note">
                  Cartões de teste da demonstração: 4242 4242 4242 4242 aprova
                  e 4000 0000 0000 0002 recusa. Não use um cartão real.
                </p>
              </>
            )}
          </form>
        </section>

        {/* Resumo, botão principal e resultado do pagamento */}
        <aside className="summary" aria-labelledby="summary-title">
          <h2 id="summary-title">Resumo do pedido</h2>

          <dl>
            <div>
              <dt>
                {product.name} × {quantity}
              </dt>
              <dd>{formatCurrency(subtotal)}</dd>
            </div>

            <div>
              <dt>Frete</dt>
              <dd>{formatCurrency(shippingPrice)}</dd>
            </div>

            <div className="summary-total">
              <dt>Total</dt>
              <dd aria-live="polite">{formatCurrency(total)}</dd>
            </div>
          </dl>

          <button
            type="submit"
            form="checkout-form"
            disabled={isProcessing || paymentStatus === 'success'}
          >
            {paymentStatus === 'processing'
              ? 'Processando pagamento...'
              : paymentStatus === 'success'
                ? 'Pagamento confirmado'
                : paymentStatus === 'failure' ||
                    paymentStatus === 'cancelled'
                  ? 'Tentar novamente'
                  : 'Continuar para pagamento'}
          </button>

          {paymentStatus !== 'idle' && (
            <div
              ref={paymentFeedbackRef}
              tabIndex={-1}
              className={`payment-feedback payment-feedback--${paymentStatus}`}
              role="status"
              aria-live="polite"
            >
              <strong>
                {paymentStatus === 'processing' && 'Processando pagamento'}
                {paymentStatus === 'success' && 'Pagamento aprovado'}
                {paymentStatus === 'failure' && 'Pagamento não aprovado'}
                {paymentStatus === 'cancelled' && 'Pagamento cancelado'}
              </strong>

              <p>{paymentMessage}</p>

              {paymentResult && (
                <dl className="payment-details">
                  <div>
                    <dt>Transação</dt>
                    <dd>
                      <code>{paymentResult.transactionId}</code>
                    </dd>
                  </div>

                  <div>
                    <dt>Forma de pagamento</dt>
                    <dd>
                      {paymentResult.method === 'pix'
                        ? 'Pix'
                        : `Cartão final ${paymentResult.cardLast4 ?? '----'}`}
                    </dd>
                  </div>

                  <div>
                    <dt>Valor</dt>
                    <dd>{formatCurrency(paymentResult.amount)}</dd>
                  </div>
                </dl>
              )}

              {paymentResult?.status === 'approved' &&
                paymentResult.pixCode && (
                  <>
                    <code className="payment-code">
                      {paymentResult.pixCode}
                    </code>

                    <button
                      type="button"
                      className="secondary-action"
                      onClick={copyPixCode}
                    >
                      {pixCodeCopied
                        ? 'Código copiado'
                        : 'Copiar código Pix de demonstração'}
                    </button>
                  </>
                )}

              {isProcessing && (
                <button
                  type="button"
                  className="secondary-action"
                  onClick={cancelPayment}
                >
                  Cancelar pagamento
                </button>
              )}

              {paymentStatus === 'success' && (
                <button
                  type="button"
                  className="secondary-action"
                  onClick={resetCheckout}
                >
                  Fazer novo pedido
                </button>
              )}
            </div>
          )}
        </aside>

        {/* Rodapé com a identificação do projeto. */}
        <footer className="site-footer">
          <p>
            Minha Loja · © 2026 Carlos Karl · Teste técnico para a vaga de
            Desenvolvedor Front-end Júnior na Juntos se Faz
          </p>
        </footer>
      </main>
    </>
  )
}