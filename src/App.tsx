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