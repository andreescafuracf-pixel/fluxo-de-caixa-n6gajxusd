migrate(
  (app) => {
    const usersId = '_pb_users_auth_'

    const collection = new Collection({
      name: 'expense_categories',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != '' && @request.auth.role = 'master'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'master'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'master'",
      fields: [
        { name: 'nome', type: 'text', required: true },
        { name: 'cor', type: 'text' },
        { name: 'is_sistema', type: 'bool' },
        { name: 'created_by', type: 'relation', collectionId: usersId, maxSelect: 1 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_categories_nome ON expense_categories (nome)'],
    })

    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('expense_categories')
    app.delete(collection)
  },
)
