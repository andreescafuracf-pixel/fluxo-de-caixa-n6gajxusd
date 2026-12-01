/// <reference path="../pb_data/types.d.ts" />
// Campo de texto livre com a categoria de investimento (Obra civil, Reforma, Equipamento...)
// dos lançamentos Obra/CAPEX. Separa a categoria de investimento da categoria operacional
// (relation expense_categories), mantendo os lançamentos CAPEX independentes das categorias de caixa.
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('transactions')
    if (!collection.fields.getByName('capex_categoria')) {
      const field = new TextField({
        name: 'capex_categoria',
        required: false,
        max: 120,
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
