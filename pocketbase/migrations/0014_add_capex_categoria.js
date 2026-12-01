/// <reference path="../pb_data/types.d.ts" />
// Adiciona o campo capex_categoria (categoria fixa de obra/investimento) nas transações,
// usado apenas pelos lançamentos com tipo_fluxo = 'capex'.
const CAPEX_CATEGORIAS = [
  'Construção',
  'Reforma',
  'Equipamentos',
  'Mobiliário',
  'Tecnologia',
  'Veículos',
  'Projeto/Licença',
  'Outros',
]

migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('transactions')
    if (!collection.fields.getByName('capex_categoria')) {
      const field = new SelectField({
        name: 'capex_categoria',
        required: false,
        maxSelect: 1,
        values: [...CAPEX_CATEGORIAS],
      })
      collection.fields.add(field)
      app.save(collection)
    }
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('transactions')
    if (collection.fields.getByName('capex_categoria')) {
      collection.fields.removeByName('capex_categoria')
      app.save(collection)
    }
  },
)
