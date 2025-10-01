-- Gold Investment App Database Initialization
-- This script creates the initial database structure

-- Create database if it doesn't exist
-- Note: This will be run by the PostgreSQL container

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Set timezone
SET timezone = 'UTC';

-- Create initial admin user (will be handled by migrations)
-- This is just a placeholder for any initial data needed
