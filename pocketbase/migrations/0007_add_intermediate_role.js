migrate(
  (app) => {
    // 1. Update the users 'role' select field to accept 'intermediate'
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

    // Keep the same access rules as 0001
    users.listRule = "@request.auth.id != ''"
    users.viewRule = "@request.auth.id != ''"
    users.updateRule =
      "@request.auth.id != '' && (@request.auth.id = id || @request.auth.role = 'master')"

    app.save(users)

    // 2. Update transactions list/view rules so intermediate users can only
    //    see their own entries plus all particular entradas (tipo=entrada && tipo_recebimento=particular)
    const txCol = app.findCollectionByNameOrId('transactions')
    const intermediateRule =
      "@request.auth.id != '' && (@request.auth.role = 'master' || created_by = @request.auth.id || (@request.auth.role = 'intermediate' && tipo = 'entrada' && tipo_recebimento = 'particular'))"
    txCol.listRule = intermediateRule
    txCol.viewRule = intermediateRule
    app.save(txCol)
  },
  (app) => {
    // Revert role field to only 'basic' and 'master'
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

    // Revert transactions rules to original (master or owner)
    const txCol = app.findCollectionByNameOrId('transactions')
    const originalRule =
      "@request.auth.id != '' && (@request.auth.role = 'master' || created_by = @request.auth.id)"
    txCol.listRule = originalRule
    txCol.viewRule = originalRule
    app.save(txCol)
  },
)
