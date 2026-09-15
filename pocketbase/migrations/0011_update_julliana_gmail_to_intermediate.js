migrate(
  (app) => {
    const email = 'julliana.threemed@gmail.com'
    try {
      const user = app.findAuthRecordByEmail('_pb_users_auth_', email)
      if (user.get('role') !== 'intermediate') {
        user.set('role', 'intermediate')
        app.save(user)
      }
    } catch (err) {
      console.log('User not found by email, attempting by id:', err)
      try {
        const userById = app.findFirstRecordByData('_pb_users_auth_', 'id', '34rffe0u507uu3b')
        if (userById.get('role') !== 'intermediate') {
          userById.set('role', 'intermediate')
          app.save(userById)
        }
      } catch (err2) {
        console.log('User 34rffe0u507uu3b not found:', err2)
      }
    }
  },
  (app) => {
    const email = 'julliana.threemed@gmail.com'
    try {
      const user = app.findAuthRecordByEmail('_pb_users_auth_', email)
      user.set('role', 'basic')
      app.save(user)
    } catch (_) {
      try {
        const userById = app.findFirstRecordByData('_pb_users_auth_', 'id', '34rffe0u507uu3b')
        userById.set('role', 'basic')
        app.save(userById)
      } catch (__) {}
    }
  },
)
