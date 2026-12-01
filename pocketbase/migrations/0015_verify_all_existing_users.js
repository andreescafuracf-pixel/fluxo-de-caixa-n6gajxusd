// Backfill: marca verified=true em todos os usuários auth existentes.
// O sistema não envia e-mail de verificação (convite interno com senha definida
// pelo Master), então nenhum usuário deve ficar bloqueado por verified=false.
// Idempotente: só altera registros com verified=false.
migrate(
  (app) => {
    const users = app.findRecordsByFilter('_pb_users_auth_', 'verified = false', '', 0, 0)

    if (users.length === 0) {
      console.log('[0015] nenhum usuário com verified=false — nada a fazer')
      return
    }

    users.forEach((record) => {
      console.log('[0015] marcando verified=true:', record.getString('email'))
      record.setVerified(true)
      app.save(record)
    })
  },
  (app) => {
    // down: no-op — não há como reverter de forma segura sem reenviar e-mails
    // de verificação; o estado anterior (verified=false) era justamente o bug.
  },
)
