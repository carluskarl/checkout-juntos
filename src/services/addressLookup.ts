/*
 * Busca de endereço pelo CEP.
 *
 * Usa a API pública do ViaCEP para preencher rua, bairro,
 * cidade e estado automaticamente.
 *
 * Se a busca falhar, o formulário continua utilizável
 * e a pessoa pode preencher os dados manualmente.
 */

export interface AddressLookupResult {
  street: string
  neighborhood: string
  city: string
  state: string
}

interface ViaCepResponse {
  logradouro?: string
  bairro?: string
  localidade?: string
  uf?: string
  erro?: boolean
}

export async function lookupAddressByPostalCode(
  postalCode: string,
  signal?: AbortSignal,
): Promise<AddressLookupResult | null> {
  const digits = postalCode.replace(/\D/g, '')

  if (digits.length !== 8) {
    return null
  }

  const response = await fetch(
    `https://viacep.com.br/ws/${digits}/json/`,
    { signal },
  )

  if (!response.ok) {
    throw new Error('Não foi possível consultar o CEP.')
  }

  const data = (await response.json()) as ViaCepResponse

  if (data.erro) {
    return null
  }

  return {
    street: data.logradouro ?? '',
    neighborhood: data.bairro ?? '',
    city: data.localidade ?? '',
    state: data.uf ?? '',
  }
}