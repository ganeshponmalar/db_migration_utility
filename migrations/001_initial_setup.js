// MongoDB Migration Script: 001_initial_setup.js
// Purpose: Create collections and indexes for jvlcart database (Production Ready)

const dbName = 'jvlcart';
const db = db.getSiblingDB(dbName);

print(`--- Starting Migration: ${dbName} ---`);

/**
 * Helper to safely create a collection with validation
 */
function safeCreateCollection(name) {
    const collections = db.getCollectionNames();
    if (!collections.includes(name)) {
        print(`Creating collection: ${name}...`);
        db.createCollection(name, {
            validationLevel: "moderate",
            validationAction: "warn"
        });
    } else {
        print(`Collection already exists: ${name}`);
    }
}

/**
 * Helper to safely create an index
 */
function safeCreateIndex(collectionName, keys, options = {}) {
    const collection = db.getCollection(collectionName);
    const existingIndexes = collection.getIndexes().map(idx => idx.name);

    // Generate a default name if not provided (simplified logic similar to MongoDB)
    const indexName = options.name || Object.keys(keys).map(k => `${k}_${keys[k]}`).join('_');

    if (!existingIndexes.includes(indexName)) {
        print(`Creating index on ${collectionName}: ${indexName}...`);
        collection.createIndex(keys, options);
    } else {
        print(`Index already exists on ${collectionName}: ${indexName}`);
    }
}

// --- Setup Collections ---
safeCreateCollection('users');
safeCreateCollection('products');
safeCreateCollection('orders');

// --- Setup Indexes: users ---
safeCreateIndex('users', { email: 1 }, { unique: true, name: 'email_unique' });
safeCreateIndex('users', { resetPasswordToken: 1 }, { name: 'reset_password_token_1' });

// --- Setup Indexes: products ---
safeCreateIndex('products', { category: 1 }, { name: 'category_1' });
safeCreateIndex('products', { price: 1 }, { name: 'price_1' });
safeCreateIndex('products', { user: 1 }, { name: 'user_1' });
safeCreateIndex('products',
    { name: 'text', description: 'text' },
    { name: 'ProductSearchIndex' }
);

// --- Setup Indexes: orders ---
safeCreateIndex('orders', { user: 1 }, { name: 'user_1' });
safeCreateIndex('orders', { createdAt: -1 }, { name: 'created_at_-1' });

print(`--- Migration Completed Successfully ---`);

