// Native export helpers without external npm dependencies

export function exportToExcel(
  filename: string,
  sheets: { name: string; data: Record<string, unknown>[] }[],
) {
  let csvContent = ''

  sheets.forEach((sheet) => {
    csvContent += `=== ${sheet.name.toUpperCase()} ===\n`
    if (sheet.data.length > 0) {
      const headers = Object.keys(sheet.data[0])
      csvContent += headers.join(';') + '\n'

      sheet.data.forEach((row) => {
        const line = headers
          .map((h) => {
            const val = row[h]
            const str = val === null || val === undefined ? '' : String(val)
            return `"${str.replace(/"/g, '""')}"`
          })
          .join(';')
        csvContent += line + '\n'
      })
    }
    csvContent += '\n'
  })

  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', `${filename}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function exportToPDF(
  filename: string,
  title: string,
  headers: string[],
  rows: (string | number)[][],
) {
  const printWindow = window.open('', '_blank')
  if (!printWindow) return

  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <title>${title}</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #0f172a; }
        h1 { font-size: 20px; color: #059669; margin-bottom: 4px; }
        p.subtitle { font-size: 12px; color: #64748b; margin-top: 0; margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
        th { background-color: #f1f5f9; color: #0f172a; text-transform: uppercase; font-size: 11px; padding: 8px; border: 1px solid #cbd5e1; text-align: left; }
        td { padding: 8px; border: 1px solid #e2e8f0; }
        tr:nth-child(even) { background-color: #f8fafc; }
        @media print {
          body { padding: 0; }
        }
      </style>
    </head>
    <body>
      <h1>${title}</h1>
      <p class="subtitle">DFC — Demonstrativo de Fluxo de Caixa | Gerado em: ${new Date().toLocaleString('pt-BR')}</p>
      <table>
        <thead>
          <tr>
            ${headers.map((h) => `<th>${h}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (r) =>
                `<tr>${r.map((c) => `<td>${c === null || c === undefined ? '' : String(c)}</td>`).join('')}</tr>`,
            )
            .join('')}
        </tbody>
      </table>
      <script>
        window.onload = function() {
          window.print();
        }
      </script>
    </body>
    </html>
  `

  printWindow.document.write(html)
  printWindow.document.close()
}
