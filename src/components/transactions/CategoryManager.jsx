import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { Plus, X, Tag } from 'lucide-react';

export default function CategoryManager({ categories, onRefresh }) {
  const { user } = useAuth();
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState('expense');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    setError(null);

    if (!newCatName.trim()) {
      setError('Nama kategori tidak boleh kosong.');
      return;
    }

    setLoading(true);

    try {
      const { data, error: insertError } = await supabase
        .from('categories')
        .insert({
          user_id: user.id,
          name: newCatName.trim(),
          type: newCatType
        })
        .select();

      if (insertError) throw insertError;
      
      setNewCatName('');
      onRefresh(); // Refresh categories in parent
    } catch (err) {
      console.error(err);
      setError(err.message || 'Gagal menambahkan kategori.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCategory = async (categoryId, categoryName) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus kategori "${categoryName}"? Transaksi yang berkaitan akan dikosongkan kategorinya.`)) {
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const { error: deleteError } = await supabase
        .from('categories')
        .delete()
        .eq('id', categoryId);

      if (deleteError) throw deleteError;
      onRefresh(); // Refresh categories in parent
    } catch (err) {
      console.error(err);
      setError(err.message || 'Gagal menghapus kategori.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="categories-card glass-card">
      <h3 className="card-title">
        <Tag size={20} style={{ color: 'var(--primary)' }} />
        Kelola Kategori
      </h3>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          <span>{error}</span>
        </div>
      )}

      {/* Form Input Kategori Baru */}
      <form onSubmit={handleAddCategory} className="auth-form" style={{ gap: '0.75rem', marginBottom: '1.5rem' }}>
        <div className="form-group">
          <input
            type="text"
            className="form-input"
            placeholder="Nama Kategori (misal: Bulanan)"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            disabled={loading}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <select
            className="form-select"
            style={{ flex: 1, paddingRight: '2rem' }}
            value={newCatType}
            onChange={(e) => setNewCatType(e.target.value)}
            disabled={loading}
          >
            <option value="expense">Pengeluaran</option>
            <option value="income">Pemasukan</option>
          </select>

          <button type="submit" className="btn-primary" style={{ padding: '0.75rem 1rem' }} disabled={loading}>
            <Plus size={18} />
          </button>
        </div>
      </form>

      {/* Daftar Kategori */}
      <div>
        <h4 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: 600 }}>Pemasukan</h4>
        <div className="category-list-tags" style={{ marginBottom: '1.25rem' }}>
          {categories.filter(c => c.type === 'income').length === 0 ? (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-dark)' }}>Belum ada kategori pemasukan</span>
          ) : (
            categories.filter(c => c.type === 'income').map(cat => (
              <span key={cat.id} className="category-tag" style={{ borderLeft: '3px solid var(--income)' }}>
                {cat.name}
                <button 
                  onClick={() => handleDeleteCategory(cat.id, cat.name)}
                  className="category-delete-btn"
                  title="Hapus"
                  disabled={loading}
                >
                  <X size={12} />
                </button>
              </span>
            ))
          )}
        </div>

        <h4 style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '0.5rem', fontWeight: 600 }}>Pengeluaran</h4>
        <div className="category-list-tags">
          {categories.filter(c => c.type === 'expense').length === 0 ? (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-dark)' }}>Belum ada kategori pengeluaran</span>
          ) : (
            categories.filter(c => c.type === 'expense').map(cat => (
              <span key={cat.id} className="category-tag" style={{ borderLeft: '3px solid var(--expense)' }}>
                {cat.name}
                <button 
                  onClick={() => handleDeleteCategory(cat.id, cat.name)}
                  className="category-delete-btn"
                  title="Hapus"
                  disabled={loading}
                >
                  <X size={12} />
                </button>
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
