import { createPool } from './index.ts';

export async function runMigration() {
  console.log('[Migration] Starting DB Schema Migration...');
  const pool = createPool();

  try {
    // 1. Add missing columns to transactions table
    console.log('[Migration] Updating transactions table...');
    await pool.query(`
      ALTER TABLE transactions 
      ADD COLUMN IF NOT EXISTS order_status text DEFAULT 'AWAITING_PAYMENT' NOT NULL,
      ADD COLUMN IF NOT EXISTS auction_cycle integer DEFAULT 1 NOT NULL;
    `);

    // 2. Add missing columns to bids table
    console.log('[Migration] Updating bids table...');
    await pool.query(`
      ALTER TABLE bids 
      ADD COLUMN IF NOT EXISTS auction_cycle integer DEFAULT 1 NOT NULL,
      ADD COLUMN IF NOT EXISTS status text DEFAULT 'ACTIVE' NOT NULL,
      ADD COLUMN IF NOT EXISTS withdrawn_at timestamp,
      ADD COLUMN IF NOT EXISTS withdrawal_reason text;
    `);

    // 2b. Add auction_cycle to auto_bid_configs and wallet_holds
    await pool.query(`
      ALTER TABLE auto_bid_configs
      ADD COLUMN IF NOT EXISTS auction_cycle integer DEFAULT 1 NOT NULL;
    `);
    await pool.query(`
      ALTER TABLE wallet_holds
      ADD COLUMN IF NOT EXISTS auction_cycle integer DEFAULT 1 NOT NULL;
    `);

    // 3. Add missing columns to listings table
    console.log('[Migration] Updating listings table...');
    await pool.query(`
      ALTER TABLE listings 
      ADD COLUMN IF NOT EXISTS location_name text,
      ADD COLUMN IF NOT EXISTS latitude double precision,
      ADD COLUMN IF NOT EXISTS longitude double precision,
      ADD COLUMN IF NOT EXISTS auction_cycle integer DEFAULT 1 NOT NULL,
      ADD COLUMN IF NOT EXISTS relist_count integer DEFAULT 0 NOT NULL,
      ADD COLUMN IF NOT EXISTS last_relisted_at timestamp,
      ADD COLUMN IF NOT EXISTS deactivated_at timestamp,
      ADD COLUMN IF NOT EXISTS deactivated_by text,
      ADD COLUMN IF NOT EXISTS moderated_by text,
      ADD COLUMN IF NOT EXISTS moderated_at timestamp,
      ADD COLUMN IF NOT EXISTS moderation_notes text,
      ADD COLUMN IF NOT EXISTS deleted_at timestamp,
      ADD COLUMN IF NOT EXISTS deleted_by text,
      ADD COLUMN IF NOT EXISTS deletion_reason text,
      ADD COLUMN IF NOT EXISTS updated_at timestamp DEFAULT now() NOT NULL;
    `);

    // 3b. Create listing_cycles table for relisting & auction cycle history
    console.log('[Migration] Creating listing_cycles table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS listing_cycles (
        id text PRIMARY KEY,
        listing_id text NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
        cycle_number integer NOT NULL,
        seller_id text NOT NULL REFERENCES users(id),
        starting_price numeric(14,2) NOT NULL,
        reserve_price numeric(14,2),
        buy_now_price numeric(14,2),
        final_price numeric(14,2) NOT NULL,
        bid_count integer DEFAULT 0 NOT NULL,
        highest_bidder_id text,
        highest_bidder_name text,
        outcome text NOT NULL,
        start_time timestamp NOT NULL,
        end_time timestamp NOT NULL,
        relisted_at timestamp,
        relisted_by text,
        relisted_by_role text,
        notes text,
        created_at timestamp DEFAULT now() NOT NULL
      );
    `);

    // 4. Add missing columns to notifications table
    console.log('[Migration] Updating notifications table...');
    await pool.query(`
      ALTER TABLE notifications 
      ADD COLUMN IF NOT EXISTS title text,
      ADD COLUMN IF NOT EXISTS listing_id text,
      ADD COLUMN IF NOT EXISTS transaction_id text,
      ADD COLUMN IF NOT EXISTS deduplication_key text UNIQUE;
    `);

    // 5. Create email_outbox table
    console.log('[Migration] Creating email_outbox table...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS email_outbox (
        id text PRIMARY KEY,
        user_id text REFERENCES users(id),
        recipient_email text NOT NULL,
        email_type text NOT NULL,
        listing_id text REFERENCES listings(id) ON DELETE SET NULL,
        subject text NOT NULL,
        html_content text NOT NULL,
        text_content text NOT NULL,
        deduplication_key text UNIQUE NOT NULL,
        status text DEFAULT 'PENDING' NOT NULL,
        attempts integer DEFAULT 0 NOT NULL,
        last_error text,
        next_attempt_at timestamp DEFAULT now() NOT NULL,
        provider_message_id text,
        created_at timestamp DEFAULT now() NOT NULL,
        sent_at timestamp
      );
    `);

    console.log('[Migration] DB Schema Migration completed successfully!');
  } catch (err) {
    console.error('[Migration Error]:', err);
  } finally {
    await pool.end();
  }
}

// Run directly if invoked directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runMigration();
}

