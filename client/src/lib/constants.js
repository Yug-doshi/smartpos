export const ROLE_GROUPS = {
  all: [
    'super_admin',
    'business_owner',
    'store_manager',
    'cashier',
    'inventory_manager',
    'accountant',
  ],
  billing: ['super_admin', 'business_owner', 'store_manager', 'cashier'],
  catalog: ['super_admin', 'business_owner', 'store_manager', 'inventory_manager'],
  admin: ['super_admin', 'business_owner', 'store_manager'],
  finance: ['super_admin', 'business_owner', 'store_manager', 'accountant'],
  ai: ['super_admin', 'business_owner', 'store_manager', 'inventory_manager'],
};

export const USER_ROLE_OPTIONS = [
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'business_owner', label: 'Business Owner' },
  { value: 'store_manager', label: 'Store Manager' },
  { value: 'cashier', label: 'Cashier' },
  { value: 'inventory_manager', label: 'Inventory Manager' },
  { value: 'accountant', label: 'Accountant' },
];

export const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'upi', label: 'UPI' },
];

export const GST_OPTIONS = [0, 5, 12, 18, 28];

export const EXPENSE_CATEGORY_OPTIONS = [
  { value: 'rent', label: 'Rent' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'salary', label: 'Salary' },
  { value: 'inventory', label: 'Inventory' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'transport', label: 'Transport' },
  { value: 'food', label: 'Food' },
  { value: 'office_supplies', label: 'Office Supplies' },
  { value: 'other', label: 'Other' },
];

export const REPORT_GROUP_OPTIONS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

export const AI_STARTER_QUESTIONS = [
  "Why did today's sales decrease?",
  'Which products should I restock this week?',
  'What should I promote to increase average order value?',
  "Predict next week's sales and busiest day.",
];
