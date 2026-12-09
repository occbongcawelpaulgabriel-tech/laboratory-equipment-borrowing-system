<?php
// /api/returns.php   custodian only: GET = list, POST = record a return
declare(strict_types=1);

require __DIR__ . '/_auth.php';
require __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

$custodian = require_role('custodian');

switch ($method) {
    case 'GET':
        json_out(['returns' => db()->query(
            'SELECT r.id, r.borrow_request_id, r.return_date, r.condition_remarks,
                    u.username AS processed_by_username, e.name AS equipment_name
             FROM returns r
             JOIN users u ON u.id = r.processed_by
             JOIN borrow_requests br ON br.id = r.borrow_request_id
             JOIN equipment e ON e.id = br.equipment_id
             ORDER BY r.created_at DESC, r.id DESC'
        )->fetchAll()]);

    case 'POST':
        $data = body();
        $requestId = filter_var($data['borrow_request_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($requestId === false) json_out(['error' => 'borrow_request_id is required.'], 422);
        $returnDate = date_field($data['return_date'] ?? date('Y-m-d H:i:s'), 'return_date');
        $remarks = $data['condition_remarks'] ?? null;
        if ($remarks !== null && !is_string($remarks)) json_out(['error' => 'condition_remarks must be text.'], 422);
        $condition = isset($data['condition_status']) ? one_of($data['condition_status'], CONDITIONS, 'condition_status') : null;

        db()->beginTransaction();
        $req = find_row('SELECT * FROM borrow_requests WHERE id = ? FOR UPDATE', [$requestId], 'Borrow request not found.');
        if (!in_array($req['status'], ['approved', 'overdue'], true)) fail('Only approved or overdue requests can be returned.');
        // A database trigger closes the request and frees the equipment.
        db()->prepare('INSERT INTO returns (borrow_request_id, return_date, condition_remarks, processed_by) VALUES (?,?,?,?)')
            ->execute([$requestId, $returnDate, $remarks, $custodian['id']]);
        if ($condition !== null) {
            db()->prepare('UPDATE equipment SET condition_status = ? WHERE id = ?')->execute([$condition, $req['equipment_id']]);
        }
        db()->commit();
        json_out(['borrow_request_id' => $requestId, 'message' => 'Return recorded.'], 201);

    default:
        json_out(['error' => 'Method not allowed.'], 405);
}
