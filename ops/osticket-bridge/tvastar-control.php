<?php
declare(strict_types=1);

/**
 * Tvastar Phase 2 Zero-Admin osTicket v1.18 Control Plane (R12, CPO-05, CPO-16).
 * Deployed to <osticket_root>/api/tvastar-control.php alongside api.inc.php.
 * Enforces:
 *   1. X-API-Key validated against ost_api_key (isactive = 1)
 *   2. X-Tvastar-Timestamp (<=300s) + X-Tvastar-Signature HMAC-SHA256
 *   3. Idempotency-Key replay receipt cache in ost_config (namespace = 'tvastar_idem')
 *   4. Zero-Delete Rule (E5): retirements set status=0 or flags=0, never DELETE
 *   5. Transactional before_snapshot_json & after_snapshot_json across all 8 actions
 */

require_once __DIR__ . '/api.inc.php';
require_once INCLUDE_DIR . 'class.api.php';
require_once INCLUDE_DIR . 'class.dynamic_forms.php';
require_once INCLUDE_DIR . 'class.list.php';
require_once INCLUDE_DIR . 'class.sla.php';
require_once INCLUDE_DIR . 'class.topic.php';
require_once INCLUDE_DIR . 'class.dept.php';
require_once INCLUDE_DIR . 'class.team.php';
require_once INCLUDE_DIR . 'class.filter.php';
require_once INCLUDE_DIR . 'class.config.php';
require_once INCLUDE_DIR . 'class.ticket.php';

header('Content-Type: application/json; charset=utf-8');

function tvastar_json_exit(int $status, array $body): never {
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    tvastar_json_exit(405, ['ok' => false, 'error' => 'METHOD_NOT_ALLOWED']);
}

$apiKeyHeader = trim((string)($_SERVER['HTTP_X_API_KEY'] ?? ''));
$sigHeader    = trim((string)($_SERVER['HTTP_X_TVASTAR_SIGNATURE'] ?? ''));
$tsHeader     = trim((string)($_SERVER['HTTP_X_TVASTAR_TIMESTAMP'] ?? ''));
$idemKey      = trim((string)($_SERVER['HTTP_IDEMPOTENCY_KEY'] ?? $_SERVER['HTTP_X_IDEMPOTENCY_KEY'] ?? ''));
$bridgeSecret = (string)getenv('TVASTAR_BRIDGE_SECRET');

if ($apiKeyHeader === '' || $sigHeader === '' || $tsHeader === '' || $idemKey === '' || $bridgeSecret === '') {
    tvastar_json_exit(401, ['ok' => false, 'error' => 'MISSING_AUTH_OR_IDEMPOTENCY_HEADERS']);
}

$keySql = 'SELECT id FROM ' . API_KEY_TABLE . ' WHERE apikey = ' . db_input($apiKeyHeader) . ' AND isactive = 1 LIMIT 1';
$keyRes = db_query($keySql);
if (!$keyRes || db_num_rows($keyRes) < 1) {
    tvastar_json_exit(401, ['ok' => false, 'error' => 'INVALID_OSTICKET_API_KEY']);
}

$tsInt = ctype_digit($tsHeader) ? (int)$tsHeader : 0;
if ($tsInt <= 0 || abs(time() - $tsInt) > 300) {
    tvastar_json_exit(401, ['ok' => false, 'error' => 'TIMESTAMP_OUTSIDE_REPLAY_WINDOW']);
}

$rawBody = (string)file_get_contents('php://input');
$expectedSig = 'sha256=' . hash_hmac('sha256', $tsHeader . '.' . $rawBody, $bridgeSecret);
if (!hash_equals($expectedSig, $sigHeader)) {
    tvastar_json_exit(401, ['ok' => false, 'error' => 'INVALID_HMAC_SIGNATURE']);
}

$payload = json_decode($rawBody, true);
if (!is_array($payload) || empty($payload['action'])) {
    tvastar_json_exit(400, ['ok' => false, 'error' => 'INVALID_JSON_PAYLOAD']);
}

$action = (string)$payload['action'];

// Idempotency lookup for mutating actions
if ($action !== 'introspect') {
    $idemRes = db_query(
        'SELECT value FROM ' . CONFIG_TABLE .
        " WHERE namespace = 'tvastar_idem' AND `key` = " . db_input($idemKey) . ' LIMIT 1'
    );
    if ($idemRes && ($row = db_fetch_row($idemRes))) {
        $cached = json_decode((string)$row[0], true);
        if (is_array($cached)) {
            $cached['idempotent_replay'] = true;
            tvastar_json_exit(200, $cached);
        }
    }
}

const WHITELISTED_OST_CONFIG_KEYS = [
    'max_file_size',
    'file_types',
    'allow_attachments',
    'enable_captcha',
    'default_sla_id',
    'default_dept_id',
    'ticket_number_format',
    'auto_claim_tickets',
];

function tvastar_fetch_all(string $sql): array {
    $rows = [];
    $res = db_query($sql);
    if ($res) {
        while ($r = db_fetch_array($res)) {
            $rows[] = $r;
        }
    }
    return $rows;
}

function tvastar_capture_snapshot(): array {
    $inKeys = "'" . implode("','", WHITELISTED_OST_CONFIG_KEYS) . "'";
    return [
        'captured_at_utc' => gmdate('Y-m-d\TH:i:s\Z'),
        'lists'           => tvastar_fetch_all('SELECT id, name, name_plural, sort_mode, type, notes FROM ' . LIST_TABLE . ' ORDER BY id'),
        'list_items'      => tvastar_fetch_all('SELECT id, list_id, status, value, extra, sort, properties FROM ' . LIST_ITEM_TABLE . ' ORDER BY list_id, sort, id'),
        'forms'           => tvastar_fetch_all('SELECT id, type, flags, title, instructions, name FROM ' . FORM_SEC_TABLE . ' ORDER BY id'),
        'form_fields'     => tvastar_fetch_all('SELECT id, form_id, flags, type, label, name, configuration, sort, hint FROM ' . FORM_FIELD_TABLE . ' ORDER BY form_id, sort, id'),
        'slas'            => tvastar_fetch_all('SELECT id, schedule_id, flags, grace_period, name, notes FROM ' . SLA_TABLE . ' ORDER BY id'),
        'topics'          => tvastar_fetch_all('SELECT topic_id, topic_pid, ispublic, noautoresp, flags, status_id, priority_id, dept_id, staff_id, team_id, sla_id, sort, topic FROM ' . TOPIC_TABLE . ' ORDER BY topic_id'),
        'departments'     => tvastar_fetch_all('SELECT id, pid, sla_id, manager_id, flags, ispublic, name FROM ' . DEPT_TABLE . ' ORDER BY id'),
        'teams'           => tvastar_fetch_all('SELECT team_id, lead_id, flags, name FROM ' . TEAM_TABLE . ' ORDER BY team_id'),
        'filters'         => tvastar_fetch_all('SELECT id, execorder, isactive, match_all_rules, stop_onmatch, target, name FROM ' . FILTER_TABLE . ' ORDER BY execorder, id'),
        'config'          => tvastar_fetch_all('SELECT id, namespace, `key`, value FROM ' . CONFIG_TABLE . " WHERE namespace = 'core' AND `key` IN ($inKeys) ORDER BY `key`"),
    ];
}

if ($action === 'introspect') {
    $snap = tvastar_capture_snapshot();
    tvastar_json_exit(200, [
        'ok' => true,
        'action' => 'introspect',
        'before_snapshot_json' => $snap,
        'after_snapshot_json'  => $snap,
    ]);
}

$beforeSnapshot = tvastar_capture_snapshot();
db_query('START TRANSACTION');

try {
    $resultMeta = [];

    switch ($action) {
        case 'sync_lists_and_stores': {
            $lists = $payload['lists'] ?? [];
            $listIdMap = [];
            $itemIdMap = [];
            foreach ($lists as $listSpec) {
                $listName = trim((string)($listSpec['name'] ?? ''));
                $listKey  = trim((string)($listSpec['key'] ?? $listName));
                $sortMode = (string)($listSpec['sort_mode'] ?? 'Alpha');
                if ($listName === '') continue;

                $existing = DynamicList::lookup(['name' => $listName]);
                if (!$existing) {
                    $existing = DynamicList::create([
                        'name' => $listName,
                        'name_plural' => (string)($listSpec['name_plural'] ?? ($listName . 's')),
                        'sort_mode' => $sortMode,
                        'type' => $listKey,
                        'notes' => 'Managed by Tvastar Control Plane (CPO-16)',
                    ]);
                    $existing->save(true);
                }
                $listId = (int)$existing->getId();
                $listIdMap[$listKey] = $listId;

                foreach (($listSpec['items'] ?? []) as $item) {
                    $tvId   = (int)($item['tvastar_id'] ?? 0);
                    $val    = trim((string)($item['value'] ?? ''));
                    $extra  = trim((string)($item['extra'] ?? ''));
                    $status = isset($item['status']) ? ((int)$item['status'] ? 1 : 0) : 1;
                    $sort   = (int)($item['sort'] ?? 0);
                    $props  = json_encode($item['properties'] ?? ['tvastar_id' => $tvId], JSON_UNESCAPED_SLASHES);

                    $rowRes = db_query(
                        'SELECT id FROM ' . LIST_ITEM_TABLE .
                        ' WHERE list_id = ' . $listId .
                        ' AND (value = ' . db_input($val) .
                        ($extra !== '' ? ' OR extra = ' . db_input($extra) : '') . ') LIMIT 1'
                    );
                    if ($rowRes && ($r = db_fetch_row($rowRes))) {
                        $itemId = (int)$r[0];
                        db_query(
                            'UPDATE ' . LIST_ITEM_TABLE .
                            ' SET status = ' . $status .
                            ', value = ' . db_input($val) .
                            ', extra = ' . db_input($extra) .
                            ', sort = ' . $sort .
                            ', properties = ' . db_input($props) .
                            ' WHERE id = ' . $itemId
                        );
                    } else {
                        db_query(
                            'INSERT INTO ' . LIST_ITEM_TABLE .
                            ' (list_id, status, value, extra, sort, properties) VALUES (' .
                            $listId . ', ' . $status . ', ' . db_input($val) . ', ' .
                            db_input($extra) . ', ' . $sort . ', ' . db_input($props) . ')'
                        );
                        $itemId = (int)db_insert_id();
                    }
                    $itemIdMap[$listKey . ':' . $tvId] = $itemId;
                }
            }
            $resultMeta = ['list_id_map' => $listIdMap, 'item_id_map' => $itemIdMap];
            break;
        }

        case 'sync_form_schema': {
            $formType = (string)($payload['form_type'] ?? 'T');
            $title    = (string)($payload['title'] ?? 'Ticket Details');
            $formRes  = db_query('SELECT id FROM ' . FORM_SEC_TABLE . ' WHERE type = ' . db_input($formType) . ' ORDER BY id LIMIT 1');
            if ($formRes && ($fr = db_fetch_row($formRes))) {
                $formId = (int)$fr[0];
            } else {
                db_query(
                    'INSERT INTO ' . FORM_SEC_TABLE . ' (type, flags, title, instructions, name, created, updated) VALUES (' .
                    db_input($formType) . ', 1, ' . db_input($title) . ", '', " . db_input($title) . ', NOW(), NOW())'
                );
                $formId = (int)db_insert_id();
            }

            $fieldIds = [];
            foreach (($payload['fields'] ?? []) as $f) {
                $varName = trim((string)($f['name'] ?? ''));
                $label   = trim((string)($f['label'] ?? $varName));
                $fType   = trim((string)($f['type'] ?? 'text'));
                $flags   = (int)($f['flags'] ?? 0x07701);
                $sort    = (int)($f['sort'] ?? 0);
                $hint    = (string)($f['hint'] ?? '');
                $cfgJson = json_encode($f['configuration'] ?? new stdClass(), JSON_UNESCAPED_SLASHES);
                if ($varName === '') continue;

                $fRes = db_query(
                    'SELECT id FROM ' . FORM_FIELD_TABLE .
                    ' WHERE form_id = ' . $formId . ' AND name = ' . db_input($varName) . ' LIMIT 1'
                );
                if ($fRes && ($existingF = db_fetch_row($fRes))) {
                    $fid = (int)$existingF[0];
                    db_query(
                        'UPDATE ' . FORM_FIELD_TABLE .
                        ' SET flags = ' . $flags .
                        ', type = ' . db_input($fType) .
                        ', label = ' . db_input($label) .
                        ', configuration = ' . db_input($cfgJson) .
                        ', sort = ' . $sort .
                        ', hint = ' . db_input($hint) .
                        ', updated = NOW() WHERE id = ' . $fid
                    );
                } else {
                    db_query(
                        'INSERT INTO ' . FORM_FIELD_TABLE .
                        ' (form_id, flags, type, label, name, configuration, sort, hint, created, updated) VALUES (' .
                        $formId . ', ' . $flags . ', ' . db_input($fType) . ', ' . db_input($label) . ', ' .
                        db_input($varName) . ', ' . db_input($cfgJson) . ', ' . $sort . ', ' . db_input($hint) . ', NOW(), NOW())'
                    );
                    $fid = (int)db_insert_id();
                }
                $fieldIds[$varName] = $fid;
            }
            $resultMeta = ['form_id' => $formId, 'field_ids' => $fieldIds];
            break;
        }

        case 'sync_sla_and_topics': {
            $slaMap = [];
            foreach (($payload['slas'] ?? []) as $slaSpec) {
                $name  = trim((string)($slaSpec['name'] ?? ''));
                $grace = (int)($slaSpec['grace_period'] ?? 24);
                $flags = (int)($slaSpec['flags'] ?? 3); // ACTIVE | ESCALATE
                $sched = (int)($slaSpec['schedule_id'] ?? 0); // 0 = 24x7 wall-clock hours
                if ($name === '') continue;

                $sRes = db_query('SELECT id FROM ' . SLA_TABLE . ' WHERE name = ' . db_input($name) . ' LIMIT 1');
                if ($sRes && ($sr = db_fetch_row($sRes))) {
                    $slaId = (int)$sr[0];
                    db_query(
                        'UPDATE ' . SLA_TABLE .
                        ' SET schedule_id = ' . $sched . ', flags = ' . $flags . ', grace_period = ' . $grace .
                        ', updated = NOW() WHERE id = ' . $slaId
                    );
                } else {
                    db_query(
                        'INSERT INTO ' . SLA_TABLE .
                        ' (schedule_id, flags, grace_period, name, notes, created, updated) VALUES (' .
                        $sched . ', ' . $flags . ', ' . $grace . ', ' . db_input($name) .
                        ", 'Managed by Tvastar R05/CPO-16', NOW(), NOW())"
                    );
                    $slaId = (int)db_insert_id();
                }
                $slaMap[(string)($slaSpec['code'] ?? $name)] = $slaId;
            }

            $topicMap = [];
            foreach (($payload['topics'] ?? []) as $tSpec) {
                $tName = trim((string)($tSpec['topic'] ?? ''));
                if ($tName === '') continue;
                $deptId = (int)($tSpec['dept_id'] ?? 5);
                $prioId = (int)($tSpec['priority_id'] ?? 2);
                $flags  = (int)($tSpec['flags'] ?? 2);
                $slaKey = (string)($tSpec['sla_code'] ?? '');
                $slaId  = $slaMap[$slaKey] ?? (int)($tSpec['sla_id'] ?? 1);

                $tRes = db_query('SELECT topic_id FROM ' . TOPIC_TABLE . ' WHERE topic = ' . db_input($tName) . ' LIMIT 1');
                if ($tRes && ($tr = db_fetch_row($tRes))) {
                    $topicId = (int)$tr[0];
                    db_query(
                        'UPDATE ' . TOPIC_TABLE .
                        ' SET dept_id = ' . $deptId . ', sla_id = ' . $slaId . ', priority_id = ' . $prioId .
                        ', flags = ' . $flags . ', updated = NOW() WHERE topic_id = ' . $topicId
                    );
                } else {
                    db_query(
                        'INSERT INTO ' . TOPIC_TABLE .
                        ' (topic_pid, ispublic, noautoresp, flags, status_id, priority_id, dept_id, sla_id, topic, created, updated) VALUES (0, 1, 0, ' .
                        $flags . ', 1, ' . $prioId . ', ' . $deptId . ', ' . $slaId . ', ' . db_input($tName) . ', NOW(), NOW())'
                    );
                    $topicId = (int)db_insert_id();
                }
                $topicMap[$tName] = $topicId;
            }
            $resultMeta = ['sla_id_map' => $slaMap, 'topic_id_map' => $topicMap];
            break;
        }

        case 'sync_departments_and_teams': {
            $deptMap = [];
            foreach (($payload['departments'] ?? []) as $d) {
                $name = trim((string)($d['name'] ?? ''));
                if ($name === '') continue;
                $slaId = (int)($d['sla_id'] ?? 0);
                $mgrId = (int)($d['manager_id'] ?? 0);
                $pub   = !empty($d['ispublic']) ? 1 : 0;
                $dRes  = db_query('SELECT id FROM ' . DEPT_TABLE . ' WHERE name = ' . db_input($name) . ' LIMIT 1');
                if ($dRes && ($dr = db_fetch_row($dRes))) {
                    $deptId = (int)$dr[0];
                    db_query('UPDATE ' . DEPT_TABLE . " SET sla_id=$slaId, manager_id=$mgrId, ispublic=$pub, updated=NOW() WHERE id=$deptId");
                } else {
                    db_query('INSERT INTO ' . DEPT_TABLE . " (pid, sla_id, manager_id, flags, ispublic, name, created, updated) VALUES (0, $slaId, $mgrId, 0, $pub, " . db_input($name) . ', NOW(), NOW())');
                    $deptId = (int)db_insert_id();
                }
                $deptMap[$name] = $deptId;
            }

            $teamMap = [];
            foreach (($payload['teams'] ?? []) as $tm) {
                $name = trim((string)($tm['name'] ?? ''));
                if ($name === '') continue;
                $leadId = (int)($tm['lead_id'] ?? 0);
                $flags  = (int)($tm['flags'] ?? 1);
                $tmRes  = db_query('SELECT team_id FROM ' . TEAM_TABLE . ' WHERE name = ' . db_input($name) . ' LIMIT 1');
                if ($tmRes && ($tr = db_fetch_row($tmRes))) {
                    $teamId = (int)$tr[0];
                    db_query('UPDATE ' . TEAM_TABLE . " SET lead_id=$leadId, flags=$flags, updated=NOW() WHERE team_id=$teamId");
                } else {
                    db_query('INSERT INTO ' . TEAM_TABLE . " (lead_id, flags, name, created, updated) VALUES ($leadId, $flags, " . db_input($name) . ', NOW(), NOW())');
                    $teamId = (int)db_insert_id();
                }
                $teamMap[$name] = $teamId;
            }
            $resultMeta = ['department_id_map' => $deptMap, 'team_id_map' => $teamMap];
            break;
        }

        case 'sync_filters': {
            $filterMap = [];
            foreach (($payload['filters'] ?? []) as $flt) {
                $name = trim((string)($flt['name'] ?? ''));
                if ($name === '') continue;
                $order  = (int)($flt['execorder'] ?? 10);
                $active = !empty($flt['isactive']) ? 1 : 0;
                $all    = !empty($flt['match_all_rules']) ? 1 : 0;
                $stop   = !empty($flt['stop_onmatch']) ? 1 : 0;
                $target = (string)($flt['target'] ?? 'Any');

                $fRes = db_query('SELECT id FROM ' . FILTER_TABLE . ' WHERE name = ' . db_input($name) . ' LIMIT 1');
                if ($fRes && ($fr = db_fetch_row($fRes))) {
                    $fid = (int)$fr[0];
                    db_query('UPDATE ' . FILTER_TABLE . " SET execorder=$order, isactive=$active, match_all_rules=$all, stop_onmatch=$stop, target=" . db_input($target) . ", updated=NOW() WHERE id=$fid");
                } else {
                    db_query('INSERT INTO ' . FILTER_TABLE . " (execorder, isactive, match_all_rules, stop_onmatch, target, name, created, updated) VALUES ($order, $active, $all, $stop, " . db_input($target) . ', ' . db_input($name) . ', NOW(), NOW())');
                    $fid = (int)db_insert_id();
                }

                db_query('UPDATE ' . FILTER_RULE_TABLE . " SET isactive = 0 WHERE filter_id = $fid");
                foreach (($flt['rules'] ?? []) as $rule) {
                    $what = db_input((string)($rule['what'] ?? 'subject'));
                    $how  = db_input((string)($rule['how'] ?? 'contains'));
                    $val  = db_input((string)($rule['val'] ?? ''));
                    db_query('INSERT INTO ' . FILTER_RULE_TABLE . " (filter_id, what, how, val, isactive, created, updated) VALUES ($fid, $what, $how, $val, 1, NOW(), NOW())");
                }
                $filterMap[$name] = $fid;
            }
            $resultMeta = ['filter_id_map' => $filterMap];
            break;
        }

        case 'update_settings': {
            $settings = $payload['settings'] ?? [];
            $updatedKeys = [];
            foreach ($settings as $k => $v) {
                if (!in_array((string)$k, WHITELISTED_OST_CONFIG_KEYS, true)) {
                    throw new RuntimeException('FORBIDDEN_OST_CONFIG_KEY:' . (string)$k);
                }
                $strVal = is_bool($v) ? ($v ? '1' : '0') : (string)$v;
                db_query(
                    'INSERT INTO ' . CONFIG_TABLE . " (namespace, `key`, value, updated) VALUES ('core', " .
                    db_input((string)$k) . ', ' . db_input($strVal) . ', NOW()) ON DUPLICATE KEY UPDATE value = VALUES(value), updated = NOW()'
                );
                $updatedKeys[] = (string)$k;
            }
            $resultMeta = ['updated_keys' => $updatedKeys];
            break;
        }

        case 'ticket_upsert_and_thread': {
            $mode   = (string)($payload['mode'] ?? 'create');
            $number = trim((string)($payload['osticket_number'] ?? ''));
            $ticket = $number !== '' ? Ticket::lookupByNumber($number) : null;

            if ($mode === 'create' && !$ticket) {
                $vars = [
                    'name'      => (string)($payload['reporter_name'] ?? 'Tvastar Reporter'),
                    'email'     => (string)($payload['reporter_email'] ?? 'noreply@test.invalid'),
                    'subject'   => (string)($payload['subject'] ?? 'Tvastar Facility Issue'),
                    'message'   => (string)($payload['note'] ?? 'Created via Tvastar Phase 2 Intake'),
                    'topicId'   => (int)($payload['topic_id'] ?? 1),
                    'slaId'     => (int)($payload['sla_id'] ?? 1),
                    'ip'        => $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1',
                ];
                foreach (($payload['fields'] ?? []) as $k => $v) {
                    $vars[(string)$k] = $v;
                }
                $errors = [];
                $ticket = Ticket::create($vars, $errors, 'API', false, false);
                if (!$ticket) {
                    throw new RuntimeException('OSTICKET_CREATE_FAILED:' . json_encode($errors));
                }
            } elseif (!$ticket) {
                throw new RuntimeException('OSTICKET_TICKET_NOT_FOUND:' . $number);
            } else {
                $updates = [];
                if (isset($payload['sla_id']))    $updates[] = 'sla_id = ' . (int)$payload['sla_id'];
                if (isset($payload['status_id'])) $updates[] = 'status_id = ' . (int)$payload['status_id'];
                if (isset($payload['staff_id']))  $updates[] = 'staff_id = ' . (int)$payload['staff_id'];
                if (isset($payload['team_id']))   $updates[] = 'team_id = ' . (int)$payload['team_id'];
                if ($updates) {
                    $updates[] = 'updated = NOW()';
                    db_query('UPDATE ' . TICKET_TABLE . ' SET ' . implode(', ', $updates) . ' WHERE ticket_id = ' . (int)$ticket->getId());
                }
                if (!empty($payload['note'])) {
                    $ticket->logNote(
                        (string)($payload['note_title'] ?? 'Tvastar Sync Update'),
                        (string)$payload['note'],
                        'Tvastar Bridge',
                        false
                    );
                }
            }

            // Write AGENT_AND_API_ONLY + custom form entry values directly by field variable name
            $entryRes = db_query(
                'SELECT id FROM ' . FORM_ENTRY_TABLE .
                " WHERE object_type = 'T' AND object_id = " . (int)$ticket->getId() . ' ORDER BY id LIMIT 1'
            );
            if ($entryRes && ($er = db_fetch_row($entryRes))) {
                $entryId = (int)$er[0];
                foreach (($payload['fields'] ?? []) as $varName => $val) {
                    $ffRes = db_query('SELECT id FROM ' . FORM_FIELD_TABLE . ' WHERE name = ' . db_input((string)$varName) . ' LIMIT 1');
                    if ($ffRes && ($ff = db_fetch_row($ffRes))) {
                        $fieldId = (int)$ff[0];
                        $valStr = is_scalar($val) ? (string)$val : json_encode($val);
                        db_query(
                            'INSERT INTO ' . FORM_ENTRY_VALUES_TABLE .
                            " (entry_id, field_id, value) VALUES ($entryId, $fieldId, " . db_input($valStr) .
                            ') ON DUPLICATE KEY UPDATE value = VALUES(value)'
                        );
                    }
                }
            }

            $resultMeta = [
                'ticket_id'       => (int)$ticket->getId(),
                'osticket_number' => (string)$ticket->getNumber(),
            ];
            break;
        }

        default:
            throw new RuntimeException('UNSUPPORTED_CONTROL_ACTION:' . $action);
    }

    $afterSnapshot = tvastar_capture_snapshot();
    $response = [
        'ok'                   => true,
        'action'               => $action,
        'idempotency_key'      => $idemKey,
        'result'               => $resultMeta,
        'before_snapshot_json' => $beforeSnapshot,
        'after_snapshot_json'  => $afterSnapshot,
    ];

    db_query(
        'INSERT INTO ' . CONFIG_TABLE . " (namespace, `key`, value, updated) VALUES ('tvastar_idem', " .
        db_input($idemKey) . ', ' . db_input(json_encode($response, JSON_UNESCAPED_SLASHES)) .
        ', NOW()) ON DUPLICATE KEY UPDATE value = VALUES(value), updated = NOW()'
    );

    db_query('COMMIT');
    tvastar_json_exit(200, $response);
} catch (Throwable $e) {
    db_query('ROLLBACK');
    tvastar_json_exit(422, [
        'ok'                   => false,
        'action'               => $action,
        'error'                => $e->getMessage(),
        'before_snapshot_json' => $beforeSnapshot,
    ]);
}
