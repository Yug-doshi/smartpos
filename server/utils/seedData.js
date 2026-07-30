const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const connectDB = require('../config/db');

const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Employee = require('../models/Employee');
const Supplier = require('../models/Supplier');
const Inventory = require('../models/Inventory');
const Sale = require('../models/Sale');
const Expense = require('../models/Expense');

const daysAgo = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
};

const buildSaleItem = (product, quantity, discount = 0) => {
  const itemSubtotal = product.price * quantity;
  const gstAmount = (itemSubtotal * product.gstRate) / 100;
  const total = itemSubtotal + gstAmount - discount;

  return {
    product: product._id,
    productName: product.name,
    quantity,
    price: product.price,
    costPrice: product.costPrice,
    gstRate: product.gstRate,
    gstAmount,
    discount,
    total,
  };
};

const createSaleDocument = (invoiceNumber, cashierId, items, createdAt, customerId, payments) => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalGst = items.reduce((sum, item) => sum + item.gstAmount, 0);
  const totalDiscount = items.reduce((sum, item) => sum + item.discount, 0);
  const grandTotal = subtotal + totalGst - totalDiscount;

  return {
    invoiceNumber,
    cashier: cashierId,
    customer: customerId,
    items,
    subtotal,
    totalGst,
    totalDiscount,
    grandTotal,
    payments,
    status: 'completed',
    createdAt,
    updatedAt: createdAt,
  };
};

async function seed() {
  await connectDB();

  await Promise.all([
    Sale.deleteMany({}),
    Inventory.deleteMany({}),
    Expense.deleteMany({}),
    Employee.deleteMany({}),
    Customer.deleteMany({}),
    Supplier.deleteMany({}),
    Product.deleteMany({}),
    Category.deleteMany({}),
    User.deleteMany({}),
  ]);

  const users = await User.create([
    {
      name: 'Aarav Mehta',
      email: 'superadmin@smartpos.demo',
      password: 'password123',
      role: 'super_admin',
      phone: '9876500001',
    },
    {
      name: 'Riya Kapoor',
      email: 'owner@smartpos.demo',
      password: 'password123',
      role: 'business_owner',
      phone: '9876500002',
    },
    {
      name: 'Kabir Sharma',
      email: 'manager@smartpos.demo',
      password: 'password123',
      role: 'store_manager',
      phone: '9876500003',
    },
    {
      name: 'Nisha Verma',
      email: 'cashier@smartpos.demo',
      password: 'password123',
      role: 'cashier',
      phone: '9876500004',
    },
    {
      name: 'Ishan Rao',
      email: 'inventory@smartpos.demo',
      password: 'password123',
      role: 'inventory_manager',
      phone: '9876500005',
    },
    {
      name: 'Meera Jain',
      email: 'accounts@smartpos.demo',
      password: 'password123',
      role: 'accountant',
      phone: '9876500006',
    },
  ]);

  const userByRole = Object.fromEntries(users.map((user) => [user.role, user]));

  await Employee.create([
    {
      user: userByRole.store_manager._id,
      employeeId: 'EMP-1001',
      department: 'Store Operations',
      designation: 'Store Manager',
      salary: 42000,
      joiningDate: daysAgo(420),
      phone: userByRole.store_manager.phone,
      address: { city: 'Bengaluru', state: 'Karnataka', pincode: '560001' },
    },
    {
      user: userByRole.cashier._id,
      employeeId: 'EMP-1002',
      department: 'Billing',
      designation: 'Cashier',
      salary: 22000,
      joiningDate: daysAgo(260),
      phone: userByRole.cashier.phone,
      address: { city: 'Bengaluru', state: 'Karnataka', pincode: '560001' },
    },
    {
      user: userByRole.inventory_manager._id,
      employeeId: 'EMP-1003',
      department: 'Inventory',
      designation: 'Inventory Manager',
      salary: 28000,
      joiningDate: daysAgo(310),
      phone: userByRole.inventory_manager.phone,
      address: { city: 'Bengaluru', state: 'Karnataka', pincode: '560001' },
    },
    {
      user: userByRole.accountant._id,
      employeeId: 'EMP-1004',
      department: 'Finance',
      designation: 'Accountant',
      salary: 35000,
      joiningDate: daysAgo(350),
      phone: userByRole.accountant.phone,
      address: { city: 'Bengaluru', state: 'Karnataka', pincode: '560001' },
    },
  ]);

  const categories = await Category.create([
    { name: 'Beverages', description: 'Cold drinks, juices, and water' },
    { name: 'Snacks', description: 'Impulse and packaged snack items' },
    { name: 'Personal Care', description: 'Daily hygiene and self-care goods' },
    { name: 'Household', description: 'Cleaning and home utility products' },
    { name: 'Dairy', description: 'Milk, yogurt, butter, and related items' },
  ]);

  const categoryMap = Object.fromEntries(categories.map((category) => [category.name, category]));

  const suppliers = await Supplier.create([
    {
      name: 'Rahul Sethi',
      company: 'FreshCart Distributors',
      email: 'rahul@freshcart.demo',
      phone: '9123456701',
      gstin: '29ABCDE1234F1Z5',
      address: { city: 'Bengaluru', state: 'Karnataka', pincode: '560045' },
    },
    {
      name: 'Anita Desai',
      company: 'Urban Retail Supply',
      email: 'anita@urbanretail.demo',
      phone: '9123456702',
      gstin: '29PQRSX5678L1Z8',
      address: { city: 'Bengaluru', state: 'Karnataka', pincode: '560078' },
    },
    {
      name: 'Harsh Gupta',
      company: 'Prime FMCG Partners',
      email: 'harsh@primefmcg.demo',
      phone: '9123456703',
      gstin: '29LMNOP4321R1Z2',
      address: { city: 'Mysuru', state: 'Karnataka', pincode: '570001' },
    },
  ]);

  const products = await Product.create([
    {
      name: 'Mineral Water 1L',
      sku: 'BEV-1001',
      barcode: '890100100001',
      category: categoryMap.Beverages._id,
      price: 20,
      costPrice: 12,
      gstRate: 5,
      stock: 28,
      lowStockThreshold: 25,
      unit: 'bottle',
    },
    {
      name: 'Orange Juice 500ml',
      sku: 'BEV-1002',
      barcode: '890100100002',
      category: categoryMap.Beverages._id,
      price: 65,
      costPrice: 40,
      gstRate: 12,
      stock: 42,
      lowStockThreshold: 12,
      unit: 'bottle',
    },
    {
      name: 'Potato Chips Classic',
      sku: 'SNK-2001',
      barcode: '890100200001',
      category: categoryMap.Snacks._id,
      price: 30,
      costPrice: 18,
      gstRate: 12,
      stock: 16,
      lowStockThreshold: 15,
      unit: 'pack',
    },
    {
      name: 'Salted Cashews 200g',
      sku: 'SNK-2002',
      barcode: '890100200002',
      category: categoryMap.Snacks._id,
      price: 180,
      costPrice: 120,
      gstRate: 12,
      stock: 24,
      lowStockThreshold: 10,
      unit: 'pack',
    },
    {
      name: 'Hand Wash 250ml',
      sku: 'PER-3001',
      barcode: '890100300001',
      category: categoryMap['Personal Care']._id,
      price: 90,
      costPrice: 55,
      gstRate: 18,
      stock: 12,
      lowStockThreshold: 14,
      unit: 'bottle',
    },
    {
      name: 'Shampoo Sachet Pack',
      sku: 'PER-3002',
      barcode: '890100300002',
      category: categoryMap['Personal Care']._id,
      price: 55,
      costPrice: 32,
      gstRate: 18,
      stock: 36,
      lowStockThreshold: 18,
      unit: 'pack',
    },
    {
      name: 'Floor Cleaner 1L',
      sku: 'HOU-4001',
      barcode: '890100400001',
      category: categoryMap.Household._id,
      price: 145,
      costPrice: 90,
      gstRate: 18,
      stock: 18,
      lowStockThreshold: 10,
      unit: 'bottle',
    },
    {
      name: 'Dishwash Liquid 500ml',
      sku: 'HOU-4002',
      barcode: '890100400002',
      category: categoryMap.Household._id,
      price: 110,
      costPrice: 70,
      gstRate: 18,
      stock: 9,
      lowStockThreshold: 12,
      unit: 'bottle',
    },
    {
      name: 'Milk 1L',
      sku: 'DAI-5001',
      barcode: '890100500001',
      category: categoryMap.Dairy._id,
      price: 58,
      costPrice: 46,
      gstRate: 5,
      stock: 20,
      lowStockThreshold: 18,
      unit: 'packet',
    },
    {
      name: 'Greek Yogurt Cup',
      sku: 'DAI-5002',
      barcode: '890100500002',
      category: categoryMap.Dairy._id,
      price: 48,
      costPrice: 30,
      gstRate: 5,
      stock: 14,
      lowStockThreshold: 16,
      unit: 'cup',
    },
    {
      name: 'Butter 500g',
      sku: 'DAI-5003',
      barcode: '890100500003',
      category: categoryMap.Dairy._id,
      price: 255,
      costPrice: 205,
      gstRate: 12,
      stock: 7,
      lowStockThreshold: 8,
      unit: 'pack',
    },
    {
      name: 'Instant Coffee 100g',
      sku: 'BEV-1003',
      barcode: '890100100003',
      category: categoryMap.Beverages._id,
      price: 165,
      costPrice: 110,
      gstRate: 18,
      stock: 30,
      lowStockThreshold: 10,
      unit: 'jar',
    },
  ]);

  const productMap = Object.fromEntries(products.map((product) => [product.sku, product]));

  suppliers[0].products = [
    productMap['BEV-1001']._id,
    productMap['BEV-1002']._id,
    productMap['DAI-5001']._id,
  ];
  suppliers[1].products = [
    productMap['SNK-2001']._id,
    productMap['SNK-2002']._id,
    productMap['PER-3001']._id,
    productMap['PER-3002']._id,
  ];
  suppliers[2].products = [
    productMap['HOU-4001']._id,
    productMap['HOU-4002']._id,
    productMap['DAI-5002']._id,
    productMap['DAI-5003']._id,
    productMap['BEV-1003']._id,
  ];
  await Promise.all(suppliers.map((supplier) => supplier.save()));

  const customers = await Customer.create([
    {
      name: 'Priya Nair',
      email: 'priya.nair@example.com',
      phone: '9811111101',
      loyaltyPoints: 84,
      totalPurchases: 6,
      totalSpent: 8420,
      createdBy: userByRole.business_owner._id,
    },
    {
      name: 'Aditya Kulkarni',
      email: 'aditya.kulkarni@example.com',
      phone: '9811111102',
      loyaltyPoints: 42,
      totalPurchases: 4,
      totalSpent: 4260,
      createdBy: userByRole.store_manager._id,
    },
    {
      name: 'Sana Khan',
      email: 'sana.khan@example.com',
      phone: '9811111103',
      loyaltyPoints: 23,
      totalPurchases: 2,
      totalSpent: 2320,
      createdBy: userByRole.cashier._id,
    },
    {
      name: 'Vikram Joshi',
      email: 'vikram.joshi@example.com',
      phone: '9811111104',
      loyaltyPoints: 0,
      totalPurchases: 0,
      totalSpent: 0,
      createdBy: userByRole.cashier._id,
    },
  ]);

  await Inventory.create([
    {
      product: productMap['BEV-1001']._id,
      type: 'stock_in',
      quantity: 80,
      reason: 'Initial stock',
      supplier: suppliers[0]._id,
      purchasePrice: 12,
      reference: 'PO-1001',
      createdBy: userByRole.inventory_manager._id,
      createdAt: daysAgo(20),
      updatedAt: daysAgo(20),
    },
    {
      product: productMap['SNK-2001']._id,
      type: 'stock_in',
      quantity: 60,
      reason: 'Initial stock',
      supplier: suppliers[1]._id,
      purchasePrice: 18,
      reference: 'PO-1002',
      createdBy: userByRole.inventory_manager._id,
      createdAt: daysAgo(18),
      updatedAt: daysAgo(18),
    },
    {
      product: productMap['PER-3001']._id,
      type: 'stock_in',
      quantity: 30,
      reason: 'Initial stock',
      supplier: suppliers[1]._id,
      purchasePrice: 55,
      reference: 'PO-1003',
      createdBy: userByRole.inventory_manager._id,
      createdAt: daysAgo(16),
      updatedAt: daysAgo(16),
    },
    {
      product: productMap['HOU-4002']._id,
      type: 'stock_out',
      quantity: 5,
      reason: 'Damaged stock',
      reference: 'ADJ-204',
      createdBy: userByRole.inventory_manager._id,
      createdAt: daysAgo(3),
      updatedAt: daysAgo(3),
    },
  ]);

  await Expense.create([
    {
      title: 'Store Rent',
      amount: 55000,
      category: 'rent',
      description: 'Main retail outlet monthly rent',
      createdBy: userByRole.accountant._id,
      date: daysAgo(22),
      createdAt: daysAgo(22),
      updatedAt: daysAgo(22),
    },
    {
      title: 'Electricity Bill',
      amount: 9400,
      category: 'utilities',
      description: 'Monthly electricity charges',
      createdBy: userByRole.accountant._id,
      date: daysAgo(16),
      createdAt: daysAgo(16),
      updatedAt: daysAgo(16),
    },
    {
      title: 'Digital Ad Spend',
      amount: 12000,
      category: 'marketing',
      description: 'Meta and search campaigns',
      createdBy: userByRole.business_owner._id,
      date: daysAgo(12),
      createdAt: daysAgo(12),
      updatedAt: daysAgo(12),
    },
    {
      title: 'POS Paper Rolls',
      amount: 2200,
      category: 'office_supplies',
      description: 'Billing printer consumables',
      createdBy: userByRole.store_manager._id,
      date: daysAgo(7),
      createdAt: daysAgo(7),
      updatedAt: daysAgo(7),
    },
    {
      title: 'Equipment Repair',
      amount: 4800,
      category: 'maintenance',
      description: 'Barcode scanner repair',
      createdBy: userByRole.accountant._id,
      date: daysAgo(4),
      createdAt: daysAgo(4),
      updatedAt: daysAgo(4),
    },
  ]);

  const sales = [
    createSaleDocument(
      'INV-20260610-0001',
      userByRole.cashier._id,
      [
        buildSaleItem(productMap['BEV-1001'], 4),
        buildSaleItem(productMap['SNK-2001'], 2),
      ],
      daysAgo(19),
      customers[0]._id,
      [{ method: 'upi', amount: 145 }],
    ),
    createSaleDocument(
      'INV-20260612-0002',
      userByRole.cashier._id,
      [
        buildSaleItem(productMap['PER-3001'], 2),
        buildSaleItem(productMap['HOU-4001'], 1),
      ],
      daysAgo(17),
      customers[1]._id,
      [{ method: 'card', amount: 392.35 }],
    ),
    createSaleDocument(
      'INV-20260615-0003',
      userByRole.cashier._id,
      [
        buildSaleItem(productMap['DAI-5001'], 3),
        buildSaleItem(productMap['DAI-5002'], 2),
        buildSaleItem(productMap['SNK-2002'], 1, 10),
      ],
      daysAgo(14),
      customers[2]._id,
      [{ method: 'cash', amount: 468.5 }],
    ),
    createSaleDocument(
      'INV-20260618-0004',
      userByRole.cashier._id,
      [
        buildSaleItem(productMap['BEV-1003'], 1),
        buildSaleItem(productMap['SNK-2001'], 3),
        buildSaleItem(productMap['BEV-1002'], 2),
      ],
      daysAgo(11),
      customers[0]._id,
      [
        { method: 'cash', amount: 150 },
        { method: 'upi', amount: 178.2 },
      ],
    ),
    createSaleDocument(
      'INV-20260621-0005',
      userByRole.cashier._id,
      [
        buildSaleItem(productMap['HOU-4002'], 2),
        buildSaleItem(productMap['PER-3002'], 2),
      ],
      daysAgo(8),
      null,
      [{ method: 'card', amount: 389.4 }],
    ),
    createSaleDocument(
      'INV-20260624-0006',
      userByRole.cashier._id,
      [
        buildSaleItem(productMap['DAI-5003'], 1),
        buildSaleItem(productMap['DAI-5001'], 2),
      ],
      daysAgo(5),
      customers[1]._id,
      [{ method: 'upi', amount: 392.06 }],
    ),
    createSaleDocument(
      'INV-20260627-0007',
      userByRole.cashier._id,
      [
        buildSaleItem(productMap['SNK-2001'], 4),
        buildSaleItem(productMap['BEV-1001'], 3),
        buildSaleItem(productMap['BEV-1002'], 1),
      ],
      daysAgo(2),
      customers[2]._id,
      [{ method: 'cash', amount: 263.8 }],
    ),
    createSaleDocument(
      'INV-20260629-0008',
      userByRole.cashier._id,
      [
        buildSaleItem(productMap['PER-3001'], 1),
        buildSaleItem(productMap['HOU-4001'], 1),
        buildSaleItem(productMap['BEV-1001'], 2),
      ],
      daysAgo(0),
      customers[0]._id,
      [
        { method: 'cash', amount: 100 },
        { method: 'card', amount: 213.1 },
      ],
    ),
  ];

  await Sale.insertMany(sales);

  console.log('Sample users:');
  users.forEach((user) => {
    console.log(`- ${user.role}: ${user.email} / password123`);
  });

  console.log('Seed completed successfully.');
  process.exit(0);
}

seed().catch((error) => {
  console.error(`Seed failed: ${error.message}`);
  process.exit(1);
});
