# 🏆 Gold Investment App

A comprehensive digital gold investment platform built with Flutter, Node.js, React, and PostgreSQL.

## 🌟 Features

### 📱 Mobile App (Flutter)
- **User Authentication**: Secure login/signup with JWT tokens
- **Gold Investment**: Buy, sell, and track gold investments
- **Portfolio Management**: Real-time portfolio tracking
- **SIP Plans**: Systematic Investment Plans for gold
- **KYC Integration**: Know Your Customer verification
- **Push Notifications**: Real-time price alerts and updates
- **Secure Transactions**: Encrypted payment processing

### 🖥️ Admin Panel (React)
- **Dashboard**: Comprehensive analytics and metrics
- **User Management**: User accounts and KYC verification
- **Transaction Monitoring**: Real-time transaction tracking
- **Gold Price Management**: Live price updates and alerts
- **Compliance Tools**: Audit logs and security monitoring
- **Reporting**: Detailed financial reports and analytics

### 🔧 Backend API (Node.js)
- **RESTful API**: Comprehensive API endpoints
- **Authentication**: JWT-based secure authentication
- **Database Management**: PostgreSQL with Knex.js migrations
- **Caching**: Redis for improved performance
- **Payment Integration**: Razorpay payment gateway
- **SMS/Email**: Twilio and Nodemailer integration
- **Security**: Rate limiting, CORS, and data encryption

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Flutter App   │    │  React Admin    │    │   Backend API   │
│   (Mobile)      │◄──►│   (Web Panel)   │◄──►│   (Node.js)     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                    ┌─────────────────┐
                    │   PostgreSQL    │
                    │   (Database)    │
                    └─────────────────┘
                                 │
                    ┌─────────────────┐
                    │     Redis       │
                    │    (Cache)      │
                    └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v18+)
- Flutter SDK (v3.8+)
- Docker & Docker Compose
- PostgreSQL
- Redis

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/sherwynjoel/Digital-gold-app.git
   cd Digital-gold-app
   ```

2. **Start Database Services**
   ```bash
   docker-compose up postgres redis -d
   ```

3. **Setup Backend**
   ```bash
   cd backend
   npm install
   cp env.example .env
   npm run migrate
   npm run dev
   ```

4. **Setup Admin Panel**
   ```bash
   cd admin-panel
   npm install
   npm start
   ```

5. **Setup Flutter App**
   ```bash
   cd frontend
   flutter pub get
   flutter run
   ```

### Using Setup Scripts

For Windows users, use the provided setup scripts:

```bash
# Complete setup
setup.bat

# Start all services
start-dev.bat
```

## 📁 Project Structure

```
gold-investment-app/
├── frontend/                 # Flutter mobile app
│   ├── lib/
│   │   ├── core/            # Core services and utilities
│   │   ├── features/        # Feature modules
│   │   ├── shared/          # Shared components
│   │   └── main.dart
│   ├── assets/              # Images, fonts, animations
│   └── pubspec.yaml
├── backend/                 # Node.js API server
│   ├── src/
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── middleware/      # Express middleware
│   │   ├── config/          # Database and Redis config
│   │   └── server.js
│   ├── migrations/          # Database migrations
│   └── package.json
├── admin-panel/             # React admin dashboard
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Page components
│   │   ├── services/        # API services
│   │   └── App.js
│   └── package.json
├── database/                # Database initialization
│   └── init.sql
├── docker-compose.yml       # Docker services
└── README.md
```

## 🔧 Configuration

### Environment Variables

Create `.env` files in the backend directory:

```env
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=gold_investment
DB_USER=gold_user
DB_PASSWORD=gold_password_2024

# JWT
JWT_SECRET=your_jwt_secret
REFRESH_TOKEN_SECRET=your_refresh_secret

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# External APIs
GOLD_PRICE_API_URL=https://api.metals.live/v1/spot/gold
RAZORPAY_KEY_ID=your_razorpay_key
RAZORPAY_KEY_SECRET=your_razorpay_secret

# SMS/Email (Optional)
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
SMTP_HOST=smtp.gmail.com
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
```

## 📱 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh token
- `POST /api/auth/logout` - User logout

### Gold Investment
- `GET /api/gold/price` - Get current gold price
- `POST /api/gold/buy` - Buy gold
- `POST /api/gold/sell` - Sell gold
- `GET /api/gold/portfolio` - Get user portfolio

### SIP Plans
- `GET /api/sip/plans` - Get available SIP plans
- `POST /api/sip/create` - Create SIP plan
- `PUT /api/sip/:id` - Update SIP plan
- `DELETE /api/sip/:id` - Cancel SIP plan

### Admin
- `GET /api/admin/users` - Get all users
- `GET /api/admin/transactions` - Get all transactions
- `GET /api/admin/analytics` - Get analytics data

## 🛡️ Security Features

- **JWT Authentication**: Secure token-based authentication
- **Data Encryption**: Sensitive data encryption
- **Rate Limiting**: API rate limiting to prevent abuse
- **CORS Protection**: Cross-origin resource sharing protection
- **Input Validation**: Comprehensive input validation
- **Audit Logging**: Complete audit trail
- **KYC Verification**: Know Your Customer compliance

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test

# Flutter tests
cd frontend
flutter test

# Admin panel tests
cd admin-panel
npm test
```

## 📊 Database Schema

The application uses PostgreSQL with the following main tables:
- `users` - User accounts and profiles
- `gold_holdings` - User gold investments
- `transactions` - All financial transactions
- `sip_plans` - Systematic investment plans
- `kyc_documents` - KYC verification documents
- `audit_logs` - Security and compliance logs

## 🚀 Deployment

### Docker Deployment
```bash
docker-compose up -d
```

### Manual Deployment
1. Set up PostgreSQL and Redis
2. Configure environment variables
3. Run database migrations
4. Start backend API
5. Build and serve admin panel
6. Build and deploy Flutter app

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Team

- **Sherwyn Joel** - Full Stack Developer
- **Gold Investment Team** - Development Team

## 📞 Support

For support and questions:
- Create an issue on GitHub
- Contact: sherwynjoel@example.com

## 🔄 Version History

- **v1.0.0** - Initial release with core features
- **v1.1.0** - Added SIP plans and enhanced UI
- **v1.2.0** - Added admin panel and analytics
- **v1.3.0** - Enhanced security and compliance features

---

**Built with ❤️ for digital gold investment**