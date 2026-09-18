migrate(
  (app) => {
    // Lista de contas duplicadas a excluir permanentemente
    const duplicatesToDelete = [
      { id: 'vj51u2xgppa1e5x', email: 'julliana_threemed@outlook.com' },
      { id: 'n3d9qmafsv2frwd', email: 'julliana_threemed@hotmail.com' },
    ]

    for (const dup of duplicatesToDelete) {
      try {
        // Tenta buscar pelo ID
        const record = app.findFirstRecordByData('_pb_users_auth_', 'id', dup.id)
        // Verificação de segurança: confirmar que o email confere antes de deletar
        if (record && record.email() === dup.email) {
          app.delete(record)
          console.log(`Deleted duplicate user: ${dup.id} (${dup.email})`)
        } else if (record) {
          console.log(
            `Skipped deleting user ${dup.id}: email mismatch (found: ${record.email()}, expected: ${dup.email})`,
          )
        }
      } catch (err) {
        console.log(`User ${dup.id} not found by id, attempting search by email:`, err)
        try {
          const recordByEmail = app.findAuthRecordByEmail('_pb_users_auth_', dup.email)
          if (recordByEmail && recordByEmail.id === dup.id) {
            app.delete(recordByEmail)
            console.log(`Deleted duplicate user by email: ${recordByEmail.id} (${dup.email})`)
          }
        } catch (err2) {
          console.log(`User with email ${dup.email} not found or already deleted:`, err2)
        }
      }
    }
  },
  () => {
    // Exclusão irreversível intencional
  },
)
