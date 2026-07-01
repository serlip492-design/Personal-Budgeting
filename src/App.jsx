import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Auth from './components/common/Auth';
import Navbar from './components/common/Navbar';
import Dashboard from './components/dashboard/Dashboard';
import TransactionManager from './components/transactions/TransactionManager';
import './App.css';

function AppContent() {
  const { user } = useAuth();
  const [activePage, setActivePage] = useState('dashboard');

  // If user is not authenticated, show Auth Page
  if (!user) {
    return <Auth />;
  }

  // If authenticated, show core layout with Navbar and page routing
  return (
    <div className="app-container">
      <Navbar activePage={activePage} setActivePage={setActivePage} />
      <main className="app-content">
        {activePage === 'dashboard' ? (
          <Dashboard setActivePage={setActivePage} />
        ) : (
          <TransactionManager />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
