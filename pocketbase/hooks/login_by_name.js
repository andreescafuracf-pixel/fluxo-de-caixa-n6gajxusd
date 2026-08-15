// Custom authentication by `name` (instead of email) + password.
//
// POST /api/login-by-name
//   body: { "nome": "...", "password": "..." }
// Returns a standard PocketBase auth response (token + record) on success.
//
// One hook per file — all logic is inline inside the callback (top-level
// identifiers are NOT accessible inside the VM that runs the handler).
routerAdd('POST', '/api/login-by-name', (e) => {
  const data = new DynamicModel({
    nome: '',
    password: '',
  })
  e.bindBody(data)

  const nome = (data.nome || '').trim()
  const senha = data.password || ''

  if (nome === '' || senha === '') {
    throw new BadRequestError('Nome e senha são obrigatórios.')
  }

  // Look up the auth record by its unique `name` field.
  let record
  try {
    record = $app.findFirstRecordByData('users', 'name', nome)
  } catch (_) {
    // user not found — generic error to avoid enumeration
    throw new BadRequestError('Nome ou senha incorretos.')
  }

  // Inactive accounts cannot log in.
  if (record.getBool('ativo') === false) {
    throw new ForbiddenError('Esta conta de usuário foi desativada.')
  }

  if (!record.validatePassword(senha)) {
    throw new BadRequestError('Nome ou senha incorretos.')
  }

  // Issue the standard auth token + record response.
  return $apis.recordAuthResponse(e, record, 'name')
})
