import './App.css'
import { useState } from 'react'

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

  const shippingPrice = 19.9
  const subtotal = product.price * quantity
  const total = subtotal + shippingPrice

  function decreaseQuantity() {
    setQuantity((currentQuantity) => Math.max(1, currentQuantity - 1))
  }

  function increaseQuantity() {
    setQuantity((currentQuantity) => Math.min(10, currentQuantity + 1))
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

          <form>
            <div className="field">
              <label htmlFor="customer-name">Nome completo</label>
              <input
                id="customer-name"
                name="customerName"
                type="text"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                autoComplete="name"
                placeholder="Seu nome completo"
              />
            </div>

            <div className="field">
              <label htmlFor="customer-email">E-mail</label>
              <input
                id="customer-email"
                name="customerEmail"
                type="email"
                value={customerEmail}
                onChange={(event) => setCustomerEmail(event.target.value)}
                autoComplete="email"
                placeholder="Seu e-mail"
              />
            </div>
            <div className="field">
              <label htmlFor="postal-code">CEP</label>
              <input
                id="postal-code"
                name="postalCode"
                type="text"
                value={postalCode}
                onChange={(event) => setPostalCode(event.target.value)}
                autoComplete="postal-code"
                inputMode="numeric"
                placeholder="00000-000"
              />
            </div>

            <div className="field">
              <label htmlFor="street-address">Endereço</label>
              <input
                id="street-address"
                name="streetAddress"
                type="text"
                value={streetAddress}
                onChange={(event) => setStreetAddress(event.target.value)}
                autoComplete="street-address"
                placeholder="Rua e número"
              />
            </div>

            <div className="field">
              <label htmlFor="city">Cidade</label>
              <input
                id="city"
                name="city"
                type="text"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                autoComplete="address-level2"
                placeholder="Sua cidade"
              />
            </div>

            <div className="field">
              <label htmlFor="address-state">Estado</label>
              <input
                id="address-state"
                name="addressState"
                type="text"
                value={addressState}
                onChange={(event) =>
                  setAddressState(event.target.value.toUpperCase())
                }
                autoComplete="address-level1"
                maxLength={2}
                placeholder="UF"
              />
            </div>

            <fieldset className="payment-methods">
              <legend>Forma de pagamento</legend>

              <label>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="pix"
                  checked={paymentMethod === 'pix'}
                  onChange={() => setPaymentMethod('pix')}
                />
                Pix
              </label>

              <label>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="card"
                  checked={paymentMethod === 'card'}
                  onChange={() => setPaymentMethod('card')}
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
                    onChange={(event) => setCardNumber(event.target.value)}
                    autoComplete="off"
                    inputMode="numeric"
                    placeholder="0000 0000 0000 0000"
                  />
                </div>

                <div className="field">
                  <label htmlFor="card-name">Nome impresso no cartão</label>
                  <input
                    id="card-name"
                    name="cardName"
                    type="text"
                    value={cardName}
                    onChange={(event) => setCardName(event.target.value)}
                    autoComplete="off"
                    placeholder="Nome do titular"
                  />
                </div>

                <div className="field">
                  <label htmlFor="card-expiry">Validade</label>
                  <input
                    id="card-expiry"
                    name="cardExpiry"
                    type="text"
                    value={cardExpiry}
                    onChange={(event) => setCardExpiry(event.target.value)}
                    autoComplete="off"
                    inputMode="numeric"
                    placeholder="MM/AA"
                  />
                </div>

                <div className="field">
                  <label htmlFor="card-cvc">CVC</label>
                  <input
                    id="card-cvc"
                    name="cardCvc"
                    type="text"
                    value={cardCvc}
                    onChange={(event) => setCardCvc(event.target.value)}
                    autoComplete="off"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="123"
                  />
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

        <button type="button">Continuar para pagamento</button>
      </aside>
    </div>
  )
}