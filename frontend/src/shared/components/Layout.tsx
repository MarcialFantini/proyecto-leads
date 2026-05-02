import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, List, Kanban, BarChart3, MapPin, Settings } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navLinkClass = (path: string) =>
    `flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
      location.pathname === path
        ? 'bg-blue-600 text-white'
        : 'text-slate-600 hover:bg-slate-100'
    }`;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-3">
          <MapPin className="w-7 h-7 text-blue-600" />
          <h1 className="text-xl font-bold text-slate-800">LeadScout</h1>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-6">
        <nav className="flex gap-2 mb-6">
          <Link to="/" className={navLinkClass('/')}>
            <Search className="w-4 h-4" />
            Buscar
          </Link>
          <Link to="/leads" className={navLinkClass('/leads')}>
            <List className="w-4 h-4" />
            Mis Leads
          </Link>
          <Link to="/pipeline" className={navLinkClass('/pipeline')}>
            <Kanban className="w-4 h-4" />
            Pipeline
          </Link>
          <Link to="/dashboard" className={navLinkClass('/dashboard')}>
            <BarChart3 className="w-4 h-4" />
            Dashboard
          </Link>
          <Link to="/jobs" className={navLinkClass('/jobs')}>
            <Settings className="w-4 h-4" />
            Jobs
          </Link>
        </nav>

        <main>{children}</main>
      </div>
    </div>
  );
}
