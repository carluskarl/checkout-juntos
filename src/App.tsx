import './App.css'
import { useState, type FormEvent } from 'react'

const product = {
  name: 'Fone de ouvido Bluetooth',
  description: 'Som imersivo e bateria de longa duração',
  price: 199.99,
}

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

function formatCurrency(value: number) {
  return currencyFormatter.format(value)
}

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

type FormErrors = {
  customerName?: string
  customerEmail?: string
  postalCode?: string
  streetAddress?: string
  city?: string
  addressState?: string
  cardNumber?: string
  cardName?: string
  cardExpiry?: string
  cardCvc?: string
}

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
      if (value.trim().length < 5) {
        return 'Informe seu endereço com rua e número.'
      }
      return undefined

    case 'city':
      if (!value.trim()) return 'Informe sua cidade.'
      return undefined

    case 'addressState':
      if (!/^[A-Z]{2}$/.test(value.trim())) {
        return 'Informe a sigla do estado, como RJ.'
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
  const [quantity, setQuantity] = useState(1)

  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [streetAddress, setStreetAddress] = useState('')
  const [city, setCity] = useState('')
  const [addressState, setAddressState] = useState('')

  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'card'>('pix')
  const [cardNumber, setCardNumber] = useState('')
  const [cardName, setCardName] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvc, setCardCvc] = useState('')

  const [errors, setErrors] = useState<FormErrors>({})

  const shippingPrice = 19.9
  const subtotal = product.price * quantity
  const total = subtotal + shippingPrice

  function decreaseQuantity() {
    setQuantity((currentQuantity) => Math.max(1, currentQuantity - 1))
  }

  function increaseQuantity() {
    setQuantity((currentQuantity) => Math.min(10, currentQuantity + 1))
  }

  function updateFieldError(field: keyof FormErrors, value: string) {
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

  function handlePaymentMethodChange(method: 'pix' | 'card') {
    setPaymentMethod(method)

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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const values: Record<keyof FormErrors, string> = {
      customerName,
      customerEmail,
      postalCode,
      streetAddress,
      city,
      addressState,
      cardNumber,
      cardName,
      cardExpiry,
      cardCvc,
    }

    const fieldsToValidate: Array<keyof FormErrors> = [
      'customerName',
      'customerEmail',
      'postalCode',
      'streetAddress',
      'city',
      'addressState',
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
      const fieldIds: Record<keyof FormErrors, string> = {
        customerName: 'customer-name',
        customerEmail: 'customer-email',
        postalCode: 'postal-code',
        streetAddress: 'street-address',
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

      if (firstErrorField) {
        document.getElementById(fieldIds[firstErrorField])?.focus()
      }

      return
    }

    // O pagamento entra aqui na etapa 5.
  }

  return (
    <div className="App">
      <h1>Minha loja</h1>

      <section className="product">
        <h2>{product.name}</h2>
        <p>{product.description}</p>
        <p className="price">{formatCurrency(product.price)}</p>

        <div className="quantity">
          <button
            type="button"
            onClick={decreaseQuantity}
            disabled={quantity === 1}
            aria-label="Diminuir quantidade"
          >
            -
          </button>

          <span>{quantity}</span>

          <button
            type="button"
            onClick={increaseQuantity}
            disabled={quantity === 10}
            aria-label="Aumentar quantidade"
          >
            +
          </button>
        </div>
      </section>

      <section className="checkout">
        <h2>Dados para entrega</h2>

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
          </div>

          <div className="field">
            <label htmlFor="street-address">Endereço</label>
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
              placeholder="Rua e número"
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
            <label htmlFor="city">Cidade</label>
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
              placeholder="Sua cidade"
              aria-invalid={Boolean(errors.city)}
              aria-describedby={errors.city ? 'city-error' : undefined}
            />
            {errors.city && (
              <p className="field-error" id="city-error">
                {errors.city}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="address-state">Estado</label>
            <input
              id="address-state"
              name="addressState"
              type="text"
              value={addressState}
              onChange={(event) => {
                const formattedValue = event.target.value.toUpperCase()
                setAddressState(formattedValue)
                updateFieldError('addressState', formattedValue)
              }}
              autoComplete="address-level1"
              maxLength={2}
              placeholder="UF"
              aria-invalid={Boolean(errors.addressState)}
              aria-describedby={
                errors.addressState ? 'address-state-error' : undefined
              }
            />
            {errors.addressState && (
              <p className="field-error" id="address-state-error">
                {errors.addressState}
              </p>
            )}
          </div>

          <fieldset className="payment-methods">
            <legend>Forma de pagamento</legend>

            <label>
              <input
                type="radio"
                name="paymentMethod"
                value="pix"
                checked={paymentMethod === 'pix'}
                onChange={() => handlePaymentMethodChange('pix')}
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
              />
              Cartão de crédito
            </label>
          </fieldset>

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
                    const formattedValue = formatCardNumber(event.target.value)
                    setCardNumber(formattedValue)
                    updateFieldError('cardNumber', formattedValue)
                  }}
                  autoComplete="off"
                  inputMode="numeric"
                  maxLength={19}
                  placeholder="0000 0000 0000 0000"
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
                    const formattedValue = formatCardExpiry(event.target.value)
                    setCardExpiry(formattedValue)
                    updateFieldError('cardExpiry', formattedValue)
                  }}
                  autoComplete="off"
                  inputMode="numeric"
                  maxLength={5}
                  placeholder="MM/AA"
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
            </>
          )}
        </form>
      </section>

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
            <dd>{formatCurrency(total)}</dd>
          </div>
        </dl>

        <button type="submit" form="checkout-form">
          Continuar para pagamento
        </button>
      </aside>
    </div>
  )
}