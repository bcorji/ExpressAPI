
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// In-memory product storage
let products = [
  {
    id: 1,
    name: 'Product 1',
    price: 10.99,
    description: 'This is product 1',
    producer: 'Producer 1',
    category: 'Electronics',
    brand: 'Example Brand',
    stock: 25,
    sku: 'PRD-001',
    imageUrl: 'https://example.com/product-1.jpg',
    rating: 4.5,
    discount: 10,
    color: 'Black',
    size: 'Medium',
    createdAt: '2026-12-25'
  }
];

// Helper: Find product by ID
const findProduct = (id) => {
  return products.find(product => product.id === id);
};

// Helper: Validate product ID
const validateId = (id) => {
  const productId = Number(id);
  return Number.isInteger(productId) && productId > 0
    ? productId
    : null;
};

// Helper: Validate product data
const validateProduct = (data, partial = false) => {
  const errors = [];

  const allowedFields = [
    'name', 'price', 'description', 'producer',
    'category', 'brand', 'stock', 'sku',
    'imageUrl', 'rating', 'discount', 'color', 'size'
  ];

  const has = (field) =>
    Object.prototype.hasOwnProperty.call(data, field);

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return ['Request body must be a valid object'];
  }

  const unknownFields = Object.keys(data).filter(
    field => !allowedFields.includes(field)
  );

  if (unknownFields.length) {
    errors.push(`Unknown fields: ${unknownFields.join(', ')}`);
  }

  if (!partial && (!has('name') || !has('price'))) {
    errors.push('Name and price are required');
  }

  if (has('name') &&
      (typeof data.name !== 'string' || !data.name.trim())) {
    errors.push('Name must be a non-empty string');
  }

  if (has('price') &&
      (typeof data.price !== 'number' ||
       !Number.isFinite(data.price) || data.price < 0)) {
    errors.push('Price must be a non-negative number');
  }

  if (has('stock') &&
      (!Number.isInteger(data.stock) || data.stock < 0)) {
    errors.push('Stock must be a non-negative integer');
  }

  if (has('rating') &&
      (typeof data.rating !== 'number' ||
       data.rating < 0 || data.rating > 5)) {
    errors.push('Rating must be between 0 and 5');
  }

  if (has('discount') &&
      (typeof data.discount !== 'number' ||
       data.discount < 0 || data.discount > 100)) {
    errors.push('Discount must be between 0 and 100');
  }

  const stringFields = [
    'description', 'producer', 'category', 'brand',
    'sku', 'imageUrl', 'color', 'size'
  ];

  for (const field of stringFields) {
    if (has(field) && typeof data[field] !== 'string') {
      errors.push(`${field} must be a string`);
    }
  }

  return errors;
};

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to the Product API',
    endpoints: {
      getAllProducts: 'GET /products',
      getProduct: 'GET /products/:id',
      createProduct: 'POST /products',
      updateProduct: 'PUT /products/:id',
      deleteProduct: 'DELETE /products/:id'
    }
  });
});

// GET: Retrieve all products
app.get('/products', (req, res) => {
  res.status(200).json({
    success: true,
    count: products.length,
    data: products
  });
});

// GET: Retrieve a single product
app.get('/products/:id', (req, res) => {
  const id = validateId(req.params.id);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: 'Invalid product ID'
    });
  }

  const product = findProduct(id);

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found'
    });
  }

  res.status(200).json({
    success: true,
    data: product
  });
});

// POST: Create a new product
app.post('/products', (req, res) => {
  const errors = validateProduct(req.body);

  if (errors.length) {
    return res.status(400).json({
      success: false,
      errors
    });
  }

  const newProduct = {
    id: products.length
      ? Math.max(...products.map(p => p.id)) + 1
      : 1,
    ...req.body,
    name: req.body.name.trim(),
    createdAt: new Date().toISOString()
  };

  products.push(newProduct);

  res.status(201).json({
    success: true,
    message: 'Product created successfully',
    data: newProduct
  });
});

// PUT: Update an existing product
app.put('/products/:id', (req, res) => {
  const id = validateId(req.params.id);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: 'Invalid product ID'
    });
  }

  const product = findProduct(id);

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found'
    });
  }

  const errors = validateProduct(req.body);

  if (errors.length) {
    return res.status(400).json({
      success: false,
      errors
    });
  }

  const updatedProduct = {
    ...product,
    ...req.body,
    name: req.body.name.trim(),
    id: product.id,
    createdAt: product.createdAt
  };

  products = products.map(p =>
    p.id === id ? updatedProduct : p
  );

  res.status(200).json({
    success: true,
    message: 'Product updated successfully',
    data: updatedProduct
  });
});

// PATCH: Partially update an existing product
app.patch('/products/:id', (req, res) => {
  const id = validateId(req.params.id);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: 'Invalid product ID'
    });
  }

  const product = findProduct(id);

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found'
    });
  }

  const errors = validateProduct(req.body, true);

  if (errors.length || Object.keys(req.body).length === 0) {
    return res.status(400).json({
      success: false,
      errors: errors.length ? errors : ['Request body cannot be empty']
    });
  }

  const updatedProduct = {
    ...product,
    ...req.body,
    name: req.body.name !== undefined
      ? req.body.name.trim()
      : product.name,
    id: product.id,
    createdAt: product.createdAt
  };

  products = products.map(p =>
    p.id === id ? updatedProduct : p
  );

  res.status(200).json({
    success: true,
    message: 'Product updated successfully',
    data: updatedProduct
  });
});

// DELETE: Remove a product
app.delete('/products/:id', (req, res) => {
  const id = validateId(req.params.id);

  if (!id) {
    return res.status(400).json({
      success: false,
      message: 'Invalid product ID'
    });
  }

  const product = findProduct(id);

  if (!product) {
    return res.status(404).json({
      success: false,
      message: 'Product not found'
    });
  }

  products = products.filter(p => p.id !== id);

  res.status(204).end();
});

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);

  res.status(500).json({
    success: false,
    message: 'Internal server error'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
