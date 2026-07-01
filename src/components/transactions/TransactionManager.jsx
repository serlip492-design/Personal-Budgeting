import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import CategoryManager from './CategoryManager';
import { 
  PlusCircle, 
  Trash2, 
  Filter, 
  Calendar, 
  HelpCircle, 
  FileText,
  DollarSign
} from 'lucide-react';

export default function TransactionManager() {
  const { user } = useAuth();
  
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Form states
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().split('T')[0]
  );

  // Filter states
  const [filterType, setFilterType] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');

  const fetchData = async () => {
    if (!user) return;
    try {
      // Fetch categories
      const { data: catData, error: catError } = await supabase
        .from('categories')
        .select('*')
        .order('name');
      
      if (catError) throw catError;
      setCategories(catData || []);

      // Fetch transactions
      const { data: transData, error: transError } = await supabase
        .from('transactions')
        .select(`
          id,
          amount,
          type,
          description,
          transaction_date,
          category_id,
          categories (
            name
          )
        `)
        .order('transaction_date', { ascending: false });

      if (transError) throw transError;
      setTransactions(transData || []);
    } catch (err) {
      console.error('Error fetching transactions page data:', err.message);
      setError(err.message || 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  // Set default category when type or categories change
  useEffect(() => {
    const filteredCats = categories.filter(c => c.type === type);
    if (filteredCats.length > 0) {
      setCategoryId(filteredCats[0].id);
    } else {
      setCategoryId('');
    }
  }, [type, categories]);

  const handleAddTransaction = async (e) => {
    e.preventDefault();
    setError(null);

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setError('Nominal transaksi harus berupa angka lebih besar dari 0.');
      return;
    }

    setSubmitting(true);

    try {
      const { error: insertError } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          category_id: categoryId || null,
          amount: numericAmount,
          type,
          description: description.trim() || null,
          transaction_date: transactionDate
        });

      if (insertError) throw insertError;

      // Clear Form (except date and type)
      setAmount('');
      setDescription('');
      
      // Refresh list
      await fetchData();
    } catch (err) {
      console.error(err);
      setError(err.message || 'Gagal menyimpan transaksi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTransaction = async (id, amount, desc) => {
    const displayDesc = desc ? `"${desc}"` : `sebesar Rp ${amount.toLocaleString('id-ID')}`;
    if (!window.confirm(`Apakah Anda yakin ingin menghapus transaksi ${displayDesc}?`)) {
      return;
    }

    setError(null);
    try {
      const { error: deleteError } = await supabase
        .from('transactions')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;

      // Refresh list
      await fetchData();
    } catch (err) {
      console.error(err);
      setError(err.message || 'Gagal menghapus transaksi.');
    }
  };

  // Helper: Format to IDR Currency
  const formatIDR = (val) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(val);
  };

  // Filtered transactions list
  const getFilteredTransactions = () => {
    return transactions.filter(t => {
      const matchesType = filterType === 'all' || t.type === filterType;
      const matchesCategory = filterCategory === 'all' || 
        (filterCategory === 'empty' && !t.category_id) || 
        t.category_id === filterCategory;
      return matchesType && matchesCategory;
    });
  };

  const filteredTransactions = getFilteredTransactions();

  if (loading) {
    return (
      <div className="loading-screen" style={{ minHeight: '60vh' }}>
        <div className="spinner"></div>
        <p style={{ color: 'var(--text-muted)' }}>Memuat data transaksi...</p>
      </div>
    );
  }

  // Categories filtered by currently chosen transaction type in the form
  const formFilteredCategories = categories.filter(c => c.type === type);

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="dashboard-title">Manajemen Transaksi</h1>
        <p className="dashboard-subtitle">Catat pengeluaran dan pemasukan serta atur kategori keuangan Anda.</p>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>
          <span>{error}</span>
        </div>
      )}

      {/* Main Grid: Form/Category on left (1 col), List on right (2 cols) */}
      <div className="manager-layout">
        
        {/* Left Side: Form Transaksi & Category Manager */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Card Form Transaksi */}
          <div className="transaction-form-card glass-card">
            <h3 className="card-title">
              <PlusCircle size={20} style={{ color: 'var(--primary)' }} />
              Tambah Transaksi
            </h3>
            
            <form onSubmit={handleAddTransaction} className="auth-form">
              <div className="form-group">
                <label className="form-label" htmlFor="txType">Jenis Transaksi</label>
                <select
                  id="txType"
                  className="form-select"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  disabled={submitting}
                >
                  <option value="expense">Pengeluaran (-)</option>
                  <option value="income">Pemasukan (+)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="txAmount">Nominal (Rp)</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="txAmount"
                    type="number"
                    className="form-input"
                    style={{ width: '100%', paddingLeft: '2.5rem' }}
                    placeholder="Contoh: 50000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    disabled={submitting}
                    required
                  />
                  <DollarSign 
                    size={18} 
                    style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dark)' }} 
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="txCategory">Kategori</label>
                <select
                  id="txCategory"
                  className="form-select"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  disabled={submitting || formFilteredCategories.length === 0}
                >
                  {formFilteredCategories.length === 0 ? (
                    <option value="">-- Buat kategori dulu di bawah --</option>
                  ) : (
                    formFilteredCategories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))
                  )}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="txDate">Tanggal</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="txDate"
                    type="date"
                    className="form-input"
                    style={{ width: '100%', paddingLeft: '2.5rem' }}
                    value={transactionDate}
                    onChange={(e) => setTransactionDate(e.target.value)}
                    disabled={submitting}
                    required
                  />
                  <Calendar 
                    size={18} 
                    style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dark)' }} 
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="txDesc">Deskripsi (Opsional)</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="txDesc"
                    type="text"
                    className="form-input"
                    style={{ width: '100%', paddingLeft: '2.5rem' }}
                    placeholder="Catatan tambahan..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    disabled={submitting}
                  />
                  <FileText 
                    size={18} 
                    style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dark)' }} 
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Menyimpan...' : 'Simpan Transaksi'}
              </button>
            </form>
          </div>

          {/* Card Category Manager */}
          <CategoryManager categories={categories} onRefresh={fetchData} />
        </div>

        {/* Right Side: Daftar Riwayat Transaksi */}
        <div className="transactions-list-card glass-card">
          <div className="list-header">
            <h3 className="card-title" style={{ marginBottom: 0 }}>Riwayat Keuangan</h3>
            
            {/* Filter Controls */}
            <div className="filter-group">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: '0.25rem 0.5rem' }}>
                <Filter size={14} style={{ color: 'var(--text-dark)' }} />
                
                {/* Filter Type */}
                <select 
                  className="form-select" 
                  style={{ border: 'none', background: 'transparent', padding: '0.25rem 1.5rem 0.25rem 0.5rem', fontSize: '0.85rem' }}
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                >
                  <option value="all">Semua Tipe</option>
                  <option value="income">Pemasukan</option>
                  <option value="expense">Pengeluaran</option>
                </select>

                {/* Filter Category */}
                <select 
                  className="form-select" 
                  style={{ border: 'none', background: 'transparent', padding: '0.25rem 1.5rem 0.25rem 0.5rem', fontSize: '0.85rem' }}
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option value="all">Semua Kategori</option>
                  <option value="empty">Tanpa Kategori</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name} ({cat.type === 'income' ? '+' : '-'})</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Table */}
          {filteredTransactions.length === 0 ? (
            <div className="empty-state">
              <HelpCircle className="empty-icon" />
              <h4>Tidak Ada Transaksi Ditemukan</h4>
              <p>Mulai catat transaksi pertama Anda pada form di samping kiri atau ubah filter pencarian Anda.</p>
            </div>
          ) : (
            <div className="table-container">
              <table className="transaction-table">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Deskripsi</th>
                    <th>Kategori</th>
                    <th>Nominal</th>
                    <th style={{ width: '50px', textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map(tx => {
                    const isIncome = tx.type === 'income';
                    return (
                      <tr key={tx.id}>
                        <td>
                          {new Date(tx.transaction_date).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </td>
                        <td style={{ color: tx.description ? 'var(--text-main)' : 'var(--text-dark)' }}>
                          {tx.description || 'Tanpa Catatan'}
                        </td>
                        <td>
                          {tx.categories ? (
                            <span className="category-badge">
                              {tx.categories.name}
                            </span>
                          ) : (
                            <span className="category-badge" style={{ color: 'var(--text-dark)', fontStyle: 'italic' }}>
                              Tidak ada
                            </span>
                          )}
                        </td>
                        <td className={isIncome ? 'row-income' : 'row-expense'}>
                          {isIncome ? '+' : '-'} {formatIDR(tx.amount)}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            onClick={() => handleDeleteTransaction(tx.id, tx.amount, tx.description)}
                            className="btn-icon-delete"
                            title="Hapus Transaksi"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
