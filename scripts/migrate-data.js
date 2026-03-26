/**
 * MongoDB Data Migration Utility
 * Features: Resume/Checkpoint, Duplicate Handling, Persistent Logging, Connectivity Safety
 */

const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load migration config
dotenv.config({ path: path.join(__dirname, '../.env.migration') });

const {
    SOURCE_DB_URI,
    TARGET_DB_URI,
    BATCH_SIZE = 100,
    DRY_RUN = 'false'
} = process.env;

const LOG_FILE = path.join(__dirname, '../logs/migration.log');
const isDryRun = DRY_RUN === 'true';

// Helper: Persistent Logging
function log(message, level = 'INFO') {
    const timestamp = new Date().toISOString();
    const logLine = `[${timestamp}] [${level}] ${message}\n`;
    console.log(logLine.trim());
    fs.appendFileSync(LOG_FILE, logLine);
}

// Helper: Validation
function validateDocument(collectionName, doc) {
    if (collectionName === 'users' && !doc.email) return false;
    if (collectionName === 'products' && !doc.name) return false;
    return true;
}

async function startMigration() {
    log('--- Starting Data Migration ---');
    if (isDryRun) log('RUNNING IN DRY RUN MODE - No data will be written', 'WARN');

    // 1. Safety Check
    if (SOURCE_DB_URI === TARGET_DB_URI) {
        log('Source and Target databases cannot be the same!', 'ERROR');
        process.exit(1);
    }

    let sourceConn, targetConn;
    try {
        log('Connecting to Source DB...');
        sourceConn = await mongoose.createConnection(SOURCE_DB_URI).asPromise();

        log('Connecting to Target DB...');
        targetConn = await mongoose.createConnection(TARGET_DB_URI).asPromise();

        const collectionsToMigrate = ['users', 'products', 'orders'];
        const metadataColl = targetConn.collection('_migration_progress');

        for (const collName of collectionsToMigrate) {
            log(`Processing collection: ${collName}...`);

            const sourceColl = sourceConn.collection(collName);
            const targetColl = targetConn.collection(collName);

            // Resume/Checkpoint Check
            const progress = await metadataColl.findOne({ collection: collName });
            const lastId = progress ? progress.lastId : null;

            let query = {};
            if (lastId) {
                log(`Resuming ${collName} from ID: ${lastId}`);
                query = { _id: { $gt: lastId } };
            }

            const cursor = sourceColl.find(query).sort({ _id: 1 });
            let count = 0;
            let batch = [];

            while (await cursor.hasNext()) {
                const doc = await cursor.next();

                // Validation
                if (!validateDocument(collName, doc)) {
                    log(`Skipping invalid document in ${collName} (ID: ${doc._id})`, 'WARN');
                    continue;
                }

                batch.push({
                    replaceOne: {
                        filter: { _id: doc._id },
                        replacement: doc,
                        upsert: true
                    }
                });

                if (batch.length >= parseInt(BATCH_SIZE)) {
                    if (!isDryRun) {
                        await targetColl.bulkWrite(batch);
                        await metadataColl.updateOne(
                            { collection: collName },
                            { $set: { lastId: doc._id, updatedAt: new Date() } },
                            { upsert: true }
                        );
                    }
                    count += batch.length;
                    log(`Migrated ${count} documents in ${collName}...`);
                    batch = [];
                }
            }

            // Final batch flush
            if (batch.length > 0) {
                if (!isDryRun) {
                    await targetColl.bulkWrite(batch);
                    const lastDoc = batch[batch.length - 1].replaceOne.replacement;
                    await metadataColl.updateOne(
                        { collection: collName },
                        { $set: { lastId: lastDoc._id, updatedAt: new Date() } },
                        { upsert: true }
                    );
                }
                count += batch.length;
                log(`Finished ${collName}. Total: ${count}`);
            }
        }

        log('--- Migration Completed Successfully ---');
    } catch (error) {
        log(`Migration failed: ${error.message}`, 'ERROR');
        console.error(error);
    } finally {
        if (sourceConn) await sourceConn.close();
        if (targetConn) await targetConn.close();
        process.exit(0);
    }
}

startMigration();
