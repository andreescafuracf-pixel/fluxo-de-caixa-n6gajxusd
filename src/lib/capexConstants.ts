export const CAPEX_TIPO_FLUXO = 'capex' as const

/** Categorias fixas de investimento/obra da planilha CAPEX ("Saída de Dinheiro — Obra / CAPEX"). */
export const CAPEX_CATEGORIAS = [
  'Construção',
  'Reforma',
  'Equipamentos',
  'Mobiliário',
  'Tecnologia',
  'Veículos',
  'Projeto/Licença',
  'Outros',
] as const

export type CapexCategoria = (typeof CAPEX_CATEGORIAS)[number]
