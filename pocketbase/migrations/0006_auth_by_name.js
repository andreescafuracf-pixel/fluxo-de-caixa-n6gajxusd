migrate(
  (app) => {
    // 1. Populate the `name` field for the existing seeded users so that
    //    login-by-name works for them.
    const nameByEmail = {
      'andre_scafuracf@hotmail.com': 'André Scafuracf',
      'ana.lancamentos@exemplo.com.br': 'Ana Lançamentos',
    }

    for (const [email, nome] of Object.entries(nameByEmail)) {
      try {
        const rec = app.findAuthRecordByEmail('_pb_users_auth_', email)
        const current = rec.getString('name')
        if (current !== nome) {
          rec.set('name', nome)
          app.save(rec)
        }
      } catch (_) {
        // user does not exist yet — nothing to update
      }
    }

    // 2. Make sure there are no duplicate non-empty names before adding the
    //    unique index (keep the oldest record per name).
    app
      .db()
      .newQuery(
        `DELETE FROM users WHERE id NOT IN (
          SELECT MIN(id) FROM users WHERE name != '' GROUP BY name
        ) AND name != ''`,
      )
      .execute()

    // 3. Add a unique index on the `name` column (ignoring empty names so
    //    legacy/placeholder records without a name are still allowed).
    const col = app.findCollectionByNameOrId('_pb_users_auth_')
    col.addIndex('idx_users_name_unique', true, 'name', "name != ''")
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('_pb_users_auth_')
    col.removeIndex('idx_users_name_unique')
    app.save(col)
  },
)
