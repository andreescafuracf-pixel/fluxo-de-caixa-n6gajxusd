import React, { useState, useEffect } from 'react'
import { auditService } from '@/services/api'
import { AuditLog } from '@/types'
import { formatDateBR } from '@/hooks/use-current-balance'

import { ShieldAlert, Search, ChevronDown, ChevronUp } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useRealtime } from '@/hooks/use-realtime'

export const Auditoria: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [actionFilter, setActionFilter] = useState('todos')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null)

  useEffect(() => {
    loadLogs()
  }, [])

  const loadLogs = async () => {
    setLoading(true)
    try {
      const list = await auditService.getAll()
      setLogs(list)
    } catch (err) {
      console.error('Error loading audit logs', err)
    } finally {
      setLoading(false)
    }
  }

  useRealtime('audit_logs', () => {
    loadLogs()
  })

  const filteredLogs = logs.filter((log) => {
    if (actionFilter !== 'todos' && log.acao !== actionFilter) return false

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const entMatch = log.entidade?.toLowerCase().includes(q)
      const userMatch = log.expand?.usuario?.name?.toLowerCase().includes(q)
      const detailsMatch = JSON.stringify(log.detalhes || {})
        .toLowerCase()
        .includes(q)
      if (!entMatch && !userMatch && !detailsMatch) return false
    }

    return true
  })

  const toggleExpand = (id: string) => {
    setExpandedLogId(expandedLogId === id ? null : id)
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Histórico e Log de Auditoria</h2>
          <p className="text-xs text-slate-500">
            Rastreabilidade completa de criações, alterações e exclusões do sistema.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="border-slate-200 bg-white shadow-sm">
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Pesquisar histórico por usuário, entidade ou detalhes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs"
            />
          </div>

          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="w-[150px] h-9 text-xs">
              <SelectValue placeholder="Ação" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todas Ações</SelectItem>
              <SelectItem value="create">Criação (Create)</SelectItem>
              <SelectItem value="update">Edição (Update)</SelectItem>
              <SelectItem value="delete">Exclusão (Delete)</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Logs Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-700 uppercase font-semibold text-[11px] border-b border-slate-200">
                <th className="p-3">Data / Hora</th>
                <th className="p-3">Ação</th>
                <th className="p-3">Entidade</th>
                <th className="p-3">Usuário Responsável</th>
                <th className="p-3 text-center">Detalhes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    Nenhum registro de auditoria encontrado.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const isExpanded = expandedLogId === log.id
                  return (
                    <React.Fragment key={log.id}>
                      <tr className="hover:bg-slate-50 transition-colors">
                        <td className="p-3 font-medium text-slate-900 whitespace-nowrap">
                          {new Date(log.created).toLocaleString('pt-BR')}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          {log.acao === 'create' && (
                            <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300">
                              Criação
                            </Badge>
                          )}
                          {log.acao === 'update' && (
                            <Badge className="bg-blue-100 text-blue-800 border-blue-300">
                              Edição
                            </Badge>
                          )}
                          {log.acao === 'delete' && (
                            <Badge
                              variant="destructive"
                              className="bg-rose-100 text-rose-800 border-rose-300"
                            >
                              Exclusão
                            </Badge>
                          )}
                        </td>
                        <td className="p-3 uppercase font-semibold text-slate-700">
                          {log.entidade}
                        </td>
                        <td className="p-3 font-semibold text-slate-800">
                          {log.expand?.usuario?.name || 'Administrador / Sistema'}
                        </td>
                        <td className="p-3 text-center whitespace-nowrap">
                          <button
                            onClick={() => toggleExpand(log.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline"
                          >
                            <span>{isExpanded ? 'Ocultar JSON' : 'Ver Detalhes'}</span>
                            {isExpanded ? (
                              <ChevronUp className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50">
                          <td colSpan={5} className="p-4 border-b border-slate-200">
                            <pre className="p-3 bg-slate-900 text-emerald-400 rounded-lg text-[11px] font-mono overflow-x-auto">
                              {JSON.stringify(log.detalhes, null, 2)}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
