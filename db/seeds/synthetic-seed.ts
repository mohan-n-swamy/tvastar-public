// rigor: small (leaf worker under repo-root .rigor.md)
import { createHash } from 'node:crypto';
import type { PoolClient } from 'pg';
import { createDbPool, withWorkerTx } from '../../packages/db/src/index.js';

export const SYNTHETIC_SEED_REFUSED_EXIT_CODE = 78 as const;

export function assertSyntheticSeedAllowed(env: NodeJS.ProcessEnv = process.env): void {
  const tvastarEnv = (env.TVASTAR_ENV ?? 'dev').trim().toLowerCase();
  const allowed = env.ALLOW_SYNTHETIC_SEED === 'true';

  if (tvastarEnv === 'production' || !allowed) {
    throw new Error(
      `SYNTHETIC_SEED_REFUSED: requires TVASTAR_ENV !== 'production' (got "${tvastarEnv}") AND ALLOW_SYNTHETIC_SEED === 'true' (got "${env.ALLOW_SYNTHETIC_SEED ?? ''}")`,
    );
  }
}

function sha256Hex(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

function deterministicUuid(tag: string): string {
  const hex = sha256Hex(`tvastar-syn-uuid:${tag}`);
  // RFC 4122 v4-shaped deterministic UUID for upload_key idempotency (not file_blob.id PK, which uses PG 18 uuidv7())
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

async function ensureZone(
  client: PoolClient,
  zoneCode: string,
  name: string,
  extraFields: Record<string, unknown>,
): Promise<string> {
  const res = await client.query<{ id: string }>(
    `INSERT INTO tvastar.zone (zone_code, name, active, extra_fields_json)
     VALUES ($1, $2, true, $3::jsonb)
     ON CONFLICT (zone_code) DO UPDATE
       SET name = EXCLUDED.name,
           extra_fields_json = EXCLUDED.extra_fields_json
     RETURNING id::text AS id`,
    [zoneCode, name, JSON.stringify(extraFields)],
  );
  const row = res.rows[0];
  if (!row) {
    throw new Error(`Failed to upsert synthetic zone ${zoneCode}`);
  }
  return row.id;
}

async function ensureCity(
  client: PoolClient,
  cityCode: string,
  name: string,
  zoneId: string,
  extraFields: Record<string, unknown>,
): Promise<string> {
  const existing = await client.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.city WHERE city_code = $1 AND active = true LIMIT 1`,
    [cityCode],
  );
  if (existing.rows[0]) {
    await client.query(
      `UPDATE tvastar.city
          SET zone_id = $2::bigint,
              extra_fields_json = $3::jsonb
        WHERE id = $1::bigint`,
      [existing.rows[0].id, zoneId, JSON.stringify(extraFields)],
    );
    return existing.rows[0].id;
  }

  const inserted = await client.query<{ id: string }>(
    `INSERT INTO tvastar.city (zone_id, city_code, name, active, extra_fields_json)
     VALUES ($1::bigint, $2, $3, true, $4::jsonb)
     RETURNING id::text AS id`,
    [zoneId, cityCode, name, JSON.stringify(extraFields)],
  );
  const row = inserted.rows[0];
  if (!row) {
    throw new Error(`Failed to insert synthetic city ${cityCode}`);
  }
  return row.id;
}

async function ensureCluster(
  client: PoolClient,
  cityId: string,
  clusterCode: string,
  name: string,
  storeManagerUserId: string | null,
  extraFields: Record<string, unknown>,
): Promise<string> {
  const res = await client.query<{ id: string }>(
    `INSERT INTO tvastar.cluster (city_id, cluster_code, name, store_manager_user_id, active, extra_fields_json)
     VALUES ($1::bigint, $2, $3, $4::bigint, true, $5::jsonb)
     ON CONFLICT (city_id, cluster_code) DO UPDATE
       SET name = EXCLUDED.name,
           store_manager_user_id = EXCLUDED.store_manager_user_id,
           extra_fields_json = EXCLUDED.extra_fields_json
     RETURNING id::text AS id`,
    [cityId, clusterCode, name, storeManagerUserId, JSON.stringify(extraFields)],
  );
  const row = res.rows[0];
  if (!row) {
    throw new Error(`Failed to upsert synthetic cluster ${clusterCode}`);
  }
  return row.id;
}

async function ensureVendorCompany(
  client: PoolClient,
  kindCode: 9731 | 9732,
  legalName: string,
  gstin: string,
  extraFields: Record<string, unknown>,
): Promise<string> {
  const existing = await client.query<{ id: string }>(
    `SELECT id::text AS id
       FROM tvastar.vendor_company
      WHERE lower(btrim(legal_name)) = lower(btrim($1))
        AND active = true
      LIMIT 1`,
    [legalName],
  );
  if (existing.rows[0]) {
    return existing.rows[0].id;
  }

  const inserted = await client.query<{ id: string }>(
    `INSERT INTO tvastar.vendor_company (kind_code, legal_name, gstin, active, extra_fields_json)
     VALUES ($1::smallint, $2, $3, true, $4::jsonb)
     RETURNING id::text AS id`,
    [kindCode, legalName, gstin, JSON.stringify(extraFields)],
  );
  const row = inserted.rows[0];
  if (!row) {
    throw new Error(`Failed to insert synthetic vendor ${legalName}`);
  }
  return row.id;
}

interface SyntheticUserSpec {
  readonly key: string;
  readonly email: string;
  readonly displayName: string;
  readonly isOutside: boolean;
  readonly vendorCompanyId: string | null;
  readonly managerKey: string | null;
  readonly roleCode: number;
  readonly zoneId?: string | null;
  readonly cityId?: string | null;
  readonly clusterId?: string | null;
  readonly department: string;
}

async function ensureUser(
  client: PoolClient,
  spec: SyntheticUserSpec,
  managerId: string | null,
): Promise<string> {
  if (!spec.email.endsWith('.invalid')) {
    throw new Error(`Synthetic email must use RFC 2606 .invalid domain: ${spec.email}`);
  }

  const emailCi = spec.email.trim().toLowerCase();
  const extraFields = {
    synthetic: true,
    seed_layer: 2,
    department: spec.department,
    role_tag: `R${spec.roleCode}`,
  };

  const existing = await client.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.app_user WHERE email_ci = $1 AND active = true LIMIT 1`,
    [emailCi],
  );
  if (existing.rows[0]) {
    await client.query(
      `UPDATE tvastar.app_user
          SET display_name = $2,
              reporting_manager_id = $3::bigint,
              extra_fields_json = $4::jsonb
        WHERE id = $1::bigint`,
      [existing.rows[0].id, spec.displayName, managerId, JSON.stringify(extraFields)],
    );
    return existing.rows[0].id;
  }

  const inserted = await client.query<{ id: string }>(
    `INSERT INTO tvastar.app_user (
       email_ci,
       display_name,
       is_outside,
       vendor_company_id,
       reporting_manager_id,
       active,
       extra_fields_json
     ) VALUES ($1, $2, $3, $4::bigint, $5::bigint, true, $6::jsonb)
     RETURNING id::text AS id`,
    [
      emailCi,
      spec.displayName,
      spec.isOutside,
      spec.vendorCompanyId,
      managerId,
      JSON.stringify(extraFields),
    ],
  );
  const row = inserted.rows[0];
  if (!row) {
    throw new Error(`Failed to insert synthetic user ${emailCi}`);
  }
  return row.id;
}

async function ensureRoleGrant(
  client: PoolClient,
  userId: string,
  roleCode: number,
  scope: { zoneId?: string | null; cityId?: string | null; clusterId?: string | null },
  grantedBy: string | null,
): Promise<void> {
  const zoneId = scope.zoneId ?? null;
  const cityId = scope.cityId ?? null;
  const clusterId = scope.clusterId ?? null;

  const existing = await client.query<{ id: string }>(
    `SELECT id::text AS id
       FROM tvastar.user_role_grant
      WHERE user_id = $1::bigint
        AND role_code = $2::smallint
        AND COALESCE(zone_id, 0) = COALESCE($3::bigint, 0)
        AND COALESCE(city_id, 0) = COALESCE($4::bigint, 0)
        AND COALESCE(cluster_id, 0) = COALESCE($5::bigint, 0)
        AND revoked_at IS NULL
      LIMIT 1`,
    [userId, roleCode, zoneId, cityId, clusterId],
  );
  if (existing.rows[0]) {
    return;
  }

  await client.query(
    `INSERT INTO tvastar.user_role_grant (user_id, role_code, zone_id, city_id, cluster_id, granted_by)
     VALUES ($1::bigint, $2::smallint, $3::bigint, $4::bigint, $5::bigint, $6::bigint)`,
    [userId, roleCode, zoneId, cityId, clusterId, grantedBy],
  );
}

async function ensureStoreAssignment(
  client: PoolClient,
  userId: string,
  storeId: string,
  roleCode: number,
  poTypeCode: number | null,
  assignedBy: string,
): Promise<void> {
  const existing = await client.query<{ id: string }>(
    `SELECT id::text AS id
       FROM tvastar.user_store_assignment
      WHERE user_id = $1::bigint
        AND store_id = $2::bigint
        AND role_code = $3::smallint
        AND COALESCE(po_type_code, 0) = COALESCE($4::smallint, 0)
        AND revoked_at IS NULL
      LIMIT 1`,
    [userId, storeId, roleCode, poTypeCode],
  );
  if (existing.rows[0]) {
    return;
  }

  await client.query(
    `INSERT INTO tvastar.user_store_assignment (user_id, store_id, role_code, po_type_code, assigned_by)
     VALUES ($1::bigint, $2::bigint, $3::smallint, $4::smallint, $5::bigint)`,
    [userId, storeId, roleCode, poTypeCode, assignedBy],
  );
}

async function ensureFileBlob(
  client: PoolClient,
  input: {
    uploadKeyTag: string;
    originalFilename: string;
    mime: string;
    sizeBytes: number;
    artifactKindCode: number;
    storeId: string | null;
    cityId: string | null;
    isCommercial: boolean;
    vendorCompanyId: string | null;
    uploadedBy: string;
  },
): Promise<string> {
  const uploadKey = deterministicUuid(input.uploadKeyTag);
  const existing = await client.query<{ id: string }>(
    `SELECT id::text AS id FROM tvastar.file_blob WHERE upload_key = $1::uuid LIMIT 1`,
    [uploadKey],
  );
  if (existing.rows[0]) {
    return existing.rows[0].id;
  }

  const inserted = await client.query<{ id: string }>(
    `INSERT INTO tvastar.file_blob (
       sha256,
       mime,
       size_bytes,
       original_filename,
       upload_key,
       artifact_kind_code,
       capture_source_code,
       store_id,
       city_id,
       is_commercial,
       vendor_company_id,
       uploaded_by
     ) VALUES (
       $1, $2, $3::bigint, $4, $5::uuid, $6::smallint, 9302::smallint,
       $7::bigint, $8::bigint, $9, $10::bigint, $11::bigint
     )
     RETURNING id::text AS id`,
    [
      sha256Hex(input.uploadKeyTag),
      input.mime,
      input.sizeBytes,
      input.originalFilename,
      uploadKey,
      input.artifactKindCode,
      input.storeId,
      input.cityId,
      input.isCommercial,
      input.vendorCompanyId,
      input.uploadedBy,
    ],
  );
  const row = inserted.rows[0];
  if (!row) {
    throw new Error(`Failed to insert synthetic file_blob ${input.uploadKeyTag}`);
  }
  return row.id;
}

const SYNTHETIC_ITEMS: ReadonlyArray<{
  readonly code: string;
  readonly poType: number;
  readonly unit: string;
  readonly spec: string;
  readonly ratePaise: bigint;
  readonly vendor: 'civil' | 'hvac';
}> = [
  { code: 'SYN-CIV-001', poType: 9101, unit: 'sqft', spec: 'Synthetic gypsum partition wall 100mm', ratePaise: 145000n, vendor: 'civil' },
  { code: 'SYN-CIV-002', poType: 9101, unit: 'sqft', spec: 'Synthetic vitrified clinical floor tile 600x600', ratePaise: 120000n, vendor: 'civil' },
  { code: 'SYN-CIV-003', poType: 9101, unit: 'sqft', spec: 'Synthetic gypsum false ceiling with framing', ratePaise: 95000n, vendor: 'civil' },
  { code: 'SYN-CIV-004', poType: 9101, unit: 'sqft', spec: 'Synthetic acrylic emulsion clinical paint 2 coats', ratePaise: 32000n, vendor: 'civil' },
  { code: 'SYN-CIV-005', poType: 9101, unit: 'nos', spec: 'Synthetic toughened glass entrance door 12mm', ratePaise: 2450000n, vendor: 'civil' },
  { code: 'SYN-CIV-006', poType: 9101, unit: 'nos', spec: 'Synthetic phlebotomy workstation counter laminate', ratePaise: 3100000n, vendor: 'civil' },
  { code: 'SYN-CIV-007', poType: 9101, unit: 'nos', spec: 'Synthetic reception desk with branding panel', ratePaise: 2850000n, vendor: 'civil' },
  { code: 'SYN-CIV-008', poType: 9101, unit: 'rmt', spec: 'Synthetic concealed copper electrical wiring 2.5 sqmm', ratePaise: 42000n, vendor: 'civil' },
  { code: 'SYN-CIV-009', poType: 9101, unit: 'nos', spec: 'Synthetic 8-way TPN distribution board with RCCB', ratePaise: 850000n, vendor: 'civil' },
  { code: 'SYN-CIV-010', poType: 9101, unit: 'nos', spec: 'Synthetic 18W recessed LED clinical panel light', ratePaise: 95000n, vendor: 'civil' },
  { code: 'SYN-CIV-011', poType: 9101, unit: 'set', spec: 'Synthetic clinical handwash basin with elbow tap', ratePaise: 620000n, vendor: 'civil' },
  { code: 'SYN-CIV-012', poType: 9101, unit: 'ls', spec: 'Synthetic washroom waterproofing and plumbing fit-out', ratePaise: 1850000n, vendor: 'civil' },
  { code: 'SYN-SGN-013', poType: 9104, unit: 'sqft', spec: 'Synthetic illuminated acrylic fascia signboard', ratePaise: 550000n, vendor: 'civil' },
  { code: 'SYN-SGN-014', poType: 9104, unit: 'sqft', spec: 'Synthetic frosted vinyl facade graphics and wayfinding', ratePaise: 28000n, vendor: 'civil' },
  { code: 'SYN-HVC-015', poType: 9103, unit: 'nos', spec: 'Synthetic 1.5 TR 5-star inverter split AC unit', ratePaise: 4450000n, vendor: 'hvac' },
  { code: 'SYN-HVC-016', poType: 9103, unit: 'rmt', spec: 'Synthetic insulated HVAC copper piping and drain line', ratePaise: 85000n, vendor: 'hvac' },
  { code: 'SYN-HVC-017', poType: 9103, unit: 'nos', spec: 'Synthetic exhaust fan 150mm washroom ventilation', ratePaise: 260000n, vendor: 'hvac' },
  { code: 'SYN-CCV-018', poType: 9102, unit: 'nos', spec: 'Synthetic 4MP IP dome camera PoE night vision', ratePaise: 480000n, vendor: 'hvac' },
  { code: 'SYN-CCV-019', poType: 9102, unit: 'nos', spec: 'Synthetic 8-channel NVR with 4TB surveillance HDD', ratePaise: 1750000n, vendor: 'hvac' },
  { code: 'SYN-UPS-020', poType: 9107, unit: 'set', spec: 'Synthetic 2kVA online UPS with external battery bank', ratePaise: 3250000n, vendor: 'hvac' },
  { code: 'SYN-STN-021', poType: 9105, unit: 'set', spec: 'Synthetic opening store stationery starter kit', ratePaise: 450000n, vendor: 'civil' },
  { code: 'SYN-WTR-022', poType: 9106, unit: 'nos', spec: 'Synthetic stainless hot/cold RO water dispenser', ratePaise: 1450000n, vendor: 'hvac' },
  { code: 'SYN-CLN-023', poType: 9108, unit: 'nos', spec: 'Synthetic benchtop clinical blood roller mixer', ratePaise: 1150000n, vendor: 'hvac' },
  { code: 'SYN-ITX-024', poType: 9110, unit: 'nos', spec: 'Synthetic reception desktop and thermal barcode printer set', ratePaise: 4800000n, vendor: 'hvac' },
  { code: 'SYN-OSN-025', poType: 9113, unit: 'set', spec: 'Synthetic OSNE clinical bins, chairs and fire extinguisher kit', ratePaise: 1950000n, vendor: 'civil' },
];

interface ScheduleActivitySpec {
  readonly code: string;
  readonly phase: string;
  readonly title: string;
  readonly roleCode: number;
  readonly poTypeCode: number | null;
  readonly startDay: number;
  readonly endDay: number;
  readonly isHoldPoint: boolean;
  readonly qualityStageNo: number | null;
}

const OCC_39_ACTIVITIES: readonly ScheduleActivitySpec[] = [
  { code: '1', phase: 'Phase 1: Site Mobilisation', title: 'Site possession verification & safety barricade', roleCode: 9019, poTypeCode: 9101, startDay: 1, endDay: 1, isHoldPoint: false, qualityStageNo: null },
  { code: '2', phase: 'Phase 1: Site Mobilisation', title: 'Floor layout chalk marking per GFC', roleCode: 9019, poTypeCode: 9101, startDay: 1, endDay: 1, isHoldPoint: false, qualityStageNo: null },
  { code: '3', phase: 'Phase 1: Site Mobilisation', title: 'Material staging & power/water hookup', roleCode: 9019, poTypeCode: 9101, startDay: 1, endDay: 1, isHoldPoint: false, qualityStageNo: null },
  { code: '4', phase: 'Phase 1: Site Mobilisation', title: 'Hold Point 1: Layout & Mobilisation Quality Sign-off', roleCode: 9002, poTypeCode: null, startDay: 1, endDay: 1, isHoldPoint: true, qualityStageNo: 1 },
  { code: '5', phase: 'Phase 2: Civil & MEP First Fix', title: 'Demolition & debris clearance', roleCode: 9019, poTypeCode: 9101, startDay: 2, endDay: 2, isHoldPoint: false, qualityStageNo: null },
  { code: '6', phase: 'Phase 2: Civil & MEP First Fix', title: 'Partition framing erection', roleCode: 9019, poTypeCode: 9101, startDay: 2, endDay: 3, isHoldPoint: false, qualityStageNo: null },
  { code: '7', phase: 'Phase 2: Civil & MEP First Fix', title: 'Plumbing concealed line cutting & piping', roleCode: 9019, poTypeCode: 9101, startDay: 2, endDay: 3, isHoldPoint: false, qualityStageNo: null },
  { code: '8', phase: 'Phase 2: Civil & MEP First Fix', title: 'Washroom waterproofing first coat', roleCode: 9019, poTypeCode: 9101, startDay: 3, endDay: 4, isHoldPoint: false, qualityStageNo: null },
  { code: '9', phase: 'Phase 2: Civil & MEP First Fix', title: 'Electrical conduiting & DB mounting', roleCode: 9019, poTypeCode: 9101, startDay: 3, endDay: 4, isHoldPoint: false, qualityStageNo: null },
  { code: '10', phase: 'Phase 2: Civil & MEP First Fix', title: 'HVAC copper piping & drain routing', roleCode: 9019, poTypeCode: 9103, startDay: 3, endDay: 5, isHoldPoint: false, qualityStageNo: null },
  { code: '11', phase: 'Phase 2: Civil & MEP First Fix', title: 'CCTV & LAN structured cabling', roleCode: 9019, poTypeCode: 9102, startDay: 4, endDay: 5, isHoldPoint: false, qualityStageNo: null },
  { code: '12', phase: 'Phase 2: Civil & MEP First Fix', title: 'Ceiling grid suspension framing', roleCode: 9019, poTypeCode: 9101, startDay: 4, endDay: 5, isHoldPoint: false, qualityStageNo: null },
  { code: '13', phase: 'Phase 2: Civil & MEP First Fix', title: 'Gypsum board one-side boarding', roleCode: 9019, poTypeCode: 9101, startDay: 5, endDay: 6, isHoldPoint: false, qualityStageNo: null },
  { code: '14', phase: 'Phase 2: Civil & MEP First Fix', title: 'Pressure & earthing pre-closure test', roleCode: 9019, poTypeCode: 9101, startDay: 5, endDay: 6, isHoldPoint: false, qualityStageNo: null },
  { code: '15', phase: 'Phase 2: Civil & MEP First Fix', title: 'Hold Point 2: Concealed MEP & Framing Quality Sign-off', roleCode: 9002, poTypeCode: null, startDay: 6, endDay: 6, isHoldPoint: true, qualityStageNo: 2 },
  { code: '16', phase: 'Phase 3: Enclosure & Flooring', title: 'Double-side gypsum partition closure', roleCode: 9019, poTypeCode: 9101, startDay: 7, endDay: 7, isHoldPoint: false, qualityStageNo: null },
  { code: '17', phase: 'Phase 3: Enclosure & Flooring', title: 'False ceiling boarding & joint taping', roleCode: 9019, poTypeCode: 9101, startDay: 7, endDay: 8, isHoldPoint: false, qualityStageNo: null },
  { code: '18', phase: 'Phase 3: Enclosure & Flooring', title: 'Floor leveling & vitrified tile laying', roleCode: 9019, poTypeCode: 9101, startDay: 7, endDay: 9, isHoldPoint: false, qualityStageNo: null },
  { code: '19', phase: 'Phase 3: Enclosure & Flooring', title: 'Washroom dado tiling & grouting', roleCode: 9019, poTypeCode: 9101, startDay: 8, endDay: 9, isHoldPoint: false, qualityStageNo: null },
  { code: '20', phase: 'Phase 3: Enclosure & Flooring', title: 'Wall putty & primer coat', roleCode: 9019, poTypeCode: 9101, startDay: 9, endDay: 10, isHoldPoint: false, qualityStageNo: null },
  { code: '21', phase: 'Phase 3: Enclosure & Flooring', title: 'Glass facade frame & door alignment', roleCode: 9019, poTypeCode: 9101, startDay: 9, endDay: 10, isHoldPoint: false, qualityStageNo: null },
  { code: '22', phase: 'Phase 3: Enclosure & Flooring', title: 'First coat emulsion paint', roleCode: 9019, poTypeCode: 9101, startDay: 10, endDay: 11, isHoldPoint: false, qualityStageNo: null },
  { code: '23', phase: 'Phase 3: Enclosure & Flooring', title: 'Fixed millwork & counter installation', roleCode: 9019, poTypeCode: 9101, startDay: 10, endDay: 11, isHoldPoint: false, qualityStageNo: null },
  { code: '24', phase: 'Phase 3: Enclosure & Flooring', title: 'Electrical wiring pulling & termination', roleCode: 9019, poTypeCode: 9101, startDay: 11, endDay: 12, isHoldPoint: false, qualityStageNo: null },
  { code: '25', phase: 'Phase 3: Enclosure & Flooring', title: 'Sanitaryware & tap fixture installation', roleCode: 9019, poTypeCode: 9101, startDay: 11, endDay: 12, isHoldPoint: false, qualityStageNo: null },
  { code: '26', phase: 'Phase 3: Enclosure & Flooring', title: 'Hold Point 3: Flooring, Millwork & First Coat Sign-off', roleCode: 9002, poTypeCode: null, startDay: 12, endDay: 12, isHoldPoint: true, qualityStageNo: 3 },
  { code: '27', phase: 'Phase 4: Services & Branding', title: 'AC indoor/outdoor mounting & vacuum test', roleCode: 9019, poTypeCode: 9103, startDay: 13, endDay: 13, isHoldPoint: false, qualityStageNo: null },
  { code: '28', phase: 'Phase 4: Services & Branding', title: 'LED light fixtures & switchboard trim', roleCode: 9019, poTypeCode: 9101, startDay: 13, endDay: 13, isHoldPoint: false, qualityStageNo: null },
  { code: '29', phase: 'Phase 4: Services & Branding', title: 'UPS installation & backup load check', roleCode: 9019, poTypeCode: 9107, startDay: 13, endDay: 14, isHoldPoint: false, qualityStageNo: null },
  { code: '30', phase: 'Phase 4: Services & Branding', title: 'CCTV camera mounting & NVR recording check', roleCode: 9019, poTypeCode: 9102, startDay: 13, endDay: 14, isHoldPoint: false, qualityStageNo: null },
  { code: '31', phase: 'Phase 4: Services & Branding', title: 'Exterior fascia signboard & glass vinyls', roleCode: 9019, poTypeCode: 9104, startDay: 13, endDay: 14, isHoldPoint: false, qualityStageNo: null },
  { code: '32', phase: 'Phase 4: Services & Branding', title: 'Final coat clinical emulsion paint', roleCode: 9019, poTypeCode: 9101, startDay: 14, endDay: 14, isHoldPoint: false, qualityStageNo: null },
  { code: '33', phase: 'Phase 4: Services & Branding', title: 'Hold Point 4: Services Commissioning & Branding Sign-off', roleCode: 9002, poTypeCode: null, startDay: 14, endDay: 14, isHoldPoint: true, qualityStageNo: 4 },
  { code: '34', phase: 'Phase 5: Finishing & Handover', title: 'Loose furniture & phlebotomy chair placement', roleCode: 9019, poTypeCode: 9101, startDay: 15, endDay: 15, isHoldPoint: false, qualityStageNo: null },
  { code: '35', phase: 'Phase 5: Finishing & Handover', title: 'IT desk, barcode printer & water dispenser setup', roleCode: 9019, poTypeCode: 9110, startDay: 15, endDay: 15, isHoldPoint: false, qualityStageNo: null },
  { code: '36', phase: 'Phase 5: Finishing & Handover', title: 'OSNE clinical safety & fire extinguisher mounting', roleCode: 9019, poTypeCode: 9113, startDay: 15, endDay: 16, isHoldPoint: false, qualityStageNo: null },
  { code: '37', phase: 'Phase 5: Finishing & Handover', title: 'Internal touch-up & hardware tightness check', roleCode: 9019, poTypeCode: 9101, startDay: 15, endDay: 16, isHoldPoint: false, qualityStageNo: null },
  { code: '38', phase: 'Phase 5: Finishing & Handover', title: 'Full clinical deep cleaning & site clearance', roleCode: 9019, poTypeCode: 9101, startDay: 16, endDay: 16, isHoldPoint: false, qualityStageNo: null },
  { code: '39', phase: 'Phase 5: Finishing & Handover', title: 'Hold Point 5: Day-16 Construction Completion Sign-off (4.L)', roleCode: 9002, poTypeCode: null, startDay: 16, endDay: 16, isHoldPoint: true, qualityStageNo: 5 },
];

export async function runSyntheticSeed(connectionString: string): Promise<void> {
  assertSyntheticSeedAllowed(process.env);

  const pool = createDbPool({
    connectionString,
    applicationName: 'tvastar-synthetic-seed',
    enforceTestDbGuard: false,
  });

  try {
    await withWorkerTx(pool, { commercial: true }, async (client) => {
      // Also set settings_keeper='on' so worker seed tx can write master/catalogue/rate data cleanly.
      await client.query("SELECT set_config('app.settings_keeper', 'on', true)");

      // 1. Custom DB role_policy row 9050 (DM-W459)
      await client.query(
        `INSERT INTO tvastar.state_codes (code, vocabulary, alias, meaning, sort_order, active)
         VALUES (
           9050,
           'role',
           'Regional Audit Observer (Custom)',
           'Synthetic custom DB role_policy role in open range 9001..9099 (DM-W459)',
           9050,
           true
         )
         ON CONFLICT (code) DO NOTHING`,
      );
      await client.query(
        `INSERT INTO tvastar.role_policy (
           role_code,
           scope_kind_code,
           commercial_allowed,
           settings_keeper,
           allowed_screens,
           allowed_actions,
           extra_fields_json
         ) VALUES (
           9050,
           9883,
           false,
           false,
           ARRAY['s_board','s_store','s_tasks','s_notifications','s_profile'],
           ARRAY['auth.google.login','profile.ooo.save','profile.session.signout','profile.session.revoke'],
           '{"synthetic":true,"cloned_from_role":9004,"custom_role_test":true}'::jsonb
         )
         ON CONFLICT (role_code) DO NOTHING`,
      );

      // 2. Geography: 2 synthetic zones, 3 synthetic cities (DM-W460)
      const zoneSouthId = await ensureZone(client, 'SOUTH', 'Synthetic South Zone', {
        synthetic: true,
        region_group: 'south',
      });
      const zoneWestId = await ensureZone(client, 'WEST', 'Synthetic West Zone', {
        synthetic: true,
        region_group: 'west',
      });

      const cityBlrId = await ensureCity(client, 'BLR', 'Synthetic Bengaluru', zoneSouthId, {
        synthetic: true,
        state_code: 'KA',
      });
      const cityHydId = await ensureCity(client, 'HYD', 'Synthetic Hyderabad', zoneSouthId, {
        synthetic: true,
        state_code: 'TS',
      });
      const cityMumId = await ensureCity(client, 'MUM', 'Synthetic Mumbai', zoneWestId, {
        synthetic: true,
        state_code: 'MH',
      });

      // 3. Vendors & Design Agency (2 build vendors 9731, 1 design agency 9732)
      const vendorCivilId = await ensureVendorCompany(
        client,
        9731,
        'SynBuild Civil Pvt Ltd',
        '29AABCS0001A1Z5',
        { synthetic: true, vendor_category: 'general_contractor' },
      );
      const vendorHvacId = await ensureVendorCompany(
        client,
        9731,
        'SynCool HVAC Pvt Ltd',
        '29AABCS0002B1Z3',
        { synthetic: true, vendor_category: 'mep_hvac' },
      );
      const agencyId = await ensureVendorCompany(
        client,
        9732,
        'SynSpace Architects',
        '29AABCS0003C1Z1',
        { synthetic: true, design_panel: 'pan_india' },
      );

      // Vendor scopes across cities and trades
      const vendorScopes: ReadonlyArray<readonly [string, string, number]> = [
        [vendorCivilId, cityBlrId, 9101],
        [vendorCivilId, cityBlrId, 9104],
        [vendorCivilId, cityBlrId, 9105],
        [vendorCivilId, cityBlrId, 9111],
        [vendorCivilId, cityBlrId, 9113],
        [vendorCivilId, cityHydId, 9101],
        [vendorCivilId, cityMumId, 9101],
        [vendorHvacId, cityBlrId, 9102],
        [vendorHvacId, cityBlrId, 9103],
        [vendorHvacId, cityBlrId, 9106],
        [vendorHvacId, cityBlrId, 9107],
        [vendorHvacId, cityBlrId, 9108],
        [vendorHvacId, cityBlrId, 9110],
        [vendorHvacId, cityHydId, 9103],
        [vendorHvacId, cityMumId, 9103],
      ];
      for (const [vId, cId, poType] of vendorScopes) {
        await client.query(
          `INSERT INTO tvastar.vendor_company_scope (vendor_company_id, city_id, po_type_code, active)
           SELECT $1::bigint, $2::bigint, $3::smallint, true
            WHERE NOT EXISTS (
              SELECT 1 FROM tvastar.vendor_company_scope
               WHERE vendor_company_id = $1::bigint
                 AND city_id = $2::bigint
                 AND po_type_code = $3::smallint
                 AND active = true
            )`,
          [vId, cId, poType],
        );
      }

      // 4. All 25 canonical roles (9001..9025) + zone-scoped & all-India Retail Heads + custom 9050
      // Ordered top-down so reporting_manager_id tree resolves cleanly; CEO (9017) has reporting_manager_id = NULL (DM-W314).
      const userSpecs: readonly SyntheticUserSpec[] = [
        { key: 'ceo', email: 'syn.ceo@ops.example.invalid', displayName: 'Syn CEO', isOutside: false, vendorCompanyId: null, managerKey: null, roleCode: 9017, department: 'Executive' },
        { key: 'cfo', email: 'syn.cfo@ops.example.invalid', displayName: 'Syn CFO', isOutside: false, vendorCompanyId: null, managerKey: 'ceo', roleCode: 9015, department: 'Finance' },
        { key: 'cpo', email: 'syn.cpo@ops.example.invalid', displayName: 'Syn VP Projects CPO', isOutside: false, vendorCompanyId: null, managerKey: 'ceo', roleCode: 9016, department: 'Projects' },
        { key: 'vpretail', email: 'syn.vpretail@ops.example.invalid', displayName: 'Syn VP Retail', isOutside: false, vendorCompanyId: null, managerKey: 'ceo', roleCode: 9024, department: 'Retail' },
        { key: 'projhead', email: 'syn.projhead@ops.example.invalid', displayName: 'Syn Project Head', isOutside: false, vendorCompanyId: null, managerKey: 'cpo', roleCode: 9003, department: 'Projects' },
        { key: 'pm', email: 'syn.pm@ops.example.invalid', displayName: 'Syn Project Manager', isOutside: false, vendorCompanyId: null, managerKey: 'projhead', roleCode: 9002, department: 'Projects' },
        { key: 'retailhead_india', email: 'syn.retailhead.india@ops.example.invalid', displayName: 'Syn Retail Head All-India', isOutside: false, vendorCompanyId: null, managerKey: 'vpretail', roleCode: 9005, department: 'Retail' },
        { key: 'retailhead_south', email: 'syn.retailhead.south@ops.example.invalid', displayName: 'Syn Retail Head South', isOutside: false, vendorCompanyId: null, managerKey: 'vpretail', roleCode: 9005, zoneId: zoneSouthId, department: 'Retail' },
        { key: 'retailhead_west', email: 'syn.retailhead.west@ops.example.invalid', displayName: 'Syn Retail Head West', isOutside: false, vendorCompanyId: null, managerKey: 'vpretail', roleCode: 9005, zoneId: zoneWestId, department: 'Retail' },
        { key: 'cityhead', email: 'syn.cityhead.blr@ops.example.invalid', displayName: 'Syn City Head BLR', isOutside: false, vendorCompanyId: null, managerKey: 'retailhead_south', roleCode: 9004, cityId: cityBlrId, department: 'Retail' },
        { key: 'hunting', email: 'syn.hunting@ops.example.invalid', displayName: 'Syn Hunting Scout', isOutside: false, vendorCompanyId: null, managerKey: 'cityhead', roleCode: 9001, cityId: cityBlrId, department: 'Retail Expansion' },
        { key: 'retailcoord', email: 'syn.retailcoord@ops.example.invalid', displayName: 'Syn Retail Coordinator', isOutside: false, vendorCompanyId: null, managerKey: 'retailhead_india', roleCode: 9006, department: 'Retail Design' },
        { key: 'retailrep', email: 'syn.retailrep@ops.example.invalid', displayName: 'Syn Retail Representative', isOutside: false, vendorCompanyId: null, managerKey: 'cityhead', roleCode: 9007, department: 'Retail Ops' },
        { key: 'prochead', email: 'syn.prochead@ops.example.invalid', displayName: 'Syn Procurement Head', isOutside: false, vendorCompanyId: null, managerKey: 'cfo', roleCode: 9009, department: 'Procurement' },
        { key: 'procurement', email: 'syn.procurement@ops.example.invalid', displayName: 'Syn Procurement Executive', isOutside: false, vendorCompanyId: null, managerKey: 'prochead', roleCode: 9008, department: 'Procurement' },
        { key: 'finance', email: 'syn.finance@ops.example.invalid', displayName: 'Syn Finance Controller', isOutside: false, vendorCompanyId: null, managerKey: 'cfo', roleCode: 9010, department: 'Finance' },
        { key: 'compliance', email: 'syn.compliance@ops.example.invalid', displayName: 'Syn Compliance Manager', isOutside: false, vendorCompanyId: null, managerKey: 'cpo', roleCode: 9011, department: 'Compliance' },
        { key: 'centralfm', email: 'syn.centralfm@ops.example.invalid', displayName: 'Syn Central FM', isOutside: false, vendorCompanyId: null, managerKey: 'cpo', roleCode: 9013, department: 'Facilities' },
        { key: 'cityfm', email: 'syn.cityfm.blr@ops.example.invalid', displayName: 'Syn City FM BLR', isOutside: false, vendorCompanyId: null, managerKey: 'centralfm', roleCode: 9012, cityId: cityBlrId, department: 'Facilities' },
        { key: 'storemgr', email: 'syn.storemgr@ops.example.invalid', displayName: 'Syn Store Manager BLR', isOutside: false, vendorCompanyId: null, managerKey: 'cityhead', roleCode: 9014, department: 'Retail Ops' },
        { key: 'openingteam', email: 'syn.openingteam@ops.example.invalid', displayName: 'Syn Opening Team Member', isOutside: false, vendorCompanyId: null, managerKey: 'storemgr', roleCode: 9025, department: 'Retail Opening' },
        { key: 'tooladmin', email: 'syn.tooladmin@ops.example.invalid', displayName: 'Syn Tool Admin', isOutside: false, vendorCompanyId: null, managerKey: 'cpo', roleCode: 9020, department: 'Platform' },
        { key: 'system', email: 'syn.system@ops.example.invalid', displayName: 'Syn Tvastar System', isOutside: false, vendorCompanyId: null, managerKey: null, roleCode: 9023, department: 'System' },
        { key: 'custom9050', email: 'syn.custom9050@ops.example.invalid', displayName: 'Syn Regional Audit Observer', isOutside: false, vendorCompanyId: null, managerKey: 'cityhead', roleCode: 9050, cityId: cityBlrId, department: 'Audit' },
        { key: 'agency', email: 'syn.agency@agency-syn.invalid', displayName: 'SynSpace Lead Architect', isOutside: true, vendorCompanyId: agencyId, managerKey: null, roleCode: 9018, department: 'External Design' },
        { key: 'vendor_civil', email: 'syn.vendor.civil@vendor-syn.invalid', displayName: 'SynBuild Civil Partner', isOutside: true, vendorCompanyId: vendorCivilId, managerKey: null, roleCode: 9019, department: 'External Build' },
        { key: 'vendor_hvac', email: 'syn.vendor.hvac@vendor-syn.invalid', displayName: 'SynCool HVAC Partner', isOutside: true, vendorCompanyId: vendorHvacId, managerKey: null, roleCode: 9019, department: 'External HVAC' },
        { key: 'vendorsup_civil', email: 'syn.vendorsup.civil@vendor-syn.invalid', displayName: 'SynBuild Site Supervisor', isOutside: true, vendorCompanyId: vendorCivilId, managerKey: null, roleCode: 9021, department: 'External Site' },
        { key: 'external_party', email: 'syn.external@external-syn.invalid', displayName: 'Syn External Broker Reference', isOutside: true, vendorCompanyId: vendorCivilId, managerKey: null, roleCode: 9022, department: 'External Reference' },
      ];

      const userIds = new Map<string, string>();
      for (const spec of userSpecs) {
        const managerId = spec.managerKey === null ? null : (userIds.get(spec.managerKey) ?? null);
        const uid = await ensureUser(client, spec, managerId);
        userIds.set(spec.key, uid);
      }

      const mustUser = (key: string): string => {
        const id = userIds.get(key);
        if (!id) {
          throw new Error(`Missing synthetic user id for key ${key}`);
        }
        return id;
      };

      const toolAdminId = mustUser('tooladmin');
      const storeMgrId = mustUser('storemgr');
      const pmId = mustUser('pm');
      const huntingId = mustUser('hunting');
      const projHeadId = mustUser('projhead');
      const procurementId = mustUser('procurement');
      const retailRepId = mustUser('retailrep');
      const openingTeamId = mustUser('openingteam');
      const agencyUserId = mustUser('agency');
      const vendorCivilUserId = mustUser('vendor_civil');
      const vendorSupCivilId = mustUser('vendorsup_civil');

      // 5. Clusters in BLR (BLR-EAST has store_manager_user_id set to synthetic 9014; BLR-SOUTH has NULL)
      const clusterBlrEastId = await ensureCluster(
        client,
        cityBlrId,
        'BLR-EAST',
        'Synthetic BLR East Cluster',
        storeMgrId,
        { synthetic: true, catchment_band: 'east_corridor' },
      );
      const clusterBlrSouthId = await ensureCluster(
        client,
        cityBlrId,
        'BLR-SOUTH',
        'Synthetic BLR South Cluster',
        null,
        { synthetic: true, catchment_band: 'south_corridor' },
      );

      // 6. Role grants for every synthetic user
      for (const spec of userSpecs) {
        await ensureRoleGrant(
          client,
          mustUser(spec.key),
          spec.roleCode,
          {
            zoneId: spec.zoneId ?? null,
            cityId: spec.cityId ?? null,
            clusterId: spec.key === 'storemgr' ? clusterBlrEastId : (spec.clusterId ?? null),
          },
          spec.key === 'tooladmin' ? null : toolAdminId,
        );
      }

      // 7. Pack readers: 5 leadership accounts (9017 CEO, 9015 CFO, 9016 CPO, 9005 Retail Head, 9003 Project Head)
      for (const leaderKey of ['ceo', 'cfo', 'cpo', 'retailhead_india', 'projhead']) {
        const leaderId = mustUser(leaderKey);
        await client.query(
          `INSERT INTO tvastar.pack_reader (user_id, added_by)
           SELECT $1::bigint, $2::bigint
            WHERE NOT EXISTS (
              SELECT 1 FROM tvastar.pack_reader
               WHERE user_id = $1::bigint AND removed_at IS NULL
            )`,
          [leaderId, toolAdminId],
        );
      }

      // 8. 25 item_catalogue rows (with extra_fields_json)
      const itemIdByCode = new Map<string, string>();
      for (const item of SYNTHETIC_ITEMS) {
        const existingItem = await client.query<{ id: string }>(
          `SELECT id::text AS id
             FROM tvastar.item_catalogue
            WHERE lower(btrim(item_code)) = lower(btrim($1))
              AND active = true
            LIMIT 1`,
          [item.code],
        );
        if (existingItem.rows[0]) {
          itemIdByCode.set(item.code, existingItem.rows[0].id);
          continue;
        }
        const insItem = await client.query<{ id: string }>(
          `INSERT INTO tvastar.item_catalogue (
             item_code, default_po_type_code, unit, specification, active, extra_fields_json
           ) VALUES ($1, $2::smallint, $3, $4, true, $5::jsonb)
           RETURNING id::text AS id`,
          [
            item.code,
            item.poType,
            item.unit,
            item.spec,
            JSON.stringify({ synthetic: true, catalogue_batch: 'layer2-v1', vendor_track: item.vendor }),
          ],
        );
        const itemRow = insItem.rows[0];
        if (!itemRow) {
          throw new Error(`Failed to insert item_catalogue ${item.code}`);
        }
        itemIdByCode.set(item.code, itemRow.id);
      }

      // 9. Rate contract version + append-only rate_contract_line (integer paise) per vendor in BLR
      const ensureRateContract = async (
        vendorCompanyId: string,
        vendorKey: 'civil' | 'hvac',
        reason: string,
      ): Promise<string> => {
        const existingRc = await client.query<{ id: string }>(
          `SELECT id::text AS id
             FROM tvastar.rate_contract_version
            WHERE vendor_company_id = $1::bigint
              AND city_id = $2::bigint
              AND version_no = 1
            LIMIT 1`,
          [vendorCompanyId, cityBlrId],
        );
        let rcvId = existingRc.rows[0]?.id;
        if (!rcvId) {
          const insRc = await client.query<{ id: string }>(
            `INSERT INTO tvastar.rate_contract_version (
               vendor_company_id, city_id, version_no, start_date, end_date, change_reason, created_by
             ) VALUES ($1::bigint, $2::bigint, 1, DATE '2026-01-01', DATE '2027-12-31', $3, $4::bigint)
             RETURNING id::text AS id`,
            [vendorCompanyId, cityBlrId, reason, procurementId],
          );
          rcvId = insRc.rows[0]?.id;
        }
        if (!rcvId) {
          throw new Error(`Failed to upsert rate_contract_version for ${vendorKey}`);
        }

        for (const item of SYNTHETIC_ITEMS) {
          if (item.vendor !== vendorKey) {
            continue;
          }
          const itemId = itemIdByCode.get(item.code);
          if (!itemId) {
            continue;
          }
          await client.query(
            `INSERT INTO tvastar.rate_contract_line (
               rate_contract_version_id, item_id, rate_paise, tax_bp, currency_code, extra_fields_json
             ) VALUES ($1::bigint, $2::bigint, $3::bigint, 1800, 'INR', $4::jsonb)
             ON CONFLICT (rate_contract_version_id, item_id) DO NOTHING`,
            [
              rcvId,
              itemId,
              item.ratePaise.toString(),
              JSON.stringify({ synthetic: true, rate_basis: 'per_unit_ex_gst' }),
            ],
          );
        }
        return rcvId;
      };

      await ensureRateContract(
        vendorCivilId,
        'civil',
        'Synthetic Layer 2 v1 civil/interiors rate card (BLR)',
      );
      await ensureRateContract(
        vendorHvacId,
        'hvac',
        'Synthetic Layer 2 v1 HVAC/MEP/IT rate card (BLR)',
      );

      // 10. Resolve day_limits_version_id (kind_code = 9701 from migration 0002)
      const dayLimitsRes = await client.query<{ id: string }>(
        `SELECT id::text AS id
           FROM tvastar.master_version
          WHERE kind_code = 9701 AND sub_key = ''
          ORDER BY version_no DESC
          LIMIT 1`,
      );
      const dayLimitsVersionId = dayLimitsRes.rows[0]?.id;
      if (!dayLimitsVersionId) {
        throw new Error('Missing Layer 1 day_limits master_version (kind_code = 9701); run migrations first');
      }

      // 11. Ensure ServiceHub 39-activity 16-day schedule template master_version (kind_code = 9707)
      const existingSchedMv = await client.query<{ id: string }>(
        `SELECT id::text AS id
           FROM tvastar.master_version
          WHERE kind_code = 9707 AND sub_key = '' AND version_no = 1
          LIMIT 1`,
      );
      let scheduleMvId = existingSchedMv.rows[0]?.id;
      if (!scheduleMvId) {
        const insSchedMv = await client.query<{ id: string }>(
          `INSERT INTO tvastar.master_version (
             kind_code, sub_key, version_no, keeper_role_code, effective_from, change_reason, payload_json, changed_by
           ) VALUES (
             9707, '', 1, 9003, TIMESTAMPTZ '2026-11-27T00:00:00Z',
             'Synthetic Layer 2 ServiceHub 16-day 39-activity baseline schedule template (DM-W433, DM-W446, DM-W447)',
             '{"is_occ_store":true,"project_type_code":9736,"max_duration_days":16,"quality_stage_days":[1,6,12,14,16]}'::jsonb,
             $1::bigint
           )
           RETURNING id::text AS id`,
          [projHeadId],
        );
        scheduleMvId = insSchedMv.rows[0]?.id;
      }
      if (!scheduleMvId) {
        throw new Error('Failed to create ServiceHub schedule template master_version');
      }

      for (let i = 0; i < OCC_39_ACTIVITIES.length; i += 1) {
        const act = OCC_39_ACTIVITIES[i];
        if (!act) {
          continue;
        }
        await client.query(
          `INSERT INTO tvastar.schedule_template_item (
             master_version_id, activity_code, phase, title, responsible_role_code,
             po_type_code, start_day, end_day, is_hold_point, quality_stage_no,
             extra_fields_json, sort_order
           ) VALUES (
             $1::bigint, $2, $3, $4, $5::smallint,
             $6::smallint, $7::smallint, $8::smallint, $9, $10::smallint,
             $11::jsonb, $12::integer
           )
           ON CONFLICT (master_version_id, activity_code) DO NOTHING`,
          [
            scheduleMvId,
            act.code,
            act.phase,
            act.title,
            act.roleCode,
            act.poTypeCode,
            act.startDay,
            act.endDay,
            act.isHoldPoint,
            act.qualityStageNo,
            JSON.stringify({ synthetic: true, owner_baseline: true }),
            i + 1,
          ],
        );
      }

      // 12. 3 Synthetic Stores (BLR-P-0001 at 1002; BLR-P-0002/BLR0001 at 1005; BLR-P-0003/BLR0002 at 1005)
      const upsertStore = async (input: {
        propertyRef: string;
        storeCode: string | null;
        clusterId: string;
        name: string;
        address: string;
        gpsLatE6?: number;
        gpsLngE6?: number;
        carpetAreaSqft: number;
        templateSqft: 100 | 200 | 300;
        monthlyRentPaise: bigint;
        statusCode: number;
        withM2: boolean;
        withDesignReady: boolean;
        withConstructionDay4: boolean;
        extraTag: string;
      }): Promise<string> => {
        const existing = await client.query<{ id: string }>(
          `SELECT id::text AS id FROM tvastar.store WHERE property_ref = $1 LIMIT 1`,
          [input.propertyRef],
        );
        if (existing.rows[0]) {
          return existing.rows[0].id;
        }

        const inserted = await client.query<{ id: string }>(
          `INSERT INTO tvastar.store (
             property_ref,
             store_code,
             project_type_code,
             city_id,
             cluster_id,
             name,
             address,
             gps_lat_e6,
             gps_lng_e6,
             carpet_area_sqft,
             template_sqft,
             monthly_rent_paise,
             currency_code,
             landlord_name,
             status_code,
             pm_user_id,
             day_limits_version_id,
             rent_free_start_date,
             rent_free_days,
             rent_start_date,
             committed_handover_date,
             m2_emitted_at,
             effective_handover_date,
             design_accepted_date,
             design_ready_date,
             construction_start_date,
             extra_fields_json,
             created_by
           ) VALUES (
             $1, $2, 9736::smallint, $3::bigint, $4::bigint, $5, $6,
             $18::int, $19::int,
             $7::numeric, $8::smallint, $9::bigint, 'INR', 'Synthetic Landlord Holdings',
             $10::smallint, $11::bigint, $12::bigint,
             CASE WHEN $13 THEN ((now() AT TIME ZONE 'Asia/Kolkata')::date - 20) ELSE NULL END,
             CASE WHEN $13 THEN 45::smallint ELSE NULL END,
             CASE WHEN $13 THEN ((now() AT TIME ZONE 'Asia/Kolkata')::date + 25) ELSE NULL END,
             CASE WHEN $13 THEN ((now() AT TIME ZONE 'Asia/Kolkata')::date - 15) ELSE NULL END,
             CASE WHEN $13 THEN (now() - interval '20 days') ELSE NULL END,
             CASE WHEN $13 THEN ((now() AT TIME ZONE 'Asia/Kolkata')::date - 14) ELSE NULL END,
             CASE WHEN $14 THEN ((now() AT TIME ZONE 'Asia/Kolkata')::date - 8) ELSE NULL END,
             CASE WHEN $14 THEN ((now() AT TIME ZONE 'Asia/Kolkata')::date - 6) ELSE NULL END,
             CASE WHEN $15 THEN ((now() AT TIME ZONE 'Asia/Kolkata')::date - 3) ELSE NULL END,
             $16::jsonb, $17::bigint
           )
           RETURNING id::text AS id`,
          [
            input.propertyRef,
            input.storeCode,
            cityBlrId,
            input.clusterId,
            input.name,
            input.address,
            input.carpetAreaSqft,
            input.templateSqft,
            input.monthlyRentPaise.toString(),
            input.statusCode,
            pmId,
            dayLimitsVersionId,
            input.withM2,
            input.withDesignReady,
            input.withConstructionDay4,
            JSON.stringify({ synthetic: true, cohort: input.extraTag }),
            huntingId,
            input.gpsLatE6 ?? 12_978_400,
            input.gpsLngE6 ?? 77_640_800,
          ],
        );
        const row = inserted.rows[0];
        if (!row) {
          throw new Error(`Failed to insert synthetic store ${input.propertyRef}`);
        }
        return row.id;
      };

      const store1Id = await upsertStore({
        propertyRef: 'BLR-P-0001',
        storeCode: null,
        clusterId: clusterBlrEastId,
        name: 'Synthetic Midtown ServiceHub',
        address: '100 Feet Synthetic Road, Midtown, Bengaluru',
        carpetAreaSqft: 210,
        templateSqft: 200,
        monthlyRentPaise: 6500000n,
        statusCode: 1002,
        withM2: false,
        withDesignReady: false,
        withConstructionDay4: false,
        extraTag: 'ch1_tdd_a',
      });

      const store2Id = await upsertStore({
        propertyRef: 'BLR-P-0002',
        storeCode: 'BLR0001',
        clusterId: clusterBlrEastId,
        name: 'Synthetic Oakridge ServiceHub',
        address: '80 Feet Synthetic Road, Oakridge, Bengaluru',
        carpetAreaSqft: 295,
        templateSqft: 300,
        monthlyRentPaise: 8500000n,
        statusCode: 1005,
        withM2: true,
        withDesignReady: true,
        withConstructionDay4: false,
        extraTag: 'ch3_awaiting_po',
      });

      const store3Id = await upsertStore({
        propertyRef: 'BLR-P-0003',
        storeCode: 'BLR0002',
        clusterId: clusterBlrSouthId,
        name: 'Synthetic Greenwood ServiceHub',
        address: '4th Block Synthetic Plaza, Greenwood, Bengaluru',
        carpetAreaSqft: 205,
        templateSqft: 200,
        monthlyRentPaise: 7200000n,
        statusCode: 1005,
        withM2: true,
        withDesignReady: true,
        withConstructionDay4: true,
        extraTag: 'ch4_day4_construction',
      });

      // Advance BLR city sequence counters cleanly past seeded stores
      await client.query(
        `UPDATE tvastar.city
            SET next_property_seq = GREATEST(next_property_seq, 4),
                next_store_seq = GREATEST(next_store_seq, 3)
          WHERE id = $1::bigint`,
        [cityBlrId],
      );

      // Store assignments (incl. per-store 9014 override on BLR-P-0003 in BLR-SOUTH & 9025 opening team on 2 stores)
      await ensureStoreAssignment(client, pmId, store1Id, 9002, null, projHeadId);
      await ensureStoreAssignment(client, retailRepId, store1Id, 9007, null, mustUser('cityhead'));

      await ensureStoreAssignment(client, pmId, store2Id, 9002, null, projHeadId);
      await ensureStoreAssignment(client, retailRepId, store2Id, 9007, null, mustUser('cityhead'));
      await ensureStoreAssignment(client, agencyUserId, store2Id, 9018, null, pmId);
      await ensureStoreAssignment(client, vendorCivilUserId, store2Id, 9019, 9101, pmId);
      await ensureStoreAssignment(client, openingTeamId, store2Id, 9025, null, mustUser('cityhead'));

      await ensureStoreAssignment(client, pmId, store3Id, 9002, null, projHeadId);
      await ensureStoreAssignment(client, retailRepId, store3Id, 9007, null, mustUser('cityhead'));
      await ensureStoreAssignment(client, agencyUserId, store3Id, 9018, null, pmId);
      await ensureStoreAssignment(client, vendorCivilUserId, store3Id, 9019, 9101, pmId);
      await ensureStoreAssignment(client, vendorSupCivilId, store3Id, 9021, 9101, pmId);
      // Per-store 9014 override on BLR-P-0003 (cluster BLR-SOUTH has store_manager_user_id = NULL)
      await ensureStoreAssignment(client, storeMgrId, store3Id, 9014, null, mustUser('cityhead'));
      await ensureStoreAssignment(client, openingTeamId, store3Id, 9025, null, mustUser('cityhead'));

      // 13. Store 3 (BLR-P-0003 / BLR0002): 1 confirmed uploaded PO Excel + 39-activity 16-day schedule + 5 quality stages
      const poFileId = await ensureFileBlob(client, {
        uploadKeyTag: 'syn-store3-po-civil-xlsx',
        originalFilename: 'SYN-PO-BLR0002-001.xlsx',
        mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        sizeBytes: 18432,
        artifactKindCode: 9319,
        storeId: store3Id,
        cityId: null,
        isCommercial: true,
        vendorCompanyId: vendorCivilId,
        uploadedBy: procurementId,
      });

      const existingPoDoc = await client.query<{ id: string }>(
        `SELECT id::text AS id
           FROM tvastar.parsed_document
          WHERE file_id = $1::uuid
          LIMIT 1`,
        [poFileId],
      );
      let poParsedDocId = existingPoDoc.rows[0]?.id;
      if (!poParsedDocId) {
        const insPoDoc = await client.query<{ id: string }>(
          `INSERT INTO tvastar.parsed_document (
             store_id, file_id, document_kind_code, is_commercial, vendor_company_id,
             parser_kind_code, status_code, extracted_json, confirmed_by, confirmed_at
           ) VALUES (
             $1::bigint, $2::uuid, 9319::smallint, true, $3::bigint,
             9810::smallint, 8730::smallint,
             '{"po_number":"SYN-PO-BLR0002-001","line_count":1,"synthetic":true}'::jsonb,
             $4::bigint, now()
           )
           RETURNING id::text AS id`,
          [store3Id, poFileId, vendorCivilId, procurementId],
        );
        poParsedDocId = insPoDoc.rows[0]?.id;
      }
      if (!poParsedDocId) {
        throw new Error('Failed to create synthetic uploaded PO parsed_document');
      }

      const existingPo = await client.query<{ id: string }>(
        `SELECT id::text AS id
           FROM tvastar.uploaded_po
          WHERE store_id = $1::bigint
            AND lower(btrim(po_number)) = lower('SYN-PO-BLR0002-001')
            AND status_code <> 3104
          LIMIT 1`,
        [store3Id],
      );
      let poId = existingPo.rows[0]?.id;
      if (!poId) {
        const insPo = await client.query<{ id: string }>(
          `INSERT INTO tvastar.uploaded_po (
             store_id, po_number, po_type_code, vendor_company_id, source_file_id, parsed_document_id,
             status_code, requested_by, issued_date, uploaded_by, uploaded_at, confirmed_by, confirmed_at
           ) VALUES (
             $1::bigint, 'SYN-PO-BLR0002-001', 9101::smallint, $2::bigint, $3::uuid, $4::bigint,
             3102::smallint, $5::bigint, ((now() AT TIME ZONE 'Asia/Kolkata')::date - 5),
             $6::bigint, now() - interval '5 days', $6::bigint, now() - interval '5 days'
           )
           RETURNING id::text AS id`,
          [store3Id, vendorCivilId, poFileId, poParsedDocId, pmId, procurementId],
        );
        poId = insPo.rows[0]?.id;
      }
      if (!poId) {
        throw new Error('Failed to create synthetic uploaded_po');
      }

      await client.query(
        `INSERT INTO tvastar.uploaded_po_commercial (
           uploaded_po_id, base_amount_paise, tax_paise, held_advance_paise, is_zero_advance,
           currency_code, retention_bps, retention_months, source_file_id, updated_by
         ) VALUES (
           $1::bigint, 45000000, 8100000, 0, false,
           'INR', 500, 12, $2::uuid, $3::bigint
         )
         ON CONFLICT (uploaded_po_id) DO NOTHING`,
        [poId, poFileId, procurementId],
      );

      await client.query(
        `INSERT INTO tvastar.uploaded_po_line (
           uploaded_po_id, line_no, item_code, description, unit, quantity, rate_paise, tax_bp, amount_paise, extra_fields_json
         ) VALUES (
           $1::bigint, 1, 'SYN-CIV-001', 'Synthetic gypsum partition wall 100mm', 'sqft', 310, 145000, 1800, 44950000,
           '{"synthetic":true}'::jsonb
         )
         ON CONFLICT (uploaded_po_id, line_no) DO NOTHING`,
        [poId],
      );

      // Seed 39 schedule_activity rows on Store 3 (Day 4 active: Day 1 done 4003, Days 2-4 in progress 4002, Days 5-16 not started 4001)
      const existingActCount = await client.query<{ cnt: number }>(
        `SELECT count(*)::int AS cnt FROM tvastar.schedule_activity WHERE store_id = $1::bigint`,
        [store3Id],
      );
      if ((existingActCount.rows[0]?.cnt ?? 0) === 0) {
        for (let i = 0; i < OCC_39_ACTIVITIES.length; i += 1) {
          const act = OCC_39_ACTIVITIES[i];
          if (!act) {
            continue;
          }
          const isDone = act.endDay <= 1;
          const isInProgress = !isDone && act.startDay <= 4;
          const statusCode = isDone ? 4003 : isInProgress ? 4002 : 4001;
          const assignedVendor =
            act.poTypeCode === 9103 || act.poTypeCode === 9102 || act.poTypeCode === 9107 || act.poTypeCode === 9110
              ? vendorHvacId
              : act.poTypeCode !== null
                ? vendorCivilId
                : null;

          await client.query(
            `INSERT INTO tvastar.schedule_activity (
               store_id, schedule_master_version_id, activity_code, phase, title,
               responsible_role_code, po_type_code, assigned_vendor_company_id,
               start_day, end_day, planned_start_date, planned_end_date,
               forecast_start_date, forecast_end_date, actual_start_date, actual_end_date,
               is_hold_point, quality_stage_no, status_code, sort_order
             ) VALUES (
               $1::bigint, $2::bigint, $3, $4, $5,
               $6::smallint, $7::smallint, $8::bigint,
               $9::smallint, $10::smallint,
               ((now() AT TIME ZONE 'Asia/Kolkata')::date - 3 + ($9::int - 1)),
               ((now() AT TIME ZONE 'Asia/Kolkata')::date - 3 + ($10::int - 1)),
               ((now() AT TIME ZONE 'Asia/Kolkata')::date - 3 + ($9::int - 1)),
               ((now() AT TIME ZONE 'Asia/Kolkata')::date - 3 + ($10::int - 1)),
               CASE WHEN $11 IN (4002, 4003) THEN ((now() AT TIME ZONE 'Asia/Kolkata')::date - 3 + ($9::int - 1)) ELSE NULL END,
               CASE WHEN $11 = 4003 THEN ((now() AT TIME ZONE 'Asia/Kolkata')::date - 3 + ($10::int - 1)) ELSE NULL END,
               $12, $13::smallint, $11::smallint, $14::integer
             )`,
            [
              store3Id,
              scheduleMvId,
              act.code,
              act.phase,
              act.title,
              act.roleCode,
              act.poTypeCode,
              assignedVendor,
              act.startDay,
              act.endDay,
              statusCode,
              act.isHoldPoint,
              act.qualityStageNo,
              i + 1,
            ],
          );
        }
      }

      // 5 ServiceHub quality stages on Store 3 (Days 1, 6, 12, 14, 16; Stage 1 Signed 4203, Stage 2 Open 4202, Stages 3..5 Locked 4201)
      const stageSpecs: ReadonlyArray<readonly [number, number, number]> = [
        [1, 1, 4203],
        [2, 6, 4202],
        [3, 12, 4201],
        [4, 14, 4201],
        [5, 16, 4201],
      ];
      for (const [stageNo, baselineDay, stageStatus] of stageSpecs) {
        await client.query(
          `INSERT INTO tvastar.quality_stage (
             store_id, schedule_master_version_id, stage_no, baseline_day, status_code,
             opened_at, signed_complete_at, pm_signed_by, pm_signed_at
           ) VALUES (
             $1::bigint, $2::bigint, $3::smallint, $4::smallint, $5::smallint,
             CASE WHEN $5 IN (4202, 4203) THEN now() - interval '3 days' ELSE NULL END,
             CASE WHEN $5 = 4203 THEN now() - interval '2 days' ELSE NULL END,
             CASE WHEN $5 = 4203 THEN $6::bigint ELSE NULL END,
             CASE WHEN $5 = 4203 THEN now() - interval '2 days' ELSE NULL END
           )
           ON CONFLICT (store_id, stage_no) DO NOTHING`,
          [store3Id, scheduleMvId, stageNo, baselineDay, stageStatus, pmId],
        );
      }
    });
  } finally {
    await pool.end();
  }
}

async function main(): Promise<void> {
  try {
    assertSyntheticSeedAllowed(process.env);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    process.stderr.write(`${msg}\n`);
    process.exit(SYNTHETIC_SEED_REFUSED_EXIT_CODE);
  }

  const dbUrl =
    process.env.MIGRATOR_DATABASE_URL ??
    process.env.DATABASE_URL ??
    'postgres://tvastar_migrator:local_dev_only@127.0.0.1:54330/tvastar_dev';

  await runSyntheticSeed(dbUrl);
  process.stdout.write('Synthetic Layer 2 seed complete (idempotent, .invalid domains only).\n');
}

const isDirectExecution = process.argv.some(
  (arg) => arg.endsWith('synthetic-seed.ts') || arg.endsWith('synthetic-seed.js'),
);

if (isDirectExecution) {
  main().catch((err) => {
    process.stderr.write(`synthetic-seed failed: ${err instanceof Error ? err.stack ?? err.message : String(err)}\n`);
    process.exit(1);
  });
}
