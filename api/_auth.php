<?php
// Helper: CORS, sessions, login and role checks.
declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) { http_response_code(404); exit; }

require_once __DIR__ . '/_db.php';

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origin, ['http://localhost:5173', 'http://localhost:3000'], true)) {
    header("Access-Control-Allow-Origin: {$origin}");
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

function start_session(): void {
    if (session_status() === PHP_SESSION_NONE) {
        session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Lax']);
    }
}

// Reads the user from the database each time, so deleted users or changed roles apply at once.
function require_auth(): array {
    start_session();
    $id = $_SESSION['user_id'] ?? null;
    if ($id) {
        $stmt = db()->prepare('SELECT id, username, role FROM users WHERE id = ?');
        $stmt->execute([$id]);
        if ($user = $stmt->fetch()) {
            $user['id'] = (int)$user['id'];
            return $user;
        }
    }
    json_out(['error' => 'Unauthorized. Please log in.'], 401);
}

function require_role(string ...$roles): array {
    $user = require_auth();
    if (!in_array($user['role'], $roles, true)) {
        json_out(['error' => 'Forbidden. Insufficient permissions.'], 403);
    }
    return $user;
}
