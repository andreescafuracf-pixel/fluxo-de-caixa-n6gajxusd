import React, { useState, useEffect } from 'react'
import { settingsService } from '@/services/api'
import { Settings } from '@/types'
import { formatBRL } from '@/hooks/use-current-balance'

import { Settings as SettingsIcon, Save, Wallet, AlertTriangle, Loader2 } from 'lucide-react'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'

export const Configuracoes: React.FC = () => {
  const { toast } = useToast()

  const [settings, setSettings] = useState<Settings | null>(null)
  const [loading, setLoading] = useState(true)

  const [saldoInicial, setSaldoInicial] = useState('')
  const [saldoInicialData, setSaldoInicialData] = useState('')
  const [alertaSaldoMinimo, setAlertaSaldoMinimo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    setLoading(true)
    try {
      const sett = await settingsService.get()
      if (sett) {
        setSettings(sett)
        setSaldoInicial(String(sett.saldo_inicial || 0))
        setSaldoInicialData(sett.saldo_inicial_data ? sett.saldo_inicial_data.split('T')[0] : '')
        setAlertaSaldoMinimo(String(sett.alerta_saldo_minimo || 0))
      }
    } catch (err) {
      console.error('Error loading settings', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    const valSaldo = parseFloat(saldoInicial.replace(',', '.'))
    const valAlerta = parseFloat(alertaSaldoMinimo.replace(',', '.'))

    try {
      if (settings) {
        await settingsService.update(settings.id, {
          saldo_inicial: isNaN(valSaldo) ? 0 : valSaldo,
          saldo_inicial_data: saldoInicialData ? `${saldoInicialData} 00:00:00.000Z` : undefined,
          alerta_saldo_minimo: isNaN(valAlerta) ? 0 : valAlerta,
        })
      } else {
        await settingsService.create({
          saldo_inicial: isNaN(valSaldo) ? 0 : valSaldo,
          saldo_inicial_data: saldoInicialData ? `${saldoInicialData} 00:00:00.000Z` : undefined,
          alerta_saldo_minimo: isNaN(valAlerta) ? 0 : valAlerta,
        })
      }

      toast({
        title: 'Configurações salvas com sucesso!',
        description: 'Os limites de saldo e alerta do sistema foram atualizados.',
      })

      await loadSettings()
    } catch (err) {
      console.error(err)
      toast({ title: 'Erro ao salvar configurações', variant: 'destructive' })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Header Banner */}
      <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Configurações Gerais do Sistema</h2>
          <p className="text-xs text-slate-500">
            Defina o saldo inicial de caixa e os alertas de segurança financeira.
          </p>
        </div>
      </div>

      <Card className="border-slate-200 bg-white shadow-sm">
        <CardHeader>
          <CardTitle className="text-base font-bold text-slate-900">
            Parâmetros de Saldo e Alerta
          </CardTitle>
          <CardDescription className="text-xs">
            Estes valores são utilizados no cálculo automático do DFC e nos avisos do Dashboard.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-6">
          <form onSubmit={handleSave} className="space-y-6">
            <div className="space-y-1.5">
              <Label htmlFor="saldo-init" className="text-xs font-semibold text-slate-700">
                Saldo Inicial de Caixa (R$)
              </Label>
              <Input
                id="saldo-init"
                type="number"
                step="0.01"
                placeholder="5000,00"
                value={saldoInicial}
                onChange={(e) => setSaldoInicial(e.target.value)}
                required
                className="h-10 text-sm font-semibold"
              />
              <p className="text-[11px] text-slate-500">
                Valor inicial acumulado em conta bancária/caixa física antes do período de
                lançamentos.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="saldo-date" className="text-xs font-semibold text-slate-700">
                Data do Saldo Inicial
              </Label>
              <Input
                id="saldo-date"
                type="date"
                value={saldoInicialData}
                onChange={(e) => setSaldoInicialData(e.target.value)}
                required
                className="h-10 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="saldo-min" className="text-xs font-semibold text-slate-700">
                Alerta de Saldo Mínimo (R$)
              </Label>
              <Input
                id="saldo-min"
                type="number"
                step="0.01"
                placeholder="500,00"
                value={alertaSaldoMinimo}
                onChange={(e) => setAlertaSaldoMinimo(e.target.value)}
                required
                className="h-10 text-sm font-semibold"
              />
              <p className="text-[11px] text-slate-500">
                O Dashboard exibirá um cartão de alerta em destaque caso o saldo atual fique abaixo
                deste valor.
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <Button
                type="submit"
                disabled={submitting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-md"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" /> Salvar Configurações
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
