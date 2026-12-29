# Minha Loja — Checkout

Projeto de uma pequena loja virtual com checkout responsivo, desenvolvido como teste técnico para a vaga de **Desenvolvedor Front-end Júnior** na **Juntos se Faz**.

A aplicação apresenta um produto, permite escolher a quantidade, preencher os dados de entrega, selecionar Pix ou cartão de crédito e acompanhar os estados do pagamento em um ambiente de demonstração.

## Tecnologias

- React
- TypeScript
- Vite
- CSS
- APIs públicas ViaCEP e IBGE
- VLibras

## Funcionalidades

- Exibição do produto com foto, descrição, preço e controle de quantidade
- Cálculo automático de subtotal, frete e total
- Formulário de entrega com campos controlados
- Busca automática de rua, bairro, cidade e estado pelo CEP, usando a API do ViaCEP
- Seleção de estado e cidade, com cidades carregadas pela API do IBGE
- Preenchimento manual como alternativa caso alguma API externa esteja indisponível
- Validação em tempo real, com máscaras para CEP, cartão, validade e CVC
- Pagamento via Pix ou cartão de crédito em ambiente de demonstração
- Estados de processamento, aprovação, recusa e cancelamento
- Comprovante com identificador da transação, forma de pagamento e valor
- Código Pix de demonstração com botão para copiar
- Layout responsivo para computador, tablet e celular
- Modo claro e escuro
- Ajuste do tamanho da fonte entre 80% e 140%
- Preferências de tema e fonte salvas no navegador
- Rodapé com identificação do autor e do teste técnico

## Acessibilidade

O projeto inclui recursos básicos de acessibilidade:

- HTML semântico
- Link para pular diretamente para o checkout
- Navegação pelo teclado com foco visível
- Rótulos associados aos campos do formulário
- Mensagens de erro ligadas aos respectivos campos
- Resumo de erros ao tentar enviar o formulário incompleto
- Foco direcionado para o primeiro campo inválido
- Resultado do pagamento anunciado e focado ao final do processamento
- Texto alternativo na foto do produto
- Contraste pensado para os modos claro e escuro
- Suporte à preferência de redução de movimento
- Controles para aumentar, diminuir e restaurar o tamanho da fonte
- Integração com o VLibras para tradução em Libras

## Como executar

### Pré-requisitos

- Node.js
- npm

### Instalação

Clone o repositório e instale as dependências:

```bash
git clone https://github.com/carluskarl/checkout-juntos.git
cd checkout-juntos
npm install
```

### Ambiente de desenvolvimento

```bash
npm run dev
```

Depois, abra no navegador o endereço exibido pelo Vite no terminal.

### Build de produção

```bash
npm run build
```

Para visualizar o build localmente:

```bash
npm run preview
```

### Verificação de código

```bash
npm run lint
```

## Como testar

### Endereço

Digite um CEP válido com 8 dígitos. Rua, bairro, estado e cidade devem ser preenchidos automaticamente, e o foco deve ir para o campo de número.

Também é possível selecionar manualmente o estado e depois a cidade.

### Pix

1. Preencha os dados de entrega.
2. Selecione **Pix**.
3. Clique em **Continuar para pagamento**.
4. Aguarde a aprovação e confira o comprovante e o código Pix de demonstração.

### Cartão aprovado

Use o cartão de teste:

```text
4242 4242 4242 4242
```

Informe qualquer nome, uma validade futura e um CVC com 3 ou 4 dígitos.

### Cartão recusado

Use o cartão de teste:

```text
4000 0000 0000 0002
```

### Cancelamento

Durante o processamento, clique em **Cancelar pagamento**. A operação deve ser interrompida e nenhuma cobrança deve ser confirmada.

## Pagamento de demonstração

O pagamento é processado por um **mock**, criado apenas para demonstrar o fluxo do checkout. Nenhuma cobrança real é realizada.

O mock fica separado da interface em `src/services/mockPaymentGateway.ts` e simula:

- tempo de processamento;
- aprovação do Pix;
- aprovação de cartão válido;
- recusa do cartão de teste terminado em `0002`;
- cancelamento da operação;
- retorno de um identificador de transação;
- exibição apenas dos últimos quatro dígitos do cartão.

Em um sistema real, a integração com uma gateway de pagamento deve ser feita por um servidor. Chaves secretas não devem ficar no navegador, e dados reais de cartão não devem ser tratados diretamente pelo front-end sem os mecanismos de tokenização e segurança fornecidos pela gateway.

## Estrutura principal

```text
src/
├── services/
│   ├── addressLookup.ts       # Busca de endereço pelo CEP
│   ├── locationLookup.ts      # Estados e cidades
│   └── mockPaymentGateway.ts  # Simulação da gateway de pagamento
├── App.tsx                    # Tela e fluxo do checkout
├── App.css                    # Layout, temas e responsividade
├── index.css                  # Estilos globais
└── main.tsx                   # Entrada da aplicação
```

## Decisões técnicas

- Os campos do formulário são controlados pelo React.
- Subtotal e total são valores derivados da quantidade, evitando estados duplicados.
- As regras de validação ficam centralizadas e são reutilizadas durante a digitação e no envio.
- As buscas de endereço e cidades foram separadas em serviços próprios.
- Requisições que deixam de ser necessárias podem ser canceladas com `AbortController`.
- Se as APIs de endereço ou cidades falharem, o preenchimento manual continua disponível.
- O mock de pagamento possui contrato próprio de requisição e resposta, separado dos componentes da tela.
- Os temas claro e escuro usam variáveis CSS.
- O tamanho da fonte é controlado por uma variável CSS e salvo no `localStorage`.
- O layout usa CSS Grid e media queries para se adaptar a diferentes tamanhos de tela.

## Limitações

- O produto e o frete são fixos, pois o objetivo é demonstrar o fluxo de checkout.
- Não há backend, autenticação, persistência de pedidos ou cobrança real.
- As consultas de CEP e cidades dependem da disponibilidade das APIs públicas utilizadas.
- O VLibras depende do carregamento do script oficial da ferramenta.

## Uso de inteligência artificial

Este projeto foi desenvolvido com apoio de inteligência artificial no planejamento das etapas, na revisão do código, nas sugestões de acessibilidade e na documentação.

O código foi revisado, testado manualmente no navegador e organizado em commits por etapa. As decisões de comportamento, aparência e escopo foram validadas durante o desenvolvimento.

## Créditos

Foto do produto de [cottonbro studio no Pexels](https://www.pexels.com/photo/black-wireless-headphones-on-white-surface-3945667/).

## Autor

**Carlos Karl**

Teste técnico para a vaga de Desenvolvedor Front-end Júnior na Juntos se Faz, 2026.