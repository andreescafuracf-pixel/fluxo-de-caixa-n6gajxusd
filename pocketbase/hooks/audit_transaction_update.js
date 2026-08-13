onRecordAfterUpdateSuccess((e) => {
  const record = e.record
  const original = record.original()
  const auditCol = $app.findCollectionByNameOrId('audit_logs')
  const audit = new Record(auditCol)

  audit.set('acao', 'update')
  audit.set('entidade', 'transacao')
  audit.set('entidade_id', record.id)
  audit.set('usuario', record.getString('updated_by') || record.getString('created_by') || '')
  audit.set('detalhes', {
    antes: {
      descricao: original.getString('descricao'),
      valor: original.getFloat('valor'),
      data: original.getString('data'),
      nf_status: original.getString('nf_status'),
      nf_numero: original.getString('nf_numero'),
    },
    depois: {
      descricao: record.getString('descricao'),
      valor: record.getFloat('valor'),
      data: record.getString('data'),
      nf_status: record.getString('nf_status'),
      nf_numero: record.getString('nf_numero'),
    },
  })

  $app.save(audit)
  e.next()
}, 'transactions')
