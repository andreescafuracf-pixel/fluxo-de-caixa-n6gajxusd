migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')
    const email = 'teste.intermediario@exemplo.com.br'

    let testUser
    try {
      testUser = app.findAuthRecordByEmail('_pb_users_auth_', email)
    } catch (_) {
      testUser = new Record(usersCol)
      testUser.setEmail(email)
    }

    testUser.setPassword('Skip@Pass')
    testUser.setVerified(true)
    testUser.set('name', 'Teste Intermediário')
    testUser.set('role', 'intermediate')
    testUser.set('ativo', true)
    app.save(testUser)
  },
  (app) => {
    try {
      const record = app.findAuthRecordByEmail(
        '_pb_users_auth_',
        'teste.intermediario@exemplo.com.br',
      )
      app.delete(record)
    } catch (_) {}
  },
)
