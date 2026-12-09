<?php
// /api/requests.php   GET [?id= | ?status=], POST (student), PUT ?id= {status} (custodian)
declare(strict_types=1);

require __DIR__ . '/_auth.php';
require __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

const SELECT_REQUEST = 'SELECT br.id, br.user_id, u.username, br.equipment_id, e.name AS equipment_name, e.category,
        e.condition_status, e.availability_status, br.borrow_date, br.due_date, br.status, br.created_at
    FROM borrow_requests br
    JOIN users u ON u.id = br.user_id
    JOIN equipment e ON e.id = br.equipment_id';

switch ($method) {
    case 'GET':
        $user = require_role('student', 'custodian');
        mark_overdue();
        if ($id = query_id()) {
            $row = find_row(SELECT_REQUEST . ' WHERE br.id = ?', [$id], 'Borrow request not found.');
            if ($user['role'] === 'student' && (int)$row['user_id'] !== $user['id']) {
                json_out(['error' => 'You can only view your own borrow requests.'], 403);
            }
            json_out(['borrow_request' => $row]);
        }
        $where = [];
        $params = [];
        if ($user['role'] === 'student') { $where[] = 'br.user_id = ?'; $params[] = $user['id']; }
        if (isset($_GET['status'])) { $where[] = 'br.status = ?'; $params[] = one_of($_GET['status'], STATUSES, 'status'); }
        $sql = SELECT_REQUEST . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY br.created_at DESC, br.id DESC';
        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        json_out(['borrow_requests' => $stmt->fetchAll()]);

    case 'POST':
        $user = require_role('student');
        $data = body();
        $equipmentId = filter_var($data['equipment_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($equipmentId === false) json_out(['error' => 'equipment_id is required.'], 422);
        $borrow = date_field($data['borrow_date'] ?? null, 'borrow_date');
        $due    = date_field($data['due_date'] ?? null, 'due_date');
        if ($due <= $borrow) json_out(['error' => 'due_date must be after borrow_date.'], 422);

        db()->beginTransaction();
        $item = find_row('SELECT * FROM equipment WHERE id = ? FOR UPDATE', [$equipmentId], 'Equipment not found.');
        require_borrowable($item);
        db()->prepare("INSERT INTO borrow_requests (user_id, equipment_id, borrow_date, due_date, status) VALUES (?,?,?,?,'pending')")
            ->execute([$user['id'], $equipmentId, $borrow, $due]);
        $newId = (int)db()->lastInsertId();
        db()->commit();
        json_out(['id' => $newId, 'status' => 'pending', 'message' => 'Borrow request submitted.'], 201);

    case 'PUT':
        require_role('custodian');
        $id = query_id(true);
        $status = one_of(body()['status'] ?? null, ['approved', 'rejected'], 'status');

        db()->beginTransaction();
        $req = find_row('SELECT * FROM borrow_requests WHERE id = ? FOR UPDATE', [$id], 'Borrow request not found.');
        if ($req['status'] !== 'pending') fail('Only pending requests can be approved or rejected.');
        if ($status === 'approved') {
            require_borrowable(find_row('SELECT * FROM equipment WHERE id = ? FOR UPDATE', [$req['equipment_id']], 'Equipment not found.'));
        }
        // A database trigger marks the equipment as borrowed on approval.
        db()->prepare('UPDATE borrow_requests SET status = ? WHERE id = ?')->execute([$status, $id]);
        db()->commit();
        json_out(['id' => $id, 'status' => $status, 'message' => "Borrow request $status."]);

    default:
        json_out(['error' => 'Method not allowed.'], 405);
}
