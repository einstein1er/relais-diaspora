import { ArrowUpDown, RotateCcw } from 'lucide-react'
import { Input } from './Input'

export interface SortOption {
  value: string
  label: string
}

interface Props {
  search: string
  onSearch: (v: string) => void
  searchPlaceholder?: string
  sort: string
  onSort: (v: string) => void
  sortOptions: SortOption[]
  onReset: () => void
  hasActiveFilters: boolean
}

/** Barre recherche + tri + réinitialisation — CDC §21. */
export function ListToolbar({ search, onSearch, searchPlaceholder = 'Rechercher…', sort, onSort, sortOptions, onReset, hasActiveFilters }: Props) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <div className="flex-1">
        <Input
          label=""
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => onSearch(e.target.value)}
        />
      </div>
      <label className="flex items-center gap-2 text-xs font-bold text-encre-600">
        <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
        <select
          value={sort}
          onChange={(e) => onSort(e.target.value)}
          className="h-10 rounded-xl border border-sable-300 bg-white px-3 text-sm font-semibold text-encre-900 focus:border-nuit-500 focus:outline-none"
          aria-label="Trier"
        >
          {sortOptions.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </label>
      {hasActiveFilters && (
        <button
          type="button"
          onClick={onReset}
          className="flex h-10 items-center gap-1.5 rounded-xl border border-sable-300 px-3 text-xs font-bold text-encre-600 transition hover:bg-sable-100"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Réinitialiser
        </button>
      )}
    </div>
  )
}
