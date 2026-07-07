import express from 'express';
import mysql from 'mysql2';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

// Koneksi disesuaikan dengan nama database bosku: db_kasirinaja
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '', 
  database: 'db_kasirinaja'
});

db.connect(err => {
  if (err) console.error('Error koneksi MySQL:', err);
  else console.log('Terkoneksi ke MySQL Database: db_kasirinaja');
});

// --- API UNTUK PRODUK ---
app.get('/products', (req, res) => {
  db.query('SELECT * FROM product', (err, results) => { // Disesuaikan jadi product
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.post('/products', (req, res) => {
  const { name, category, modal, price, stock, image } = req.body;
  db.query('INSERT INTO product (name, category, modal, price, stock, image) VALUES (?, ?, ?, ?, ?, ?)', 
    [name, category, modal, price, stock, image], 
    (err, results) => {
      if (err) return res.status(500).json(err);
      res.json({ id: results.insertId, ...req.body });
  });
});

app.put('/products/:id', (req, res) => {
  const { name, category, modal, price, stock, image } = req.body;
  db.query('UPDATE product SET name=?, category=?, modal=?, price=?, stock=?, image=? WHERE id=?', 
    [name, category, modal, price, stock, image, req.params.id], 
    (err) => {
      if (err) return res.status(500).json(err);
      res.json({ message: 'Produk berhasil diupdate' });
  });
});

app.delete('/products/:id', (req, res) => {
  db.query('DELETE FROM product WHERE id=?', [req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'Produk berhasil dihapus' });
  });
});

// --- API UNTUK PENGELUARAN ---
app.get('/transactions', (req, res) => {
  db.query('SELECT * FROM transaction ORDER BY date DESC', (err, results) => { 
    if (err) return res.status(500).json(err);
    
    // Perbaikan: Membaca JSON dengan aman agar tidak error jika bertemu data lama/kosong
    const parsedResults = results.map(t => {
      let parsedItems = [];
      if (t.items) {
        try {
          // Coba ubah teks JSON jadi array
          parsedItems = typeof t.items === 'string' ? JSON.parse(t.items) : t.items;
        } catch (error) {
          // Kalau format data lamanya rusak, biarkan jadi array kosong saja
          parsedItems = []; 
        }
      }
      return { ...t, items: parsedItems };
    });

    res.json(parsedResults);
  });
});

// --- API UNTUK TRANSAKSI ---
app.get('/transactions', (req, res) => {
  db.query('SELECT * FROM transaction ORDER BY date DESC', (err, results) => { // Disesuaikan jadi transaction
    if (err) return res.status(500).json(err);
    const parsedResults = results.map(t => ({...t, items: JSON.parse(t.items)}));
    res.json(parsedResults);
  });
});

app.post('/transactions', (req, res) => {
  const { id, total, paymentMethod, amountPaid, items } = req.body;
  
  db.beginTransaction(err => {
    if (err) return res.status(500).json(err);

    db.query('INSERT INTO transaction (id, date, total, paymentMethod, amountPaid, items) VALUES (?, NOW(), ?, ?, ?, ?)', 
      [id, total, paymentMethod, amountPaid, JSON.stringify(items)], 
      (err) => {
        if (err) return db.rollback(() => res.status(500).json(err));

        let queriesCompleted = 0;
        items.forEach(item => {
          db.query('UPDATE product SET stock = stock - ? WHERE id = ?', [item.qty, item.id], (err) => {
            if (err) return db.rollback(() => res.status(500).json(err));
            
            queriesCompleted++;
            if (queriesCompleted === items.length) {
              db.commit(err => {
                if (err) return db.rollback(() => res.status(500).json(err));
                res.json({ message: 'Transaksi berhasil & stok dikurangi' });
              });
            }
          });
        });
    });
  });
});

app.listen(5000, () => {
  console.log('Backend API berjalan di http://localhost:5000');
});