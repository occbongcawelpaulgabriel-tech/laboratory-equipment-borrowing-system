<?php
// Helper: input validation and business rules shared by the endpoints.
declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) { http_response_code(404); exit; }

require_once __DIR__ . '/_db.php';

const ROLES        = ['student', 'custodian', 'admin'];
const CONDITIONS   = ['good', 'under repair'];
const AVAILABILITY = ['available', 'borrowed'];
const STATUSES     = ['pending', 'approved', 'rejected', 'returned', 'overdue'];

function body(): array {
    $raw = trim((string)file_get_contents('php://input'));
    if ($raw === '') return [];
    $data = json_decode($raw, true);
    if (!is_array($data)) json_out(['error' => 'Invalid JSON payload.'], 400);
    return $data;
}

function query_id(bool $required = false): ?int {
    if (!isset($_GET['id'])) {
        if ($required) json_out(['error' => 'Missing id.'], 400);
        return null;
    }
    $id = filter_var($_GET['id'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($id === false) json_out(['error' => 'Invalid id.'], 400);
    return $id;
}

function text_field($value, string $name, int $max): string {
    $v = is_string($value) ? trim($value) : '';
    if ($v === '' || mb_strlen($v) > $max) {
        json_out(['error' => "$name is required (max $max characters)."], 422);
    }
    return $v;
}

function one_of($value, array $allowed, string $name): string {
    if (!in_array($value, $allowed, true)) {
        json_out(['error' => "$name must be one of: " . implode(', ', $allowed) . '.'], 422);
    }
    return $value;
}

function password_field($value): string {
    if (!is_string($value) || strlen($value) < 6) {
        json_out(['error' => 'password must be at least 6 characters.'], 422);
    }
    return password_hash($value, PASSWORD_DEFAULT);
}

// Accepts "YYYY-MM-DD HH:MM:SS" or "YYYY-MM-DD".
function date_field($value, string $name): string {
    $v = is_string($value) ? trim($value) : '';
    if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $v)) $v .= ' 00:00:00';
    $d = DateTime::createFromFormat('Y-m-d H:i:s', $v);
    if (!$d || $d->format('Y-m-d H:i:s') !== $v) {
        json_out(['error' => "$name must be a valid date (YYYY-MM-DD HH:MM:SS)."], 422);
    }
    return $v;
}

function find_row(string $sql, array $params, string $notFound): array {
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    $row = $stmt->fetch();
    if (!$row) fail($notFound, 404);
    return $row;
}

// Error response that also undoes any open transaction.
function fail(string $message, int $status = 409): void {
    if (db()->inTransaction()) db()->rollBack();
    json_out(['error' => $message], $status);
}

function require_borrowable(array $item): void {
    if ($item['condition_status'] !== 'good' || $item['availability_status'] !== 'available') {
        fail('Equipment is under repair or currently borrowed.');
    }
}

function has_active_loan(int $equipmentId): bool {
    $stmt = db()->prepare("SELECT COUNT(*) FROM borrow_requests WHERE equipment_id = ? AND status IN ('approved','overdue')");
    $stmt->execute([$equipmentId]);
    return (int)$stmt->fetchColumn() > 0;
}

function mark_overdue(): void {
    db()->prepare("UPDATE borrow_requests SET status = 'overdue' WHERE status = 'approved' AND due_date < ?")
        ->execute([date('Y-m-d H:i:s')]);
}
