import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { Sidebar } from '@/components/layout/Sidebar'
import { DashboardPage } from '@/pages/DashboardPage'
import { ProjectsPage } from '@/pages/ProjectsPage'
import { ProjectDetailPage } from '@/pages/ProjectDetailPage'
import { t } from '@/i18n/it'

function ProjectRoute() {
  const { id } = useParams()
  if (!id) return <Navigate to="/progetti" replace />
  return <ProjectDetailPage projectId={id} />
}

export default function App() {
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <Sidebar />
      <main id="contenuto" className="min-w-0 flex-1 overflow-x-hidden p-6 lg:p-8">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/progetti" element={<ProjectsPage />} />
          <Route path="/progetti/archiviati" element={<ProjectsPage />} />
          <Route path="/progetti/:id" element={<ProjectRoute />} />
          <Route path="*" element={<p className="text-sm text-muted-foreground">{t('common.notFound')}</p>} />
        </Routes>
      </main>
    </div>
  )
}
