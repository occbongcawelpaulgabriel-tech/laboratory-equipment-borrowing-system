<?php
// /api/users.php   admin only: GET, POST, PUT ?id=, DELETE ?id=
declare(strict_types=1);

require __DIR__ . '/_auth.php';
require __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

$admin = require_role('admin');

switch ($method) {
    case 'GET':
        json_out(['users' => db()->query('SELECT id, username, role, created_at FROM users ORDER BY id DESC')->fetchAll()]);

    case 'POST':
        $data = body();
        $username = text_field($data['username'] ?? null, 'username', 50);
        $hash     = password_field($data['password'] ?? null);
        $role     = one_of($data['role'] ?? 'student', ROLES, 'role');
        try {
            db()->prepare('INSERT INTO users (username, password_hash, role) VALUES (?,?,?)')->execute([$username, $hash, $role]);
        } catch (PDOException $e) {
            if ($e->getCode() !== '23000') throw $e;
            fail('Username already exists.');
        }
        json_out(['id' => (int)db()->lastInsertId(), 'message' => 'User created.'], 201);

    case 'PUT':
        $id = query_id(true);
        $data = body();
        find_row('SELECT id FROM users WHERE id = ?', [$id], 'User not found.');
        $set = [];
        if (array_key_exists('username', $data)) $set['username'] = text_field($data['username'], 'username', 50);
        if (array_key_exists('password', $data)) $set['password_hash'] = password_field($data['password']);
        if (array_key_exists('role', $data)) {
            $set['role'] = one_of($data['role'], ROLES, 'role');
            if ($id === $admin['id'] && $set['role'] !== 'admin') fail('You cannot remove your own admin role.');
        }
        if (!$set) json_out(['error' => 'No valid fields to update.'], 422);
        $cols = implode(', ', array_map(fn($c) => "$c = ?", array_keys($set)));
        try {
            db()->prepare("UPDATE users SET $cols WHERE id = ?")->execute([...array_values($set), $id]);
        } catch (PDOException $e) {
            if ($e->getCode() !== '23000') throw $e;
            fail('Username already exists.');
        }
        json_out(['message' => 'User updated.']);

    case 'DELETE':
        $id = query_id(true);
        if ($id === $admin['id']) fail('You cannot delete your own account.');
        find_row('SELECT id FROM users WHERE id = ?', [$id], 'User not found.');
        try {
            db()->prepare('DELETE FROM users WHERE id = ?')->execute([$id]);
        } catch (PDOException $e) {
            if ($e->getCode() !== '23000') throw $e;
            fail('Cannot delete user referenced by existing records.');
        }
        json_out(['message' => 'User deleted.']);

    default:
        json_out(['error' => 'Method not allowed.'], 405);
}
