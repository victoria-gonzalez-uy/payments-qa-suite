#!/bin/sh
set -e

cd /server/apps/backend

echo "Running database migrations..."
npx medusa db:migrate

echo "Creating admin user..."
npx medusa user -e "$ADMIN_EMAIL" -p "$ADMIN_PASSWORD" || echo "Admin user already exists, continuing..."

echo "Seeding demo products..."
npx medusa exec ./src/scripts/seed-demo-products.ts || echo "Seed failed, continuing..."

echo "Starting Medusa backend..."
npm run dev