<?php
// /api/equipment.php   GET = list (any user); POST, PUT ?id=, DELETE ?id= (admin)
declare(strict_types=1);

require __DIR__ . '/_auth.php';
require __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        require_auth();
        json_out(['equipment' => db()->query(
            'SELECT id, name, category, condition_status, availability_status FROM equipment ORDER BY name'
        )->fetchAll()]);

    case 'POST':
        require_role('admin');
        $data = body();
        $name      = text_field($data['name'] ?? null, 'name', 100);
        $category  = text_field($data['category'] ?? null, 'category', 50);
        $condition = one_of($data['condition_status'] ?? 'good', CONDITIONS, 'condition_status');
        // New equipment cannot already be borrowed.
        $avail     = one_of($data['availability_status'] ?? 'available', ['available'], 'availability_status');
        db()->prepare('INSERT INTO equipment (name, category, condition_status, availability_status) VALUES (?,?,?,?)')
            ->execute([$name, $category, $condition, $avail]);
        json_out(['id' => (int)db()->lastInsertId(), 'message' => 'Equipment created.'], 201);

    case 'PUT':
        require_role('admin');
        $id = query_id(true);
        $data = body();
        $item = find_row('SELECT * FROM equipment WHERE id = ?', [$id], 'Equipment not found.');
        $set = [];
        if (array_key_exists('name', $data))     $set['name'] = text_field($data['name'], 'name', 100);
        if (array_key_exists('category', $data)) $set['category'] = text_field($data['category'], 'category', 50);
        if (array_key_exists('condition_status', $data)) {
            $set['condition_status'] = one_of($data['condition_status'], CONDITIONS, 'condition_status');
        }
        if (array_key_exists('availability_status', $data)) {
            $set['availability_status'] = one_of($data['availability_status'], AVAILABILITY, 'availability_status');
            if ($set['availability_status'] !== $item['availability_status'] && has_active_loan($id)) {
                fail('Availability cannot be changed while the equipment is on loan. Record a return instead.');
            }
        }
        if (!$set) json_out(['error' => 'No updatable fields provided.'], 422);
        // Column names come only from the fixed list above.
        $cols = implode(', ', array_map(fn($c) => "$c = ?", array_keys($set)));
        db()->prepare("UPDATE equipment SET $cols WHERE id = ?")->execute([...array_values($set), $id]);
        json_out(['message' => 'Equipment updated.']);

    case 'DELETE':
        require_role('admin');
        $id = query_id(true);
        find_row('SELECT id FROM equipment WHERE id = ?', [$id], 'Equipment not found.');
        try {
            db()->prepare('DELETE FROM equipment WHERE id = ?')->execute([$id]);
        } catch (PDOException $e) {
            if ($e->getCode() !== '23000') throw $e;
            fail('Cannot delete equipment referenced by borrow records.');
        }
        json_out(['message' => 'Equipment deleted.']);

    default:
        json_out(['error' => 'Method not allowed.'], 405);
}
