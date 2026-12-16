<?php

declare(strict_types=1);

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Console\Output\NullOutput;

$stage = 'load Laravel configuration';
try {
    require '/var/www/html/vendor/autoload.php';
    $app = require '/var/www/html/bootstrap/app.php';
    $kernel = $app->make(Kernel::class);
    $kernel->bootstrap();

    $stage = 'validate target configuration';
    $db = DB::connection();
    if ($db->getDriverName() !== 'pgsql'
        || $db->getConfig('username') !== getenv('RAPID_MIND_BOOTSTRAP_DB_USER')
        || ! str_ends_with((string) $db->getConfig('host'), '.pooler.supabase.com')
        || $db->getDatabaseName() !== 'postgres'
        || $db->getConfig('sslmode') !== 'verify-full') {
        throw new RuntimeException('Unexpected demo database configuration.');
    }

    $stage = 'validate CA file';
    if (! is_readable((string) $db->getConfig('sslrootcert'))) {
        throw new RuntimeException('Database CA file is not readable.');
    }

    $stage = 'connect to PostgreSQL';
    $db->getPdo();
    fwrite(STDOUT, "PostgreSQL connection passed with TLS verify-full.\n");

    $stage = 'verify PostGIS and apply migrations';
    $db->transaction(function () use ($db, $kernel, &$stage): void {
        $db->selectOne("SELECT pg_advisory_xact_lock(hashtext('rapid-mind-demo-migrations'))");
        $db->selectOne('SELECT postgis_version(), ST_AsText(ST_MakePoint(0, 0))');
        fwrite(STDOUT, "PostGIS geometry check passed.\n");

        $stage = 'apply Laravel migrations';
        if ($kernel->call('migrate', ['--force' => true], new NullOutput()) !== 0) {
            throw new RuntimeException('Demo migration failed.');
        }
        $stage = 'verify migration records and sessions table';
        $db->table('sessions')->exists();
        $count = $db->table('migrations')->count();
        fwrite(STDOUT, "Laravel migration records: {$count}. Sessions table accessible.\n");
    });
    fwrite(STDOUT, "Demo migrations completed successfully.\n");
} catch (Throwable $error) {
    $cause = $error;
    while ($cause->getPrevious() !== null) {
        $cause = $cause->getPrevious();
    }
    $message = strtolower($cause->getMessage());
    $reason = match (true) {
        str_contains($message, 'password authentication failed') => 'database password rejected',
        str_contains($message, 'tenant or user not found') => 'pooler rejected the project or database user',
        str_contains($message, 'could not translate host name'), str_contains($message, 'name resolution') => 'database hostname DNS lookup failed',
        str_contains($message, 'network is unreachable'), str_contains($message, 'no route to host') => 'database network route unavailable',
        str_contains($message, 'connection refused') => 'database TCP connection refused',
        str_contains($message, 'timeout expired'), str_contains($message, 'timed out') => 'database connection timed out',
        str_contains($message, 'certificate'), str_contains($message, 'ssl error'), str_contains($message, 'tls') => 'database TLS verification or negotiation failed',
        default => 'unclassified failure',
    };
    $code = (string) $cause->getCode();
    $safeCode = preg_match('/\A[A-Z0-9]{1,5}\z/D', $code) ? $code : 'unknown';
    fwrite(STDERR, "Demo database bootstrap failed during {$stage}: {$reason} (code {$safeCode}).\n");
    exit(1);
}
