import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { useCurrentBalance, formatBRL } from '@/hooks/use-current-balance'
import {
  LayoutDashboard,
  PlusCircle,
  TableProperties,
  FileCheck,
  FileText,
  Tags,
  Users,
  ShieldAlert,
  Settings as SettingsIcon,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

interface LayoutProps {
  children: React.ReactNode
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, role, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const { balance, loading: balanceLoading } = useCurrentBalance()
  const [collapsed, setCollapsed] = useState<boolean>(false)
  const [mobileOpen, setMobileOpen] = useState<boolean>(false)

  const isMaster = role === 'master'

  const navigationItems = [
    {
      title: 'Novo Lançamento',
      path: '/novo-lancamento',
      icon: PlusCircle,
      roles: ['basic', 'master'],
    },
    {
      title: 'Dashboard Gerencial',
      path: '/dashboard',
      icon: LayoutDashboard,
      roles: ['master'],
    },
    {
      title: 'Planilhas',
      path: '/planilhas',
      icon: TableProperties,
      roles: ['master'],
    },
    {
      title: 'Pendências NF',
      path: '/pendencias-nf',
      icon: FileCheck,
      roles: ['master'],
    },
    {
      title: 'Relatório Semanal',
      path: '/relatorio-semanal',
      icon: FileText,
      roles: ['master'],
    },
    {
      title: 'Categorias',
      path: '/categorias',
      icon: Tags,
      roles: ['master'],
    },
    {
      title: 'Usuários',
      path: '/usuarios',
      icon: Users,
      roles: ['master'],
    },
    {
      title: 'Auditoria',
      path: '/auditoria',
      icon: ShieldAlert,
      roles: ['master'],
    },
    {
      title: 'Configurações',
      path: '/configuracoes',
      icon: SettingsIcon,
      roles: ['master'],
    },
  ]

  const allowedNav = navigationItems.filter((item) => item.roles.includes(role || 'basic'))

  const getPageTitle = () => {
    const item = navigationItems.find((i) => i.path === location.pathname)
    return item ? item.title : 'DFC - Fluxo de Caixa'
  }

  const getInitials = (name?: string) => {
    if (!name) return 'U'
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase()
  }

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white text-slate-800">
      <div>
        {/* Header/Logo */}
        <div
          className={cn(
            'flex items-center gap-3 border-b border-slate-100 p-4',
            collapsed && 'justify-center p-3',
          )}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-200">
            <TrendingUp className="h-6 w-6" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-slate-900 tracking-tight text-lg">DFC</span>
              <span className="text-[11px] font-medium text-emerald-700 uppercase tracking-wider">
                Fluxo de Caixa
              </span>
            </div>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="mt-4 space-y-1 px-2">
          {allowedNav.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 font-semibold border-l-4 border-emerald-600'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                  collapsed && 'justify-center px-2',
                )}
                title={collapsed ? item.title : undefined}
              >
                <Icon
                  className={cn(
                    'h-5 w-5 shrink-0',
                    isActive ? 'text-emerald-600' : 'text-slate-400',
                  )}
                />
                {!collapsed && <span>{item.title}</span>}
              </Link>
            )
          })}
        </nav>
      </div>

      {/* User Footer */}
      <div className="border-t border-slate-100 p-3">
        <div
          className={cn(
            'flex items-center gap-3 rounded-xl bg-slate-50 p-2.5',
            collapsed && 'justify-center p-2',
          )}
        >
          <Avatar className="h-9 w-9 border border-emerald-200 bg-emerald-100 text-emerald-800 font-semibold">
            <AvatarFallback>{getInitials(user?.name)}</AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="flex flex-1 flex-col overflow-hidden text-left">
              <span className="truncate text-xs font-semibold text-slate-900">
                {user?.name || 'Usuário'}
              </span>
              <span className="truncate text-[11px] text-slate-500">{user?.email}</span>
              <span className="mt-0.5 inline-block text-[10px]">
                <Badge
                  variant={isMaster ? 'default' : 'secondary'}
                  className={cn(
                    'text-[9px] px-1.5 py-0',
                    isMaster ? 'bg-emerald-600' : 'bg-slate-200 text-slate-700',
                  )}
                >
                  {isMaster ? 'MASTER' : 'BÁSICO'}
                </Badge>
              </span>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={logout}
            className="h-8 w-8 text-slate-400 hover:bg-slate-200 hover:text-rose-600"
            title="Sair do Sistema"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden border-r border-slate-200 bg-white transition-all duration-200 md:block fixed left-0 top-0 bottom-0 z-30',
          collapsed ? 'w-20' : 'w-64',
        )}
      >
        <SidebarContent />
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm hover:bg-slate-50"
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>
      </aside>

      {/* Main Container */}
      <div
        className={cn(
          'flex flex-1 flex-col transition-all duration-200',
          collapsed ? 'md:ml-20' : 'md:ml-64',
        )}
      >
        {/* Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:px-6">
          <div className="flex items-center gap-3">
            {/* Mobile Drawer Trigger */}
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="icon" className="md:hidden">
                  <Menu className="h-5 w-5 text-slate-600" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                <SidebarContent />
              </SheetContent>
            </Sheet>

            <h1 className="text-lg font-bold text-slate-900 md:text-xl">{getPageTitle()}</h1>
          </div>

          <div className="flex items-center gap-3">
            {/* Current Balance Chip for Master */}
            {isMaster && (
              <button
                onClick={() => navigate('/planilhas')}
                className={cn(
                  'flex items-center gap-2 rounded-full px-3 py-1.5 text-xs md:text-sm font-semibold transition-all hover:scale-105 shadow-sm border',
                  (balance ?? 0) >= 0
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100',
                )}
                title="Clique para ver planilhas de caixa"
              >
                <Wallet className="h-4 w-4" />
                <span>Saldo:</span>
                <span>{balanceLoading ? '...' : formatBRL(balance ?? 0)}</span>
              </button>
            )}

            {/* Quick New Transaction Button for Master */}
            {isMaster && location.pathname !== '/novo-lancamento' && (
              <Button
                onClick={() => navigate('/novo-lancamento')}
                size="sm"
                className="bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm gap-1.5"
              >
                <PlusCircle className="h-4 w-4" />
                <span className="hidden sm:inline">Novo Lançamento</span>
              </Button>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
