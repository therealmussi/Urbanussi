import { NavLink, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { t } from '@/i18n/it'

export function Sidebar() {
  const navigate = useNavigate()

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? 'bg-primary/10 text-primary' : 'text-slate-300 hover:bg-white/10 hover:text-white'
    }`

  return (
    <aside className="flex w-60 shrink-0 flex-col bg-slate-900 text-white">
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-sm font-bold">
          UC
        </div>
        <div>
          <p className="text-sm font-semibold leading-tight">{t('app.name')}</p>
          <p className="text-[10px] leading-tight text-slate-400">{t('app.payoff')}</p>
        </div>
      </div>
      <div className="px-3">
        <Button
          className="w-full"
          onClick={() => navigate('/progetti?nuova=1')}
          data-testid="nuova-analisi"
        >
          + {t('nav.newAnalysis')}
        </Button>
      </div>
      <nav className="mt-6 flex flex-col gap-1 px-3" aria-label="Navigazione principale">
        <NavLink to="/" end className={linkClass}>
          {t('nav.dashboard')}
        </NavLink>
        <NavLink to="/progetti" end className={linkClass}>
          {t('nav.projects')}
        </NavLink>
        <NavLink to="/progetti/archiviati" className={linkClass}>
          {t('nav.archived')}
        </NavLink>
      </nav>
      <div className="mt-auto px-5 py-4 text-[10px] text-slate-500">
        Analisi preliminare — non è una certificazione urbanistica.
      </div>
    </aside>
  )
}
