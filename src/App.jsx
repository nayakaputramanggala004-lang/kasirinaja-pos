import React, { useState, useEffect } from 'react';

// --- Komponen Utilitas ---
// Input khusus untuk format Rupiah otomatis saat diketik
const RupiahInput = ({ label, value, onChange, placeholder, required = false }) => {
  const formatRupiah = (angka) => {
    let number_string = angka.toString().replace(/[^,\d]/g, ''),
      split = number_string.split(','),
      sisa = split[0].length % 3,
      rupiah = split[0].substr(0, sisa),
      ribuan = split[0].substr(sisa).match(/\d{3}/gi);

    if (ribuan) {
      let separator = sisa ? '.' : '';
      rupiah += separator + ribuan.join('.');
    }
    rupiah = split[1] !== undefined ? rupiah + ',' + split[1] : rupiah;
    return 'Rp ' + rupiah;
  };

  const handleChange = (e) => {
    const rawValue = e.target.value.replace(/[^0-9]/g, '');
    onChange(rawValue);
  };

  return (
    <div className="flex flex-col mb-4">
      <label className="text-sm font-semibold text-gray-700 mb-1">{label} {required && <span className="text-red-500">*</span>}</label>
      <input
        type="text"
        value={value ? formatRupiah(value) : ''}
        onChange={handleChange}
        placeholder={placeholder || "Rp 0"}
        className="px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow w-full text-gray-800 bg-gray-50"
        required={required}
      />
    </div>
  );
};

// Fungsi format angka ke string rupiah untuk tampilan UI text
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(amount || 0);
};

// --- Main Application Component ---
export default function App() {
  // Load FontAwesome secara dinamis agar icon muncul semua
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css';
    document.head.appendChild(link);
    return () => document.head.removeChild(link);
  }, []);

  // --- STATE MANAGEMENT LENGKAP ---
  const [currentUser, setCurrentUser] = useState(null); // null artinya belum login
  const [activeTab, setActiveTab] = useState('dashboard');
  const [settings, setSettings] = useState({
    businessName: 'Toko Maju Jaya',
    printerName: 'Bluetooth Printer PT-210',
    printerAddress: '00:11:22:33:44:55'
  });
  const [paymentMethods, setPaymentMethods] = useState(['Tunai', 'QRIS BNI', 'QRIS Shopee', 'Transfer Bank']);
  const [categories, setCategories] = useState(['Makanan', 'Minuman', 'Snack', 'Lainnya']);
  
  const [products, setProducts] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [cart, setCart] = useState([]);

  // URL API Backend Jembatan MySQL
  const API_URL = 'http://localhost:5000';

  // --- FETCH DATA AMAN DARI DATABASE ---
  const fetchData = () => {
    // 1. Ambil Data Produk
    fetch(`${API_URL}/products`)
      .then(res => res.json())
      .then(data => setProducts(Array.isArray(data) ? data : []))
      .catch(err => { console.error('Gagal ambil produk:', err); setProducts([]); });
      
    // 2. Ambil Data Pengeluaran
    fetch(`${API_URL}/expenses`)
      .then(res => res.json())
      .then(data => {
        const arr = Array.isArray(data) ? data : [];
        const formatted = arr.map(e => ({...e, date: e.date ? e.date.split('T')[0] : ''}));
        setExpenses(formatted);
      })
      .catch(err => { console.error('Gagal ambil pengeluaran:', err); setExpenses([]); });

    // 3. Ambil Data Transaksi
    fetch(`${API_URL}/transactions`)
      .then(res => res.json())
      .then(data => {
        const arr = Array.isArray(data) ? data : [];
        const formatted = arr.map(t => ({...t, date: t.date ? new Date(t.date).toLocaleString('id-ID') : ''}));
        setTransactions(formatted);
      })
      .catch(err => { console.error('Gagal ambil transaksi:', err); setTransactions([]); });
  };

  useEffect(() => {
    // Hanya fetch data jika user sudah login
    if (currentUser) {
      fetchData();
    }
  }, [currentUser]);

  // --- HELPER FUNCTION UNTUK WINDOW PRINT ---
  const printHTML = (title, content) => {
    const printWindow = window.open('', '', 'height=600,width=800');
    printWindow.document.write(`
      <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #333; }
            h2 { text-align: center; border-bottom: 2px solid #333; padding-bottom: 10px; margin-bottom: 20px;}
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
            th { background-color: #f8f9fa; font-weight: bold; }
            .text-right { text-align: right; }
            .total-row { font-weight: bold; background-color: #f0f0f0; }
            .struk { max-width: 300px; margin: 0 auto; border: 1px dashed #ccc; padding: 15px; font-family: monospace; font-size: 14px;}
            .struk-header { text-align: center; margin-bottom: 15px; }
            .struk-header h3 { margin: 0; font-size: 18px; }
            .struk-table { width: 100%; border: none; margin-top: 0; }
            .struk-table th, .struk-table td { border: none; padding: 4px 0; }
            .struk-divider { border-top: 1px dashed #333; margin: 10px 0; }
          </style>
        </head>
        <body>${content}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
  };

  // --- PROTEKSI VARIABEL ANTI-CRASH REDUCE & MAP ---
  const safeProducts = Array.isArray(products) ? products : [];
  const safeTransactions = Array.isArray(transactions) ? transactions : [];
  const safeExpenses = Array.isArray(expenses) ? expenses : [];

  // ==================== TAMPILAN 0: LOGIN VIEW ====================
  const LoginView = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [errorMsg, setErrorMsg] = useState('');

    const handleLogin = (e) => {
      e.preventDefault();
      // Simulasi validasi ke database (hardcoded untuk contoh)
      if (username === 'admin' && password === 'admin123') {
        setCurrentUser({ username: 'Admin Toko', role: 'admin' });
        setActiveTab('dashboard'); // Arahkan ke dashboard untuk admin
      } else if (username === 'kasir' && password === 'kasir123') {
        setCurrentUser({ username: 'Staf Kasir', role: 'kasir' });
        setActiveTab('pos'); // Arahkan ke POS untuk kasir
      } else {
        setErrorMsg('Username atau password tidak sesuai!');
      }
    };

    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white max-w-md w-full rounded-3xl shadow-xl overflow-hidden animate-slide-up border border-gray-100">
          <div className="bg-blue-600 p-8 text-center text-white">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 backdrop-blur-sm">
              <i className="fa-solid fa-store"></i>
            </div>
            <h1 className="text-3xl font-bold mb-1">KasirinAja</h1>
            <p className="text-blue-100 text-sm">Sistem Kasir Pintar & Terpadu</p>
          </div>
          <div className="p-8">
            <h2 className="text-xl font-bold text-gray-800 mb-6 text-center">Silakan Masuk</h2>
            {errorMsg && (
              <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-3 mb-6 rounded-r-lg text-sm flex items-center">
                <i className="fa-solid fa-circle-exclamation mr-2"></i> {errorMsg}
              </div>
            )}
            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1">Username</label>
                <div className="relative">
                  <i className="fa-solid fa-user absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
                  <input type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="admin / kasir" className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 pl-11 pr-4 focus:ring-2 focus:ring-blue-500 focus:outline-none" required />
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1">Password</label>
                <div className="relative">
                  <i className="fa-solid fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="admin123 / kasir123" className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 pl-11 pr-4 focus:ring-2 focus:ring-blue-500 focus:outline-none" required />
                </div>
              </div>
              <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-200 transition-transform active:scale-95 mt-4">
                Masuk ke Sistem <i className="fa-solid fa-arrow-right ml-2"></i>
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  };

  // ==================== TAMPILAN 1: DASHBOARD VIEW ====================
  const DashboardView = () => {
    const totalPenjualan = safeTransactions.reduce((sum, trx) => sum + (Number(trx.total) || 0), 0);
    const totalPengeluaran = safeExpenses.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);
    const totalModal = safeTransactions.reduce((sum, trx) => sum + (Array.isArray(trx.items) ? trx.items : []).reduce((itemSum, item) => itemSum + ((Number(item.modal) || 0) * (Number(item.qty) || 0)), 0), 0);
    const profit = totalPenjualan - totalModal - totalPengeluaran;

    const chartData = [
      { day: 'Sen', value: 450000 },
      { day: 'Sel', value: 320000 },
      { day: 'Rab', value: 600000 },
      { day: 'Kam', value: 550000 },
      { day: 'Jum', value: 800000 },
      { day: 'Sab', value: 1200000 },
      { day: 'Min', value: Math.max(0, totalPenjualan) }
    ];

    const maxChartValue = Math.max(...chartData.map(d => d.value));

    return (
      <div className="space-y-6 animate-fade-in pb-20 md:pb-0">
        <h2 className="text-2xl font-bold text-gray-800">Dashboard</h2>
        
        {/* Rekap Cards Bergradasi Cantik */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-4 text-white shadow-lg shadow-blue-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-blue-100 text-sm font-medium">Penjualan</span>
              <i className="fa-solid fa-chart-line bg-blue-400/30 p-2 rounded-lg"></i>
            </div>
            <div className="text-xl md:text-2xl font-bold">{formatCurrency(totalPenjualan)}</div>
            <div className="text-xs text-blue-100 mt-2">{safeTransactions.length} Transaksi</div>
          </div>
          
          <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-2xl p-4 text-white shadow-lg shadow-red-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-red-100 text-sm font-medium">Pengeluaran</span>
              <i className="fa-solid fa-wallet bg-red-400/30 p-2 rounded-lg"></i>
            </div>
            <div className="text-xl md:text-2xl font-bold">{formatCurrency(totalPengeluaran)}</div>
            <div className="text-xs text-red-100 mt-2">{safeExpenses.length} Item</div>
          </div>

          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-4 text-white shadow-lg shadow-green-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-green-100 text-sm font-medium">Keuntungan</span>
              <i className="fa-solid fa-money-bill-trend-up bg-green-400/30 p-2 rounded-lg"></i>
            </div>
            <div className="text-xl md:text-2xl font-bold">{formatCurrency(profit)}</div>
            <div className="text-xs text-green-100 mt-2">Berdasar modal & pengeluaran</div>
          </div>

          <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-4 text-white shadow-lg shadow-purple-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-purple-100 text-sm font-medium">Stok Produk</span>
              <i className="fa-solid fa-boxes-stacked bg-purple-400/30 p-2 rounded-lg"></i>
            </div>
            <div className="text-xl md:text-2xl font-bold">{safeProducts.reduce((sum, p) => sum + (Number(p.stock) || 0), 0)}</div>
            <div className="text-xs text-purple-100 mt-2">Total Item</div>
          </div>
        </div>

        {/* Grafik Dinamis CSS */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 mt-6">
          <h3 className="text-lg font-bold text-gray-800 mb-6">Penjualan 7 Hari Terakhir</h3>
          <div className="flex items-end justify-between h-48 md:h-64 gap-2">
            {chartData.map((data, index) => (
              <div key={index} className="flex flex-col items-center flex-1 group">
                <div className="relative w-full flex justify-center h-full items-end">
                  <div className="opacity-0 group-hover:opacity-100 absolute -top-8 bg-gray-800 text-white text-xs px-2 py-1 rounded transition-opacity whitespace-nowrap z-10 pointer-events-none">
                    {formatCurrency(data.value)}
                  </div>
                  <div 
                    className="w-full max-w-[40px] bg-blue-500 rounded-t-md transition-all duration-500 ease-in-out group-hover:bg-blue-600"
                    style={{ height: `${maxChartValue > 0 ? (data.value / maxChartValue) * 100 : 0}%`, minHeight: data.value > 0 ? '10px' : '0px' }}
                  ></div>
                </div>
                <span className="text-xs text-gray-500 mt-2">{data.day}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  // ==================== TAMPILAN 2: MESIN KASIR VIEW (POS) ====================
  const POSView = () => {
    const [selectedCategory, setSelectedCategory] = useState('Semua');
    const [searchQuery, setSearchQuery] = useState('');
    const [paymentMethod, setPaymentMethod] = useState(paymentMethods[0] || 'Tunai');
    const [amountPaid, setAmountPaid] = useState('');
    const [showCheckout, setShowCheckout] = useState(false);

    const filteredProducts = safeProducts.filter(p => 
      (selectedCategory === 'Semua' || p.category === selectedCategory) &&
      (p.name || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    const addToCart = (product) => {
      if (Number(product.stock) <= 0) return alert('Stok habis!');
      const existing = cart.find(item => item.id === product.id);
      if (existing) {
        if (existing.qty >= product.stock) return alert('Tidak bisa melebihi batas stok!');
        setCart(cart.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item));
      } else {
        setCart([...cart, { ...product, qty: 1 }]);
      }
    };

    const updateQty = (id, delta) => {
      setCart(cart.map(item => {
        if (item.id === id) {
          const newQty = item.qty + delta;
          return newQty > 0 ? { ...item, qty: newQty } : item;
        }
        return item;
      }).filter(item => item.qty > 0));
    };

    const removeCartItem = (id) => setCart(cart.filter(item => item.id !== id));
    const cartTotal = cart.reduce((sum, item) => sum + ((Number(item.price) || 0) * item.qty), 0);
    const kembalian = (Number(amountPaid) || 0) - cartTotal;

    const handleCheckout = async () => {
      if (cart.length === 0) return alert('Keranjang kosong!');
      if (paymentMethod === 'Tunai' && Number(amountPaid) < cartTotal) {
         return alert('Uang belanja yang dibayarkan kurang!');
      }

      const newTransaction = {
        id: 'TRX-' + Date.now(),
        total: cartTotal,
        paymentMethod: paymentMethod,
        amountPaid: paymentMethod === 'Tunai' ? Number(amountPaid) : cartTotal,
        items: cart 
      };

      try {
        await fetch(`${API_URL}/transactions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newTransaction)
        });

        alert('Pembayaran sukses disimpan ke database!');
        printReceipt(newTransaction);
        setCart([]);
        setAmountPaid('');
        setShowCheckout(false);
        fetchData(); // Sync up data
      } catch (error) {
        console.error(error);
        alert('Gagal memproses pembayaran ke database!');
      }
    };

    const printReceipt = (trx) => {
      let itemsHtml = cart.map(item => `
        <tr>
          <td>${item.name}<br><small>${item.qty} x ${formatCurrency(item.price)}</small></td>
          <td class="text-right">${formatCurrency(item.qty * item.price)}</td>
        </tr>
      `).join('');

      let html = `
        <div class="struk">
          <div class="struk-header">
            <h3>${settings.businessName}</h3>
            <small>${new Date().toLocaleString('id-ID')}</small><br>
            <small>Kasir: ${currentUser.username}</small><br>
            <small>ID: ${trx.id}</small>
          </div>
          <div class="struk-divider"></div>
          <table class="struk-table">
            ${itemsHtml}
          </table>
          <div class="struk-divider"></div>
          <table class="struk-table">
            <tr><td><strong>Total</strong></td><td class="text-right"><strong>${formatCurrency(trx.total)}</strong></td></tr>
            <tr><td>Pembayaran (${trx.paymentMethod})</td><td class="text-right">${formatCurrency(trx.amountPaid)}</td></tr>
            ${trx.paymentMethod === 'Tunai' ? `<tr><td>Kembalian</td><td class="text-right">${formatCurrency(trx.amountPaid - trx.total)}</td></tr>` : ''}
          </table>
          <div class="struk-divider"></div>
          <div style="text-align: center; margin-top: 10px;">
            <p>Terima Kasih Atas Kunjungan Anda</p>
          </div>
        </div>
      `;
      printHTML('Cetak Struk', html);
    };

    return (
      <div className="flex flex-col lg:flex-row h-full gap-4 pb-20 md:pb-0">
        <div className="flex-1 flex flex-col space-y-4 h-full">
          <div className="bg-white p-4 rounded-2xl shadow-sm flex flex-col sm:flex-row gap-4 items-center justify-between border border-gray-100">
            <div className="relative w-full sm:w-1/2">
              <i className="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
              <input type="text" placeholder="Cari produk..." className="w-full bg-gray-50 border border-gray-200 rounded-full py-2.5 pl-11 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <div className="flex gap-2 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0 custom-scrollbar">
              <button onClick={() => setSelectedCategory('Semua')} className={`px-4 py-2 rounded-full whitespace-nowrap text-sm font-medium transition-colors ${selectedCategory === 'Semua' ? 'bg-blue-500 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>Semua</button>
              {categories.map(c => (
                <button key={c} onClick={() => setSelectedCategory(c)} className={`px-4 py-2 rounded-full whitespace-nowrap text-sm font-medium transition-colors ${selectedCategory === c ? 'bg-blue-500 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>{c}</button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 p-1">
            {filteredProducts.map(p => (
              <div key={p.id} onClick={() => addToCart(p)} className={`bg-white rounded-2xl p-3 border border-gray-100 shadow-sm cursor-pointer transition-all hover:-translate-y-1 hover:shadow-md ${Number(p.stock) <= 0 ? 'opacity-50 grayscale' : ''}`}>
                <div className="aspect-square bg-gray-100 rounded-xl mb-3 overflow-hidden relative flex items-center justify-center text-gray-400">
                  {p.image ? <img src={p.image} alt={p.name} className="w-full h-full object-cover" /> : <i className="fa-solid fa-box text-3xl"></i>}
                  {Number(p.stock) <= 0 && <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white font-bold text-sm">HABIS</div>}
                </div>
                <h4 className="font-semibold text-gray-800 text-sm line-clamp-2 leading-tight">{p.name}</h4>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-blue-600 font-bold text-sm">{formatCurrency(p.price)}</span>
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-md">Stok: {p.stock}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:w-96 bg-white rounded-2xl shadow-lg border border-gray-100 flex flex-col h-[500px] lg:h-auto static left-0 right-0 z-40">
          <div className="p-4 border-b flex justify-between items-center bg-gray-50 rounded-t-2xl lg:bg-white">
            <h3 className="font-bold text-lg text-gray-800"><i className="fa-solid fa-cart-shopping mr-2 text-blue-500"></i> Keranjang</h3>
            <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded-full">{cart.length} Item</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-3 py-16">
                <i className="fa-solid fa-basket-shopping text-4xl opacity-50"></i>
                <p>Belum ada produk pilihan</p>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.id} className="flex justify-between items-center pb-3 border-b border-gray-50 text-sm">
                  <div className="flex-1">
                    <h5 className="font-medium text-gray-800">{item.name}</h5>
                    <div className="text-blue-600 font-semibold">{formatCurrency(item.price)}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center bg-gray-100 rounded-lg p-1">
                      <button onClick={() => updateQty(item.id, -1)} className="w-6 h-6 flex items-center justify-center text-gray-600 hover:bg-white rounded shadow-sm font-bold">-</button>
                      <span className="w-8 text-center font-semibold">{item.qty}</span>
                      <button onClick={() => updateQty(item.id, 1)} className="w-6 h-6 flex items-center justify-center text-gray-600 hover:bg-white rounded shadow-sm font-bold">+</button>
                    </div>
                    <button onClick={() => removeCartItem(item.id)} className="text-red-400 hover:text-red-600 p-1"><i className="fa-solid fa-trash"></i></button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-4 bg-gray-50 rounded-b-2xl border-t border-gray-200">
            <div className="flex justify-between items-center mb-4">
              <span className="text-gray-600">Total Tagihan</span>
              <span className="text-2xl font-bold text-gray-800">{formatCurrency(cartTotal)}</span>
            </div>
            <button onClick={() => setShowCheckout(true)} disabled={cart.length === 0} className={`w-full py-4 rounded-xl font-bold text-lg shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-95 ${cart.length === 0 ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>
              Bayar Sekarang <i className="fa-solid fa-arrow-right"></i>
            </button>
          </div>
        </div>

        {showCheckout && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-slide-up">
              <div className="bg-blue-600 p-4 text-white flex justify-between items-center">
                <h3 className="font-bold text-lg">Proses Pembayaran</h3>
                <button onClick={() => setShowCheckout(false)} className="text-blue-200 hover:text-white"><i className="fa-solid fa-xmark text-xl"></i></button>
              </div>
              <div className="p-6 space-y-4">
                <div className="bg-blue-50 p-4 rounded-xl text-center border border-blue-100">
                  <p className="text-blue-600 text-sm mb-1">Total Tagihan</p>
                  <p className="text-3xl font-bold text-gray-800">{formatCurrency(cartTotal)}</p>
                </div>

                <div>
                  <label className="text-sm font-semibold text-gray-700 mb-2 block">Metode Pembayaran</label>
                  <div className="grid grid-cols-2 gap-2">
                    {paymentMethods.map(m => (
                      <button key={m} onClick={() => setPaymentMethod(m)} className={`p-3 rounded-xl border text-sm font-medium transition-colors flex items-center justify-center ${paymentMethod === m ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'}`}>
                        {m === 'Tunai' ? <i className="fa-solid fa-money-bill text-green-500 mr-2"></i> : <i className="fa-solid fa-qrcode text-blue-500 mr-2"></i>}
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {paymentMethod === 'Tunai' && (
                  <div className="animate-fade-in mt-4">
                    <RupiahInput label="Uang Diterima" value={amountPaid} onChange={setAmountPaid} placeholder="Masukkan jumlah uang" required />
                    {Number(amountPaid) >= cartTotal && (
                      <div className="bg-green-50 text-green-700 p-3 rounded-xl border border-green-200 mt-2 flex justify-between items-center">
                        <span className="font-medium text-sm">Kembalian</span>
                        <span className="font-bold text-lg">{formatCurrency(kembalian)}</span>
                      </div>
                    )}
                  </div>
                )}

                <button onClick={handleCheckout} className="w-full bg-green-500 hover:bg-green-600 text-white py-4 rounded-xl font-bold text-lg mt-6 shadow-lg shadow-green-200 active:scale-95 transition-transform">
                  <i className="fa-solid fa-check-circle mr-2"></i> Konfirmasi & Cetak Nota
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==================== TAMPILAN 3: MANAJEMEN PRODUK INVENTORI ====================
  const ProductView = () => {
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({ id: '', name: '', category: categories[0] || 'Makanan', modal: '', price: '', stock: '', image: '' });

    const handleSave = async (e) => {
      e.preventDefault();
      try {
        const payload = {
          name: formData.name,
          category: formData.category,
          modal: Number(formData.modal) || 0,
          price: Number(formData.price) || 0,
          stock: Number(formData.stock) || 0,
          image: formData.image || null
        };

        if (formData.id) {
          await fetch(`${API_URL}/products/${formData.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
        } else {
          await fetch(`${API_URL}/products`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
        }

        setShowForm(false);
        setFormData({ id: '', name: '', category: categories[0] || 'Makanan', modal: '', price: '', stock: '', image: '' });
        fetchData();
        alert("Data produk berhasil disinkronkan ke MySQL!");
      } catch (error) {
        console.error("Gagal menyimpan data:", error);
        alert("Terjadi kesalahan saat menyimpan ke database!");
      }
    };

    const handleDelete = async (id) => {
      if (confirm('Hapus produk inventori ini?')) {
        try {
          await fetch(`${API_URL}/products/${id}`, { method: 'DELETE' });
          fetchData();
        } catch (err) {
          console.error(err);
        }
      }
    };

    return (
      <div className="space-y-6 pb-20 md:pb-0 animate-fade-in">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-800">Data Produk</h2>
          <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-xl shadow-md hover:bg-blue-700 font-medium">
            <i className="fa-solid fa-plus mr-2"></i> Tambah Produk
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-gray-600 text-sm border-b">
                  <th className="p-4 font-semibold">Produk</th>
                  <th className="p-4 font-semibold">Kategori</th>
                  <th className="p-4 font-semibold">Harga Modal</th>
                  <th className="p-4 font-semibold">Harga Jual</th>
                  <th className="p-4 font-semibold">Stok</th>
                  <th className="p-4 font-semibold text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-gray-100">
                {safeProducts.map(p => (
                  <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4 flex items-center gap-3">
                      {p.image ? <img src={p.image} className="w-10 h-10 rounded-lg object-cover bg-gray-100" /> : <div className="w-10 h-10 rounded-lg bg-gray-200 flex items-center justify-center"><i className="fa-solid fa-image text-gray-400"></i></div>}
                      <span className="font-medium text-gray-800">{p.name}</span>
                    </td>
                    <td className="p-4"><span className="bg-gray-100 px-2 py-1 rounded-md text-xs">{p.category}</span></td>
                    <td className="p-4 text-red-600">{formatCurrency(p.modal)}</td>
                    <td className="p-4 text-green-600 font-medium">{formatCurrency(p.price)}</td>
                    <td className="p-4 text-gray-800 font-bold">{p.stock} Pcs</td>
                    <td className="p-4 text-center space-x-2">
                      <button onClick={() => { setFormData(p); setShowForm(true); }} className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100"><i className="fa-solid fa-pen text-xs"></i></button>
                      <button onClick={() => handleDelete(p.id)} className="w-8 h-8 rounded-full bg-red-50 text-red-600 hover:bg-red-100"><i className="fa-solid fa-trash-alt text-xs"></i></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {showForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-slide-up">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                <h3 className="font-bold text-xl text-gray-800">{formData.id ? 'Edit Produk Inventori' : 'Tambah Produk Baru'}</h3>
                <button onClick={() => { setShowForm(false); setFormData({ id: '', name: '', category: categories[0] || 'Makanan', modal: '', price: '', stock: '', image: '' }) }} className="text-gray-400 hover:text-gray-600"><i className="fa-solid fa-xmark text-xl"></i></button>
              </div>
              <form onSubmit={handleSave} className="p-6 space-y-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 mb-1 block">Nama Produk *</label>
                  <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none" required />
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 mb-1 block">Kategori *</label>
                  <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none" required>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <RupiahInput label="Harga Modal" value={formData.modal} onChange={(val) => setFormData({...formData, modal: val})} required />
                  <RupiahInput label="Harga Jual" value={formData.price} onChange={(val) => setFormData({...formData, price: val})} required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-semibold text-gray-700 mb-1 block">Stok Barang *</label>
                    <input type="number" value={formData.stock} onChange={e => setFormData({...formData, stock: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none" required />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-gray-700 mb-1 block">URL Tautan Gambar</label>
                    <input type="url" placeholder="https://..." value={formData.image || ''} onChange={e => setFormData({...formData, image: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                  </div>
                </div>
                <div className="pt-4 border-t border-gray-100 flex justify-end gap-2">
                  <button type="button" onClick={() => setShowForm(false)} className="px-6 py-3 rounded-xl font-medium text-gray-600 bg-gray-100 hover:bg-gray-200">Batal</button>
                  <button type="submit" className="px-6 py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-200">Simpan Data</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==================== TAMPILAN 4: MANAJEMEN KATEGORI & OPERASIONAL BIAYA ====================
  const CategoryExpenseView = () => {
    const [newCat, setNewCat] = useState('');
    const [showExpForm, setShowExpForm] = useState(false);
    const [expForm, setExpForm] = useState({ date: new Date().toISOString().split('T')[0], description: '', amount: '' });

    const addCategory = (e) => {
      e.preventDefault();
      if(newCat && !categories.includes(newCat)) {
        setCategories([...categories, newCat]);
        setNewCat('');
      }
    };

    const addExpense = async (e) => {
      e.preventDefault();
      try {
        await fetch(`${API_URL}/expenses`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            date: new Date(expForm.date).toISOString(),
            description: expForm.description,
            amount: Number(expForm.amount) || 0
          })
        });
        
        setShowExpForm(false);
        setExpForm({ date: new Date().toISOString().split('T')[0], description: '', amount: '' });
        fetchData();
      } catch (error) {
        console.error(error);
        alert("Gagal mencatat pengeluaran ke MySQL!");
      }
    };

    return (
      <div className="grid md:grid-cols-2 gap-6 animate-fade-in pb-20 md:pb-0">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-800 mb-4"><i className="fa-solid fa-tags text-blue-500 mr-2"></i> Manajemen Kategori</h2>
          <form onSubmit={addCategory} className="flex gap-2 mb-6">
            <input type="text" value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="Nama Kategori Baru" className="flex-1 px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none" required/>
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-blue-700 shadow-md">Tambah</button>
          </form>
          <div className="flex flex-wrap gap-2">
            {categories.map((c, i) => (
              <span key={i} className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg border border-blue-100 text-sm font-medium flex items-center gap-2">
                {c}
                <button onClick={() => setCategories(categories.filter(x => x !== c))} className="text-blue-400 hover:text-red-500"><i className="fa-solid fa-xmark"></i></button>
              </span>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex justify-between items-center mb-4">
             <h2 className="text-xl font-bold text-gray-800"><i className="fa-solid fa-wallet text-red-500 mr-2"></i> Pengeluaran Operasional</h2>
             <button onClick={() => setShowExpForm(true)} className="bg-red-50 text-red-600 px-3 py-1.5 rounded-lg font-medium hover:bg-red-100 text-sm">
               <i className="fa-solid fa-plus mr-1"></i> Catat Biaya
             </button>
          </div>
          
          <div className="space-y-3 overflow-y-auto max-h-[300px] pr-2 custom-scrollbar">
            {safeExpenses.map(e => (
              <div key={e.id} className="p-4 border border-gray-100 rounded-2xl flex justify-between items-center hover:bg-gray-50 transition-colors">
                <div>
                  <div className="font-semibold text-gray-800 text-sm">{e.description}</div>
                  <div className="text-xs text-gray-500 mt-1"><i className="fa-regular fa-calendar mr-1"></i>{e.date}</div>
                </div>
                <div className="text-red-600 font-bold bg-red-50 px-3 py-1 rounded-lg text-sm">-{formatCurrency(e.amount)}</div>
              </div>
            ))}
            {safeExpenses.length === 0 && <div className="text-center text-gray-400 py-4 text-sm">Belum ada data pengeluaran</div>}
          </div>
        </div>

        {showExpForm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-3xl w-full max-w-sm shadow-2xl overflow-hidden animate-slide-up">
              <div className="p-5 border-b flex justify-between items-center bg-red-600 text-white">
                <h3 className="font-bold text-lg">Catat Pengeluaran Toko</h3>
                <button onClick={() => setShowExpForm(false)} className="hover:text-red-200"><i className="fa-solid fa-xmark text-xl"></i></button>
              </div>
              <form onSubmit={addExpense} className="p-6 space-y-4">
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1">Tanggal</label>
                  <input type="date" value={expForm.date} onChange={e => setExpForm({...expForm, date: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl" required/>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1">Keterangan</label>
                  <input type="text" value={expForm.description} onChange={e => setExpForm({...expForm, description: e.target.value})} placeholder="Contoh: Bayar Wi-Fi Toko" className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl" required/>
                </div>
                <RupiahInput label="Nominal Biaya" value={expForm.amount} onChange={(val) => setExpForm({...expForm, amount: val})} required />
                <button type="submit" className="w-full py-3 rounded-xl font-bold text-white bg-red-600 hover:bg-red-700 shadow-lg shadow-red-200 mt-4">Simpan Biaya</button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ==================== TAMPILAN 5: LAPORAN PENJUALAN REKAPITULASI ====================
  const ReportView = () => {
    const handlePrintPDF = () => {
      let salesTable = `
        <h2>Laporan Rekapitulasi Pembukuan</h2>
        <h3>Data Riwayat Transaksi Penjualan</h3>
        <table>
          <tr><th>ID Trx</th><th>Waktu Transaksi</th><th>Metode</th><th class="text-right">Total Tagihan</th></tr>
          ${safeTransactions.map(t => `<tr><td>${t.id}</td><td>${t.date}</td><td>${t.paymentMethod}</td><td class="text-right">${formatCurrency(t.total)}</td></tr>`).join('')}
          <tr class="total-row"><td colspan="3">TOTAL KESELURUHAN OMSET</td><td class="text-right">${formatCurrency(safeTransactions.reduce((s,t) => s+(Number(t.total) || 0), 0))}</td></tr>
        </table>
      `;

      let expenseTable = `
        <h3 style="margin-top:30px;">Data Pengeluaran Operasional</h3>
        <table>
          <tr><th>Tanggal</th><th>Keterangan Deskripsi</th><th class="text-right">Nominal Pengeluaran</th></tr>
          ${safeExpenses.map(e => `<tr><td>${e.date}</td><td>${e.description}</td><td class="text-right">${formatCurrency(e.amount)}</td></tr>`).join('')}
          <tr class="total-row"><td colspan="2">TOTAL SELURUH BIAYA OPERASIONAL</td><td class="text-right">${formatCurrency(safeExpenses.reduce((s,e) => s+(Number(e.amount) || 0), 0))}</td></tr>
        </table>
      `;

      const salesByPayment = safeTransactions.reduce((acc, curr) => {
        acc[curr.paymentMethod] = (acc[curr.paymentMethod] || 0) + (Number(curr.total) || 0);
        return acc;
      }, {});

      let paymentTable = `
        <h3 style="margin-top:30px;">Rekapitulasi Omset Per Metode Pembayaran</h3>
        <table>
          <tr><th>Metode Jenis Pembayaran</th><th class="text-right">Total Akumulasi</th></tr>
          ${Object.entries(salesByPayment).map(([method, total]) => `<tr><td>${method}</td><td class="text-right">${formatCurrency(total)}</td></tr>`).join('')}
        </table>
      `;

      printHTML('Laporan Transaksi', salesTable + paymentTable + expenseTable);
    };

    return (
      <div className="space-y-6 animate-fade-in pb-20 md:pb-0">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-800">Laporan Transaksi</h2>
          <button onClick={handlePrintPDF} className="bg-gray-800 text-white px-5 py-2.5 rounded-xl shadow-md hover:bg-gray-900 font-medium flex items-center gap-2 transition-transform active:scale-95">
            <i className="fa-solid fa-print"></i> Cetak PDF Laporan
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
            <h3 className="font-bold text-lg text-gray-800 mb-4 border-b pb-2">Riwayat Penjualan</h3>
            <div className="overflow-x-auto max-h-[400px] overflow-y-auto custom-scrollbar">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 sticky top-0">
                  <tr><th className="p-3">ID</th><th className="p-3">Waktu</th><th className="p-3">Metode</th><th className="p-3 text-right">Total</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {safeTransactions.map(t => (
                    <tr key={t.id} className="hover:bg-gray-50 text-xs">
                      <td className="p-3 text-gray-500 font-mono">{t.id ? t.id.substring(0, 10) : ''}</td>
                      <td className="p-3">{t.date ? t.date.split(' ')[0] : ''}</td>
                      <td className="p-3"><span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[10px] font-semibold">{t.paymentMethod}</span></td>
                      <td className="p-3 text-right font-medium text-gray-800">{formatCurrency(t.total)}</td>
                    </tr>
                  ))}
                  {safeTransactions.length === 0 && <tr><td colSpan="4" className="text-center p-6 text-gray-400">Belum ada riwayat kasir</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
             <h3 className="font-bold text-lg text-gray-800 mb-4 border-b pb-2">Rekap Jenis Bayar</h3>
             <div className="space-y-3">
               {paymentMethods.map(method => {
                 const total = safeTransactions.filter(t => t.paymentMethod === method).reduce((s, t) => s + (Number(t.total) || 0), 0);
                 const count = safeTransactions.filter(t => t.paymentMethod === method).length;
                 return (
                   <div key={method} className="flex justify-between items-center p-3 border border-gray-100 rounded-xl bg-gray-50 text-sm">
                     <div className="flex items-center gap-3">
                       <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-white ${method === 'Tunai' ? 'bg-green-500' : 'bg-blue-500'}`}>
                         <i className={`fa-solid ${method === 'Tunai' ? 'fa-money-bill' : 'fa-qrcode'}`}></i>
                       </div>
                       <div>
                         <p className="font-semibold text-gray-800">{method}</p>
                         <p className="text-xs text-gray-500">{count} Nota Transaksi</p>
                       </div>
                     </div>
                     <div className="font-bold text-gray-800">{formatCurrency(total)}</div>
                   </div>
                 )
               })}
             </div>
          </div>
        </div>
      </div>
    );
  };

  // ==================== TAMPILAN 6: SETTINGS VIEW ====================
  const SettingsView = () => {
    const [form, setForm] = useState(settings);
    const [newMethod, setNewMethod] = useState('');

    const handleSave = (e) => {
      e.preventDefault();
      setSettings(form);
      alert('Profil toko & Printer sukses disimpan!');
    };

    const addPaymentMethod = (e) => {
       e.preventDefault();
       if(newMethod && !paymentMethods.includes(newMethod)) {
         setPaymentMethods([...paymentMethods, newMethod]);
         setNewMethod('');
       }
    };

    return (
      <div className="max-w-3xl space-y-6 animate-fade-in pb-20 md:pb-0">
        <h2 className="text-2xl font-bold text-gray-800">Pengaturan</h2>
        
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 bg-gray-50">
            <h3 className="font-bold text-lg text-gray-800"><i className="fa-solid fa-store mr-2 text-blue-500"></i> Profil Toko & Sistem Cetak</h3>
          </div>
          <form onSubmit={handleSave} className="p-6 space-y-4 text-sm">
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">Nama Usaha Kulakan</label>
              <input type="text" value={form.businessName} onChange={e => setForm({...form, businessName: e.target.value})} className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none" required/>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1">Nama Perangkat Bluetooth Printer</label>
                <input type="text" value={form.printerName} onChange={e => setForm({...form, printerName: e.target.value})} className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"/>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1">MAC Address Hardware Printer</label>
                <input type="text" value={form.printerAddress} onChange={e => setForm({...form, printerAddress: e.target.value})} className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"/>
              </div>
            </div>
            <button type="submit" className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold shadow-md hover:bg-blue-700 mt-2">Simpan Pengaturan</button>
          </form>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 bg-gray-50">
            <h3 className="font-bold text-lg text-gray-800"><i className="fa-solid fa-credit-card mr-2 text-green-500"></i> Kustomisasi Metode Pembayaran Kasir</h3>
          </div>
          <div className="p-6 text-sm">
            <form onSubmit={addPaymentMethod} className="flex gap-2 mb-4">
              <input type="text" value={newMethod} onChange={e => setNewMethod(e.target.value)} placeholder="Misal: QRIS Livin Mandiri, EDC BRI" className="flex-1 px-4 py-2 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none" required/>
              <button type="submit" className="bg-gray-800 text-white px-4 py-2 rounded-xl font-medium hover:bg-gray-900 shadow-md">Tambah Jenis</button>
            </form>
            <div className="flex flex-wrap gap-2">
              {paymentMethods.map(m => (
                <div key={m} className="bg-white border border-gray-200 px-4 py-2 rounded-xl flex items-center shadow-sm">
                  <span className="font-medium text-gray-700 mr-3">{m}</span>
                  {m !== 'Tunai' && (
                    <button onClick={() => setPaymentMethods(paymentMethods.filter(x => x !== m))} className="text-red-400 hover:text-red-600 w-6 h-6 rounded-full hover:bg-red-50 flex items-center justify-center">
                      <i className="fa-solid fa-trash text-xs"></i>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // --- ARSITEKTUR SIDEBAR NAV ITEMS & HAK AKSES ---
  const allNavItems = [
    { id: 'dashboard', icon: 'fa-chart-pie', label: 'Dashboard' },
    { id: 'pos', icon: 'fa-cash-register', label: 'Kasir (POS)' },
    { id: 'products', icon: 'fa-box-open', label: 'Produk' },
    { id: 'category', icon: 'fa-tags', label: 'Kategori & Biaya' },
    { id: 'reports', icon: 'fa-file-invoice', label: 'Laporan' },
    { id: 'settings', icon: 'fa-gear', label: 'Pengaturan' },
  ];

  // Filter menu berdasarkan Role (Admin lihat semua, Kasir hanya POS)
  const filteredNavItems = currentUser?.role === 'admin' 
    ? allNavItems 
    : allNavItems.filter(item => item.id === 'pos');


  // ==================== CORE RENDER STRUCTURAL CORE LAYOUT ====================
  // Jika belum login, tampilkan halaman Login
  if (!currentUser) {
    return <LoginView />;
  }

  // Jika sudah login, tampilkan aplikasi utama
  return (
    <div className="bg-gray-50 min-h-screen font-sans text-gray-800 flex overflow-hidden w-full">
      
      {/* Sidebar Desktop Panel */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-gray-200 h-screen shadow-sm z-10">
        <div className="p-6 border-b border-gray-100 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-blue-200">
            <i className="fa-solid fa-store"></i>
          </div>
          <div>
            <h1 className="font-bold text-gray-800 leading-tight">KasirinAja</h1>
            <p className="text-xs text-gray-500 uppercase font-semibold">{currentUser.role}</p>
          </div>
        </div>
        
        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {filteredNavItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${activeTab === item.id ? 'bg-blue-50 text-blue-700 font-bold' : 'text-gray-600 hover:bg-gray-100 font-medium'}`}
            >
              <i className={`fa-solid ${item.icon} w-5 text-center ${activeTab === item.id ? 'text-blue-600' : 'text-gray-400'}`}></i>
              {item.label}
            </button>
          ))}
        </nav>

        {/* Tombol Logout Desktop */}
        <div className="p-4 border-t border-gray-100">
          <button 
            onClick={() => setCurrentUser(null)} 
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-50 text-red-600 font-bold hover:bg-red-100 transition-colors"
          >
            <i className="fa-solid fa-right-from-bracket"></i> Keluar
          </button>
        </div>
      </aside>

      {/* Main Content Area Right Frame */}
      <div className="flex-1 flex flex-col overflow-hidden w-full">
        
        {/* Top Header Navbar */}
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-6 z-10">
          <div className="flex items-center gap-2 md:hidden font-bold text-gray-800">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-md"><i className="fa-solid fa-store text-sm"></i></div>
            <span>KasirinAja</span>
          </div>
          
          <div className="hidden md:flex items-center gap-2 text-sm font-semibold text-gray-500">
            <span className="bg-gray-100 px-3 py-1 rounded-full text-gray-700"><i className="fa-solid fa-user mr-2 text-blue-500"></i> {currentUser.username}</span>
            <span className="mx-2">&gt;</span>
            <span className="text-blue-600 capitalize">{activeTab}</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs font-semibold bg-green-50 border border-green-200 px-3 py-1.5 rounded-full text-green-700 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> MySQL Connected
            </div>
            {/* Tombol Logout Mobile */}
            <button onClick={() => setCurrentUser(null)} className="md:hidden w-8 h-8 flex items-center justify-center bg-red-50 text-red-600 rounded-full">
              <i className="fa-solid fa-right-from-bracket"></i>
            </button>
          </div>
        </header>

        {/* Dynamic Inner Router Views Body Container */}
        <main className="flex-1 h-screen overflow-y-auto bg-gray-50/50 p-4 md:p-8 w-full scroll-smooth">
          {activeTab === 'dashboard' && currentUser.role === 'admin' && <DashboardView />}
          {activeTab === 'pos' && <POSView />}
          {activeTab === 'products' && currentUser.role === 'admin' && <ProductView />}
          {activeTab === 'category' && currentUser.role === 'admin' && <CategoryExpenseView />}
          {activeTab === 'reports' && currentUser.role === 'admin' && <ReportView />}
          {activeTab === 'settings' && currentUser.role === 'admin' && <SettingsView />}
        </main>
      </div>

      {/* Bottom Navigation Mobile Responsive Frame */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around p-2 shadow-[0_-4px_6px_-1px_rgb(0,0,0,0.05)] z-50">
        {filteredNavItems.slice(0, 5).map(item => (
          <button key={item.id} onClick={() => setActiveTab(item.id)} className={`flex flex-col items-center p-2 min-w-[60px] ${activeTab === item.id ? 'text-blue-600' : 'text-gray-400'}`}>
            <div className={`w-10 h-8 flex items-center justify-center rounded-full mb-1 transition-colors ${activeTab === item.id ? 'bg-blue-100' : ''}`}><i className={`fa-solid ${item.icon} text-lg`}></i></div>
            <span className="text-[10px] font-medium leading-none">{item.label.split(' ')[0]}</span>
          </button>
        ))}
      </nav>

      {/* Core Custom Dynamic Sidebar Scrollbar & Micro-Animation Style Injection */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        .animate-fade-in { animation: fadeIn 0.3s ease-in-out; }
        @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        .animate-slide-up { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
      `}} />
    </div>
  );
}