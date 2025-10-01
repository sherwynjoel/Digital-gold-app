# Gold Investment App - Setup Guide

This guide will help you set up and run the Gold Investment App on your local machine.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **Flutter** (v3.0 or higher)
- **PostgreSQL** (v13 or higher)
- **Redis** (v6 or higher)
- **Docker** (optional, for containerized setup)
- **Git**

## Quick Start with Docker

The easiest way to get started is using Docker Compose:

```bash
# Clone the repository
git clone <repository-url>
cd gold-investment-app

# Start all services
docker-compose up -d

# Check if services are running
docker-compose ps
```

This will start:
- PostgreSQL database on port 5432
- Redis cache on port 6379
- Backend API on port 3000
- Admin panel on port 3001

## Manual Setup

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Copy environment file
cp env.example .env

# Edit .env file with your configuration
nano .env

# Run database migrations
npm run migrate

# Start the development server
npm run dev
```

### 2. Database Setup

```bash
# Create PostgreSQL database
createdb gold_investment

# Run migrations
cd backend
npm run migrate

# (Optional) Seed the database
npm run seed
```

### 3. Flutter App Setup

```bash
# Navigate to frontend directory
cd frontend

# Get Flutter dependencies
flutter pub get

# Run the app
flutter run
```

## Environment Configuration

### Backend Environment Variables

Create a `.env` file in the `backend` directory:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=gold_investment
DB_USER=postgres
DB_PASSWORD=your_password

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=24h
REFRESH_TOKEN_SECRET=your_refresh_token_secret_here

# Encryption
ENCRYPTION_KEY=your_32_character_encryption_key_here

# Third-party API Keys
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=your_twilio_phone_number

# Gold Price API
GOLD_PRICE_API_KEY=your_gold_price_api_key
GOLD_PRICE_API_URL=https://api.goldapi.io/api/XAU/INR
```

### Flutter Configuration

Update `frontend/lib/core/config/app_config.dart` with your API endpoints:

```dart
static const String baseUrl = 'http://localhost:3000/api';
```

## API Documentation

### Authentication Endpoints

- `POST /api/auth/register` - Register new user
- `POST /api/auth/verify-otp` - Verify OTP
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout

### User Endpoints

- `GET /api/user/profile` - Get user profile
- `PUT /api/user/profile` - Update user profile
- `POST /api/user/pin` - Set PIN
- `GET /api/user/holdings` - Get gold holdings
- `GET /api/user/portfolio` - Get portfolio summary

### Gold Endpoints

- `GET /api/gold/prices` - Get current gold prices
- `GET /api/gold/prices/historical` - Get historical prices
- `POST /api/gold/calculate` - Calculate gold amount
- `POST /api/gold/alerts` - Create price alert

### Transaction Endpoints

- `POST /api/transactions/buy` - Buy gold
- `POST /api/transactions/sell` - Sell gold
- `GET /api/transactions` - Get user transactions
- `GET /api/transactions/:id` - Get transaction details

## Testing

### Backend Tests

```bash
cd backend
npm test
```

### Flutter Tests

```bash
cd frontend
flutter test
```

## Deployment

### Production Environment

1. Set up production database
2. Configure environment variables
3. Build and deploy backend
4. Build and deploy Flutter app
5. Set up monitoring and logging

### Docker Deployment

```bash
# Build production images
docker-compose -f docker-compose.prod.yml build

# Deploy to production
docker-compose -f docker-compose.prod.yml up -d
```

## Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Check PostgreSQL is running
   - Verify database credentials
   - Ensure database exists

2. **Redis Connection Error**
   - Check Redis is running
   - Verify Redis configuration

3. **Flutter Build Error**
   - Run `flutter clean`
   - Run `flutter pub get`
   - Check Flutter version compatibility

4. **API Connection Error**
   - Verify backend is running
   - Check API endpoint configuration
   - Check network connectivity

### Logs

- Backend logs: `backend/logs/`
- Docker logs: `docker-compose logs [service-name]`

## Development Guidelines

### Code Style

- Backend: ESLint + Prettier
- Flutter: Dart formatting + linting

### Git Workflow

1. Create feature branch
2. Make changes
3. Write tests
4. Submit pull request

### Database Migrations

```bash
# Create new migration
cd backend
npx knex migrate:make migration_name

# Run migrations
npm run migrate

# Rollback migration
npx knex migrate:rollback
```

## Support

For issues and questions:
- Create an issue in the repository
- Check the documentation
- Contact the development team

## License

This project is proprietary and confidential.
