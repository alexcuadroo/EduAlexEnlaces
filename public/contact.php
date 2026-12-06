<?php
/**
 * EduAlex Enlaces — endpoint de contacto para hosting compartido (Hostinger).
 *
 * Recibe POST (JSON o form) con { name, email, message, website(honeypot) }
 * y lo reenvía vía Resend API con cURL (sin Composer, funciona en shared hosting).
 *
 * Configuración (en orden de prioridad):
 *   1. public/contact.config.php  -> return ['RESEND_API_KEY'=>..., 'FROM_EMAIL'=>..., 'TO_EMAIL'=>...];
 *   2. Variables de entorno reales del servidor (getenv).
 *   3. Archivo .env FUERA del public_html (ej: /home/uXXXX/.env). Se busca en
 *      el padre de __DIR__, $HOME y el padre de DOCUMENT_ROOT.
 *
 * Despliegue: `pnpm run build` copia este archivo a dist/contact.php.
 * Subí el contenido de dist/ al public_html de Hostinger tal cual.
 * Tu .htaccess no necesita cambios; el .env queda fuera del alcance web.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Método no permitido.']);
    exit;
}

// ---------- Config ----------
$configFile = __DIR__ . '/contact.config.php';
$fileConfig = is_file($configFile) ? (require $configFile) : [];
if (!is_array($fileConfig)) {
    $fileConfig = [];
}

/** Parsea un .env simple: KEY=valor, con # comentarios, export opcional y comillas. */
$parse_dotenv = static function (string $path): array {
    $lines = @file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) {
        return [];
    }
    $out = [];
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#') {
            continue;
        }
        if (str_starts_with($line, 'export ')) {
            $line = trim(substr($line, 7));
        }
        $pos = strpos($line, '=');
        if ($pos === false) {
            continue;
        }
        $key = trim(substr($line, 0, $pos));
        $val = trim(substr($line, $pos + 1));
        $len = strlen($val);
        if ($len >= 2 && (($val[0] === '"' && $val[$len - 1] === '"') || ($val[0] === "'" && $val[$len - 1] === "'"))) {
            $val = substr($val, 1, -1);
        }
        if (!preg_match('/^[A-Za-z_][A-Za-z0-9_]*$/', $key)) {
            continue;
        }
        $out[$key] = $val;
    }
    return $out;
};

/** Busca el .env fuera del public_html (nunca dentro del docroot). */
$dotenv = [];
$dotenvCandidates = [
    dirname(__DIR__) . '/.env',
    dirname(__DIR__, 2) . '/.env',
];
$home = getenv('HOME') ?: ($_SERVER['HOME'] ?? '');
if (is_string($home) && $home !== '') {
    $dotenvCandidates[] = rtrim($home, '/\\') . '/.env';
}
$docRoot = $_SERVER['DOCUMENT_ROOT'] ?? '';
if (is_string($docRoot) && $docRoot !== '') {
    $dotenvCandidates[] = rtrim(dirname($docRoot), '/\\') . '/.env';
}
foreach ($dotenvCandidates as $candidate) {
    if ($candidate !== '' && is_file($candidate) && strpos(realpath($candidate) ?: $candidate, __DIR__) !== 0) {
        $dotenv = $parse_dotenv($candidate);
        if ($dotenv !== []) {
            break;
        }
    }
}

$env = static function (string $key) use ($dotenv): string {
    $val = getenv($key);
    if (is_string($val) && $val !== '') {
        return $val;
    }
    if (isset($_SERVER[$key]) && is_string($_SERVER[$key]) && $_SERVER[$key] !== '') {
        return $_SERVER[$key];
    }
    return isset($dotenv[$key]) && is_string($dotenv[$key]) ? $dotenv[$key] : '';
};

$RESEND_API_KEY = $fileConfig['RESEND_API_KEY'] ?? $env('RESEND_API_KEY');
$FROM_EMAIL     = $fileConfig['FROM_EMAIL']     ?? $env('FROM_EMAIL');
if ($FROM_EMAIL === '') {
    $FROM_EMAIL = 'Contacto <contacto@edualex.uy>';
}
$TO_EMAIL = $fileConfig['TO_EMAIL'] ?? $env('TO_EMAIL');
$TO_EMAIL = is_string($TO_EMAIL) ? $TO_EMAIL : '';

if ($RESEND_API_KEY === '' || $TO_EMAIL === '') {
    http_response_code(500);
    echo json_encode(['error' => 'Formulario no configurado en el servidor.']);
    error_log('[contact] falta RESEND_API_KEY o TO_EMAIL');
    exit;
}

// ---------- Rate limit simple: 5 envíos / 10 min por IP ----------
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$bucket = sys_get_temp_dir() . '/edualex_contact_' . md5($ip) . '.json';
$window = 600;
$max = 5;
$now = time();
$hits = [];
if (is_file($bucket)) {
    $raw = @file_get_contents($bucket);
    $decoded = $raw !== false ? json_decode($raw, true) : null;
    if (is_array($decoded)) {
        $hits = array_values(array_filter($decoded, static fn($t) => is_int($t) && ($now - $t) < $window));
    }
}
if (count($hits) >= $max) {
    http_response_code(429);
    echo json_encode(['error' => 'Demasiados mensajes. Probá de nuevo en unos minutos.']);
    exit;
}

// ---------- Entrada (JSON o form) ----------
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
if (stripos($contentType, 'application/json') !== false) {
    $rawBody = file_get_contents('php://input');
    $data = json_decode($rawBody !== false ? $rawBody : '', true);
    if (!is_array($data)) {
        $data = [];
    }
} else {
    $data = $_POST;
}

$name = trim((string)($data['name'] ?? ''));
$email = trim((string)($data['email'] ?? ''));
$message = trim((string)($data['message'] ?? ''));
$honeypot = trim((string)($data['website'] ?? ''));

// Honeypot: los bots lo completan, los humanos no lo ven.
if ($honeypot !== '') {
    // Respuesta falsa de éxito para no delatar el filtro.
    echo json_encode(['ok' => true, 'message' => 'Mensaje enviado exitosamente.']);
    exit;
}

// ---------- Validación ----------
if ($name === '' || $email === '' || $message === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Completá nombre, email y mensaje.']);
    exit;
}
if (mb_strlen($name) < 2 || mb_strlen($name) > 100) {
    http_response_code(400);
    echo json_encode(['error' => 'El nombre debe tener entre 2 y 100 caracteres.']);
    exit;
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 254) {
    http_response_code(400);
    echo json_encode(['error' => 'Email no válido.']);
    exit;
}
if (mb_strlen($message) < 10 || mb_strlen($message) > 2000) {
    http_response_code(400);
    echo json_encode(['error' => 'El mensaje debe tener entre 10 y 2000 caracteres.']);
    exit;
}

// ---------- Sanitización para el HTML del email ----------
$esc = static fn(string $s): string => htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$safeName = $esc($name);
$safeEmail = $esc($email);
$safeMessageHtml = nl2br($safeName === '' ? '' : $esc($message));
$date = (new DateTimeImmutable('now', new DateTimeZone('America/Montevideo')))->format('d/m/Y H:i');

$html = <<<HTML
<table width="100%" cellpadding="0" cellspacing="0" style="font-family:Arial,sans-serif;background:#f4f0e6;padding:24px">
  <tr><td align="center">
    <table width="600" cellpadding="0" cellspacing="0" style="background:#fffdf7;border:2px solid #1b1b18;max-width:600px;width:100%">
      <tr><td style="background:#f6dc60;border-bottom:2px solid #1b1b18;padding:18px 24px">
        <strong style="font-size:18px">Nuevo mensaje desde EduAlex Enlaces</strong>
      </td></tr>
      <tr><td style="padding:24px">
        <p><strong>Nombre:</strong> {$safeName}</p>
        <p><strong>Email:</strong> <a href="mailto:{$safeEmail}">{$safeEmail}</a></p>
        <p><strong>Fecha (UY):</strong> {$date}</p>
        <div style="margin-top:16px;padding:16px;background:#f4f0e6;border-left:4px solid #1b1b18">{$safeMessageHtml}</div>
      </td></tr>
    </table>
  </td></tr>
</table>
HTML;

$text = "Nuevo mensaje desde EduAlex Enlaces\n\nNombre: {$name}\nEmail: {$email}\nFecha (UY): {$date}\n\nMensaje:\n{$message}\n";

$payload = json_encode([
    'from' => $FROM_EMAIL,
    'to' => [$TO_EMAIL],
    'reply_to' => $email,
    'subject' => "Nuevo mensaje de {$name} — EduAlex Enlaces",
    'html' => $html,
    'text' => $text,
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

// ---------- Envío vía Resend ----------
$ch = curl_init('https://api.resend.com/emails');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => $payload,
    CURLOPT_TIMEOUT => 15,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'Authorization: Bearer ' . $RESEND_API_KEY,
    ],
]);

$response = curl_exec($ch);
$httpCode = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlError = curl_error($ch);
curl_close($ch);

if ($response === false || $httpCode < 200 || $httpCode >= 300) {
    error_log('[contact] Resend error HTTP ' . $httpCode . ' cURL: ' . $curlError . ' Resp: ' . (string)$response);
    http_response_code(502);
    echo json_encode(['error' => 'No se pudo enviar el mensaje. Probá de nuevo en un rato.']);
    exit;
}

// Rate limit: registrar éxito.
$hits[] = $now;
@file_put_contents($bucket, json_encode($hits), LOCK_EX);

echo json_encode(['ok' => true, 'message' => '¡Mensaje enviado! Te responderé pronto.']);
