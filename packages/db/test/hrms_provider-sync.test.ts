// rigor: small — unit + PostgreSQL 18 RLS integration tests for hrms_provider org-tree mapper & sync
import type { Pool, PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type hrms_providerRawRow,
  type PoolLike,
  createDbPool,
  maphrms_providerRowsToTvastarRoster,
  resolveCanonicalCityCode,
  synchrms_providerRosterToDb,
} from '../src/index.js';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ??
  'postgres://tvastar_app:local_dev_only@127.0.0.1:54330/tvastar_test';

function savepointPoolAdapter(client: PoolClient): PoolLike {
  let seq = 0;
  let currentSp = 'sp_0';
  return {
    query: (text, values) => client.query(text, values),
    connect: async () => ({
      query: async (text: string, values?: readonly unknown[]) => {
        const trimmed = text.trim().toUpperCase();
        if (trimmed === 'BEGIN') {
          seq += 1;
          currentSp = `sp_dbx_${seq}`;
          return client.query(`SAVEPOINT ${currentSp}`);
        }
        if (trimmed === 'COMMIT') {
          return client.query(`RELEASE SAVEPOINT ${currentSp}`);
        }
        if (trimmed === 'ROLLBACK') {
          return client.query(`ROLLBACK TO SAVEPOINT ${currentSp}`);
        }
        return client.query(text, values as unknown[]);
      },
      release: () => undefined,
    }),
    end: async () => undefined,
  };
}

const SYNTHETIC_FEED: readonly hrms_providerRawRow[] = [
  // Self-referencing synthetic admin cycle (must be ignored safely)
  {
    employee_id: 'ADM0',
    first_name: 'System',
    last_name: 'Admin',
    employee_status: 'Active',
    designation: 'N.A.',
    company_email_id: 'hr@corp.invalid',
    direct_manager_employee_id: 'ADM0',
  },
  // 1. CPO -> Project & Admin Head -> 2 reportees (1 corporate email, 1 personal email)
  {
    employee_id: 'E100',
    first_name: 'Cpo',
    last_name: 'Anchor',
    employee_status: 'Active',
    designation: 'VP - Central Operations (DES_866)',
    'sub-function': 'Central Operations',
    company_email_id: 'cpo.anchor@corp.invalid',
    office_city: 'Bangalore',
    direct_manager_employee_id: 'E001',
  },
  {
    employee_id: 'E101',
    first_name: 'Proj',
    last_name: 'Head',
    employee_status: 'Active',
    designation: 'Senior Manager (DES_651)',
    'sub-function': 'Project and Admin (DEP_248)',
    company_email_id: 'proj.head@corp.invalid',
    office_city: 'Bangalore',
    direct_manager_employee_id: 'E100',
  },
  {
    employee_id: 'E102',
    first_name: 'City',
    last_name: 'Lead',
    employee_status: 'Active',
    designation: 'Project Lead (DES_701)',
    'sub-function': 'Project and Admin (DEP_248)',
    company_email_id: 'city.lead@corp.invalid',
    office_city: 'Hyderabad',
    direct_manager_employee_id: 'E101',
  },
  {
    employee_id: 'E103',
    first_name: 'Missing',
    last_name: 'CorpMail',
    employee_status: 'Active',
    designation: 'Executive (DES_702)',
    'sub-function': 'Project and Admin (DEP_248)',
    company_email_id: 'missing.corpmail@personal.invalid',
    office_city: 'Gurugram',
    direct_manager_employee_id: 'E101',
  },
  // 2. VP Consumer P&L -> Retail ServiceHub Head + Doctor Business Head + reportees + skipped FieldSpecialist
  {
    employee_id: 'E200',
    first_name: 'Vp',
    last_name: 'Retail',
    employee_status: 'Active',
    designation: 'VP-Consumer P&L (DES_323)',
    'sub-function': 'Consumer',
    company_email_id: 'vp.retail@corp.invalid',
    office_city: 'Bangalore',
    direct_manager_employee_id: 'E001',
  },
  {
    employee_id: 'E201',
    first_name: 'Occ',
    last_name: 'Head',
    employee_status: 'Active',
    designation: 'Associate Director (DES_806)',
    'sub-function': 'Retail ServiceHub Head (DEP_287)',
    company_email_id: 'occ.head@corp.invalid',
    office_city: 'Gurugram',
    direct_manager_employee_id: 'E200',
  },
  {
    employee_id: 'E202',
    first_name: 'Pune',
    last_name: 'CityHead',
    employee_status: 'Active',
    designation: 'City Sales Head (DES_500)',
    'sub-function': 'City Head (DEP_225)',
    company_email_id: 'pune.ch@corp.invalid',
    office_city: 'Pune',
    direct_manager_employee_id: 'E201',
  },
  {
    employee_id: 'E203',
    first_name: 'Mum',
    last_name: 'Hunter',
    employee_status: 'Active',
    designation: 'BDM (DES_501)',
    'sub-function': 'Retail Hunter (DEP_286)',
    company_email_id: 'mum.hunter@corp.invalid',
    office_city: 'Mumbai',
    direct_manager_employee_id: 'E202',
  },
  {
    employee_id: 'E204',
    first_name: 'Field',
    last_name: 'field_specialist',
    employee_status: 'Active',
    designation: 'Phlebotomist (DES_599)',
    'sub-function': 'ServiceHub FieldSpecialist (DEP_239)',
    company_email_id: 'field.field_specialist@corp.invalid',
    office_city: 'Mumbai',
    direct_manager_employee_id: 'E202',
  },
  {
    employee_id: 'E210',
    first_name: 'Doc',
    last_name: 'Head',
    employee_status: 'Active',
    designation: 'Director (DES_810)',
    'sub-function': 'Doctor Business Head (DEP_290)',
    company_email_id: 'doc.head@corp.invalid',
    office_city: 'Bangalore',
    direct_manager_employee_id: 'E200',
  },
  {
    employee_id: 'E211',
    first_name: 'Blr',
    last_name: 'ClusterMgr',
    employee_status: 'Active',
    designation: 'Cluster Manager (DES_510)',
    'sub-function': 'Cluster Sales (DEP_252)',
    company_email_id: 'blr.cm@corp.invalid',
    office_city: 'Bengaluru',
    direct_manager_employee_id: 'E210',
  },
  {
    employee_id: 'E212',
    first_name: 'Blr',
    last_name: 'RetailOps',
    employee_status: 'Active',
    designation: 'Manager (DES_511)',
    'sub-function': 'Retail Operations (DEP_305)',
    company_email_id: 'blr.ops@corp.invalid',
    office_city: 'Bengaluru',
    direct_manager_employee_id: 'E210',
  },
  // 3. CEO + CFO + Procurement Head + Finance
  {
    employee_id: 'E001',
    first_name: 'Chief',
    last_name: 'Exec',
    employee_status: 'Active',
    designation: 'Founder & CEO (DES_282)',
    'sub-function': 'Founders Office',
    company_email_id: 'ceo@corp.invalid',
    office_city: 'Bangalore',
  },
  {
    employee_id: 'E300',
    first_name: 'Vp',
    last_name: 'Finance',
    employee_status: 'Active',
    designation: 'VP - Finance (DES_601)',
    'sub-function': 'Finance (DEP_105)',
    company_email_id: 'cfo@corp.invalid',
    office_city: 'Bangalore',
    direct_manager_employee_id: 'E001',
  },
  {
    employee_id: 'E301',
    first_name: 'Proc',
    last_name: 'Director',
    employee_status: 'Active',
    designation: 'Associate Director (DES_606)',
    'sub-function': 'Purchasing (DEP_118)',
    company_email_id: 'proc.head@corp.invalid',
    office_city: 'Bangalore',
    direct_manager_employee_id: 'E300',
  },
  {
    employee_id: 'E302',
    first_name: 'Fin',
    last_name: 'Controller',
    employee_status: 'Active',
    designation: 'Manager (DES_610)',
    'sub-function': 'Finance (DEP_105)',
    company_email_id: 'fin.mgr@corp.invalid',
    office_city: 'Bangalore',
    direct_manager_employee_id: 'E300',
  },
  {
    employee_id: 'E303',
    first_name: 'Legal',
    last_name: 'Compliance',
    employee_status: 'Active',
    designation: 'Assistant Manager (DES_871)',
    'sub-function': 'Legal & Compliance (DEP_303)',
    company_email_id: 'legal.comp@corp.invalid',
    office_city: 'Bangalore',
    direct_manager_employee_id: 'E300',
  },
];

describe('hrms_provider-sync', () => {
  let pool: Pool;

  beforeAll(() => {
    pool = createDbPool({
      connectionString: TEST_DB_URL,
      max: 2,
      applicationName: 'tvastar-dbx-test',
    });
  });

  afterAll(async () => {
    await pool.end();
  });

  it('normalizes canonical Tvastar city codes', () => {
    expect(resolveCanonicalCityCode('Bangalore')).toBe('BLR');
    expect(resolveCanonicalCityCode('Hyderabad')).toBe('HYD');
    expect(resolveCanonicalCityCode('Navi Mumbai')).toBe('MUM');
    expect(resolveCanonicalCityCode('Pune')).toBe('PNQ');
    expect(resolveCanonicalCityCode('Gurugram')).toBe('GGN');
    expect(resolveCanonicalCityCode('Noida')).toBe('NCR');
    expect(resolveCanonicalCityCode('N.A.')).toBeNull();
  });

  it('maps CPO/InfraLead, QualityVP/Kamal, QualityVP/Santhosh, and Exec/Finance/Procurement subtrees cleanly', () => {
    const plan = maphrms_providerRowsToTvastarRoster(SYNTHETIC_FEED, ['corp.invalid']);
    expect(plan.totalFeedRows).toBe(SYNTHETIC_FEED.length);
    // ADM0 (N.A.) excluded from activeFeedRows
    expect(plan.activeFeedRows).toBe(SYNTHETIC_FEED.length - 1);
    // E103 has @personal.invalid -> surfaced in unprovisionedPersonal; E204 FieldSpecialist skipped
    expect(plan.unprovisionedPersonal).toHaveLength(1);
    expect(plan.unprovisionedPersonal[0]?.hrms_providerEmployeeId).toBe('E103');

    const byEmail = new Map(plan.mapped.map((m) => [m.emailCi, m]));
    expect(byEmail.has('field.field_specialist@corp.invalid')).toBe(false);
    expect(byEmail.get('cpo.anchor@corp.invalid')?.grants.map((g) => g.roleCode)).toEqual([
      9016, 9020,
    ]);
    expect(byEmail.get('proj.head@corp.invalid')?.grants.map((g) => g.roleCode)).toEqual([
      9003, 9013, 9020,
    ]);
    expect(byEmail.get('city.lead@corp.invalid')?.grants).toEqual([
      { roleCode: 9002, cityScoped: false },
      { roleCode: 9012, cityScoped: true },
    ]);
    expect(byEmail.get('city.lead@corp.invalid')?.cityCode).toBe('HYD');
    expect(byEmail.get('occ.head@corp.invalid')?.grants.map((g) => g.roleCode)).toEqual([9005]);
    expect(byEmail.get('pune.ch@corp.invalid')?.grants).toEqual([
      { roleCode: 9004, cityScoped: true },
    ]);
    expect(byEmail.get('mum.hunter@corp.invalid')?.grants).toEqual([
      { roleCode: 9001, cityScoped: true },
    ]);
    expect(byEmail.get('doc.head@corp.invalid')?.grants.map((g) => g.roleCode)).toEqual([9005]);
    expect(byEmail.get('blr.cm@corp.invalid')?.grants).toEqual([
      { roleCode: 9014, cityScoped: true },
    ]);
    expect(byEmail.get('blr.ops@corp.invalid')?.grants.map((g) => g.roleCode)).toEqual([
      9006, 9025,
    ]);
    expect(byEmail.get('proc.head@corp.invalid')?.grants.map((g) => g.roleCode)).toEqual([9009]);
    expect(byEmail.get('fin.mgr@corp.invalid')?.grants.map((g) => g.roleCode)).toEqual([9010]);
    expect(byEmail.get('legal.comp@corp.invalid')?.grants.map((g) => g.roleCode)).toEqual([9011]);
  });

  it('syncs idempotently into PostgreSQL 18 under RLS and wires reporting_manager_id', async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const spPool = savepointPoolAdapter(client);

      const first = await synchrms_providerRosterToDb(spPool, SYNTHETIC_FEED, {
        allowedDomains: ['corp.invalid'],
      });
      expect(first.mappedStaffCount).toBe(15);
      expect(first.upsertedUsers).toBe(15);
      expect(first.insertedRoleGrants).toBeGreaterThanOrEqual(19);

      // Re-run exact same feed: 0 duplicate role grants inserted
      const second = await synchrms_providerRosterToDb(spPool, SYNTHETIC_FEED, {
        allowedDomains: ['corp.invalid'],
      });
      expect(second.mappedStaffCount).toBe(15);
      expect(second.insertedRoleGrants).toBe(0);
      expect(second.deactivatedUsers).toBe(0);

      // Verify reporting_manager_id linkage (city.lead -> proj.head -> cpo.anchor)
      await client.query(`SET LOCAL app.scope_all = 'on'`);
      const chain = await client.query<{ email_ci: string; mgr_email: string | null }>(
        `SELECT u.email_ci, m.email_ci AS mgr_email
           FROM tvastar.app_user u
           LEFT JOIN tvastar.app_user m ON m.id = u.reporting_manager_id
          WHERE u.email_ci IN ('city.lead@corp.invalid', 'proj.head@corp.invalid')
          ORDER BY u.email_ci`,
      );
      expect(chain.rows).toEqual([
        { email_ci: 'city.lead@corp.invalid', mgr_email: 'proj.head@corp.invalid' },
        { email_ci: 'proj.head@corp.invalid', mgr_email: 'cpo.anchor@corp.invalid' },
      ]);
    } finally {
      await client.query('ROLLBACK').catch(() => undefined);
      client.release();
    }
  });
});
