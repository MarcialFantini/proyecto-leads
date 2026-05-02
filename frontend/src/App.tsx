import { Routes, Route } from 'react-router-dom'
import { SearchContainer } from './features/search/containers/SearchContainer'
import { LeadsContainer } from './features/leads/containers/LeadsContainer'
import { PipelineContainer } from './features/pipeline/containers/PipelineContainer'
import { DashboardContainer } from './features/dashboard/containers/DashboardContainer'
import { JobsContainer } from './features/jobs/containers/JobsContainer'
import { Layout } from './shared/components/Layout'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<SearchContainer />} />
        <Route path="/leads" element={<LeadsContainer />} />
        <Route path="/pipeline" element={<PipelineContainer />} />
        <Route path="/dashboard" element={<DashboardContainer />} />
        <Route path="/jobs" element={<JobsContainer />} />
      </Routes>
    </Layout>
  )
}

export default App
