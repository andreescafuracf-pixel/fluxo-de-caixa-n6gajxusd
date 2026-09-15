migrate(
  (app) => {
    // 1. Atualizar o campo select 'role' da coleção users para aceitar 'basic', 'intermediate' e 'master'
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    if (users.fields.getByName('role')) {
      users.fields.removeByName('role')
    }
    users.fields.add(
      new SelectField({
        name: 'role',
        required: false,
        values: ['basic', 'intermediate', 'master'],
        maxSelect: 1,
      }),
    )

    // Manter regras de acesso da coleção users
    users.listRule = "@request.auth.id != ''"
    users.viewRule = "@request.auth.id != ''"
    users.updateRule =
      "@request.auth.id != '' && (@request.auth.id = id || @request.auth.role = 'master')"

    app.save(users)

    // 2. Atualizar regras de transactions:
    // - list/view: master e intermediate podem ver todas as transações (necessário para Planilhas e Pendências NF), basic vê as suas
    // - create: qualquer autenticado pode criar
    // - update: master pode atualizar qualquer transação; intermediate pode atualizar para emitir NF ou suas próprias; o criador pode atualizar a sua
    // - delete: apenas master
    const txCol = app.findCollectionByNameOrId('transactions')
    txCol.listRule =
      "@request.auth.id != '' && (@request.auth.role = 'master' || @request.auth.role = 'intermediate' || created_by = @request.auth.id)"
    txCol.viewRule =
      "@request.auth.id != '' && (@request.auth.role = 'master' || @request.auth.role = 'intermediate' || created_by = @request.auth.id)"
    txCol.createRule = "@request.auth.id != ''"
    txCol.updateRule =
      "@request.auth.id != '' && (@request.auth.role = 'master' || @request.auth.role = 'intermediate' || created_by = @request.auth.id)"
    txCol.deleteRule = "@request.auth.id != '' && @request.auth.role = 'master'"

    app.save(txCol)
  },
  (app) => {
    // Reverter o campo select 'role' para 'basic' e 'master'
    const users = app.findCollectionByNameOrId('_pb_users_auth_')
    if (users.fields.getByName('role')) {
      users.fields.removeByName('role')
    }
    users.fields.add(
      new SelectField({
        name: 'role',
        required: false,
        values: ['basic', 'master'],
        maxSelect: 1,
      }),
    )
    app.save(users)

    // Reverter regras de transactions para o original (master ou criador)
    const txCol = app.findCollectionByNameOrId('transactions')
    const originalRule =
      "@request.auth.id != '' && (@request.auth.role = 'master' || created_by = @request.auth.id)"
    txCol.listRule = originalRule
    txCol.viewRule = originalRule
    txCol.updateRule = "@request.auth.id != '' && @request.auth.role = 'master'"
    txCol.deleteRule = "@request.auth.id != '' && @request.auth.role = 'master'"
    app.save(txCol)

    // Downgrade any users that were set to 'intermediate' back to 'basic'
    try {
      const intermediateUsers = app.findRecordsByFilter(
        '_pb_users_auth_',
        "role = 'intermediate'",
        '',
        1000,
        0,
      )
      intermediateUsers.forEach((record) => {
        record.set('role', 'basic')
        app.save(record)
      })
    } catch (_) {}
  },
)
