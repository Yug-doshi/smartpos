# Smart Cloud POS

Smart Cloud POS is a full-stack retail and inventory management system built for modern stores, supermarkets, and small businesses. It combines a React-based frontend with an Express/MongoDB backend to provide role-based access, point-of-sale billing, stock management, supplier/customer handling, expenses, reports, and AI-powered business insights.

## 1. Overview

This project is designed as a practical business management application with the following capabilities:

- User authentication and authorization
- Role-based access for admins, managers, cashiers, inventory staff, and finance users
- Point-of-sale billing workflow with GST calculations and multiple payment methods
- Product catalog, categories, and inventory tracking
- Customer, supplier, employee, and expense management
- Dashboard statistics and reporting
- AI-based analytics using Google Gemini for business insights

## 2. Features

### Authentication & User Management
- Login, logout, password reset, profile retrieval
- Role-based access control using JWT and protected routes
- Demo seed users for local testing

### Dashboard
- Daily sales and monthly revenue overview
- Product and customer counts
- Low stock alerts
- Recent transactions
- Top-selling products
- Last 7 days sales trend
- Monthly expense summary

### Point of Sale (POS)
- Create sales transactions
- Validate payment totals against grand totals
- Generate invoice numbers
- Apply GST and discounts
- Reduce stock after successful sale
- Update customer loyalty points

### Catalog & Inventory
- Manage categories and products
- Track stock levels and low-stock thresholds
- Inventory updates and stock visibility
- Supplier-related purchasing support

### Customers, Suppliers & Employees
- CRUD-style management for customers, suppliers, and employees
- Role associations and employee profile information

### Expenses & Reports
- Record business expenses by category
- Generate sales summaries and reports
- Support daily/weekly/monthly reporting flows

### AI Analytics
- Analyze sales performance trends
- Answer business questions using real store data
- Provide AI insights when a Gemini API key is configured

## 3. Tech Stack

### Frontend
- React 18
- Vite
- React Router DOM
- Tailwind CSS
- Chart.js + react-chartjs-2
- Axios
- React Hot Toast
- React Icons
- React To Print

### Backend
- Node.js
- Express.js
- MongoDB + Mongoose
- JSON Web Token (JWT)
- bcryptjs for password hashing
- Cloudinary for file handling
- Nodemailer for password reset emails
- Google GenAI SDK for AI features
- ExcelJS / PDFKit for reporting-related functionality

## 4. Project Structure

```text
smart-cloud-pos/
├── client/                  # React frontend
│   ├── src/
│   │   ├── components/      # Shared UI components
│   │   ├── context/         # Auth/theme context
│   │   ├── lib/             # Constants, helpers, formatters
│   │   ├── pages/           # Dashboard, POS, auth, products, reports, etc.
│   │   ├── services/        # API service modules
│   │   ├── App.jsx          # Route definitions
│   │   └── main.jsx         # App entry
│   ├── package.json
│   └── vite.config.js
├── server/                  # Express backend
│   ├── config/              # DB and cloudinary config
│   ├── controllers/         # Request handlers
│   ├── middleware/          # Auth, validation, upload, error handling
│   ├── models/              # MongoDB/Mongoose schemas
│   ├── routes/              # API routing
│   ├── utils/               # Token, email, seed, helpers
│   ├── server.js            # Application entry point
│   └── package.json
├── .env.example             # Example environment configuration
└── README.md                # Project documentation
```

## 5. Prerequisites

Before running the application, make sure you have:

- Node.js 18+ installed
- npm or yarn
- A MongoDB instance (MongoDB Atlas or local MongoDB)
- Optional: Cloudinary account for media uploads
- Optional: Google Gemini API key for AI analytics

## 6. Installation

### Clone the repository

```bash
git clone <repository-url>
cd summer_intern
```

### Install dependencies

#### Backend
```bash
cd server
npm install
```

#### Frontend
```bash
cd ../client
npm install
```

## 7. Environment Configuration

Create a backend environment file at:

```bash
server/.env
```

Use the values from [.env.example](.env.example) as a template. At minimum, configure:

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

Optional configuration for full feature support:

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
GEMINI_API_KEY=your_gemini_api_key
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

## 8. Running the Application

### Start the backend server

```bash
cd server
npm run dev
```

The backend API will start on:

- http://localhost:5000
- Health check endpoint: http://localhost:5000/api/health

### Start the frontend

In a new terminal:

```bash
cd client
npm run dev
```

The frontend will typically run at:

- http://localhost:5173

## 9. Seed Demo Data

The project includes a seed script that populates the database with sample users, categories, products, customers, suppliers, employees, inventory data, expenses, and sales.

Run:

```bash
cd server
npm run seed
```

This will create demo accounts such as:

- superadmin@smartpos.demo / password123
- owner@smartpos.demo / password123
- manager@smartpos.demo / password123
- cashier@smartpos.demo / password123
- inventory@smartpos.demo / password123
- accounts@smartpos.demo / password123

> Demo accounts are intended for local development and testing only.

## 10. Main API Routes

The backend exposes REST API routes under `/api`:

- Authentication
  - `POST /api/auth/login`
  - `POST /api/auth/logout`
  - `POST /api/auth/forgot-password`
  - `PUT /api/auth/reset-password/:token`
  - `GET /api/auth/me`

- Dashboard
  - `GET /api/dashboard`

- Products
  - `GET /api/products`
  - `POST /api/products`
  - `PUT /api/products/:id`
  - `DELETE /api/products/:id`

- Categories
  - `GET /api/categories`
  - `POST /api/categories`

- Customers
  - `GET /api/customers`
  - `POST /api/customers`

- Sales
  - `POST /api/sales`
  - `GET /api/sales`
  - `GET /api/sales/:id`

- Reports / Expenses / Inventory / Suppliers / Employees
  - Various CRUD and reporting endpoints are available through their respective routes

- AI
  - `POST /api/ai/analyze`
  - `GET /api/ai/sales-analysis`

## 11. Usage Guide

### Login
1. Start both frontend and backend servers.
2. Open the frontend in your browser.
3. Sign in with one of the seeded demo accounts or register a new user if authorized.

### Use POS
1. Navigate to the POS page.
2. Select products and quantities.
3. Choose a payment method.
4. Complete the transaction.

### Manage Inventory
1. Use the inventory and product pages to update stock.
2. Set low-stock thresholds to receive visibility on alerts.
3. Review dashboard metrics for quick decisions.

### Use AI Analytics
1. Ensure `GEMINI_API_KEY` is configured.
2. Open the AI analytics section from the main navigation.
3. Ask business-related questions to receive AI-generated insights.

## 12. Notes and Recommendations

- Keep your `.env` values private and never commit secrets to version control.
- For production use, configure proper CORS origins and secure MongoDB access.
- The AI features degrade gracefully if the Gemini API key is missing.
- The seeded demo credentials are intended for local development only.

## 13. License

This project is intended for educational and internal business-use purposes. Adjust licensing terms as needed before production deployment.
