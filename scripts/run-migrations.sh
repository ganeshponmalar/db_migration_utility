#!/bin/bash

# Script to run MongoDB migrations using mongosh
# Usage: ./scripts/run-migrations.sh [MONGODB_URI]

MONGO_URI=${1:-"mongodb://127.0.0.1:27017/jvlcart"}

echo "Running migrations against: $MONGO_URI"

# Run the migration script
mongosh "$MONGO_URI" migrations/001_initial_setup.js

if [ $? -eq 0 ]; then
    echo "Migrations applied successfully!"
else
    echo "Error applying migrations."
    exit 1
fi