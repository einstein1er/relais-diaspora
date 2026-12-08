import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiService, ApiError, type User, type UserStatus } from '@/api'
import { Card } from '@/components/Card'
import { Button } from '@/components/Button'
import { Input } from '@/components/Input'
import { PasswordInput } from '@/components/PasswordInput'
import { Badge } from '@/components/Badge'
import { ListSkeleton, ErrorState } from '@/components/States'
import { useToast } from '@/components/Toast'
import { useAuth } from '@/lib/auth'
import { UserPlus, ShieldCheck } from 'lucide-react'

const PERMISSIONS = [
  { id: 'clients', label: 'Gestion des clients' },
  { id: 'providers', label: 'Gestion des intervenants' },
  { id: 'demandes', label: 'Gestion des demandes' },
  { id: 'missions', label: 'Gestion des missions' },
  { id: 'courses', label: 'Suivi des courses' },
  { id: 'paiements', label: 'Gestion des paiements' },
  { id: 'commissions', label: 'Gestion des commissions' },
  { id: 'litiges', label: 'Litiges et alertes' },
  { id: 'statistiques', label: 'Statistiques' },
  { id: 'journaux', label: 'Journaux d’activité' },
] as const

const roleLabel: Record<User['role'], string> = {
  client: 'Client', provider: 'Intervenant', manager: 'Responsable', admin: 'Administrateur',
}
const statusMeta: Record<UserStatus, { label: string; tone: 'palme' | 'soleil' | 'argile' | 'nuit' }> = {
  active: { label: 'Actif', tone: 'palme' },
  pending: { label: 'En attente', tone: 'soleil' },
  restricted: { label: 'Restreint', tone: 'soleil' },
  suspended: { label: 'Suspendu', tone: 'argile' },
}

/** Page admin « Comptes » — création et gestion des utilisateurs (CDC §3-5). */
export default function AdminAccountsPage() {
  const { user: me } = useAuth()
  const qc = useQueryClient()
  const toast = useToast()
  const [form, setForm] = useState({ pseudo: '', email: '', phone: '', password: '', role: 'client' as 'client' | 'provider' | 'manager' })
  const [perms, setPerms] = useState<string[]>([])

  const q = useQuery({ queryKey: ['admin-users'], queryFn: () => apiService.listUsers() })

  const create = useMutation({
    mutationFn: () => apiService.createUser(form),
    onSuccess: (u) => {
      if (u.role === 'manager' && perms.length) {
        apiService.setUserPermissions(u.id, perms).then(() => qc.invalidateQueries({ queryKey: ['admin-users'] }))
      }
      setForm({ pseudo: '', email: '', phone: '', password: '', role: 'client' })
      setPerms([])
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      toast('success', `Compte ${roleLabel[u.role]} créé pour ${u.pseudo}.`)
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Création impossible.'),
  })

  const changeRole = useMutation({
    mutationFn: ({ id, role }: { id: number; role: User['role'] }) => apiService.setUserRole(id, role),
    onSuccess: (u) => {
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      toast('success', `Rôle de ${u.pseudo} → ${roleLabel[u.role]}.`)
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Modification impossible.'),
  })

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: UserStatus }) => apiService.setUserStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      toast('success', 'Statut mis à jour.')
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Action impossible.'),
  })

  const savePerms = useMutation({
    mutationFn: ({ id, permissions }: { id: number; permissions: string[] }) => apiService.setUserPermissions(id, permissions),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-users'] })
      toast('success', 'Permissions enregistrées.')
    },
    onError: (e) => toast('error', e instanceof ApiError ? e.message : 'Enregistrement impossible.'),
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (form.password.length < 8) { toast('error', 'Mot de passe : 8 caractères minimum.'); return }
    create.mutate()
  }

  const togglePerm = (list: string[], id: string) =>
    list.includes(id) ? list.filter((p) => p !== id) : [...list, id]

  if (q.isLoading) return <ListSkeleton rows={5} />
  if (q.isError) return <ErrorState onRetry={() => q.refetch()} />

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-encre-900">Comptes utilisateurs</h1>
        <p className="text-sm text-encre-600">Créer des comptes et gérer les rôles — réservé à l'administrateur.</p>
      </div>

      {/* Création de compte */}
      <Card className="p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-encre-900">
          <UserPlus className="h-5 w-5 text-nuit-900" aria-hidden="true" /> Créer un compte
        </h2>
        <form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-2">
          <Input label="Pseudo" required value={form.pseudo} onChange={(e) => setForm({ ...form, pseudo: e.target.value })} placeholder="Ex. Kossi_R" />
          <Input label="E-mail" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="nom@exemple.com" />
          <Input label="Téléphone (optionnel)" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Ex. 90 00 00 00" />
          <div>
            <label className="mb-1 block text-xs font-bold text-encre-600">Rôle</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as typeof form.role })}
              className="h-11 w-full rounded-xl border border-sable-300 bg-white px-3 text-sm font-semibold text-encre-900 focus:border-nuit-500 focus:outline-none"
            >
              <option value="client">Client</option>
              <option value="provider">Intervenant</option>
              <option value="manager">Responsable</option>
            </select>
          </div>
          <PasswordInput label="Mot de passe" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="8 caractères minimum" autoComplete="new-password" />
          <div className="sm:col-span-2">
            <Button type="submit" icon={<UserPlus className="h-4 w-4" />} loading={create.isPending} disabled={!form.pseudo || !form.email || !form.password}>
              Créer le compte
            </Button>
          </div>
        </form>
        {form.role === 'manager' && (
          <div className="mt-4 rounded-xl border border-sable-200 p-4">
            <p className="flex items-center gap-1.5 text-xs font-bold text-encre-700">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Permissions du responsable (aucune = accès moderation uniquement)
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {PERMISSIONS.map((p) => (
                <label key={p.id} className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-encre-700">
                  <input
                    type="checkbox"
                    checked={perms.includes(p.id)}
                    onChange={() => setPerms((l) => togglePerm(l, p.id))}
                    className="h-4 w-4 accent-nuit-900"
                  />
                  {p.label}
                </label>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Liste des comptes */}
      <Card className="divide-y divide-sable-100 p-0">
        {(q.data ?? []).map((u) => {
          const meta = statusMeta[u.status]
          const isSelf = u.id === me?.id
          return (
            <div key={u.id} className="px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-encre-900">
                    {u.pseudo} {isSelf && <span className="text-xs font-semibold text-encre-400">(vous)</span>}
                  </p>
                  <p className="text-xs text-encre-400">{u.email ?? '—'}{u.phone ? ` · ${u.phone}` : ''}</p>
                </div>
                <div className="flex items-center gap-2">
                  {!isSelf && u.role !== 'admin' ? (
                    <select
                      value={u.role}
                      disabled={changeRole.isPending}
                      onChange={(e) => changeRole.mutate({ id: u.id, role: e.target.value as User['role'] })}
                      aria-label={`Rôle de ${u.pseudo}`}
                      className="h-8 rounded-lg border border-sable-300 bg-white px-2 text-xs font-bold text-encre-900 focus:border-nuit-500 focus:outline-none"
                    >
                      <option value="client">Client</option>
                      <option value="provider">Intervenant</option>
                      <option value="manager">Responsable</option>
                    </select>
                  ) : (
                    <Badge tone={u.role === 'admin' ? 'nuit' : u.role === 'manager' ? 'soleil' : 'nuit'}>{roleLabel[u.role]}</Badge>
                  )}
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                </div>
              </div>
              {!isSelf && u.role !== 'admin' && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {u.status === 'active' ? (
                    <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: u.id, status: 'suspended' })} loading={setStatus.isPending}>
                      Suspendre
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: u.id, status: 'active' })} loading={setStatus.isPending}>
                      Réactiver
                    </Button>
                  )}
                  {u.status === 'active' && (
                    <Button size="sm" variant="ghost" onClick={() => setStatus.mutate({ id: u.id, status: 'restricted' })}>
                      Restreindre
                    </Button>
                  )}
                </div>
              )}
              {u.role === 'manager' && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-bold text-nuit-900">Permissions ({u.permissions?.length ?? 0})</summary>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {PERMISSIONS.map((p) => {
                      const checked = u.permissions?.includes(p.id) ?? false
                      return (
                        <label key={p.id} className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-encre-700">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => savePerms.mutate({ id: u.id, permissions: togglePerm(u.permissions ?? [], p.id) })}
                            className="h-4 w-4 accent-nuit-900"
                          />
                          {p.label}
                        </label>
                      )
                    })}
                  </div>
                </details>
              )}
            </div>
          )
        })}
      </Card>
    </div>
  )
}
