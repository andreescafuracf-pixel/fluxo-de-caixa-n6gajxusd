import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { transactionService, categoryService } from '@/services/api'
import {
  ExpenseCategory,
  TransactionTipo,
  TipoRecebimento,
  FormaPagamento,
  TipoDespesa,
  Periodicidade,
} from '@/types'
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle2,
  ChevronLeft,
  Loader2,
  Plus,
  Receipt,
  FileCheck,
  HardHat,
} from 'lucide-react'
import { CAPEX_CATEGORIAS, CAPEX_TIPO_FLUXO } from '@/lib/capexConstants'
import { canAccessCapex } from '@/lib/capexAccess'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useToast } from '@/hooks/use-toast'
import { cn, getTodayDateStr } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'

export const NovoLancamento: React.FC = () => {
  const { role, user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()

  const isMaster = role === 'master'
  const canCapex = canAccessCapex(user)

  // Step 1: Type Selection (null | "entrada" | "saida")
  const [step, setStep] = useState<1 | 2>(1)
  const [tipo, setTipo] = useState<TransactionTipo | 'capex' | null>(null)

  // Categories list
  const [categories, setCategories] = useState<ExpenseCategory[]>([])
  const [loadingCategories, setLoadingCategories] = useState(false)

  // New Category Modal for Master
  const [openNewCategory, setOpenNewCategory] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [newCatColor, setNewCatColor] = useState('#059669')
  const [savingCategory, setSavingCategory] = useState(false)

  // Form Fields - Common
  const [descricao, setDescricao] = useState('')
  const [valor, setValor] = useState('')
  const [data, setData] = useState<string>(() => getTodayDateStr())

  // Form Fields - Entrada
  const [tipoRecebimento, setTipoRecebimento] = useState<TipoRecebimento>('particular')
  const [fontePagadora, setFontePagadora] = useState('')
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('PIX')
  const [nfNecessariaEntrada, setNfNecessariaEntrada] = useState<'sim' | 'nao'>('nao')
  const [nfNumeroEntrada, setNfNumeroEntrada] = useState('')

  // Form Fields - Saida
  const [categoria, setCategoria] = useState('')
  const [tipoDespesa, setTipoDespesa] = useState<TipoDespesa>('eventual')
  const [periodicidade, setPeriodicidade] = useState<Periodicidade>('Mensal')
  const [dataVencimento, setDataVencimento] = useState<string>(() => getTodayDateStr())
  const [dataFimRecorrencia, setDataFimRecorrencia] = useState('')
  const [dataPagamento, setDataPagamento] = useState<string>(() => getTodayDateStr())
  const [colaboradorNome, setColaboradorNome] = useState('')
  const [colaboradorCargo, setColaboradorCargo] = useState('')
  const [mesReferencia, setMesReferencia] = useState('')
  const [possuiNfSaida, setPossuiNfSaida] = useState<'sim' | 'nao' | 'pendente'>('nao')
  const [nfNumeroSaida, setNfNumeroSaida] = useState('')

  // Form Fields - CAPEX (Obra/Investimento) — somente Master
  const [capexCategoria, setCapexCategoria] = useState<string>('')
  const [capexFornecedor, setCapexFornecedor] = useState('')
  const [capexData, setCapexData] = useState<string>(() => getTodayDateStr())
  const [capexFormaPagamento, setCapexFormaPagamento] = useState<FormaPagamento | ''>('PIX')
  const [capexNfStatus, setCapexNfStatus] = useState<'sim' | 'nao' | 'pendente'>('nao')
  const [capexNfNumero, setCapexNfNumero] = useState('')

  // Loading & Success states
  const [submitting, setSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  useEffect(() => {
    loadCategories()
  }, [])

  const loadCategories = async () => {
    setLoadingCategories(true)
    try {
      const list = await categoryService.getAll()
      setCategories(list)
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingCategories(false)
    }
  }

  const handleCreateCategory = async () => {
    if (!newCatName.trim()) return
    setSavingCategory(true)
    try {
      const created = await categoryService.create({
        nome: newCatName.trim(),
        cor: newCatColor,
        is_sistema: false,
      })
      toast({
        title: 'Categoria criada',
        description: `A categoria "${created.nome}" foi salva com sucesso.`,
      })
      await loadCategories()
      setCategoria(created.id)
      setOpenNewCategory(false)
      setNewCatName('')
    } catch (err) {
      console.error(err)
      toast({
        title: 'Erro ao criar categoria',
        variant: 'destructive',
      })
    } finally {
      setSavingCategory(false)
    }
  }

  const handleSelectTipo = (selected: TransactionTipo | 'capex') => {
    setTipo(selected)
    setStep(2)
  }

  const resetForm = () => {
    const today = getTodayDateStr()
    setStep(1)
    setTipo(null)
    setIsSuccess(false)
    setDescricao('')
    setValor('')
    setData(today)
    setCapexCategoria('')
    setCapexFornecedor('')
    setCapexData(today)
    setCapexFormaPagamento('PIX')
    setCapexNfStatus('nao')
    setCapexNfNumero('')
    setTipoRecebimento('particular')
    setFontePagadora('')
    setFormaPagamento('PIX')
    setNfNecessariaEntrada('nao')
    setNfNumeroEntrada('')
    setCategoria('')
    setTipoDespesa('eventual')
    setPeriodicidade('Mensal')
    setDataVencimento(today)
    setDataFimRecorrencia('')
    setDataPagamento(today)
    setColaboradorNome('')
    setColaboradorCargo('')
    setMesReferencia('')
    setPossuiNfSaida('nao')
    setNfNumeroSaida('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!tipo) return

    if (!descricao.trim()) {
      toast({
        title: 'Descrição obrigatória',
        description: 'Informe a descrição do lançamento.',
        variant: 'destructive',
      })
      return
    }

    const valNum = parseFloat(valor.replace(',', '.'))
    if (isNaN(valNum) || valNum <= 0) {
      toast({
        title: 'Valor inválido',
        description: 'Informe um valor positivo maior que zero.',
        variant: 'destructive',
      })
      return
    }

    if (tipo === 'capex' && !capexCategoria) {
      toast({
        title: 'Categoria obrigatória',
        description: 'Selecione a categoria da obra/investimento.',
        variant: 'destructive',
      })
      return
    }
    if (tipo === 'capex' && !capexData) {
      toast({
        title: 'Data obrigatória',
        description: 'Informe a data do desembolso.',
        variant: 'destructive',
      })
      return
    }

    if (tipo === 'saida' && !categoria) {
      toast({
        title: 'Categoria obrigatória',
        description: 'Selecione uma categoria de despesa.',
        variant: 'destructive',
      })
      return
    }

    setSubmitting(true)

    try {
      if (tipo === 'entrada') {
        const nfStat =
          nfNecessariaEntrada === 'sim'
            ? nfNumeroEntrada
              ? 'emitida'
              : 'pendente'
            : 'nao_aplicavel'

        await transactionService.create({
          tipo: 'entrada',
          tipo_recebimento: tipoRecebimento,
          fonte_pagadora: fontePagadora.trim(),
          descricao: descricao.trim(),
          valor: valNum,
          data: data,
          forma_pagamento: formaPagamento,
          nf_necessaria: nfNecessariaEntrada,
          nf_status: nfStat,
          nf_numero: nfNumeroEntrada.trim() || undefined,
        })
      } else if (tipo === 'capex') {
        // CAPEX (Obra/Investimento) — fluxo separado, somente Master,
        // fora de Entradas/Saídas, do saldo e dos KPIs operacionais.
        const nfStat: 'pendente' | 'emitida' | 'nao_aplicavel' =
          capexNfStatus === 'sim'
            ? 'emitida'
            : capexNfStatus === 'pendente'
              ? 'pendente'
              : 'nao_aplicavel'

        await transactionService.create({
          tipo: 'saida' as const,
          tipo_fluxo: CAPEX_TIPO_FLUXO,
          capex_categoria: capexCategoria,
          descricao: descricao.trim(),
          fonte_pagadora: capexFornecedor.trim() || undefined,
          valor: valNum,
          data: capexData,
          data_pagamento: capexData,
          forma_pagamento: capexFormaPagamento || undefined,
          nf_necessaria: capexNfStatus !== 'nao' ? ('sim' as const) : ('nao' as const),
          nf_status: nfStat,
          nf_numero: capexNfNumero.trim() || undefined,
        })
      } else {
        // Saída
        let nfStat: 'pendente' | 'emitida' | 'nao_aplicavel' = 'nao_aplicavel'
        if (possuiNfSaida === 'sim') nfStat = 'emitida'
        if (possuiNfSaida === 'pendente') nfStat = 'pendente'

        const selectedCatObj = categories.find((c) => c.id === categoria)
        const isSalarios = selectedCatObj?.nome === 'Salários'

        await transactionService.create({
          tipo: 'saida',
          categoria: categoria,
          descricao: descricao.trim(),
          valor: valNum,
          data: dataPagamento || data,
          tipo_despesa: tipoDespesa,
          periodicidade: tipoDespesa === 'recorrente' ? periodicidade : undefined,
          data_vencimento: dataVencimento,
          data_fim_recorrencia: dataFimRecorrencia || undefined,
          data_pagamento: dataPagamento,
          colaborador_nome: isSalarios ? colaboradorNome.trim() : undefined,
          colaborador_cargo: isSalarios ? colaboradorCargo.trim() : undefined,
          mes_referencia: isSalarios ? mesReferencia.trim() : undefined,
          nf_necessaria: possuiNfSaida !== 'nao' ? 'sim' : 'nao',
          nf_status: nfStat,
          nf_numero: nfNumeroSaida.trim() || undefined,
        })
      }

      toast({
        title: 'Lançamento realizado com sucesso!',
        description: 'Os dados foram atualizados no sistema.',
      })
      setIsSuccess(true)
    } catch (err) {
      console.error(err)
      toast({
        title: 'Erro ao salvar lançamento',
        description: 'Ocorreu um erro ao persistir no banco de dados.',
        variant: 'destructive',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const selectedCategoryObj = categories.find((c) => c.id === categoria)
  const isSalariosCategory = selectedCategoryObj?.nome === 'Salários'

  if (isSuccess) {
    return (
      <div className="mx-auto max-w-xl py-12 text-center">
        <Card className="border-cyan-200 bg-cyan-50/40 shadow-lg">
          <CardContent className="pt-8 pb-8 space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-cyan-100 text-[#0a2540]">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <h2 className="text-2xl font-bold text-[#0a2540]">Lançamento Salvo!</h2>
            <p className="text-sm text-cyan-950">
              O lançamento de {tipo === 'entrada' ? 'Entrada' : 'Saída'} foi registrado no banco de
              dados.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
              <Button
                onClick={resetForm}
                className="w-full sm:w-auto bg-[#0a2540] hover:bg-[#071d33] text-white font-semibold"
              >
                Fazer novo lançamento
              </Button>
              {isMaster ? (
                <Button
                  variant="outline"
                  onClick={() => navigate('/planilhas')}
                  className="w-full sm:w-auto border-cyan-300 text-[#0a2540] hover:bg-cyan-100"
                >
                  Ver planilhas de caixa
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => navigate('/novo-lancamento')}
                  className="w-full sm:w-auto"
                >
                  Início
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header Banner */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Novo Lançamento Financeiro</h2>
            <p className="text-xs text-slate-500 mt-1">
              Registre com precisão todas as entradas e saídas de caixa da sua empresa.
            </p>
          </div>
          {step === 2 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setStep(1)}
              className="text-slate-600 hover:text-slate-900 gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Trocar tipo</span>
            </Button>
          )}
        </div>
      </div>

      {/* STEP 1: Tipo Selection */}
      {step === 1 && (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 text-center">
            Qual tipo de lançamento deseja realizar?
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* ENTRADA CARD */}
            <button
              type="button"
              onClick={() => handleSelectTipo('entrada')}
              className="group relative flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-slate-200 bg-white hover:border-cyan-500 hover:bg-cyan-50/40 transition-all text-center shadow-sm hover:shadow-md cursor-pointer"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-100 text-cyan-800 group-hover:scale-110 transition-transform mb-4">
                <ArrowDownCircle className="h-10 w-10" />
              </div>
              <span className="text-lg font-bold text-slate-900 group-hover:text-[#0a2540]">
                Entrada de Dinheiro
              </span>
              <span className="text-xs text-slate-500 mt-1">
                Consultas, convênios, vendas, reembolsos e recebimentos gerais.
              </span>
            </button>

            {/* SAIDA CARD */}
            <button
              type="button"
              onClick={() => handleSelectTipo('saida')}
              className="group relative flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-slate-200 bg-white hover:border-rose-500 hover:bg-rose-50/30 transition-all text-center shadow-sm hover:shadow-md cursor-pointer"
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 group-hover:scale-110 transition-transform mb-4">
                <ArrowUpCircle className="h-10 w-10" />
              </div>
              <span className="text-lg font-bold text-slate-900 group-hover:text-rose-700">
                Saída de Dinheiro / Despesa
              </span>
              <span className="text-xs text-slate-500 mt-1">
                Salários, aluguel, fornecedores, contas de consumo e investimentos.
              </span>
            </button>

            {/* CAPEX CARD — Master e usuários na allowlist de CAPEX */}
            {canCapex && (
              <button
                type="button"
                onClick={() => handleSelectTipo('capex')}
                className="group relative flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-slate-200 bg-white hover:border-amber-500 hover:bg-amber-50/40 transition-all text-center shadow-sm hover:shadow-md cursor-pointer"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 group-hover:scale-110 transition-transform mb-4">
                  <HardHat className="h-10 w-10" />
                </div>
                <span className="text-lg font-bold text-slate-900 group-hover:text-amber-800">
                  Saída de Dinheiro — Obra / CAPEX
                </span>
                <span className="text-xs text-slate-500 mt-1">
                  Investimentos e obras: construção, reforma, equipamentos. Não afeta o saldo
                  operacional.
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* STEP 2: FORM */}
      {step === 2 && (
        <Card className="border-slate-200 bg-white shadow-sm">
          <CardContent className="p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Type Badge */}
              <div className="flex items-center gap-2 pb-4 border-b border-slate-100">
                <span className="text-xs font-semibold text-slate-500">Lançamento de:</span>
                <span
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider',
                    tipo === 'entrada'
                      ? 'bg-cyan-100 text-cyan-950 border border-cyan-300'
                      : tipo === 'capex'
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : 'bg-rose-100 text-rose-800 border border-rose-300',
                  )}
                >
                  {tipo === 'entrada' ? (
                    <>
                      <ArrowDownCircle className="h-3.5 w-3.5" /> Entrada de Dinheiro
                    </>
                  ) : tipo === 'capex' ? (
                    <>
                      <HardHat className="h-3.5 w-3.5" /> Saída de Dinheiro — Obra / CAPEX
                    </>
                  ) : (
                    <>
                      <ArrowUpCircle className="h-3.5 w-3.5" /> Saída de Dinheiro / Despesa
                    </>
                  )}
                </span>
              </div>

              {/* ENTRADA FORM FIELDS */}
              {tipo === 'entrada' && (
                <div className="space-y-4">
                  {/* Tipo de recebimento */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">
                      Tipo de Recebimento
                    </Label>
                    <RadioGroup
                      value={tipoRecebimento}
                      onValueChange={(v) => setTipoRecebimento(v as TipoRecebimento)}
                      className="grid grid-cols-3 gap-3"
                    >
                      <div>
                        <RadioGroupItem
                          value="particular"
                          id="rec-particular"
                          className="peer sr-only"
                        />
                        <Label
                          htmlFor="rec-particular"
                          className="flex items-center justify-center rounded-lg border-2 border-slate-200 bg-white p-3 text-xs font-medium text-slate-700 hover:bg-slate-50 peer-data-[state=checked]:border-[#0a2540] peer-data-[state=checked]:bg-cyan-50 peer-data-[state=checked]:text-[#0a2540] cursor-pointer text-center"
                        >
                          Particular
                        </Label>
                      </div>
                      <div>
                        <RadioGroupItem
                          value="plano_saude"
                          id="rec-plano"
                          className="peer sr-only"
                        />
                        <Label
                          htmlFor="rec-plano"
                          className="flex items-center justify-center rounded-lg border-2 border-slate-200 bg-white p-3 text-xs font-medium text-slate-700 hover:bg-slate-50 peer-data-[state=checked]:border-[#0a2540] peer-data-[state=checked]:bg-cyan-50 peer-data-[state=checked]:text-[#0a2540] cursor-pointer text-center"
                        >
                          Plano de Saúde
                        </Label>
                      </div>
                      <div>
                        <RadioGroupItem value="outros" id="rec-outros" className="peer sr-only" />
                        <Label
                          htmlFor="rec-outros"
                          className="flex items-center justify-center rounded-lg border-2 border-slate-200 bg-white p-3 text-xs font-medium text-slate-700 hover:bg-slate-50 peer-data-[state=checked]:border-[#0a2540] peer-data-[state=checked]:bg-cyan-50 peer-data-[state=checked]:text-[#0a2540] cursor-pointer text-center"
                        >
                          Outros
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  {/* Nome da fonte pagadora */}
                  <div className="space-y-1.5">
                    <Label htmlFor="fonte" className="text-xs font-semibold text-slate-700">
                      Nome da Fonte Pagadora
                    </Label>
                    <Input
                      id="fonte"
                      placeholder={
                        tipoRecebimento === 'particular'
                          ? 'Nome do paciente / cliente'
                          : tipoRecebimento === 'plano_saude'
                            ? 'Nome do convênio (ex: Unimed, Bradesco)'
                            : 'Nome da empresa ou pagador'
                      }
                      value={fontePagadora}
                      onChange={(e) => setFontePagadora(e.target.value)}
                      className="h-10 text-sm"
                    />
                  </div>

                  {/* Descrição do recebimento */}
                  <div className="space-y-1.5">
                    <Label htmlFor="desc" className="text-xs font-semibold text-slate-700">
                      Descrição do Recebimento <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      id="desc"
                      placeholder="Ex: Consulta clínica presencial, procedimento estético, etc."
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      required
                      className="h-10 text-sm"
                    />
                  </div>

                  {/* Valor e Data */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="valor" className="text-xs font-semibold text-slate-700">
                        Valor Recebido (R$) <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="valor"
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="0,00"
                        value={valor}
                        onChange={(e) => setValor(e.target.value)}
                        required
                        className="h-10 text-sm font-semibold"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="data" className="text-xs font-semibold text-slate-700">
                        Data do Recebimento <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="data"
                        type="date"
                        value={data}
                        onChange={(e) => setData(e.target.value)}
                        required
                        className="h-10 text-sm"
                      />
                    </div>
                  </div>

                  {/* Forma de pagamento */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">
                      Forma de Pagamento
                    </Label>
                    <Select
                      value={formaPagamento}
                      onValueChange={(v) => setFormaPagamento(v as FormaPagamento)}
                    >
                      <SelectTrigger className="h-10 text-sm">
                        <SelectValue placeholder="Selecione a forma" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PIX">PIX</SelectItem>
                        <SelectItem value="Dinheiro">Dinheiro</SelectItem>
                        <SelectItem value="Cartão de crédito">Cartão de Crédito</SelectItem>
                        <SelectItem value="Cartão de débito">Cartão de Débito</SelectItem>
                        <SelectItem value="Transferência bancária">
                          Transferência Bancária
                        </SelectItem>
                        <SelectItem value="Boleto">Boleto Bancário</SelectItem>
                        <SelectItem value="Outros">Outros</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Nota Fiscal Entrada */}
                  <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <Receipt className="h-4 w-4 text-amber-700" />
                      <Label className="text-xs font-bold text-amber-900">
                        Este lançamento necessita de emissão de Nota Fiscal?
                      </Label>
                    </div>

                    <RadioGroup
                      value={nfNecessariaEntrada}
                      onValueChange={(v) => setNfNecessariaEntrada(v as 'sim' | 'nao')}
                      className="flex gap-4"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="nao" id="nf-nao" />
                        <Label htmlFor="nf-nao" className="text-xs font-medium cursor-pointer">
                          Não
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="sim" id="nf-sim" />
                        <Label htmlFor="nf-sim" className="text-xs font-medium cursor-pointer">
                          Sim (Gera Pendência NF)
                        </Label>
                      </div>
                    </RadioGroup>

                    {nfNecessariaEntrada === 'sim' && (
                      <div className="pt-2">
                        <Label htmlFor="nf-num" className="text-xs font-semibold text-slate-700">
                          Nº da Nota Fiscal (Opcional - se deixado em branco, fica como Pendente)
                        </Label>
                        <Input
                          id="nf-num"
                          placeholder="Ex: NF-1092"
                          value={nfNumeroEntrada}
                          onChange={(e) => setNfNumeroEntrada(e.target.value)}
                          className="h-9 text-sm mt-1 bg-white"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CAPEX FORM FIELDS — somente Master */}
              {tipo === 'capex' && (
                <div className="space-y-4">
                  {/* Categoria CAPEX */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">
                      Categoria de Obra/Investimento <span className="text-rose-500">*</span>
                    </Label>
                    <Select value={capexCategoria} onValueChange={setCapexCategoria}>
                      <SelectTrigger className="h-10 text-sm">
                        <SelectValue placeholder="Selecione a categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        {CAPEX_CATEGORIAS.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Descrição */}
                  <div className="space-y-1.5">
                    <Label htmlFor="capex-desc" className="text-xs font-semibold text-slate-700">
                      Descrição / Identificação da Obra <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      id="capex-desc"
                      placeholder="Ex: Reforma da sala de espera, compra de aparelho de raio-X"
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      required
                      className="h-10 text-sm"
                    />
                  </div>

                  {/* Fornecedor (opcional) */}
                  <div className="space-y-1.5">
                    <Label htmlFor="capex-forn" className="text-xs font-semibold text-slate-700">
                      Fornecedor (opcional)
                    </Label>
                    <Input
                      id="capex-forn"
                      placeholder="Ex: Construtora Almeida LTDA"
                      value={capexFornecedor}
                      onChange={(e) => setCapexFornecedor(e.target.value)}
                      autoComplete="off"
                      className="h-10 text-sm"
                    />
                  </div>

                  {/* Valor e Data do Desembolso */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="capex-valor" className="text-xs font-semibold text-slate-700">
                        Valor (R$) <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="capex-valor"
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="0,00"
                        value={valor}
                        onChange={(e) => setValor(e.target.value)}
                        required
                        className="h-10 text-sm font-semibold"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="capex-data" className="text-xs font-semibold text-slate-700">
                        Data do Desembolso <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="capex-data"
                        type="date"
                        value={capexData}
                        onChange={(e) => setCapexData(e.target.value)}
                        required
                        className="h-10 text-sm"
                      />
                    </div>
                  </div>

                  {/* Forma de pagamento */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">
                      Forma de Pagamento
                    </Label>
                    <Select
                      value={capexFormaPagamento}
                      onValueChange={(v) => setCapexFormaPagamento(v as FormaPagamento)}
                    >
                      <SelectTrigger className="h-10 text-sm">
                        <SelectValue placeholder="Selecione a forma" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PIX">PIX</SelectItem>
                        <SelectItem value="Dinheiro">Dinheiro</SelectItem>
                        <SelectItem value="Cartão de crédito">Cartão de Crédito</SelectItem>
                        <SelectItem value="Cartão de débito">Cartão de Débito</SelectItem>
                        <SelectItem value="Transferência bancária">
                          Transferência Bancária
                        </SelectItem>
                        <SelectItem value="Boleto">Boleto Bancário</SelectItem>
                        <SelectItem value="Outros">Outros</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* NF CAPEX */}
                  <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <Receipt className="h-4 w-4 text-amber-700" />
                      <Label className="text-xs font-bold text-amber-900">
                        Possui Nota Fiscal?
                      </Label>
                    </div>

                    <RadioGroup
                      value={capexNfStatus}
                      onValueChange={(v) => setCapexNfStatus(v as 'sim' | 'nao' | 'pendente')}
                      className="flex gap-4"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="sim" id="nfc-sim" />
                        <Label htmlFor="nfc-sim" className="text-xs font-medium cursor-pointer">
                          Sim
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="nao" id="nfc-nao" />
                        <Label htmlFor="nfc-nao" className="text-xs font-medium cursor-pointer">
                          Não
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="pendente" id="nfc-pend" />
                        <Label htmlFor="nfc-pend" className="text-xs font-medium cursor-pointer">
                          Pendente
                        </Label>
                      </div>
                    </RadioGroup>

                    {(capexNfStatus === 'sim' || capexNfStatus === 'pendente') && (
                      <div className="pt-2">
                        <Label
                          htmlFor="nf-capex-num"
                          className="text-xs font-semibold text-slate-700"
                        >
                          Nº da Nota Fiscal (Opcional)
                        </Label>
                        <Input
                          id="nf-capex-num"
                          placeholder="Ex: NF-1092"
                          value={capexNfNumero}
                          onChange={(e) => setCapexNfNumero(e.target.value)}
                          className="h-9 text-sm mt-1 bg-white"
                        />
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-slate-500">
                    Este lançamento integra a planilha <strong>Obras / CAPEX</strong> e NÃO entra no
                    fluxo operacional de Entradas/Saídas nem no saldo.
                  </p>
                </div>
              )}

              {/* SAÍDA FORM FIELDS */}
              {tipo === 'saida' && (
                <div className="space-y-4">
                  {/* Categoria Select */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold text-slate-700">
                        Categoria da Despesa <span className="text-rose-500">*</span>
                      </Label>
                      {isMaster && (
                        <button
                          type="button"
                          onClick={() => setOpenNewCategory(true)}
                          className="text-xs font-semibold text-cyan-700 hover:text-cyan-800 flex items-center gap-1"
                        >
                          <Plus className="h-3.5 w-3.5" /> Nova Categoria
                        </button>
                      )}
                    </div>

                    <Select value={categoria} onValueChange={setCategoria}>
                      <SelectTrigger className="h-10 text-sm">
                        <SelectValue
                          placeholder={
                            loadingCategories ? 'Carregando...' : 'Selecione uma categoria'
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: c.cor || '#059669' }}
                              />
                              <span>{c.nome}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Especificação */}
                  <div className="space-y-1.5">
                    <Label htmlFor="espec" className="text-xs font-semibold text-slate-700">
                      Especificação da Despesa <span className="text-rose-500">*</span>
                    </Label>
                    <Input
                      id="espec"
                      placeholder="Ex: Aluguel Unidade Centro, Conta de Luz referente a Jan/25"
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      required
                      className="h-10 text-sm"
                    />
                  </div>

                  {/* Campos Específicos se Categoria = Salários */}
                  {isSalariosCategory && (
                    <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-4 space-y-3">
                      <span className="text-xs font-bold text-purple-900 block">
                        Informações do Colaborador (Folha)
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <Label className="text-[11px] font-semibold text-slate-700">
                            Nome do Colaborador
                          </Label>
                          <Input
                            placeholder="Ex: Maria Silva"
                            value={colaboradorNome}
                            onChange={(e) => setColaboradorNome(e.target.value)}
                            className="h-9 text-xs bg-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px] font-semibold text-slate-700">
                            Função / Cargo
                          </Label>
                          <Input
                            placeholder="Ex: Recepcionista"
                            value={colaboradorCargo}
                            onChange={(e) => setColaboradorCargo(e.target.value)}
                            className="h-9 text-xs bg-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[11px] font-semibold text-slate-700">
                            Mês de Referência
                          </Label>
                          <Input
                            placeholder="Ex: 2025-01 ou Janeiro/25"
                            value={mesReferencia}
                            onChange={(e) => setMesReferencia(e.target.value)}
                            className="h-9 text-xs bg-white"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tipo de Despesa: Recorrente ou Eventual */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-slate-700">Tipo de Despesa</Label>
                    <RadioGroup
                      value={tipoDespesa}
                      onValueChange={(v) => setTipoDespesa(v as TipoDespesa)}
                      className="grid grid-cols-2 gap-3"
                    >
                      <div>
                        <RadioGroupItem
                          value="eventual"
                          id="desp-eventual"
                          className="peer sr-only"
                        />
                        <Label
                          htmlFor="desp-eventual"
                          className="flex items-center justify-center rounded-lg border-2 border-slate-200 bg-white p-3 text-xs font-medium text-slate-700 hover:bg-slate-50 peer-data-[state=checked]:border-rose-600 peer-data-[state=checked]:bg-rose-50 peer-data-[state=checked]:text-rose-900 cursor-pointer text-center"
                        >
                          Eventual / Aleatória
                        </Label>
                      </div>
                      <div>
                        <RadioGroupItem
                          value="recorrente"
                          id="desp-recorrente"
                          className="peer sr-only"
                        />
                        <Label
                          htmlFor="desp-recorrente"
                          className="flex items-center justify-center rounded-lg border-2 border-slate-200 bg-white p-3 text-xs font-medium text-slate-700 hover:bg-slate-50 peer-data-[state=checked]:border-rose-600 peer-data-[state=checked]:bg-rose-50 peer-data-[state=checked]:text-rose-900 cursor-pointer text-center"
                        >
                          Recorrente / Fixo
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  {/* Recorrente Extra Fields */}
                  {tipoDespesa === 'recorrente' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold text-slate-700">
                          Periodicidade
                        </Label>
                        <Select
                          value={periodicidade}
                          onValueChange={(v) => setPeriodicidade(v as Periodicidade)}
                        >
                          <SelectTrigger className="h-9 text-xs bg-white">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Mensal">Mensal</SelectItem>
                            <SelectItem value="Quinzenal">Quinzenal</SelectItem>
                            <SelectItem value="Semanal">Semanal</SelectItem>
                            <SelectItem value="Anual">Anual</SelectItem>
                            <SelectItem value="Outra">Outra</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold text-slate-700">
                          Data Fim Recorrência (opcional)
                        </Label>
                        <Input
                          type="date"
                          value={dataFimRecorrencia}
                          onChange={(e) => setDataFimRecorrencia(e.target.value)}
                          className="h-9 text-xs bg-white"
                        />
                      </div>
                    </div>
                  )}

                  {/* Valor, Data Vencimento e Data Pagamento */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="valor-saida" className="text-xs font-semibold text-slate-700">
                        Valor (R$) <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        id="valor-saida"
                        type="number"
                        step="0.01"
                        min="0.01"
                        placeholder="0,00"
                        value={valor}
                        onChange={(e) => setValor(e.target.value)}
                        required
                        className="h-10 text-sm font-semibold"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="venc" className="text-xs font-semibold text-slate-700">
                        Data de Vencimento
                      </Label>
                      <Input
                        id="venc"
                        type="date"
                        value={dataVencimento}
                        onChange={(e) => setDataVencimento(e.target.value)}
                        className="h-10 text-sm"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="pag" className="text-xs font-semibold text-slate-700">
                        Data do Pagamento
                      </Label>
                      <Input
                        id="pag"
                        type="date"
                        value={dataPagamento}
                        onChange={(e) => setDataPagamento(e.target.value)}
                        className="h-10 text-sm"
                      />
                    </div>
                  </div>

                  {/* NF Saída */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <FileCheck className="h-4 w-4 text-slate-700" />
                      <Label className="text-xs font-bold text-slate-900">
                        Possui Nota Fiscal?
                      </Label>
                    </div>

                    <RadioGroup
                      value={possuiNfSaida}
                      onValueChange={(v) => setPossuiNfSaida(v as 'sim' | 'nao' | 'pendente')}
                      className="flex gap-4"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="sim" id="nfs-sim" />
                        <Label htmlFor="nfs-sim" className="text-xs font-medium cursor-pointer">
                          Sim
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="nao" id="nfs-nao" />
                        <Label htmlFor="nfs-nao" className="text-xs font-medium cursor-pointer">
                          Não
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="pendente" id="nfs-pend" />
                        <Label htmlFor="nfs-pend" className="text-xs font-medium cursor-pointer">
                          Pendente
                        </Label>
                      </div>
                    </RadioGroup>

                    {(possuiNfSaida === 'sim' || possuiNfSaida === 'pendente') && (
                      <div className="pt-2">
                        <Label
                          htmlFor="nf-saida-num"
                          className="text-xs font-semibold text-slate-700"
                        >
                          Nº da Nota Fiscal (Opcional)
                        </Label>
                        <Input
                          id="nf-saida-num"
                          placeholder="Ex: NF-8832"
                          value={nfNumeroSaida}
                          onChange={(e) => setNfNumeroSaida(e.target.value)}
                          className="h-9 text-sm mt-1 bg-white"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(1)}
                  disabled={submitting}
                >
                  Voltar
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className={cn(
                    'text-white font-semibold shadow-md',
                    tipo === 'entrada'
                      ? 'bg-[#0a2540] hover:bg-[#071d33] shadow-cyan-900/20'
                      : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20',
                  )}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...
                    </>
                  ) : (
                    'Salvar Lançamento'
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* New Category Modal */}
      <Dialog open={openNewCategory} onOpenChange={setOpenNewCategory}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">
              Criar Nova Categoria de Despesa
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name" className="text-xs font-semibold">
                Nome da Categoria
              </Label>
              <Input
                id="cat-name"
                placeholder="Ex: Manutenção Predial"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-color" className="text-xs font-semibold">
                Cor de Identificação
              </Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  id="cat-color"
                  value={newCatColor}
                  onChange={(e) => setNewCatColor(e.target.value)}
                  className="h-9 w-12 rounded border border-slate-200 cursor-pointer"
                />
                <span className="text-xs text-slate-500 font-mono">{newCatColor}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenNewCategory(false)}>
              Cancelar
            </Button>
            <Button
              onClick={handleCreateCategory}
              disabled={savingCategory || !newCatName.trim()}
              className="bg-[#0a2540] hover:bg-[#071d33] text-white"
            >
              {savingCategory ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Salvar Categoria'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
