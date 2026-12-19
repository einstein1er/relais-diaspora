import { createBrowserRouter, Outlet, RouterProvider } from 'react-router-dom'
import { AppLayout } from './AppLayout'
import { RequireAuth, RequireRole, GuestOnly } from './guards'
import { RootGate } from './RootGate'

import WelcomeScreen from '@/pages/auth/WelcomeScreen'
import LoginPage from '@/pages/auth/Login'
import RegisterPage from '@/pages/auth/Register'
import OtpPage from '@/pages/auth/Otp'
import ProfilePage from '@/pages/common/Profile'
import SettingsPage from '@/pages/common/Settings'
import NotificationsPage from '@/pages/common/NotificationsPage'
import WhatsNewPage from '@/pages/common/WhatsNew'
import PhonePreview from '@/pages/common/PhonePreview'
import NotFound from '@/pages/common/NotFound'

import HomePage from '@/features/home/HomePage'
import RequestsPage from '@/features/requests/RequestsPage'
import ServicesPage from '@/features/services/ServicesPage'
import CustomServicesPage from '@/features/services/CustomServicesPage'
import ServiceDetailPage from '@/features/services/ServiceDetailPage'
import NewRequestPage from '@/features/requests/NewRequestPage'
import RequestDetailPage from '@/features/requests/RequestDetailPage'
import MissionsPage from '@/features/missions/MissionsPage'
import MissionDetailPage from '@/features/missions/MissionDetailPage'
import AvailableRequestsPage from '@/features/provider/AvailableRequestsPage'
import ProviderStatusPage from '@/features/provider/ProviderStatusPage'
import WalletPage from '@/features/provider/WalletPage'
import ModerationPage from '@/features/staff/ModerationPage'
import AdminSettingsPage from '@/features/staff/AdminSettingsPage'
import TariffsPage from '@/features/staff/TariffsPage'
import ActivityPage from '@/features/staff/ActivityPage'
import SupervisionPage from '@/features/staff/SupervisionPage'
import AdminCustomServicesPage from '@/features/staff/AdminCustomServicesPage'
import AdminAccountsPage from '@/features/staff/AdminAccountsPage'
import AdminFinancesPage from '@/features/staff/AdminFinancesPage'

const router = createBrowserRouter([
  // Entrée : écran d'accueil animé (invité) — l'app est derrière /app
  { path: '/', element: <RootGate /> },
  { path: '/bienvenue', element: <WelcomeScreen /> },
  { path: '/preview', element: <PhonePreview /> },

  // Pages réservées aux invités
  {
    element: <GuestOnly><Outlet /></GuestOnly>,
    children: [
      { path: '/connexion', element: <LoginPage /> },
      { path: '/inscription', element: <RegisterPage /> },
      { path: '/verification', element: <OtpPage /> },
    ],
  },

  // Application authentifiée — path 'app' OBLIGATOIRE : sans lui, la route
  // index matcherait '/' et(volerait) la place à l'onboarding.
  {
    element: <RequireAuth />,
    children: [
      {
        path: 'app',
        element: <AppLayout />,
        children: [
          { index: true, element: <HomePage /> },
          // Client — seul le client publie des demandes
          {
            element: <RequireRole roles={['client']} />,
            children: [
              { path: 'services', element: <ServicesPage /> },
              { path: 'services/perso', element: <CustomServicesPage /> },
              { path: 'services/:slug', element: <ServiceDetailPage /> },
              { path: 'demandes', element: <RequestsPage /> },
              { path: 'demandes/nouvelle', element: <NewRequestPage /> },
              { path: 'demandes/:id', element: <RequestDetailPage /> },
            ],
          },
          { path: 'missions', element: <MissionsPage /> },
          { path: 'missions/:id', element: <MissionDetailPage /> },
          { path: 'portefeuille', element: <WalletPage /> },
          { path: 'profil', element: <ProfilePage /> },
          { path: 'parametres', element: <SettingsPage /> },
          { path: 'notifications', element: <NotificationsPage /> },
          { path: 'nouveautes', element: <WhatsNewPage /> },
          // Intervenant
          {
            element: <RequireRole roles={['provider']} />,
            children: [
              { path: 'intervenant/demandes', element: <AvailableRequestsPage /> },
              { path: 'intervenant/statut', element: <ProviderStatusPage /> },
            ],
          },
          // Responsable / modération
          {
            element: <RequireRole roles={['manager', 'admin']} />,
            children: [
              { path: 'responsable', element: <ModerationPage key="comptes" initialTab="comptes" /> },
              { path: 'responsable/alertes', element: <ModerationPage key="alertes" initialTab="alertes" /> },
              { path: 'responsable/litiges', element: <ModerationPage key="litiges" initialTab="litiges" /> },
            ],
          },
          // Administrateur
          {
            element: <RequireRole roles={['admin']} />,
            children: [
              { path: 'admin/parametres', element: <AdminSettingsPage /> },
              { path: 'admin/tarifs', element: <TariffsPage /> },
              { path: 'admin/journal', element: <ActivityPage /> },
              { path: 'admin/supervision', element: <SupervisionPage /> },
              { path: 'admin/services-perso', element: <AdminCustomServicesPage /> },
              { path: 'admin/comptes', element: <AdminAccountsPage /> },
              { path: 'admin/finances', element: <AdminFinancesPage /> },
            ],
          },
        ],
      },
    ],
  },

  { path: '*', element: <NotFound /> },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}
