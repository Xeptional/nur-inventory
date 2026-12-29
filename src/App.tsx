import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { InventoryProvider } from './context/InventoryContext'
import { Layout } from './components/Layout'
import { LoginPage } from './pages/LoginPage'
import { DashboardPage } from './pages/DashboardPage'
import { ProductsPage } from './pages/ProductsPage'
import { OrdersPage } from './pages/OrdersPage'
import { ShippingPage } from './pages/ShippingPage'
import { ReportsPage } from './pages/ReportsPage'
import {
  SuppliersPage,
  CategoriesPage,
  ActivityLogPage,
  SettingsPage,
} from './pages/SupportingPages'

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#11191d] text-slate-300">
        <div className="flex items-center gap-3 text-sm">
          <span className="h-3 w-3 animate-ping rounded-full bg-emerald-400" />
          Loading NurInventory...
        </div>
      </div>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return <Layout>{children}</Layout>
}

function PublicOnly({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (user) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <AuthProvider>
      <InventoryProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/login"
              element={
                <PublicOnly>
                  <LoginPage />
                </PublicOnly>
              }
            />
            <Route path="/" element={<ProtectedLayout><DashboardPage /></ProtectedLayout>} />
            <Route path="/products" element={<ProtectedLayout><ProductsPage /></ProtectedLayout>} />
            <Route path="/orders" element={<ProtectedLayout><OrdersPage /></ProtectedLayout>} />
            <Route path="/shipping" element={<ProtectedLayout><ShippingPage /></ProtectedLayout>} />
            <Route path="/reports" element={<ProtectedLayout><ReportsPage /></ProtectedLayout>} />
            <Route path="/suppliers" element={<ProtectedLayout><SuppliersPage /></ProtectedLayout>} />
            <Route path="/categories" element={<ProtectedLayout><CategoriesPage /></ProtectedLayout>} />
            <Route path="/activity" element={<ProtectedLayout><ActivityLogPage /></ProtectedLayout>} />
            <Route path="/settings" element={<ProtectedLayout><SettingsPage /></ProtectedLayout>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </InventoryProvider>
    </AuthProvider>
  )
}
