import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { LayoutDashboard, ArrowLeftRight, LogOut, Wallet } from 'lucide-react';

export default function Navbar({ activePage, setActivePage }) {
  const { user, signOut } = useAuth();
  const [profileName, setProfileName] = useState('');

  useEffect(() => {
    if (!user) return;

    // Fetch user profile from database
    const fetchProfile = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', user.id)
          .single();

        if (error) throw error;
        if (data) {
          setProfileName(data.full_name);
        }
      } catch (err) {
        console.warn('Failed to fetch profile name, using email prefix:', err.message);
        // Fallback to email prefix
        const emailPrefix = user.email ? user.email.split('@')[0] : 'Pengguna';
        setProfileName(emailPrefix);
      }
    };

    fetchProfile();
  }, [user]);

  const handleLogout = async () => {
    if (window.confirm('Apakah Anda yakin ingin keluar dari aplikasi?')) {
      try {
        await signOut();
      } catch (err) {
        alert('Gagal logout: ' + err.message);
      }
    }
  };

  return (
    <>
      {/* Desktop Sidebar Nav */}
      <aside className="sidebar">
        <div>
          <div className="sidebar-brand">
            <Wallet className="brand-icon" />
            <span className="brand-name">FinTenant</span>
          </div>

          <nav className="sidebar-nav">
            <ul className="sidebar-menu">
              <li>
                <button 
                  className={`menu-item ${activePage === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setActivePage('dashboard')}
                >
                  <LayoutDashboard size={20} />
                  Dashboard
                </button>
              </li>
              <li>
                <button 
                  className={`menu-item ${activePage === 'transactions' ? 'active' : ''}`}
                  onClick={() => setActivePage('transactions')}
                >
                  <ArrowLeftRight size={20} />
                  Transaksi
                </button>
              </li>
            </ul>
          </nav>
        </div>

        <div className="user-profile">
          <div className="user-info">
            <span className="user-name" title={profileName}>{profileName}</span>
            <span className="user-email" title={user?.email}>{user?.email}</span>
          </div>
          <button onClick={handleLogout} className="btn-logout">
            <LogOut size={16} />
            Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Nav Bar */}
      <div className="mobile-nav">
        <button 
          className={`mobile-menu-item ${activePage === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActivePage('dashboard')}
        >
          <LayoutDashboard size={22} />
          <span>Dashboard</span>
        </button>
        <button 
          className={`mobile-menu-item ${activePage === 'transactions' ? 'active' : ''}`}
          onClick={() => setActivePage('transactions')}
        >
          <ArrowLeftRight size={22} />
          <span>Transaksi</span>
        </button>
        <button className="mobile-menu-item" style={{ color: 'var(--expense)' }} onClick={handleLogout}>
          <LogOut size={22} />
          <span>Keluar</span>
        </button>
      </div>
    </>
  );
}
