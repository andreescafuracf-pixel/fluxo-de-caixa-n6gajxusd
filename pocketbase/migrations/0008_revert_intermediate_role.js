migrate(
  (app) => {
    // Revert the users 'role' select field to only 'basic' and 'master'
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

    // Keep the same access rules as 0001
    users.listRule = "@request.auth.id != ''"
    users.viewRule = "@request.auth.id != ''"
    users.updateRule =
      "@request.auth.id != '' && (@request.auth.id = id || @request.auth.role = 'master')"

    app.save(users)

    // Revert transactions list/view rules to original (master or owner)
    const txCol = app.findCollectionByNameOrId('transactions')
    const originalRule =
      "@request.auth.id != '' && (@request.auth.role = 'master' || created_by = @request.auth.id)"
    txCol.listRule = originalRule
    txCol.viewRule = originalRule
    app.save(txCol)

    // Downgrade any users that were set to 'intermediate' back to 'basic'
    // (their previous role before the incomplete update) so they can still log in.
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
  (app) => {
    // Re-add the 'intermediate' option to the users 'role' select field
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
    app.save(users)

    // Re-add the intermediate transaction rules
    const txCol = app.findCollectionByNameOrId('transactions')
    const intermediateRule =
      "@request.auth.id != '' && (@request.auth.role = 'master' || created_by = @request.auth.id || (@request.auth.role = 'intermediate' && tipo = 'entrada' && tipo_recebimento = 'particular'))"
    txCol.listRule = intermediateRule
    txCol.viewRule = intermediateRule
    app.save(txCol)
  },
)
