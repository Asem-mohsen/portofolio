<?php
/**
 * Contact endpoint for the portfolio (Hostinger or any PHP 7.4+ host).
 * Receives the form as POST, validates it and emails it with PHP mail().
 * If mail() is blocked on your plan, switch to SMTP (see README.md).
 */
declare(strict_types=1);

const TO_EMAIL   = 'asemmohsen911@gmail.com';
// Sends from no-reply@<the domain the site is served on>, so it works on Hostinger's temporary domain now
// and on your own domain later. Set a fixed address here if you create a real mailbox.
define('FROM_EMAIL', 'no-reply@' . (preg_replace('/^www\./', '', preg_replace('/[^a-z0-9.-]/', '', strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? '')[0]))) ?: 'localhost'));
const MIN_GAP    = 30;                          // seconds between messages from one visitor

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function respond(int $code, array $body): void
{
    http_response_code($code);
    echo json_encode($body);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(405, ['ok' => false, 'error' => 'Method not allowed']);
}

// Honeypot: real people never fill this hidden field.
if (!empty($_POST['website'])) {
    respond(201, ['ok' => true]);
}

// Simple per-IP rate limit stored in the system temp folder.
$ip   = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$lock = sys_get_temp_dir() . '/am_contact_' . hash('sha256', $ip);
if (is_file($lock) && (time() - (int) filemtime($lock)) < MIN_GAP) {
    respond(429, ['ok' => false, 'error' => 'Too many requests']);
}

function field(string $key, int $max): string
{
    $v = (string) ($_POST[$key] ?? '');
    $v = str_replace(["\r", "\0"], '', $v);
    return trim(mb_substr($v, 0, $max));
}

$name    = preg_replace('/[\n\t]+/', ' ', field('name', 100));
$email   = field('email', 150);
$message = field('message', 4000);

if (mb_strlen($name) < 2 || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($message) < 5) {
    respond(422, ['ok' => false, 'error' => 'Invalid input']);
}

$subject = '=?UTF-8?B?' . base64_encode('Portfolio enquiry from ' . $name) . '?=';
$body    = "Name: {$name}\nEmail: {$email}\n\n{$message}\n";
$headers = implode("\r\n", [
    'From: Portfolio <' . FROM_EMAIL . '>',
    'Reply-To: ' . $email,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
]);

if (!mail(TO_EMAIL, $subject, $body, $headers)) {
    respond(500, ['ok' => false, 'error' => 'Mail failed']);
}

touch($lock);
respond(201, ['ok' => true]);
