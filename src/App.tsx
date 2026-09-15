import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { Layout } from '@/components/Layout'
import { Toaster } from '@/components/ui/toaster'

import { useAuth } from '@/contexts/AuthContext'

// Pages
import { Login } from '@/pages/Login'
import { NovoLancamento } from '@/pages/NovoLancamento'
import { Planilhas } from '@/pages/Planilhas'
import { Dashboard } from '@/pages/Dashboard'
import { PendenciasNF } from '@/pages/PendenciasNF'
import { RelatorioSemanal } from '@/pages/RelatorioSemanal'
import { Categorias } from '@/pages/Categorias'
import { Usuarios } from '@/pages/Usuarios'
import { Auditoria } from '@/pages/Auditoria'
import { Configuracoes } from '@/pages/Configuracoes'
import { Perfil } from '@/pages/Perfil'
import NotFound from '@/pages/NotFound'

function RootRedirect() {
  const { user, role, isLoading } = useAuth()
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-cyan-600 border-t-transparent" />
      </div>
    )
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  if (role === 'master') {
    return <Navigate to="/dashboard" replace />
  }
  return <Navigate to="/novo-lancamento" replace />
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<Login />} />

          {/* Common routes for all authenticated users */}
          <Route element={<ProtectedRoute allowedRoles={['basic', 'intermediate', 'master']} />}>
            <Route
              path="/novo-lancamento"
              element={
                <Layout>
                  <NovoLancamento />
                </Layout>
              }
            />
            <Route
              path="/perfil"
              element={
                <Layout>
                  <Perfil />
                </Layout>
              }
            />
          </Route>

          {/* Routes accessible to intermediate and master */}
          <Route element={<ProtectedRoute allowedRoles={['intermediate', 'master']} />}>
            <Route
              path="/planilhas"
              element={
                <Layout>
                  <Planilhas />
                </Layout>
              }
            />
            <Route
              path="/pendencias-nf"
              element={
                <Layout>
                  <PendenciasNF />
                </Layout>
              }
            />
          </Route>

          {/* Master-only routes */}
          <Route element={<ProtectedRoute allowedRoles={['master']} />}>
            <Route
              path="/dashboard"
              element={
                <Layout>
                  <Dashboard />
                </Layout>
              }
            />
            <Route
              path="/relatorio-semanal"
              element={
                <Layout>
                  <RelatorioSemanal />
                </Layout>
              }
            />
            <Route
              path="/categorias"
              element={
                <Layout>
                  <Categorias />
                </Layout>
              }
            />
            <Route
              path="/usuarios"
              element={
                <Layout>
                  <Usuarios />
                </Layout>
              }
            />
            <Route
              path="/auditoria"
              element={
                <Layout>
                  <Auditoria />
                </Layout>
              }
            />
            <Route
              path="/configuracoes"
              element={
                <Layout>
                  <Configuracoes />
                </Layout>
              }
            />
          </Route>

          {/* Redirect root */}
          <Route path="/" element={<RootRedirect />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Toaster />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
