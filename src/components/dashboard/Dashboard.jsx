import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  AlertCircle, 
  Edit2, 
  Check, 
  PlusCircle,
  HelpCircle
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

export default function Dashboard({ setActivePage }) {
  const { user } = useAuth();
  
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Budget limits stored in state (backed by localStorage)
  const [budgetLimits, setBudgetLimits] = useState({});
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editLimitValue, setEditLimitValue] = useState('');

  // Fetch data
  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // 1. Fetch categories
      const { data: catData, error: catError } = await supabase
        .from('categories')
        .select('*')
        .order('name');
      
      if (catError) throw catError;
      setCategories(catData || []);

      // 2. Fetch transactions
      const { data: transData, error: transError } = await supabase
        .from('transactions')
        .select(`
          id,
          amount,
          type,
          description,
          transaction_date,
          category_id
        `)
        .order('transaction_date', { ascending: false });

      if (transError) throw transError;
      setTransactions(transData || []);

      // 3. Load budget limits from localStorage
      const savedLimits = localStorage.getItem(`budget_limits_${user.id}`);
      if (savedLimits) {
        setBudgetLimits(JSON.parse(savedLimits));
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  // Handle saving budget limit
  const handleSaveBudget = (categoryId) => {
    const numericValue = parseFloat(editLimitValue);
    if (isNaN(numericValue) || numericValue < 0) {
      alert('Masukkan nominal batas anggaran yang valid.');
      return;
    }

    const updatedLimits = {
      ...budgetLimits,
      [categoryId]: numericValue
    };
    
    setBudgetLimits(updatedLimits);
    localStorage.setItem(`budget_limits_${user.id}`, JSON.stringify(updatedLimits));
    setEditingCategoryId(null);
    setEditLimitValue('');
  };

  const startEditingBudget = (categoryId, currentLimit) => {
    setEditingCategoryId(categoryId);
    setEditLimitValue(currentLimit.toString());
  };

  // Helper: Format to IDR Currency
  const formatIDR = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  // 1. Filter transactions for the current month
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth(); // 0-indexed

  const currentMonthTransactions = transactions.filter(t => {
    const tDate = new Date(t.transaction_date);
    return tDate.getFullYear() === currentYear && tDate.getMonth() === currentMonth;
  });

  // 2. Calculate Statistics
  const totalIncome = currentMonthTransactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const totalExpense = currentMonthTransactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const netBalance = totalIncome - totalExpense;

  // 3. Prepare Chart Data (group by date)
  const getChartData = () => {
    const dailyData = {};
    
    // Initialize last 7 days of current month, or all transaction dates in this month
    // Let's grab all transactions in this month and group by date
    currentMonthTransactions.forEach(t => {
      const dateStr = t.transaction_date; // YYYY-MM-DD
      const dateObj = new Date(dateStr);
      const formattedDate = dateObj.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
      
      if (!dailyData[formattedDate]) {
        dailyData[formattedDate] = { name: formattedDate, Pemasukan: 0, Pengeluaran: 0 };
      }
      
      if (t.type === 'income') {
        dailyData[formattedDate].Pemasukan += parseFloat(t.amount);
      } else {
        dailyData[formattedDate].Pengeluaran += parseFloat(t.amount);
      }
    });

    // Convert to sorted array
    const sortedData = Object.values(dailyData).sort((a, b) => {
      return new Date(a.name) - new Date(b.name);
    });

    // If no data, return placeholder data
    if (sortedData.length === 0) {
      return [
        { name: 'Belum Ada Data', Pemasukan: 0, Pengeluaran: 0 }
      ];
    }

    return sortedData;
  };

  // 4. Calculate Budget vs Expense by Category
  const getBudgetData = () => {
    // Filter categories that are expense
    const expenseCategories = categories.filter(c => c.type === 'expense');
    
    return expenseCategories.map(cat => {
      // Sum expenses for this category in the current month
      const catExpense = currentMonthTransactions
        .filter(t => t.category_id === cat.id && t.type === 'expense')
        .reduce((sum, t) => sum + parseFloat(t.amount), 0);

      // Get limit from state, default to 1.000.000 IDR if not set
      const limit = budgetLimits[cat.id] !== undefined ? budgetLimits[cat.id] : 1000000;
      
      const percentage = limit > 0 ? (catExpense / limit) * 100 : 0;
      
      return {
        id: cat.id,
        name: cat.name,
        spent: catExpense,
        limit,
        percentage
      };
    });
  };

  const budgetData = getBudgetData();

  // Progress Bar color helper
  const getProgressBarColor = (percentage) => {
    if (percentage < 70) return 'var(--income)'; // Green
    if (percentage < 100) return 'var(--warning)'; // Orange
    return 'var(--expense)'; // Red
  };

  if (loading) {
    return (
      <div className="loading-screen" style={{ minHeight: '60vh' }}>
        <div className="spinner"></div>
        <p style={{ color: 'var(--text-muted)' }}>Memuat laporan dashboard...</p>
      </div>
    );
  }

  const hasTransactions = transactions.length > 0;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="dashboard-title">Dashboard Finansial</h1>
          <p className="dashboard-subtitle">Ringkasan arus kas Anda untuk bulan ini.</p>
        </div>
        <button className="btn-primary" onClick={() => setActivePage('transactions')}>
          <PlusCircle size={18} />
          Catat Transaksi
        </button>
      </div>

      {/* 3 Stats Card */}
      <div className="stats-grid">
        <div className="stat-card glass-card stat-net">
          <div className="stat-header">
            <span>SALDO NETTO</span>
            <Wallet className="stat-icon" size={20} />
          </div>
          <div className="stat-value" style={{ color: netBalance >= 0 ? 'var(--text-main)' : 'var(--expense)' }}>
            {formatIDR(netBalance)}
          </div>
          <div className="stat-label-footer">Total Pemasukan - Pengeluaran</div>
        </div>

        <div className="stat-card glass-card stat-income">
          <div className="stat-header">
            <span>TOTAL PEMASUKAN</span>
            <TrendingUp className="stat-icon" size={20} />
          </div>
          <div className="stat-value" style={{ color: 'var(--income)' }}>
            {formatIDR(totalIncome)}
          </div>
          <div className="stat-label-footer">Akumulasi pemasukan bulan ini</div>
        </div>

        <div className="stat-card glass-card stat-expense">
          <div className="stat-header">
            <span>TOTAL PENGELUARAN</span>
            <TrendingDown className="stat-icon" size={20} />
          </div>
          <div className="stat-value" style={{ color: 'var(--expense)' }}>
            {formatIDR(totalExpense)}
          </div>
          <div className="stat-label-footer">Akumulasi pengeluaran bulan ini</div>
        </div>
      </div>

      {!hasTransactions ? (
        <div className="glass-card empty-state" style={{ padding: '4rem 2rem' }}>
          <HelpCircle className="empty-icon" size={48} />
          <h3>Belum Ada Riwayat Transaksi</h3>
          <p style={{ maxWidth: '450px', margin: '0.5rem 0 1.5rem' }}>
            Data dashboard, grafik arus kas, dan pelacak batas anggaran akan muncul setelah Anda mencatat transaksi pertama.
          </p>
          <button className="btn-primary" onClick={() => setActivePage('transactions')}>
            Mulai Buat Transaksi
          </button>
        </div>
      ) : (
        /* Visualisasi Grid: Grafik + Budget Tracker */
        <div className="dashboard-charts-grid">
          {/* Cash Flow Chart */}
          <div className="chart-card glass-card">
            <h3 className="card-title">Perbandingan Arus Kas Bulanan</h3>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={getChartData()}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(15, 15, 20, 0.95)', 
                      borderColor: 'rgba(255,255,255,0.1)',
                      color: 'var(--text-main)',
                      borderRadius: '8px'
                    }} 
                  />
                  <Legend verticalAlign="top" height={36} iconSize={12} iconType="circle" />
                  <Bar dataKey="Pemasukan" fill="var(--income)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Pengeluaran" fill="var(--expense)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Budget Limit Tracker */}
          <div className="budget-card glass-card">
            <h3 className="card-title">
              <AlertCircle size={20} style={{ color: 'var(--primary)' }} />
              Pelacak Batas Anggaran
            </h3>
            
            {budgetData.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', margin: 'auto 0' }}>
                Belum ada kategori pengeluaran. Tambahkan kategori baru di halaman Transaksi untuk memantau anggaran Anda.
              </p>
            ) : (
              <div className="budget-list">
                {budgetData.map(budget => (
                  <div key={budget.id} className="budget-item">
                    <div className="budget-info">
                      <span className="budget-name">{budget.name}</span>
                      <span className="budget-amount">
                        {formatIDR(budget.spent)} /{' '}
                        {editingCategoryId === budget.id ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <input
                              type="number"
                              className="form-input"
                              style={{ width: '80px', padding: '0.15rem 0.35rem', fontSize: '0.8rem', height: 'auto' }}
                              value={editLimitValue}
                              onChange={(e) => setEditLimitValue(e.target.value)}
                              autoFocus
                            />
                            <button 
                              onClick={() => handleSaveBudget(budget.id)} 
                              style={{ background: 'none', border: 'none', color: 'var(--income)', cursor: 'pointer' }}
                            >
                              <Check size={14} />
                            </button>
                          </span>
                        ) : (
                          <span className="budget-limit-text" style={{ cursor: 'pointer' }} onClick={() => startEditingBudget(budget.id, budget.limit)}>
                            {formatIDR(budget.limit)}
                            <Edit2 size={10} style={{ marginLeft: '0.25rem', color: 'var(--text-dark)' }} />
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="progress-bar-bg" title={`${budget.percentage.toFixed(1)}% terpakai`}>
                      <div 
                        className="progress-bar-fill" 
                        style={{ 
                          width: `${Math.min(budget.percentage, 100)}%`,
                          backgroundColor: getProgressBarColor(budget.percentage)
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
