import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthContext'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import { Layout } from '@/components/Layout'
import { Toaster } from '@/components/ui/toaster'

// Pages
import { Login } from '@/pages/Login'
import { NovoLancamento } from '@/pages/NovoLancamento'
import { Planilhas } from '@/pages/Planilhas'
import { Dashboard } from '@/pages/Dashboard'
import { RelatorioEntradas } from '@/pages/RelatorioEntradas'
import { PendenciasNF } from '@/pages/PendenciasNF'
import { RelatorioSemanal } from '@/pages/RelatorioSemanal'
import { Categorias } from '@/pages/Categorias'
import { Usuarios } from '@/pages/Usuarios'
import { Auditoria } from '@/pages/Auditoria'
import { Configuracoes } from '@/pages/Configuracoes'
import { Perfil } from '@/pages/Perfil'
import NotFound from '@/pages/NotFound'

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<Login />} />

          {/* Protected App Routes inside Layout (any authenticated user) */}
          <Route element={<ProtectedRoute />}>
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

          {/* Intermediate + Master routes */}
          <Route element={<ProtectedRoute allowedRoles={['intermediate', 'master']} />}>
            <Route
              path="/dashboard"
              element={
                <Layout>
                  <Dashboard />
                </Layout>
              }
            />
            <Route
              path="/relatorio-entradas"
              element={
                <Layout>
                  <RelatorioEntradas />
                </Layout>
              }
            />
            <Route
              path="/planilhas"
              element={
                <Layout>
                  <Planilhas />
                </Layout>
              }
            />
          </Route>

          {/* Master-only routes */}
          <Route element={<ProtectedRoute allowedRoles={['master']} />}>
            <Route
              path="/pendencias-nf"
              element={
                <Layout>
                  <PendenciasNF />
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
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Toaster />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
