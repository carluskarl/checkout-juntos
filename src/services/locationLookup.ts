/*
 * Estados e cidades do Brasil.
 *
 * A lista de estados é fixa. As cidades são buscadas
 * na API pública de localidades do IBGE.
 */

export interface BrazilianState {
  code: string
  name: string
}

export const BRAZILIAN_STATES: BrazilianState[] = [
  { code: 'AC', name: 'Acre' },
  { code: 'AL', name: 'Alagoas' },
  { code: 'AP', name: 'Amapá' },
  { code: 'AM', name: 'Amazonas' },
  { code: 'BA', name: 'Bahia' },
  { code: 'CE', name: 'Ceará' },
  { code: 'DF', name: 'Distrito Federal' },
  { code: 'ES', name: 'Espírito Santo' },
  { code: 'GO', name: 'Goiás' },
  { code: 'MA', name: 'Maranhão' },
  { code: 'MT', name: 'Mato Grosso' },
  { code: 'MS', name: 'Mato Grosso do Sul' },
  { code: 'MG', name: 'Minas Gerais' },
  { code: 'PA', name: 'Pará' },
  { code: 'PB', name: 'Paraíba' },
  { code: 'PR', name: 'Paraná' },
  { code: 'PE', name: 'Pernambuco' },
  { code: 'PI', name: 'Piauí' },
  { code: 'RJ', name: 'Rio de Janeiro' },
  { code: 'RN', name: 'Rio Grande do Norte' },
  { code: 'RS', name: 'Rio Grande do Sul' },
  { code: 'RO', name: 'Rondônia' },
  { code: 'RR', name: 'Roraima' },
  { code: 'SC', name: 'Santa Catarina' },
  { code: 'SP', name: 'São Paulo' },
  { code: 'SE', name: 'Sergipe' },
  { code: 'TO', name: 'Tocantins' },
]

interface IbgeCityResponse {
  id: number
  nome: string
}

// Busca os municípios de um estado, em ordem alfabética.
export async function fetchCitiesByState(
  stateCode: string,
  signal?: AbortSignal,
): Promise<string[]> {
  const response = await fetch(
    `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${stateCode}/municipios?orderBy=nome`,
    { signal },
  )

  if (!response.ok) {
    throw new Error('Não foi possível carregar as cidades.')
  }

  const data = (await response.json()) as IbgeCityResponse[]

  return data
    .map((city) => city.nome)
    .sort((firstCity, secondCity) =>
      firstCity.localeCompare(secondCity, 'pt-BR'),
    )
}