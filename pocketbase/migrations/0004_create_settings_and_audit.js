migrate(
  (app) => {
    const usersId = '_pb_users_auth_'

    const settingsCol = new Collection({
      name: 'settings',
      type: 'base',
      listRule: "@request.auth.id != '' && @request.auth.role = 'master'",
      viewRule: "@request.auth.id != '' && @request.auth.role = 'master'",
      createRule: "@request.auth.id != '' && @request.auth.role = 'master'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'master'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'master'",
      fields: [
        { name: 'saldo_inicial', type: 'number' },
        { name: 'saldo_inicial_data', type: 'date' },
        { name: 'alerta_saldo_minimo', type: 'number' },
        { name: 'updated_by', type: 'relation', collectionId: usersId, maxSelect: 1 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(settingsCol)

    const auditCol = new Collection({
      name: 'audit_logs',
      type: 'base',
      listRule: "@request.auth.id != '' && @request.auth.role = 'master'",
      viewRule: "@request.auth.id != '' && @request.auth.role = 'master'",
      createRule: '', // written only via pb_hooks or app internally
      updateRule: null,
      deleteRule: null,
      fields: [
        {
          name: 'acao',
          type: 'select',
          required: true,
          values: ['create', 'update', 'delete'],
          maxSelect: 1,
        },
        { name: 'entidade', type: 'text', required: true },
        { name: 'entidade_id', type: 'text' },
        { name: 'usuario', type: 'relation', collectionId: usersId, maxSelect: 1 },
        { name: 'detalhes', type: 'json' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_audit_entidade ON audit_logs (entidade)',
        'CREATE INDEX idx_audit_usuario ON audit_logs (usuario)',
      ],
    })
    app.save(auditCol)
  },
  (app) => {
    try {
      const s = app.findCollectionByNameOrId('settings')
      app.delete(s)
    } catch (_) {}
    try {
      const a = app.findCollectionByNameOrId('audit_logs')
      app.delete(a)
    } catch (_) {}
  },
)
