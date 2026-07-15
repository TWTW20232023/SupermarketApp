const express = require('express');
const mysql = require('mysql2');
const multer = require('multer');
const app = express();
// Set up multer for file uploads
// Multer is an object from the multer library
// disksStorage is a method from multer object
// We call multer.disksStorage(..) and pass in one argument: A CONFIGURATION OBJECT
// Config object has two keys, destination and filename
const storage = multer.diskStorage({
  // Tells multer where to save files
    destination: function (req, file, cb) {
        cb(null, 'public/images'); 
    },
    // Tells multer what to name each file. 
    // We use Date.now() to generate a unique timestamp for each file,
    // and append the original filename to it. (optional)
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname); // Generate a unique filename
    }
});
// Creates multer instance wtith our storage object that we created.
const upload = multer({ storage: storage });

// Create MySQL connection
const connection = mysql.createConnection({
    host: 'c237-asyraf-mysql.mysql.database.azure.com',
    user: 'c237_007',
    password: 'c237007@2026!',
    database: 'c237_supermarketapp_team3',
    port: 3306
});
connection.connect((err) => {
    if (err) {
    console.error('Error connecting to MySQL:', err);
    return;
    } 
    console.log('Connected to MySQL database');
});
// Set up view engine
app.set('view engine', 'ejs');
// enable static files
// This configures Express to serve static files 
// (like CSS, JavaScript, images) from the 'public' directory, 
// which can be replaced with any root directory.
app.use(express.static('public'));
// enable form procesing
app.use(express.urlencoded({ 
    extended: false 
}));
// Define routes
// index.ejs
app.get('/', (req, res) => {
    const sql = 'SELECT * FROM products';
    // Fetch data from MySQL
    connection.query(sql, (error, results) => {
        if (error){
            console.error('Database query error:', error.message);
            return res.send('Error Retrieving products');
        }
        // Render HTML page with data
        res.render('index', { products: results });
    });
});
// product.ejs
app.get('/product/:id', (req, res) => {
  const productId = req.params.id;
  const sql = 'SELECT * FROM products WHERE productId = ?';
  // Fetch data from MySQL based on product ID
  connection.query(sql, [productId], (error, results) => {
    if (error) {
      console.error('Database query error:', error.message);
      return res.status(500).render('error', { 
        message: 'Something went wrong while retrieving the product.' 
      });
    }

    if (results.length > 0) {
      return res.render('product', { product: results[0] });
    }

    // No product matched this ID
    res.status(404).render('error', { 
      message: `Product with ID ${productId} not found.` 
    });
  });
});
// addProduct.ejs
app.get('/addProduct', (req, res) => {
  res.render('addProduct');
});
// Product Form Submission
app.post('/addProduct', upload.single('image'), (req, res) => {
  // Extract product data from the request body
  const { name, quantity, price } = req.body;
  let image;
  if (req.file) {
    image = req.file.filename; // Save only the filename
  } else {
    image = null; // Handle the case where no image is uploaded
  }
  // Basic validation before touching the database
  if (!name || !quantity || !price) {
    return res.status(400).render('addProduct', { 
      error: 'Please fill in all required fields.' 
    });
  }

  const sql = 'INSERT INTO products (productName, quantity, price, image) VALUES (?, ?, ?, ?)';
  // Insert the new product into the database
  connection.query(sql, [name, quantity, price, image], (error, results) => {
    if (error) {
      console.error('Error adding product:', error.message);
      return res.status(500).render('error', { 
        message: 'Something went wrong while adding the product.' 
      });
    }

    res.redirect('/');
  });
});
// editProduct.ejs
app.get('/editProduct/:id', (req,res) => {
  const productId = req.params.id;
  const sql = 'SELECT * FROM products WHERE productId = ?';
  // Fetch data from MySQL based on the product ID
  connection.query( sql , [productId], (error, results) => {
    if (error) {
      console.error('Database query error:', error.message); 
      return res.send('Error retrieving product by ID'); 
    }
    // Check if any product with the given ID was found
    if (results.length > 0) {
      // Render HTML page with the product data
      res.render('editProduct', { product: results[0] });
    } else {
      // If no product with the given ID was found, render a 404 page or handle it accordingly
      res.send('Product not found');
    }
  });
});
// Product Edit Form Submission
app.post('/editProduct/:id', upload.single('image'), (req, res) => {
  const productId = req.params.id;
  // Extract product data from the request body
  const { name, quantity, price } = req.body;
  const sql = 'UPDATE products SET productName = ? , quantity = ?, price = ? WHERE productId = ?';
  // Insert the new product into the database
  connection.query( sql , [name, quantity, price, productId], (error, results) => {
    if (error) {
      // Handle any error that occurs during the database operation
      console.error("Error updating product:", error);
      res.send('Error updating product');
    } else {
      // Send a success response
      res.redirect('/');
    }
  });
});
// deleteProduct.ejs
app.get('/deleteProduct/:id', (req, res) => {
  const productId = req.params.id;
  const sql = 'DELETE FROM products WHERE productId = ?';
  connection.query( sql , [productId], (error, results) => {
    if (error) {
      // Handle any error that occurs during the database operation
      console.error("Error deleting product:", error);
      res.send('Error deleting product');
    } else {
      // Send a success response
      res.redirect('/');
    }
  });
});
// Start the server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port http://localhost:${PORT}`))