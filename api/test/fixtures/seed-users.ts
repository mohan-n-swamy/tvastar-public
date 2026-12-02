// rigor: small (leaf worker under repo-root .rigor.md)
import type { PoolLike, Queryable } from '@tvastar/db';
import type { PoolClient } from 'pg';

export interface SeededUser {
  readonly id: string;
  readonly emailCi: string;
  readonly displayName: string;
  readonly roleCode: number;
  readonly isOutside: boolean;
  readonly vendorCompanyId: string | null;
  readonly reportingManagerId: string | null;
}

export interface SeededTestUsers {
  readonly zones: {
    readonly south: string;
    readonly west: string;
  };
  readonly cities: {
    readonly blr: string;
    readonly hyd: string;
    readonly mum: string;
  };
  readonly clusters: {
    readonly blrEast: string;
    readonly blrSouth: string;
    readonly mumWest: string;
  };
  readonly vendors: {
    readonly buildA: string;
    readonly buildB: string;
    readonly designAgency: string;
  };
  readonly users: {
    readonly hunting: SeededUser;
    readonly pm: SeededUser;
    readonly projHead: SeededUser;
    readonly cityHeadBlr: SeededUser;
    readonly retailHeadAllIndia: SeededUser;
    readonly retailHeadSouth: SeededUser;
    readonly retailHeadWest: SeededUser;
    readonly retailCoord: SeededUser;
    readonly retailRep: SeededUser;
    readonly procurement: SeededUser;
    readonly procHead: SeededUser;
    readonly finance: SeededUser;
    readonly compliance: SeededUser;
    readonly cityFmBlr: SeededUser;
    readonly centralFm: SeededUser;
    readonly storeMgr: SeededUser;
    readonly cfo: SeededUser;
    readonly cpo: SeededUser;
    readonly ceo: SeededUser;
    readonly designAgency: SeededUser;
    readonly vendorA: SeededUser;
    readonly vendorB: SeededUser;
    readonly toolAdmin: SeededUser;
    readonly vendorSiteA: SeededUser;
    readonly externalParty: SeededUser;
    readonly systemWorker: SeededUser;
    readonly vpRetail: SeededUser;
    readonly openingTeam: SeededUser;
    readonly custom9050: SeededUser;
    /** CPO Ticketing reporter (role 9026, 016-tvastra-cpo-ticketing). */
    readonly reporterBlr: SeededUser;
  };
  /**
   * Canonical lookup covering all 25 base roles (9001..9025), the CPO reporter 9026,
   * plus custom role_policy role 9050.
   */
  readonly byRoleCode: ReadonlyMap<number, SeededUser>;
}

export const CUSTOM_TEST_ROLE_CODE = 9050 as const;

/** CPO Ticketing reporter role (016-tvastra-cpo-ticketing). Deliberately NOT in CANONICAL_ROLE_CODES. */
export const REPORTER_TEST_ROLE_CODE = 9026 as const;

export const CANONICAL_ROLE_CODES: readonly number[] = [
  9001, 9002, 9003, 9004, 9005, 9006, 9007, 9008, 9009, 9010, 9011, 9012, 9013, 9014, 9015, 9016,
  9017, 9018, 9019, 9020, 9021, 9022, 9023, 9024, 9025,
];

/**
 * Wraps an already-open PoolClient transaction in a PoolLike adapter using PostgreSQL SAVEPOINTs
 * so real `withRlsTx` / `withWorkerTx` calls run against uncommitted fixture rows inside a single
 * outer rolled-back transaction (leaving `tvastar_test` 100% clean).
 */
export function createSavepointPoolAdapter(outerClient: PoolClient): PoolLike {
  let spCounter = 0;

  return {
    query: outerClient.query.bind(outerClient),
    async connect(): Promise<PoolClient> {
      const spName = `tvastar_rls_sp_${++spCounter}`;
      const proxy: unknown = {
        async query(sqlOrConfig: unknown, values?: unknown[]) {
          if (typeof sqlOrConfig === 'string') {
            const trimmed = sqlOrConfig.trim().toUpperCase();
            if (trimmed === 'BEGIN' || trimmed === 'BEGIN READ ONLY') {
              return outerClient.query(`SAVEPOINT ${spName}`);
            }
            if (trimmed === 'COMMIT') {
              return outerClient.query(`RELEASE SAVEPOINT ${spName}`);
            }
            if (trimmed === 'ROLLBACK') {
              await outerClient.query(`ROLLBACK TO SAVEPOINT ${spName}`);
              return outerClient.query(`RELEASE SAVEPOINT ${spName}`);
            }
          }
          if (values !== undefined) {
            return outerClient.query(sqlOrConfig as string, values);
          }
          return outerClient.query(sqlOrConfig as string);
        },
        release(): void {
          // Outer transaction owns the physical PoolClient lifecycle.
        },
      };
      return proxy as PoolClient;
    },
  };
}

interface RawUserSpec {
  readonly email: string;
  readonly displayName: string;
  readonly roleCode: number;
  readonly isOutside: boolean;
  readonly vendorCompanyId: string | null;
  readonly reportingManagerId: string | null;
  readonly zoneId?: string | null;
  readonly cityId?: string | null;
  readonly clusterId?: string | null;
}

async function insertSyntheticUser(
  client: Queryable,
  spec: RawUserSpec,
  grantedBy: string | null,
): Promise<SeededUser> {
  const emailCi = spec.email.trim().toLowerCase();
  if (!emailCi.endsWith('.invalid')) {
    throw new Error(`Test fixture email must use .invalid domain: ${emailCi}`);
  }

  const userRes = await client.query<{ id: string }>(
    `INSERT INTO tvastar.app_user (
       email_ci, display_name, is_outside, vendor_company_id, reporting_manager_id, active, extra_fields_json
     ) VALUES ($1, $2, $3, $4::bigint, $5::bigint, true, $6::jsonb)
     RETURNING id::text AS id`,
    [
      emailCi,
      spec.displayName,
      spec.isOutside,
      spec.vendorCompanyId,
      spec.reportingManagerId,
      JSON.stringify({ synthetic: true, fixture: 'seed-users', role_code: spec.roleCode }),
    ],
  );
  const id = userRes.rows[0]?.id;
  if (!id) {
    throw new Error(`Failed to insert test fixture user ${emailCi}`);
  }

  await client.query(
    `INSERT INTO tvastar.user_role_grant (user_id, role_code, zone_id, city_id, cluster_id, granted_by)
     VALUES ($1::bigint, $2::smallint, $3::bigint, $4::bigint, $5::bigint, $6::bigint)`,
    [
      id,
      spec.roleCode,
      spec.zoneId ?? null,
      spec.cityId ?? null,
      spec.clusterId ?? null,
      grantedBy,
    ],
  );

  return {
    id,
    emailCi,
    displayName: spec.displayName,
    roleCode: spec.roleCode,
    isOutside: spec.isOutside,
    vendorCompanyId: spec.vendorCompanyId,
    reportingManagerId: spec.reportingManagerId,
  };
}

/**
 * Seeds the complete synthetic 25-role + custom 9050 + multi-zone/city/cluster/vendor fixture graph
 * inside the caller's transaction (always `.invalid` email domains).
 */
export async function seedTestUsers(client: Queryable, suffix = 't1'): Promise<SeededTestUsers> {
  const tag = suffix.toLowerCase().replace(/[^a-z0-9]/g, '');

  // 1. Custom DB role_policy row 9050 (DM-W459)
  await client.query(
    `INSERT INTO tvastar.state_codes (code, vocabulary, alias, meaning, sort_order, active)
     VALUES (
       9050,
       'role',
       'Regional Audit Observer (Custom)',
       'Synthetic custom DB role_policy role in 9001..9099 (DM-W459)',
       9050,
       true
     )
     ON CONFLICT (code) DO NOTHING`,
  );
  await client.query(
    `INSERT INTO tvastar.role_policy (
       role_code, scope_kind_code, commercial_allowed, settings_keeper,
       allowed_screens, allowed_actions, extra_fields_json
     ) VALUES (
       9050, 9883, false, false,
       ARRAY['s_board','s_store','s_tasks','s_notifications','s_profile'],
       ARRAY['auth.google.login','profile.ooo.save','profile.session.signout'],
       '{"synthetic":true,"custom_role":true}'::jsonb
     )
     ON CONFLICT (role_code) DO NOTHING`,
  );

  // 2. Zones (SOUTH, WEST) and Cities (BLR, HYD in SOUTH; MUM in WEST)
  const zoneSouthRes = await client.query<{ id: string }>(
    `INSERT INTO tvastar.zone (zone_code, name, active, extra_fields_json)
     VALUES ($1, $2, true, '{"synthetic":true}'::jsonb)
     RETURNING id::text AS id`,
    [`SOUTH_${tag.toUpperCase()}`, `Synthetic South ${tag}`],
  );
  const zoneWestRes = await client.query<{ id: string }>(
    `INSERT INTO tvastar.zone (zone_code, name, active, extra_fields_json)
     VALUES ($1, $2, true, '{"synthetic":true}'::jsonb)
     RETURNING id::text AS id`,
    [`WEST_${tag.toUpperCase()}`, `Synthetic West ${tag}`],
  );
  const zoneSouth = zoneSouthRes.rows[0]?.id;
  const zoneWest = zoneWestRes.rows[0]?.id;
  if (!zoneSouth || !zoneWest) {
    throw new Error('Failed to create synthetic test zones');
  }

  const upsertCity = async (
    cityCode: string,
    name: string,
    zoneId: string,
  ): Promise<string> => {
    const existing = await client.query<{ id: string }>(
      `SELECT id::text AS id FROM tvastar.city WHERE city_code = $1 AND active = true LIMIT 1`,
      [cityCode],
    );
    if (existing.rows[0]) {
      await client.query(`UPDATE tvastar.city SET zone_id = $2::bigint WHERE id = $1::bigint`, [
        existing.rows[0].id,
        zoneId,
      ]);
      return existing.rows[0].id;
    }
    const ins = await client.query<{ id: string }>(
      `INSERT INTO tvastar.city (zone_id, city_code, name, active, extra_fields_json)
       VALUES ($1::bigint, $2, $3, true, '{"synthetic":true}'::jsonb)
       RETURNING id::text AS id`,
      [zoneId, cityCode, name],
    );
    const id = ins.rows[0]?.id;
    if (!id) {
      throw new Error(`Failed to create synthetic city ${cityCode}`);
    }
    return id;
  };

  const cityBlr = await upsertCity('BLR', `Synthetic Bengaluru ${tag}`, zoneSouth);
  const cityHyd = await upsertCity('HYD', `Synthetic Hyderabad ${tag}`, zoneSouth);
  const cityMum = await upsertCity('MUM', `Synthetic Mumbai ${tag}`, zoneWest);

  // 3. Vendor companies (2 build vendors 9731 + 1 design agency 9732)
  const insVendor = async (kindCode: 9731 | 9732, name: string): Promise<string> => {
    const res = await client.query<{ id: string }>(
      `INSERT INTO tvastar.vendor_company (kind_code, legal_name, active, extra_fields_json)
       VALUES ($1::smallint, $2, true, '{"synthetic":true}'::jsonb)
       RETURNING id::text AS id`,
      [kindCode, name],
    );
    const id = res.rows[0]?.id;
    if (!id) {
      throw new Error(`Failed to create synthetic vendor ${name}`);
    }
    return id;
  };

  const buildA = await insVendor(9731, `SynBuild Civil A ${tag}`);
  const buildB = await insVendor(9731, `SynCool HVAC B ${tag}`);
  const designAgencyCo = await insVendor(9732, `SynSpace Agency ${tag}`);

  // 4. Users across all 25 canonical roles + multi-Retail-Head + rival vendor + custom 9050
  const ceo = await insertSyntheticUser(
    client,
    {
      email: `syn.ceo.${tag}@ops.example.invalid`,
      displayName: 'Syn CEO',
      roleCode: 9017,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: null, // DM-W314 top exec with NULL manager
    },
    null,
  );
  const cpo = await insertSyntheticUser(
    client,
    {
      email: `syn.cpo.${tag}@ops.example.invalid`,
      displayName: 'Syn CPO',
      roleCode: 9016,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: ceo.id,
    },
    null,
  );
  const toolAdmin = await insertSyntheticUser(
    client,
    {
      email: `syn.tooladmin.${tag}@ops.example.invalid`,
      displayName: 'Syn Tool Admin',
      roleCode: 9020,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: cpo.id,
    },
    null,
  );
  const cfo = await insertSyntheticUser(
    client,
    {
      email: `syn.cfo.${tag}@ops.example.invalid`,
      displayName: 'Syn CFO',
      roleCode: 9015,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: ceo.id,
    },
    toolAdmin.id,
  );
  const vpRetail = await insertSyntheticUser(
    client,
    {
      email: `syn.vpretail.${tag}@ops.example.invalid`,
      displayName: 'Syn VP Retail',
      roleCode: 9024,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: ceo.id,
    },
    toolAdmin.id,
  );
  const projHead = await insertSyntheticUser(
    client,
    {
      email: `syn.projhead.${tag}@ops.example.invalid`,
      displayName: 'Syn Project Head',
      roleCode: 9003,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: cpo.id,
    },
    toolAdmin.id,
  );
  const pm = await insertSyntheticUser(
    client,
    {
      email: `syn.pm.${tag}@ops.example.invalid`,
      displayName: 'Syn PM',
      roleCode: 9002,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: projHead.id,
    },
    toolAdmin.id,
  );
  const retailHeadAllIndia = await insertSyntheticUser(
    client,
    {
      email: `syn.rh.india.${tag}@ops.example.invalid`,
      displayName: 'Syn Retail Head All-India',
      roleCode: 9005,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: vpRetail.id,
    },
    toolAdmin.id,
  );
  const retailHeadSouth = await insertSyntheticUser(
    client,
    {
      email: `syn.rh.south.${tag}@ops.example.invalid`,
      displayName: 'Syn Retail Head South',
      roleCode: 9005,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: vpRetail.id,
      zoneId: zoneSouth,
    },
    toolAdmin.id,
  );
  const retailHeadWest = await insertSyntheticUser(
    client,
    {
      email: `syn.rh.west.${tag}@ops.example.invalid`,
      displayName: 'Syn Retail Head West',
      roleCode: 9005,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: vpRetail.id,
      zoneId: zoneWest,
    },
    toolAdmin.id,
  );
  const cityHeadBlr = await insertSyntheticUser(
    client,
    {
      email: `syn.cityhead.blr.${tag}@ops.example.invalid`,
      displayName: 'Syn City Head BLR',
      roleCode: 9004,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: retailHeadSouth.id,
      cityId: cityBlr,
    },
    toolAdmin.id,
  );
  const hunting = await insertSyntheticUser(
    client,
    {
      email: `syn.hunting.${tag}@ops.example.invalid`,
      displayName: 'Syn Hunting BLR',
      roleCode: 9001,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: cityHeadBlr.id,
      cityId: cityBlr,
    },
    toolAdmin.id,
  );
  const retailCoord = await insertSyntheticUser(
    client,
    {
      email: `syn.retailcoord.${tag}@ops.example.invalid`,
      displayName: 'Syn Retail Coordinator',
      roleCode: 9006,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: retailHeadAllIndia.id,
    },
    toolAdmin.id,
  );
  const retailRep = await insertSyntheticUser(
    client,
    {
      email: `syn.retailrep.${tag}@ops.example.invalid`,
      displayName: 'Syn Retail Rep',
      roleCode: 9007,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: cityHeadBlr.id,
    },
    toolAdmin.id,
  );
  const procHead = await insertSyntheticUser(
    client,
    {
      email: `syn.prochead.${tag}@ops.example.invalid`,
      displayName: 'Syn Procurement Head',
      roleCode: 9009,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: cfo.id,
    },
    toolAdmin.id,
  );
  const procurement = await insertSyntheticUser(
    client,
    {
      email: `syn.procurement.${tag}@ops.example.invalid`,
      displayName: 'Syn Procurement Team',
      roleCode: 9008,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: procHead.id,
    },
    toolAdmin.id,
  );
  const finance = await insertSyntheticUser(
    client,
    {
      email: `syn.finance.${tag}@ops.example.invalid`,
      displayName: 'Syn Finance',
      roleCode: 9010,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: cfo.id,
    },
    toolAdmin.id,
  );
  const compliance = await insertSyntheticUser(
    client,
    {
      email: `syn.compliance.${tag}@ops.example.invalid`,
      displayName: 'Syn Compliance Manager',
      roleCode: 9011,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: cpo.id,
    },
    toolAdmin.id,
  );
  const centralFm = await insertSyntheticUser(
    client,
    {
      email: `syn.centralfm.${tag}@ops.example.invalid`,
      displayName: 'Syn Central FM',
      roleCode: 9013,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: cpo.id,
    },
    toolAdmin.id,
  );
  const cityFmBlr = await insertSyntheticUser(
    client,
    {
      email: `syn.cityfm.blr.${tag}@ops.example.invalid`,
      displayName: 'Syn City FM BLR',
      roleCode: 9012,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: centralFm.id,
      cityId: cityBlr,
    },
    toolAdmin.id,
  );
  // Store Manager 9014: no direct cluster_id on grant — inherits BLR-EAST solely via cluster.store_manager_user_id (DM-W460)!
  const storeMgr = await insertSyntheticUser(
    client,
    {
      email: `syn.storemgr.${tag}@ops.example.invalid`,
      displayName: 'Syn Store Manager BLR',
      roleCode: 9014,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: cityHeadBlr.id,
    },
    toolAdmin.id,
  );
  const openingTeam = await insertSyntheticUser(
    client,
    {
      email: `syn.openingteam.${tag}@ops.example.invalid`,
      displayName: 'Syn Opening Team Member',
      roleCode: 9025,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: storeMgr.id,
    },
    toolAdmin.id,
  );
  const systemWorker = await insertSyntheticUser(
    client,
    {
      email: `syn.system.${tag}@ops.example.invalid`,
      displayName: 'Syn Tvastar Worker',
      roleCode: 9023,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: null,
    },
    toolAdmin.id,
  );
  const custom9050 = await insertSyntheticUser(
    client,
    {
      email: `syn.custom9050.${tag}@ops.example.invalid`,
      displayName: 'Syn Custom Role 9050',
      roleCode: CUSTOM_TEST_ROLE_CODE,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: cityHeadBlr.id,
      cityId: cityBlr,
    },
    toolAdmin.id,
  );
  const reporterBlr = await insertSyntheticUser(
    client,
    {
      email: `syn.reporter.blr.${tag}@ops.example.invalid`,
      displayName: 'Syn CPO Reporter BLR',
      roleCode: REPORTER_TEST_ROLE_CODE,
      isOutside: false,
      vendorCompanyId: null,
      reportingManagerId: storeMgr.id,
    },
    toolAdmin.id,
  );
  const designAgency = await insertSyntheticUser(
    client,
    {
      email: `syn.agency.${tag}@agency-syn.invalid`,
      displayName: 'Syn Design Agency User',
      roleCode: 9018,
      isOutside: true,
      vendorCompanyId: designAgencyCo,
      reportingManagerId: null,
    },
    toolAdmin.id,
  );
  const vendorA = await insertSyntheticUser(
    client,
    {
      email: `syn.vendora.${tag}@vendor-syn.invalid`,
      displayName: 'Syn Build Vendor A',
      roleCode: 9019,
      isOutside: true,
      vendorCompanyId: buildA,
      reportingManagerId: null,
    },
    toolAdmin.id,
  );
  const vendorB = await insertSyntheticUser(
    client,
    {
      email: `syn.vendorb.${tag}@vendor-syn.invalid`,
      displayName: 'Syn Build Vendor B',
      roleCode: 9019,
      isOutside: true,
      vendorCompanyId: buildB,
      reportingManagerId: null,
    },
    toolAdmin.id,
  );
  const vendorSiteA = await insertSyntheticUser(
    client,
    {
      email: `syn.vendorsitea.${tag}@vendor-syn.invalid`,
      displayName: 'Syn Vendor A Site Supervisor',
      roleCode: 9021,
      isOutside: true,
      vendorCompanyId: buildA,
      reportingManagerId: null,
    },
    toolAdmin.id,
  );
  const externalParty = await insertSyntheticUser(
    client,
    {
      email: `syn.external.${tag}@external-syn.invalid`,
      displayName: 'Syn Non-Login External Party',
      roleCode: 9022,
      isOutside: true,
      vendorCompanyId: buildA,
      reportingManagerId: null,
    },
    toolAdmin.id,
  );

  // 5. Clusters (BLR-EAST owned by storeMgr via cluster.store_manager_user_id; BLR-SOUTH & MUM-WEST unassigned)
  const insCluster = async (
    cityId: string,
    code: string,
    name: string,
    mgrId: string | null,
  ): Promise<string> => {
    const res = await client.query<{ id: string }>(
      `INSERT INTO tvastar.cluster (city_id, cluster_code, name, store_manager_user_id, active, extra_fields_json)
       VALUES ($1::bigint, $2, $3, $4::bigint, true, '{"synthetic":true}'::jsonb)
       RETURNING id::text AS id`,
      [cityId, code, name, mgrId],
    );
    const id = res.rows[0]?.id;
    if (!id) {
      throw new Error(`Failed to create synthetic cluster ${code}`);
    }
    return id;
  };

  const blrEast = await insCluster(cityBlr, `BLR-EAST-${tag}`, `Syn BLR East ${tag}`, storeMgr.id);
  const blrSouth = await insCluster(cityBlr, `BLR-SOUTH-${tag}`, `Syn BLR South ${tag}`, null);
  const mumWest = await insCluster(cityMum, `MUM-WEST-${tag}`, `Syn MUM West ${tag}`, null);

  const users = {
    hunting,
    pm,
    projHead,
    cityHeadBlr,
    retailHeadAllIndia,
    retailHeadSouth,
    retailHeadWest,
    retailCoord,
    retailRep,
    procurement,
    procHead,
    finance,
    compliance,
    cityFmBlr,
    centralFm,
    storeMgr,
    cfo,
    cpo,
    ceo,
    designAgency,
    vendorA,
    vendorB,
    toolAdmin,
    vendorSiteA,
    externalParty,
    systemWorker,
    vpRetail,
    openingTeam,
    custom9050,
    reporterBlr,
  } as const;

  const byRoleCode = new Map<number, SeededUser>([
    [9001, hunting],
    [9002, pm],
    [9003, projHead],
    [9004, cityHeadBlr],
    [9005, retailHeadAllIndia],
    [9006, retailCoord],
    [9007, retailRep],
    [9008, procurement],
    [9009, procHead],
    [9010, finance],
    [9011, compliance],
    [9012, cityFmBlr],
    [9013, centralFm],
    [9014, storeMgr],
    [9015, cfo],
    [9016, cpo],
    [9017, ceo],
    [9018, designAgency],
    [9019, vendorA],
    [9020, toolAdmin],
    [9021, vendorSiteA],
    [9022, externalParty],
    [9023, systemWorker],
    [9024, vpRetail],
    [9025, openingTeam],
    [REPORTER_TEST_ROLE_CODE, reporterBlr],
    [CUSTOM_TEST_ROLE_CODE, custom9050],
  ]);

  return {
    zones: { south: zoneSouth, west: zoneWest },
    cities: { blr: cityBlr, hyd: cityHyd, mum: cityMum },
    clusters: { blrEast, blrSouth, mumWest },
    vendors: { buildA, buildB, designAgency: designAgencyCo },
    users,
    byRoleCode,
  };
}

export const seedSyntheticUsers = seedTestUsers;
