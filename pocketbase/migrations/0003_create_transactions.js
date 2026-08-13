migrate(
  (app) => {
    const usersId = '_pb_users_auth_'
    const catCol = app.findCollectionByNameOrId('expense_categories')

    const collection = new Collection({
      name: 'transactions',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (@request.auth.role = 'master' || created_by = @request.auth.id)",
      viewRule:
        "@request.auth.id != '' && (@request.auth.role = 'master' || created_by = @request.auth.id)",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'master'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'master'",
      fields: [
        {
          name: 'tipo',
          type: 'select',
          required: true,
          values: ['entrada', 'saida'],
          maxSelect: 1,
        },
        {
          name: 'tipo_recebimento',
          type: 'select',
          values: ['particular', 'plano_saude', 'outros'],
          maxSelect: 1,
        },
        { name: 'fonte_pagadora', type: 'text' },
        { name: 'descricao', type: 'text', required: true },
        { name: 'valor', type: 'number', required: true },
        { name: 'data', type: 'date', required: true },
        {
          name: 'forma_pagamento',
          type: 'select',
          values: [
            'Dinheiro',
            'PIX',
            'Cartão de crédito',
            'Cartão de débito',
            'Transferência bancária',
            'Boleto',
            'Outros',
          ],
          maxSelect: 1,
        },
        { name: 'nf_necessaria', type: 'select', values: ['sim', 'nao'], maxSelect: 1 },
        {
          name: 'nf_status',
          type: 'select',
          values: ['pendente', 'emitida', 'nao_aplicavel'],
          maxSelect: 1,
        },
        { name: 'nf_numero', type: 'text' },
        { name: 'categoria', type: 'relation', collectionId: catCol.id, maxSelect: 1 },
        { name: 'tipo_despesa', type: 'select', values: ['recorrente', 'eventual'], maxSelect: 1 },
        {
          name: 'periodicidade',
          type: 'select',
          values: ['Mensal', 'Quinzenal', 'Semanal', 'Anual', 'Outra'],
          maxSelect: 1,
        },
        { name: 'data_vencimento', type: 'date' },
        { name: 'data_fim_recorrencia', type: 'date' },
        { name: 'data_pagamento', type: 'date' },
        { name: 'colaborador_nome', type: 'text' },
        { name: 'colaborador_cargo', type: 'text' },
        { name: 'mes_referencia', type: 'text' },
        { name: 'created_by', type: 'relation', collectionId: usersId, maxSelect: 1 },
        { name: 'updated_by', type: 'relation', collectionId: usersId, maxSelect: 1 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_tx_tipo ON transactions (tipo)',
        'CREATE INDEX idx_tx_data ON transactions (data)',
        'CREATE INDEX idx_tx_categoria ON transactions (categoria)',
        'CREATE INDEX idx_tx_nf_status ON transactions (nf_status)',
        'CREATE INDEX idx_tx_created_by ON transactions (created_by)',
        'CREATE INDEX idx_tx_tipo_despesa ON transactions (tipo_despesa)',
        'CREATE INDEX idx_tx_data_vencimento ON transactions (data_vencimento)',
      ],
    })

    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('transactions')
    app.delete(collection)
  },
)
