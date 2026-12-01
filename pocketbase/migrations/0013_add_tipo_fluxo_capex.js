/// <reference path="../pb_data/types.d.ts" />
// Adiciona o marcador tipo_fluxo nas transações:
// 'operacional' (padrão, entradas/saídas comuns) e 'capex' (Saída de Dinheiro — Obra/CAPEX).
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('transactions')
    if (!collection.fields.getByName('tipo_fluxo')) {
      const field = new SelectField({
        name: 'tipo_fluxo',
        required: false,
        maxSelect: 1,
        values: ['operacional', 'capex'],
      })
      collection.fields.add(field)
      app.save(collection)
    }
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('transactions')
    if (collection.fields.getByName('tipo_fluxo')) {
      collection.fields.removeByName('tipo_fluxo')
      app.save(collection)
    }
  },
)
