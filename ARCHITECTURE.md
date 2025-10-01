# Gold Investment App - Architecture Overview

## System Architecture

The Gold Investment App follows a modern microservices architecture with the following components:

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Flutter App   │    │   Admin Panel   │    │   Mobile App    │
│   (Web/Desktop) │    │   (React)       │    │   (iOS/Android) │
└─────────┬───────┘    └─────────┬───────┘    └─────────┬───────┘
          │                      │                      │
          └──────────────────────┼──────────────────────┘
                                 │
                    ┌─────────────▼─────────────┐
                    │      API Gateway          │
                    │      (Express.js)         │
                    └─────────────┬─────────────┘
                                  │
                    ┌─────────────▼─────────────┐
                    │     Business Logic        │
                    │     (Node.js Services)    │
                    └─────────────┬─────────────┘
                                  │
          ┌───────────────────────┼───────────────────────┐
          │                       │                       │
┌─────────▼─────────┐    ┌────────▼────────┐    ┌────────▼────────┐
│   PostgreSQL      │    │      Redis       │    │   External APIs │
│   (Primary DB)    │    │     (Cache)      │    │  (Gold Prices,  │
│                   │    │                  │    │   KYC, Payment) │
└───────────────────┘    └──────────────────┘    └─────────────────┘
```

## Technology Stack

### Frontend (Flutter)
- **Framework**: Flutter 3.0+
- **State Management**: Riverpod
- **Navigation**: GoRouter
- **HTTP Client**: Dio
- **Local Storage**: Hive
- **Authentication**: Local Auth (Biometric)
- **Charts**: FL Chart
- **UI Components**: Material Design 3

### Backend (Node.js)
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: PostgreSQL with Knex.js
- **Cache**: Redis
- **Authentication**: JWT
- **Validation**: Joi
- **Logging**: Winston
- **File Upload**: Multer
- **Security**: Helmet, Rate Limiting

### Database Schema

#### Core Tables
- `users` - User accounts and profiles
- `kyc_documents` - KYC verification documents
- `gold_holdings` - User gold holdings
- `transactions` - All gold transactions
- `sip_plans` - SIP investment plans
- `gold_prices` - Historical gold prices
- `price_alerts` - User price alerts

#### Key Relationships
- Users have one-to-many KYC documents
- Users have one-to-one gold holdings
- Users have one-to-many transactions
- Users have one-to-many SIP plans
- Users have one-to-many price alerts

### External Integrations

#### Payment Gateway
- **Razorpay**: Primary payment processor
- **UPI Autopay**: For SIP investments
- **Bank Transfer**: For large transactions

#### KYC Services
- **Signzy**: Document verification
- **IDfy**: Identity verification
- **Aadhaar API**: Government verification

#### Gold Price APIs
- **GoldAPI.io**: Real-time gold prices
- **Backup APIs**: Multiple price sources

#### Communication
- **Twilio**: SMS notifications
- **Firebase**: Push notifications
- **Email**: Transactional emails

## Security Architecture

### Authentication & Authorization
- **JWT Tokens**: Stateless authentication
- **Refresh Tokens**: Long-lived session management
- **PIN/Biometric**: Additional security layer
- **Device Binding**: Prevent unauthorized access

### Data Protection
- **AES-256 Encryption**: Sensitive data at rest
- **TLS/SSL**: Data in transit
- **Hashing**: Password and PIN storage
- **Input Validation**: Prevent injection attacks

### API Security
- **Rate Limiting**: Prevent abuse
- **CORS**: Cross-origin protection
- **Helmet**: Security headers
- **Input Sanitization**: XSS prevention

## Scalability Considerations

### Horizontal Scaling
- **Load Balancer**: Distribute traffic
- **Database Sharding**: Partition data
- **Microservices**: Independent scaling
- **CDN**: Static asset delivery

### Performance Optimization
- **Redis Caching**: Reduce database load
- **Connection Pooling**: Database efficiency
- **Image Optimization**: Fast loading
- **Lazy Loading**: Reduce initial load

### Monitoring & Logging
- **Application Logs**: Winston logging
- **Error Tracking**: Centralized error handling
- **Performance Metrics**: Response time monitoring
- **Health Checks**: Service availability

## Deployment Architecture

### Development Environment
```
Local Machine
├── Flutter App (Hot Reload)
├── Node.js Backend (Nodemon)
├── PostgreSQL (Local)
└── Redis (Local)
```

### Production Environment
```
Cloud Infrastructure
├── Load Balancer
├── App Servers (Multiple)
├── Database Cluster (Primary + Replica)
├── Redis Cluster
├── File Storage (S3/CloudFlare)
└── CDN
```

### Containerization
- **Docker**: Application containers
- **Docker Compose**: Local development
- **Kubernetes**: Production orchestration
- **Health Checks**: Container monitoring

## Data Flow

### User Registration Flow
1. User enters mobile number
2. OTP sent via SMS
3. OTP verification
4. PIN setup
5. KYC document upload
6. Account activation

### Gold Purchase Flow
1. User selects amount
2. Price calculation
3. Payment processing
4. Gold allocation
5. Holdings update
6. Confirmation notification

### SIP Investment Flow
1. User sets up SIP plan
2. UPI Autopay mandate
3. Scheduled execution
4. Automatic gold purchase
5. Holdings update
6. Transaction notification

## Compliance & Regulations

### Financial Regulations
- **SEBI Guidelines**: Investment regulations
- **RBI Compliance**: Payment regulations
- **GST Handling**: Tax calculations
- **TDS Compliance**: Large transactions

### Data Privacy
- **GDPR Compliance**: Data protection
- **Data Retention**: Policy implementation
- **User Consent**: Privacy controls
- **Data Portability**: Export capabilities

### Audit & Reporting
- **Transaction Logs**: Complete audit trail
- **Vault Reconciliation**: Daily reports
- **Compliance Reports**: Regulatory reporting
- **User Activity**: Security monitoring

## Future Enhancements

### Phase 2 Features
- **Digital Gold Exchange**: P2P trading
- **Fractional Jewellery**: Installment purchases
- **Crypto Integration**: Tokenized gold
- **Multi-asset Support**: Silver, platinum

### Technical Improvements
- **GraphQL API**: Flexible data fetching
- **Real-time Updates**: WebSocket integration
- **Machine Learning**: Price prediction
- **Blockchain**: Immutable records

### Scalability Enhancements
- **Microservices**: Service decomposition
- **Event Sourcing**: Event-driven architecture
- **CQRS**: Command Query separation
- **Message Queues**: Async processing

## Development Guidelines

### Code Organization
- **Feature-based Structure**: Modular design
- **Clean Architecture**: Separation of concerns
- **SOLID Principles**: Maintainable code
- **Design Patterns**: Reusable solutions

### Testing Strategy
- **Unit Tests**: Individual components
- **Integration Tests**: API endpoints
- **E2E Tests**: Complete user flows
- **Performance Tests**: Load testing

### CI/CD Pipeline
- **Automated Testing**: Quality gates
- **Code Quality**: Linting and formatting
- **Security Scanning**: Vulnerability checks
- **Deployment**: Automated releases

This architecture provides a solid foundation for building a scalable, secure, and maintainable gold investment platform.