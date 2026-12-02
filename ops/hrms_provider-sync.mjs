#!/usr/bin/env node
// rigor: small — standalone CLI driver to pull & sync NorthstarOps's hrms_provider HR org tree into Tvastar
// Usage:
//   DATABASE_URL="postgres://tvastar_app:...@...:5432/tvastar_prod?sslmode=require" \
//   hrms_provider_CLIENT_ID="..." hrms_provider_CLIENT_SECRET="..." hrms_provider_DATASET_KEY="..." \
//   node ops/hrms_provider-sync.mjs

import { createDbPool, pullAndSynchrms_providerToDb } from '../packages/db/dist/index.js';

const databaseUrl = process.env['DATABASE_URL']?.trim();
const clientId = process.env['hrms_provider_CLIENT_ID']?.trim();
const clientSecret = process.env['hrms_provider_CLIENT_SECRET']?.trim();
const datasetKey = process.env['hrms_provider_DATASET_KEY']?.trim();
const baseUrl = process.env['hrms_provider_BASE_URL']?.trim() || 'https://NorthstarOps.hrms_provider.in';
const allowedDomains = (process.env['AUTH_ALLOWED_DOMAINS'] ?? 'tvastar.invalid,ops.example.invalid')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

if (!databaseUrl || !clientId || !clientSecret || !datasetKey) {
  process.stderr.write(
    'Usage: DATABASE_URL=... hrms_provider_CLIENT_ID=... hrms_provider_CLIENT_SECRET=... hrms_provider_DATASET_KEY=... node ops/hrms_provider-sync.mjs\n',
  );
  process.exit(2);
}

const pool = createDbPool({
  connectionString: databaseUrl,
  max: 2,
  statementTimeoutMs: 30_000,
  applicationName: 'tvastar-hrms_provider-cli',
  sslMode: process.env['PGSSLMODE'],
});

try {
  const summary = await pullAndSynchrms_providerToDb(
    pool,
    {
      baseUrl,
      clientId,
      clientSecret,
      datasetKey,
      allowedEmailDomains: allowedDomains,
    },
    { originCode: 9903 },
  );
  // Emit PII-free summary counts
  process.stdout.write(
    `${JSON.stringify({
      ok: true,
      total_feed_rows: summary.totalFeedRows,
      active_feed_rows: summary.activeFeedRows,
      mapped_staff_count: summary.mappedStaffCount,
      upserted_users: summary.upsertedUsers,
      inserted_role_grants: summary.insertedRoleGrants,
      deactivated_users: summary.deactivatedUsers,
      breaker_skipped_deactivation: summary.breakerSkippedDeactivation,
      subtree_counts: summary.subtreeCounts,
      unprovisioned_personal_email_count: summary.unprovisionedPersonalEmailReportees.length,
    })}\n`,
  );
} finally {
  await pool.end();
}
