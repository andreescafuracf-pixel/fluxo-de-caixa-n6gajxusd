migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')
    const catCol = app.findCollectionByNameOrId('expense_categories')
    const txCol = app.findCollectionByNameOrId('transactions')
    const settingsCol = app.findCollectionByNameOrId('settings')

    // 1. Seed Master User
    let masterUser
    try {
      masterUser = app.findAuthRecordByEmail('_pb_users_auth_', 'andre_scafuracf@hotmail.com')
    } catch (_) {
      masterUser = new Record(usersCol)
      masterUser.setEmail('andre_scafuracf@hotmail.com')
      masterUser.setPassword('Skip@Pass')
      masterUser.setVerified(true)
      masterUser.set('name', 'Administrador')
      masterUser.set('role', 'master')
      masterUser.set('ativo', true)
      app.save(masterUser)
    }

    // 2. Seed Basic User
    let basicUser
    try {
      basicUser = app.findAuthRecordByEmail('_pb_users_auth_', 'ana.lancamentos@exemplo.com.br')
    } catch (_) {
      basicUser = new Record(usersCol)
      basicUser.setEmail('ana.lancamentos@exemplo.com.br')
      basicUser.setPassword('Skip@Pass')
      basicUser.setVerified(true)
      basicUser.set('name', 'Ana Lançamentos')
      basicUser.set('role', 'basic')
      basicUser.set('ativo', true)
      app.save(basicUser)
    }

    // 3. Seed Pre-defined Categories
    const categoriesList = [
      { nome: 'Salários', cor: '#f43f5e' },
      { nome: 'Pró-labore', cor: '#8b5cf6' },
      { nome: 'Encargos trabalhistas', cor: '#ec4899' },
      { nome: 'Material de consumo', cor: '#f97316' },
      { nome: 'Material médico', cor: '#ef4444' },
      { nome: 'Medicamentos', cor: '#dc2626' },
      { nome: 'Aluguel', cor: '#6366f1' },
      { nome: 'Energia elétrica', cor: '#f59e0b' },
      { nome: 'Água', cor: '#3b82f6' },
      { nome: 'Internet', cor: '#14b8a6' },
      { nome: 'Telefone', cor: '#10b981' },
      { nome: 'Sistemas e softwares', cor: '#84cc16' },
      { nome: 'Manutenção', cor: '#a855f7' },
      { nome: 'Prestadores de serviços', cor: '#06b6d4' },
      { nome: 'Impostos', cor: '#e11d48' },
      { nome: 'Marketing', cor: '#d946ef' },
      { nome: 'Combustível', cor: '#fb923c' },
      { nome: 'Transporte', cor: '#fbbf24' },
      { nome: 'Equipamentos', cor: '#22c55e' },
      { nome: 'Investimentos', cor: '#3b82f6' },
      { nome: 'Outros', cor: '#64748b' },
    ]

    const catMap = {}
    for (const item of categoriesList) {
      let catRecord
      try {
        catRecord = app.findFirstRecordByData('expense_categories', 'nome', item.nome)
      } catch (_) {
        catRecord = new Record(catCol)
        catRecord.set('nome', item.nome)
        catRecord.set('cor', item.cor)
        catRecord.set('is_sistema', true)
        catRecord.set('created_by', masterUser.id)
        app.save(catRecord)
      }
      catMap[item.nome] = catRecord.id
    }

    // 4. Seed Settings
    try {
      app.findFirstRecordByData('settings', 'alerta_saldo_minimo', 500)
    } catch (_) {
      const today = new Date()
      const firstDay =
        new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0] +
        ' 00:00:00.000Z'
      const setRec = new Record(settingsCol)
      setRec.set('saldo_inicial', 5000)
      setRec.set('saldo_inicial_data', firstDay)
      setRec.set('alerta_saldo_minimo', 500)
      setRec.set('updated_by', masterUser.id)
      app.save(setRec)
    }

    // 5. Seed Transactions (realistic sample for current month)
    const now = new Date()
    const year = now.getFullYear()
    const monthStr = String(now.getMonth() + 1).padStart(2, '0')
    const monthRef = `${year}-${monthStr}`

    const d1 = `${year}-${monthStr}-02 10:00:00.000Z`
    const d2 = `${year}-${monthStr}-05 14:30:00.000Z`
    const d3 = `${year}-${monthStr}-08 09:15:00.000Z`
    const d4 = `${year}-${monthStr}-10 11:00:00.000Z`
    const d5 = `${year}-${monthStr}-12 16:00:00.000Z`
    const d6 = `${year}-${monthStr}-15 08:30:00.000Z`
    const d7 = `${year}-${monthStr}-18 13:45:00.000Z`
    const d8 = `${year}-${monthStr}-20 15:20:00.000Z`

    const sampleTx = [
      {
        tipo: 'entrada',
        tipo_recebimento: 'particular',
        fonte_pagadora: 'Carlos Eduardo Silva',
        descricao: 'Consulta Médica Particular',
        valor: 350,
        data: d1,
        forma_pagamento: 'PIX',
        nf_necessaria: 'nao',
        nf_status: 'nao_aplicavel',
        created_by: masterUser.id,
      },
      {
        tipo: 'entrada',
        tipo_recebimento: 'plano_saude',
        fonte_pagadora: 'Bradesco Saúde',
        descricao: 'Lote de procedimentos Odontológicos',
        valor: 1240,
        data: d2,
        forma_pagamento: 'Transferência bancária',
        nf_necessaria: 'sim',
        nf_status: 'emitida',
        nf_numero: 'NF-2025-001',
        created_by: masterUser.id,
      },
      {
        tipo: 'entrada',
        tipo_recebimento: 'particular',
        fonte_pagadora: 'Mariana Oliveira',
        descricao: 'Tratamento Especializado',
        valor: 180,
        data: d3,
        forma_pagamento: 'Cartão de débito',
        nf_necessaria: 'sim',
        nf_status: 'pendente',
        created_by: basicUser.id,
      },
      {
        tipo: 'saida',
        categoria: catMap['Aluguel'],
        descricao: 'Aluguel da Clínica - Unidade Centro',
        valor: 2500,
        data: d1,
        tipo_despesa: 'recorrente',
        periodicidade: 'Mensal',
        data_vencimento: d1,
        data_pagamento: d1,
        nf_necessaria: 'sim',
        nf_status: 'emitida',
        nf_numero: 'LOC-8821',
        created_by: masterUser.id,
      },
      {
        tipo: 'saida',
        categoria: catMap['Salários'],
        descricao: 'Salário Folha de Pagamento - Recepção',
        valor: 6000,
        data: d4,
        tipo_despesa: 'recorrente',
        periodicidade: 'Mensal',
        data_vencimento: d4,
        data_pagamento: d4,
        colaborador_nome: 'Maria Silva',
        colaborador_cargo: 'Recepcionista Chefe',
        mes_referencia: monthRef,
        nf_necessaria: 'nao',
        nf_status: 'nao_aplicavel',
        created_by: masterUser.id,
      },
      {
        tipo: 'saida',
        categoria: catMap['Energia elétrica'],
        descricao: 'Conta de Luz - Concessionária',
        valor: 420,
        data: d5,
        tipo_despesa: 'recorrente',
        periodicidade: 'Mensal',
        data_vencimento: d5,
        data_pagamento: d5,
        nf_necessaria: 'sim',
        nf_status: 'emitida',
        created_by: masterUser.id,
      },
      {
        tipo: 'saida',
        categoria: catMap['Internet'],
        descricao: 'Plano de Fibra Óptica 500MB',
        valor: 150,
        data: d6,
        tipo_despesa: 'recorrente',
        periodicidade: 'Mensal',
        data_vencimento: d6,
        data_pagamento: d6,
        created_by: masterUser.id,
      },
      {
        tipo: 'saida',
        categoria: catMap['Material médico'],
        descricao: 'Compra de Luvas, Máscaras e Descartáveis',
        valor: 890,
        data: d7,
        tipo_despesa: 'eventual',
        data_vencimento: d7,
        data_pagamento: d7,
        nf_necessaria: 'sim',
        nf_status: 'pendente',
        created_by: masterUser.id,
      },
      {
        tipo: 'entrada',
        tipo_recebimento: 'plano_saude',
        fonte_pagadora: 'Amil Assistência',
        descricao: 'Reembolso e Repasse de Consultas',
        valor: 3100,
        data: d8,
        forma_pagamento: 'PIX',
        nf_necessaria: 'sim',
        nf_status: 'emitida',
        nf_numero: 'NF-2025-002',
        created_by: masterUser.id,
      },
    ]

    for (const tx of sampleTx) {
      try {
        app.findFirstRecordByData('transactions', 'descricao', tx.descricao)
      } catch (_) {
        const txRec = new Record(txCol)
        for (const [k, v] of Object.entries(tx)) {
          txRec.set(k, v)
        }
        app.save(txRec)
      }
    }
  },
  (app) => {
    // rollback if needed
  },
)
