onRecordAfterCreateSuccess((e) => {
  const record = e.record
  const auditCol = $app.findCollectionByNameOrId('audit_logs')
  const audit = new Record(auditCol)

  audit.set('acao', 'create')
  audit.set('entidade', 'transacao')
  audit.set('entidade_id', record.id)
  audit.set('usuario', record.getString('created_by') || '')
  audit.set('detalhes', {
    tipo: record.getString('tipo'),
    descricao: record.getString('descricao'),
    valor: record.getFloat('valor'),
    data: record.getString('data'),
    nf_status: record.getString('nf_status'),
  })

  $app.save(audit)
  e.next()
}, 'transactions')
