export const CAPEX_TIPO_FLUXO = 'capex' as const

export const CAPEX_CATEGORIAS = [
  'Obra civil',
  'Reforma',
  'Equipamento',
  'Móveis e utensílios',
  'Tecnologia/TI',
  'Veículo',
  'Projeto/Projeto executivo',
  'Outros',
] as const

export type CapexCategoria = (typeof CAPEX_CATEGORIAS)[number]
