import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Wallet, Mail, Lock, User, LogIn, UserPlus } from 'lucide-react';

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);

  const { signIn, signUp } = useAuth();

  const handleToggleMode = () => {
    setIsLogin(!isLogin);
    setError(null);
    setSuccess(null);
    setEmail('');
    setPassword('');
    setFullName('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Validation
    if (!email || !password) {
      setError('Email dan kata sandi wajib diisi.');
      return;
    }

    if (password.length < 6) {
      setError('Kata sandi harus minimal 6 karakter.');
      return;
    }

    if (!isLogin && !fullName) {
      setError('Nama lengkap wajib diisi untuk registrasi.');
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        await signIn(email, password);
        // Auth state listener in AuthContext will handle navigation automatically
      } else {
        await signUp(email, password, fullName);
        setSuccess('Pendaftaran berhasil! Silakan periksa email Anda untuk konfirmasi (atau Anda sudah bisa langsung login jika konfirmasi email dinonaktifkan).');
        // Clear fields
        setFullName('');
        setEmail('');
        setPassword('');
        // Toggle to login page after brief delay
        setTimeout(() => {
          setIsLogin(true);
          setSuccess(null);
        }, 5000);
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Terjadi kesalahan saat memproses permintaan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card glass-card">
        <div className="auth-header">
          <div className="auth-logo">
            <Wallet size={36} />
          </div>
          <h1 className="auth-title">FinTenant</h1>
          <p className="auth-subtitle">
            {isLogin 
              ? 'Kelola anggaran multi-tenant dengan aman' 
              : 'Daftar sekarang untuk memulai ruang kerja privat Anda'}
          </p>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="alert alert-success" style={{ marginBottom: '1.5rem' }}>
            <span>{success}</span>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <label className="form-label" htmlFor="fullName">Nama Lengkap</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="fullName"
                  type="text"
                  className="form-input"
                  style={{ width: '100%', paddingLeft: '2.5rem' }}
                  placeholder="Nama Anda"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={loading}
                />
                <User 
                  size={18} 
                  style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dark)' }} 
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="email">Alamat Email</label>
            <div style={{ position: 'relative' }}>
              <input
                id="email"
                type="email"
                className="form-input"
                style={{ width: '100%', paddingLeft: '2.5rem' }}
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
              <Mail 
                size={18} 
                style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dark)' }} 
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">Kata Sandi</label>
            <div style={{ position: 'relative' }}>
              <input
                id="password"
                type="password"
                className="form-input"
                style={{ width: '100%', paddingLeft: '2.5rem' }}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
              <Lock 
                size={18} 
                style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dark)' }} 
              />
            </div>
          </div>

          <button type="submit" className="btn-primary" style={{ marginTop: '0.5rem' }} disabled={loading}>
            {loading ? (
              <>
                <div className="spinner" style={{ width: '16px', height: '16px', border: '2px solid transparent', borderTopColor: '#fff', marginRight: '0.5rem' }}></div>
                Memproses...
              </>
            ) : isLogin ? (
              <>
                <LogIn size={18} />
                Masuk ke Akun
              </>
            ) : (
              <>
                <UserPlus size={18} />
                Daftar Akun Baru
              </>
            )}
          </button>
        </form>

        <div className="auth-switch">
          {isLogin ? 'Belum punya akun?' : 'Sudah punya akun?'}
          <button onClick={handleToggleMode} className="auth-link" disabled={loading}>
            {isLogin ? 'Daftar di sini' : 'Masuk di sini'}
          </button>
        </div>
      </div>
    </div>
  );
}
