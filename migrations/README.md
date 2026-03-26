# MongoDB Database Migrations & Data Transfer

This directory contains tools for managing database schema changes (DDL) and performing robust data migrations between instances.

## 1. DDL Migrations (mongosh)

Used for creating collections and indexes before the application starts.

### Using the Helper Script

Run the provided shell script from the project root:

```bash
./scripts/run-migrations.sh [MONGODB_URI]
```

- If `MONGODB_URI` is omitted, it defaults to `mongodb://127.0.0.1:27017/jvlcart`.

### Manual Execution

Alternatively, you can run the script directly using `mongosh`:

```bash
mongosh "mongodb://127.0.0.1:27017/jvlcart" migrations/001_initial_setup.js
```

---

## 2. Data Migration Utility (Node.js)

Used for copying data from an old database to a new one with advanced features like **resume**, **duplicate handling**, and **safety checks**.

### Configuration

1. Open `.env.migration` in the project root.
2. Set your `SOURCE_DB_URI` (Old DB) and `TARGET_DB_URI` (New DB).
3. (Optional) Set `DRY_RUN=true` to test without writing data.

### Running the Utility

From the project root, run:

```bash
node scripts/migrate-data.js
```

### Advanced Features
- **Checkpointing**: In case of failure, the script will resume from where it left off (checks the `_migration_progress` collection in the target DB).
- **Logging**: All actions are logged to `logs/migration.log`.
- **Validation**: Ensures only valid documents are migrated.
- **Upserts**: Safe duplicate handling using `bulkWrite` and `upsert: true`.

---

## Migration Scripts

- `001_initial_setup.js`: Creates the `users`, `products`, and `orders` collections and sets up the required indexes for production performance.

## Rollback Strategy

In case you need to revert the changes made by a migration:

### Manual Rollback (Dangerous - Data Loss)
To completely remove the collections created by `001_initial_setup.js`:
```javascript
db.users.drop()
db.products.drop()
db.orders.drop()
```

### Safe Rollback (Drop Indexes Only)
To only remove the indexes created (preserving data):
```javascript
db.users.dropIndex("email_unique")
db.users.dropIndex("reset_password_token_1")
db.products.dropIndex("category_1")
db.products.dropIndex("price_1")
db.products.dropIndex("user_1")
db.products.dropIndex("ProductSearchIndex")
db.orders.dropIndex("user_1")
db.orders.dropIndex("created_at_-1")
```
