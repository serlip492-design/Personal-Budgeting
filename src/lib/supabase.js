import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check if we should use Mock/Demo Offline Mode
const isDemoMode = 
  !supabaseUrl || 
  supabaseUrl.includes('your-project-id') || 
  !supabaseAnonKey || 
  supabaseAnonKey.includes('your-anon-public-api-key-here');

let supabaseInstance = null;

if (!isDemoMode) {
  try {
    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey);
  } catch (err) {
    console.warn("Failed to initialize real Supabase client, falling back to Demo Mode:", err);
    supabaseInstance = createMockClient();
  }
} else {
  console.log("ℹ️ Running in DEMO OFFLINE MODE (No database connection required).");
  supabaseInstance = createMockClient();
}

export const supabase = supabaseInstance;

// ==========================================
// MOCK CLIENT SIMULATOR (localStorage based)
// ==========================================
function createMockClient() {
  // Initialize Mock DB
  const getStorage = (key, defaultVal) => {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : defaultVal;
  };

  const setStorage = (key, val) => {
    localStorage.setItem(key, JSON.stringify(val));
  };

  // Pre-register user "serli" if mock DB is empty
  const defaultUsers = [
    {
      id: 'serli-uuid-12345',
      email: 'serli@gmail.com',
      password: 'serli123',
      fullName: 'serlii'
    }
  ];

  const defaultCategories = [
    { id: 'cat-1', user_id: 'serli-uuid-12345', name: 'Makanan & Minuman', type: 'expense' },
    { id: 'cat-2', user_id: 'serli-uuid-12345', name: 'Transportasi', type: 'expense' },
    { id: 'cat-3', user_id: 'serli-uuid-12345', name: 'Gaji Pokok', type: 'income' },
    { id: 'cat-4', user_id: 'serli-uuid-12345', name: 'Bonus & Hiburan', type: 'income' }
  ];

  const defaultTransactions = [
    { id: 'tx-1', user_id: 'serli-uuid-12345', category_id: 'cat-3', amount: 5000000, type: 'income', description: 'Gaji bulan ini', transaction_date: new Date().toISOString().split('T')[0] },
    { id: 'tx-2', user_id: 'serli-uuid-12345', category_id: 'cat-1', amount: 150000, type: 'expense', description: 'Makan malam restoran', transaction_date: new Date().toISOString().split('T')[0] }
  ];

  if (!localStorage.getItem('mock_users')) setStorage('mock_users', defaultUsers);
  if (!localStorage.getItem('mock_profiles')) setStorage('mock_profiles', [{ id: 'serli-uuid-12345', full_name: 'serlii' }]);
  if (!localStorage.getItem('mock_categories')) setStorage('mock_categories', defaultCategories);
  if (!localStorage.getItem('mock_transactions')) setStorage('mock_transactions', defaultTransactions);

  // Auth State Listener Callbacks
  const authListeners = new Set();

  return {
    auth: {
      getSession: async () => {
        const session = getStorage('mock_session', null);
        return { data: { session }, error: null };
      },
      onAuthStateChange: (callback) => {
        authListeners.add(callback);
        // Trigger initial state
        const session = getStorage('mock_session', null);
        callback('SIGNED_IN', session);

        return {
          data: {
            subscription: {
              unsubscribe: () => {
                authListeners.delete(callback);
              }
            }
          }
        };
      },
      signUp: async ({ email, password, options }) => {
        const users = getStorage('mock_users', []);
        if (users.find(u => u.email === email)) {
          throw new Error('Email sudah terdaftar.');
        }

        const newUser = {
          id: 'mock-uuid-' + Math.random().toString(36).substr(2, 9),
          email,
          password,
          fullName: options?.data?.full_name || email.split('@')[0]
        };

        // Save to users table
        users.push(newUser);
        setStorage('mock_users', users);

        // Save to profiles table
        const profiles = getStorage('mock_profiles', []);
        profiles.push({
          id: newUser.id,
          full_name: newUser.fullName
        });
        setStorage('mock_profiles', profiles);

        // Seed default categories for new user
        const categories = getStorage('mock_categories', []);
        const seedCats = [
          { id: 'cat-' + Math.random(), user_id: newUser.id, name: 'Makanan', type: 'expense' },
          { id: 'cat-' + Math.random(), user_id: newUser.id, name: 'Gaji', type: 'income' }
        ];
        setStorage('mock_categories', [...categories, ...seedCats]);

        return { data: { user: { id: newUser.id, email: newUser.email } }, error: null };
      },
      signInWithPassword: async ({ email, password }) => {
        const users = getStorage('mock_users', []);
        const matched = users.find(u => u.email === email && u.password === password);
        
        if (!matched) {
          throw new Error('Email atau kata sandi salah.');
        }

        const session = {
          user: {
            id: matched.id,
            email: matched.email
          },
          access_token: 'mock-jwt-token'
        };

        setStorage('mock_session', session);
        authListeners.forEach(cb => cb('SIGNED_IN', session));

        return { data: { session, user: session.user }, error: null };
      },
      signOut: async () => {
        localStorage.removeItem('mock_session');
        authListeners.forEach(cb => cb('SIGNED_OUT', null));
        return { error: null };
      }
    },

    // Database querying emulation
    from: (tableName) => {
      const getTableData = () => {
        return getStorage('mock_' + tableName, []);
      };

      const setTableData = (data) => {
        setStorage('mock_' + tableName, data);
      };

      const getActiveUserId = () => {
        const session = getStorage('mock_session', null);
        return session?.user?.id;
      };

      return {
        select: (queryStr = '*') => {
          let data = getTableData();
          const activeUserId = getActiveUserId();

          // Apply security filter: user can only see their own rows
          data = data.filter(row => row.user_id === activeUserId || row.id === activeUserId);

          // If querying transactions with category details:
          if (tableName === 'transactions' && queryStr.includes('categories')) {
            const categories = getStorage('mock_categories', []);
            data = data.map(tx => {
              const cat = categories.find(c => c.id === tx.category_id);
              return {
                ...tx,
                categories: cat ? { name: cat.name } : null
              };
            });
          }

          const builder = {
            eq: (field, val) => {
              const filtered = data.filter(row => row[field] === val);
              
              return {
                single: async () => {
                  return { data: filtered[0] || null, error: filtered[0] ? null : new Error('Row not found') };
                },
                order: async () => {
                  return { data: filtered, error: null };
                }
              };
            },
            order: async (field, { ascending = true } = {}) => {
              const sorted = [...data].sort((a, b) => {
                if (a[field] < b[field]) return ascending ? -1 : 1;
                if (a[field] > b[field]) return ascending ? 1 : -1;
                return 0;
              });
              return { data: sorted, error: null };
            },
            then: (resolve) => {
              resolve({ data, error: null });
            }
          };

          return builder;
        },

        insert: (record) => {
          const activeUserId = getActiveUserId();
          const table = getTableData();
          
          const recordsToInsert = Array.isArray(record) ? record : [record];
          const newRecords = recordsToInsert.map(rec => ({
            id: 'mock-' + tableName + '-' + Math.random().toString(36).substr(2, 9),
            user_id: activeUserId,
            created_at: new Date().toISOString(),
            ...rec
          }));

          setTableData([...table, ...newRecords]);

          return {
            select: () => ({
              then: (resolve) => resolve({ data: newRecords, error: null })
            }),
            then: (resolve) => resolve({ data: newRecords, error: null })
          };
        },

        delete: () => {
          return {
            eq: (field, val) => {
              const table = getTableData();
              const activeUserId = getActiveUserId();
              
              // Only delete user's own data
              const filtered = table.filter(row => !(row[field] === val && row.user_id === activeUserId));
              setTableData(filtered);

              return {
                then: (resolve) => resolve({ error: null })
              };
            }
          };
        }
      };
    }
  };
}
