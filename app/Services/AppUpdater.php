<?php

namespace App\Services;

use Illuminate\Contracts\Process\ProcessResult;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\Process\ExecutableFinder;
use Symfony\Component\Process\PhpExecutableFinder;
use Throwable;

/**
 * Updates the application in place: pulls the latest code from Git, installs
 * PHP dependencies, migrates the database and refreshes caches.
 *
 * The update runs as a detached `php artisan app:update` process so it is not
 * bound by web request timeouts. Progress is persisted to a JSON status file
 * that the update page polls.
 *
 * @phpstan-type Step array{key: string, label: string, status: string, output: string|null}
 * @phpstan-type Status array{state: string, started_at: string|null, finished_at: string|null, updated_at: string|null, from: string|null, to: string|null, error: string|null, backup: string|null, steps: list<Step>}
 */
class AppUpdater
{
    public const STATE_IDLE = 'idle';

    public const STATE_QUEUED = 'queued';

    public const STATE_RUNNING = 'running';

    public const STATE_SUCCESS = 'success';

    public const STATE_FAILED = 'failed';

    private const STALE_AFTER_MINUTES = 30;

    private const OUTPUT_LIMIT = 4000;

    private const BACKUP_RETENTION_DAYS = 14;

    /** Local edits under these paths are ignored (and reset before pulling). */
    private const DIRTY_PATHSPEC = ['.', ':(exclude)public/build'];

    /** @var array<string, string> */
    private const STEPS = [
        'fetch' => 'Memeriksa repositori dan mengambil pembaruan',
        'maintenance' => 'Mengaktifkan mode pemeliharaan',
        'backup' => 'Backup database',
        'pull' => 'Menarik kode terbaru (git pull)',
        'dependencies' => 'Menginstal dependensi PHP (composer)',
        'migrate' => 'Migrasi database',
        'optimize' => 'Optimasi cache Laravel',
        'finish' => 'Menonaktifkan mode pemeliharaan',
    ];

    private readonly string $directory;

    /** @var Status */
    private array $status;

    public function __construct(?string $directory = null)
    {
        $this->directory = $directory ?? storage_path('app/private/update');
        $this->status = $this->status();
    }

    /**
     * Whether an update is queued or running (and not left behind by a crashed process).
     */
    public function isBusy(): bool
    {
        $status = $this->status();

        if (! in_array($status['state'], [self::STATE_QUEUED, self::STATE_RUNNING], true)) {
            return false;
        }

        $updatedAt = $status['updated_at'] ? now()->parse($status['updated_at']) : null;

        return $updatedAt !== null && $updatedAt->greaterThan(now()->subMinutes(self::STALE_AFTER_MINUTES));
    }

    /**
     * Read the persisted status of the latest update run.
     *
     * @return Status
     */
    public function status(): array
    {
        $stored = File::exists($this->statusPath()) ? json_decode(File::get($this->statusPath()), true) : null;

        return is_array($stored) ? [...$this->newStatus(self::STATE_IDLE), ...$stored] : $this->newStatus(self::STATE_IDLE);
    }

    /**
     * Check what the server needs before an update can run.
     *
     * @return list<array{key: string, label: string, ok: bool, detail: string}>
     */
    public function requirements(): array
    {
        $disabled = array_map('trim', explode(',', (string) ini_get('disable_functions')));
        $processesAllowed = function_exists('proc_open') && ! in_array('proc_open', $disabled, true);
        $gitPath = $this->findExecutable('git');
        $hasRepository = is_dir(base_path('.git'));

        $checks = [
            ['key' => 'process', 'label' => 'Eksekusi proses (proc_open)', 'ok' => $processesAllowed, 'detail' => $processesAllowed ? 'Tersedia' : 'Dinonaktifkan di php.ini (disable_functions)'],
            ['key' => 'git', 'label' => 'Git terpasang', 'ok' => $gitPath !== null, 'detail' => $gitPath ?? 'Perintah git tidak ditemukan'],
            ['key' => 'composer', 'label' => 'Composer terpasang', 'ok' => $this->findExecutable('composer') !== null, 'detail' => $this->findExecutable('composer') ?? 'Perintah composer tidak ditemukan'],
            ['key' => 'repository', 'label' => 'Folder aplikasi adalah repositori Git', 'ok' => $hasRepository, 'detail' => $hasRepository ? base_path() : 'Folder .git tidak ditemukan'],
            ['key' => 'writable', 'label' => 'Folder .git dan storage dapat ditulis', 'ok' => $hasRepository && is_writable(base_path('.git')) && is_writable(storage_path()), 'detail' => 'Pengguna web server: '.$this->currentUser()],
        ];

        if ($processesAllowed && $gitPath !== null && $hasRepository) {
            $remote = $this->git(['remote', 'get-url', 'origin']);
            $dirty = $this->git(['status', '--porcelain', '--untracked-files=no', '--', ...self::DIRTY_PATHSPEC]);

            $checks[] = ['key' => 'remote', 'label' => 'Remote "origin" terkonfigurasi', 'ok' => $remote->successful(), 'detail' => $remote->successful() ? $this->redact(trim($remote->output())) : 'Remote origin belum diatur'];
            $checks[] = ['key' => 'clean', 'label' => 'Tidak ada perubahan lokal pada file terlacak', 'ok' => $dirty->successful() && trim($dirty->output()) === '', 'detail' => trim($dirty->output()) === '' ? 'Bersih' : 'Ada file yang diubah di server; commit atau kembalikan dulu'];
        }

        return $checks;
    }

    /**
     * Whether every requirement is satisfied.
     */
    public function isReady(): bool
    {
        return collect($this->requirements())->every(fn (array $check): bool => $check['ok']);
    }

    /**
     * Describe the commit that is currently deployed.
     *
     * @return array{hash: string, short_hash: string, subject: string, date: string, branch: string}|null
     */
    public function currentVersion(): ?array
    {
        $result = $this->git(['log', '-1', '--pretty=format:%H%x09%h%x09%s%x09%cI']);

        if (! $result->successful()) {
            return null;
        }

        [$hash, $shortHash, $subject, $date] = array_pad(explode("\t", trim($result->output()), 4), 4, '');
        $branch = trim($this->git(['rev-parse', '--abbrev-ref', 'HEAD'])->output());

        return ['hash' => $hash, 'short_hash' => $shortHash, 'subject' => $subject, 'date' => $date, 'branch' => $branch];
    }

    /**
     * Fetch from the remote and list the commits that have not been deployed yet.
     *
     * @return array{branch: string, behind: int, commits: list<array{hash: string, subject: string, author: string, date: string}>}
     */
    public function checkForUpdates(): array
    {
        $branch = $this->currentBranch();
        $this->mustSucceed($this->git(['fetch', '--prune', 'origin'], 60), 'Gagal mengambil data dari remote');

        $range = "HEAD..origin/{$branch}";
        $behind = (int) trim($this->mustSucceed($this->git(['rev-list', '--count', $range]), 'Branch remote tidak ditemukan'));
        $commits = [];

        if ($behind > 0) {
            $log = $this->mustSucceed($this->git(['log', '--max-count=30', '--pretty=format:%h%x09%s%x09%an%x09%cI', $range]), 'Gagal membaca daftar commit');

            $commits = collect(explode("\n", trim($log)))
                ->filter()
                ->map(function (string $line): array {
                    [$hash, $subject, $author, $date] = array_pad(explode("\t", $line, 4), 4, '');

                    return compact('hash', 'subject', 'author', 'date');
                })
                ->values()
                ->all();
        }

        return ['branch' => $branch, 'behind' => $behind, 'commits' => $commits];
    }

    /**
     * Reserve the update slot so only one run can start at a time.
     */
    public function reserve(bool $skipBackup = false): bool
    {
        File::ensureDirectoryExists($this->directory);
        $lock = fopen($this->directory.'/update.lock', 'c');

        if ($lock === false || ! flock($lock, LOCK_EX)) {
            return false;
        }

        try {
            if ($this->isBusy()) {
                return false;
            }

            $this->save([...$this->newStatus(self::STATE_QUEUED, $skipBackup), 'started_at' => now()->toIso8601String()]);

            return true;
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }

    /**
     * Start the queued update as a detached background process.
     */
    public function launch(bool $skipBackup = false): void
    {
        $php = (new PhpExecutableFinder)->find(false) ?: 'php';
        $command = sprintf(
            'nohup %s artisan app:update%s < /dev/null >> %s 2>&1 &',
            escapeshellarg($php),
            $skipBackup ? ' --skip-backup' : '',
            escapeshellarg($this->directory.'/update.log'),
        );

        $result = Process::path(base_path())->timeout(15)->run($command);

        if (! $result->successful()) {
            $this->save([...$this->status(), 'state' => self::STATE_FAILED, 'finished_at' => now()->toIso8601String(), 'error' => 'Proses pembaruan tidak dapat dijalankan: '.$this->redact(trim($result->errorOutput()))]);
        }
    }

    /**
     * Execute the update. Returns true when the application is up to date afterwards.
     */
    public function run(bool $skipBackup = false): bool
    {
        if ($this->status()['state'] === self::STATE_RUNNING && $this->isBusy()) {
            return false;
        }

        $this->save([...$this->newStatus(self::STATE_RUNNING, $skipBackup), 'started_at' => now()->toIso8601String()]);
        $maintenance = false;
        $current = null;

        try {
            $current = 'fetch';
            $branch = $this->step('fetch', function (): string {
                $branch = $this->currentBranch();
                $dirty = $this->mustSucceed($this->git(['status', '--porcelain', '--untracked-files=no', '--', ...self::DIRTY_PATHSPEC]), 'Gagal membaca status repositori');

                if (trim($dirty) !== '') {
                    throw new RuntimeException("Ada perubahan lokal pada file terlacak:\n".trim($dirty));
                }

                $this->mustSucceed($this->git(['fetch', '--prune', 'origin'], 120), 'Gagal mengambil data dari remote');

                return $branch;
            });

            $remoteRef = "origin/{$branch}";
            $before = trim($this->mustSucceed($this->git(['rev-parse', 'HEAD']), 'Gagal membaca commit saat ini'));
            $behind = (int) trim($this->mustSucceed($this->git(['rev-list', '--count', "HEAD..{$remoteRef}"]), "Branch {$remoteRef} tidak ditemukan"));
            $this->status['from'] = $before;
            $this->status['to'] = trim($this->mustSucceed($this->git(['rev-parse', $remoteRef]), "Branch {$remoteRef} tidak ditemukan"));

            if ($behind === 0) {
                $this->skipRemainingSteps('Sudah versi terbaru.');
                $this->finish(self::STATE_SUCCESS);

                return true;
            }

            $current = 'maintenance';
            $this->step('maintenance', function () use (&$maintenance): string {
                $output = $this->artisan(['down', '--retry=30', '--refresh=15']);
                $maintenance = true;

                return $output;
            });

            $current = 'backup';

            if ($skipBackup) {
                $this->markStep('backup', 'skipped', 'Dilewati atas permintaan pengguna.');
            } else {
                $this->step('backup', fn (): string => $this->backupDatabase());
            }

            $current = 'pull';
            $this->step('pull', function () use ($branch): string {
                // public/build is Git-managed build output; drop stale local copies so the pull cannot conflict.
                $this->git(['checkout', '--', 'public/build']);

                return $this->mustSucceed($this->git(['pull', '--ff-only', 'origin', $branch], 300), 'git pull gagal');
            });

            $current = 'dependencies';
            $this->step('dependencies', fn (): string => $this->runCommand([
                $this->findExecutable('composer') ?? 'composer',
                'install', '--no-interaction', '--prefer-dist', '--optimize-autoloader',
                ...(app()->isProduction() ? ['--no-dev'] : []),
            ], 900));

            $current = 'migrate';
            $this->step('migrate', fn (): string => $this->artisan(['optimize:clear']).$this->artisan(['migrate', '--force']));

            $current = 'optimize';
            $this->step('optimize', fn (): string => $this->artisan(['optimize']).$this->artisan(['queue:restart']));

            $current = 'finish';
            $this->step('finish', function () use (&$maintenance): string {
                $output = $this->artisan(['up']);
                $maintenance = false;

                return $output;
            });

            $this->finish(self::STATE_SUCCESS);

            return true;
        } catch (Throwable $exception) {
            report($exception);

            if ($current !== null) {
                $this->markStep($current, 'failed');
            }

            $this->finish(self::STATE_FAILED, $this->redact($exception->getMessage()));

            return false;
        } finally {
            if ($maintenance) {
                try {
                    $this->artisan(['up']);
                } catch (Throwable $exception) {
                    report($exception);
                }
            }
        }
    }

    /**
     * Run one tracked step, recording its status and output.
     *
     * @template TReturn
     *
     * @param  callable(): TReturn  $callback
     * @return TReturn
     */
    private function step(string $key, callable $callback): mixed
    {
        $this->markStep($key, 'running');
        $result = $callback();
        $this->markStep($key, 'done', is_string($result) ? $result : null);

        return $result;
    }

    private function markStep(string $key, string $status, ?string $output = null): void
    {
        $this->status['steps'] = array_map(function (array $step) use ($key, $status, $output): array {
            if ($step['key'] !== $key) {
                return $step;
            }

            return [...$step, 'status' => $status, 'output' => $output !== null ? $this->limit($this->redact($output)) : $step['output']];
        }, $this->status['steps']);

        $this->save($this->status);
    }

    private function skipRemainingSteps(string $reason): void
    {
        foreach ($this->status['steps'] as $step) {
            if ($step['status'] === 'pending') {
                $this->markStep($step['key'], 'skipped', $step['key'] === 'maintenance' ? $reason : null);
            }
        }
    }

    private function finish(string $state, ?string $error = null): void
    {
        $this->save([...$this->status, 'state' => $state, 'finished_at' => now()->toIso8601String(), 'error' => $error]);
    }

    /**
     * @param  Status  $status
     */
    private function save(array $status): void
    {
        File::ensureDirectoryExists($this->directory);
        $status['updated_at'] = now()->toIso8601String();
        $this->status = $status;

        file_put_contents($this->statusPath(), json_encode($status, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX);
    }

    /**
     * @return Status
     */
    private function newStatus(string $state, bool $skipBackup = false): array
    {
        return [
            'state' => $state,
            'started_at' => null,
            'finished_at' => null,
            'updated_at' => null,
            'from' => null,
            'to' => null,
            'error' => null,
            'backup' => null,
            'skip_backup' => $skipBackup,
            'steps' => array_map(
                fn (string $key, string $label): array => ['key' => $key, 'label' => $label, 'status' => 'pending', 'output' => null],
                array_keys(self::STEPS),
                array_values(self::STEPS),
            ),
        ];
    }

    private function statusPath(): string
    {
        return $this->directory.'/status.json';
    }

    private function currentBranch(): string
    {
        $branch = trim($this->mustSucceed($this->git(['rev-parse', '--abbrev-ref', 'HEAD']), 'Gagal membaca branch aktif'));

        if ($branch === 'HEAD') {
            throw new RuntimeException('Repositori berada dalam kondisi detached HEAD; checkout sebuah branch terlebih dahulu.');
        }

        return $branch;
    }

    /**
     * @param  list<string>  $arguments
     */
    private function git(array $arguments, int $timeout = 30): ProcessResult
    {
        return Process::path(base_path())
            ->timeout($timeout)
            ->env($this->environment())
            ->run([$this->findExecutable('git') ?? 'git', '-c', 'safe.directory='.base_path(), ...$arguments]);
    }

    /**
     * @param  list<string>  $arguments
     */
    private function artisan(array $arguments): string
    {
        return $this->runCommand([(new PhpExecutableFinder)->find(false) ?: 'php', 'artisan', '--no-interaction', ...$arguments], 600);
    }

    /**
     * @param  list<string>  $command
     */
    private function runCommand(array $command, int $timeout): string
    {
        $result = Process::path(base_path())->timeout($timeout)->env($this->environment())->run($command);

        return $this->mustSucceed($result, 'Perintah gagal: '.implode(' ', array_slice($command, 0, 3)));
    }

    private function mustSucceed(ProcessResult $result, string $message): string
    {
        if (! $result->successful()) {
            $details = trim($result->errorOutput()) !== '' ? $result->errorOutput() : $result->output();

            throw new RuntimeException($message.': '.$this->limit(trim($details)));
        }

        return trim($result->output()."\n".$result->errorOutput());
    }

    /**
     * Dump the database to storage/app/private/backups before anything is changed.
     */
    private function backupDatabase(): string
    {
        $connection = (string) config('database.default');
        $config = (array) config("database.connections.{$connection}");
        $directory = storage_path('app/private/backups');
        $timestamp = now()->format('Ymd-His');
        File::ensureDirectoryExists($directory);

        $target = match ($config['driver'] ?? null) {
            'sqlite' => $this->backupSqlite((string) $config['database'], "{$directory}/database-{$timestamp}.sqlite.gz"),
            'mysql', 'mariadb' => $this->backupWithDumpTool(
                ['mysqldump', '--single-transaction', '--no-tablespaces', '-h', (string) $config['host'], '-P', (string) $config['port'], '-u', (string) $config['username']],
                (string) $config['database'], "{$directory}/{$config['database']}-{$timestamp}.sql", ['MYSQL_PWD' => (string) $config['password']], '--result-file',
            ),
            'pgsql' => $this->backupWithDumpTool(
                ['pg_dump', '-h', (string) $config['host'], '-p', (string) $config['port'], '-U', (string) $config['username']],
                (string) $config['database'], "{$directory}/{$config['database']}-{$timestamp}.sql", ['PGPASSWORD' => (string) $config['password']], '--file',
            ),
            default => throw new RuntimeException("Koneksi '{$connection}' tidak didukung untuk backup otomatis. Gunakan opsi lewati backup bila sudah membuat backup sendiri."),
        };

        $this->status['backup'] = $target;

        foreach (File::files($directory) as $file) {
            if ($file->getMTime() < now()->subDays(self::BACKUP_RETENTION_DAYS)->getTimestamp()) {
                File::delete($file->getPathname());
            }
        }

        return "Backup tersimpan: {$target}";
    }

    private function backupSqlite(string $database, string $target): string
    {
        if ($database === ':memory:' || ! is_file($database)) {
            throw new RuntimeException("File database SQLite tidak ditemukan: {$database}");
        }

        $this->compress($database, $target);

        return $target;
    }

    /**
     * @param  list<string>  $command
     * @param  array<string, string>  $env
     */
    private function backupWithDumpTool(array $command, string $database, string $plainTarget, array $env, string $outputOption): string
    {
        $binary = $this->findExecutable($command[0]);

        if ($binary === null) {
            throw new RuntimeException("{$command[0]} tidak ditemukan. Pasang klien database atau gunakan opsi lewati backup.");
        }

        $command[0] = $binary;
        $result = Process::path(base_path())->timeout(900)->env([...$this->environment(), ...$env])->run([...$command, $outputOption.'='.$plainTarget, $database]);
        $this->mustSucceed($result, 'Backup database gagal');
        $this->compress($plainTarget, $plainTarget.'.gz');
        File::delete($plainTarget);

        return $plainTarget.'.gz';
    }

    private function compress(string $source, string $target): void
    {
        $input = fopen($source, 'rb');
        $output = gzopen($target, 'wb6');

        if ($input === false || $output === false) {
            throw new RuntimeException("Tidak dapat menulis backup ke {$target}");
        }

        while (! feof($input)) {
            gzwrite($output, (string) fread($input, 1024 * 1024));
        }

        fclose($input);
        gzclose($output);
    }

    /**
     * @return array<string, string>
     */
    private function environment(): array
    {
        File::ensureDirectoryExists($this->directory.'/composer');

        return array_filter([
            'GIT_TERMINAL_PROMPT' => '0',
            'COMPOSER_HOME' => $this->directory.'/composer',
            'COMPOSER_ALLOW_SUPERUSER' => '1',
            'HOME' => getenv('HOME') ?: $this->directory,
        ]);
    }

    private function findExecutable(string $name): ?string
    {
        return (new ExecutableFinder)->find($name, null, ['/usr/local/bin', '/usr/bin', '/bin', '/opt/homebrew/bin']);
    }

    private function currentUser(): string
    {
        return function_exists('posix_getpwuid') ? (posix_getpwuid(posix_geteuid())['name'] ?? 'tidak diketahui') : get_current_user();
    }

    /**
     * Strip credentials embedded in URLs (e.g. https://token@github.com/...).
     */
    private function redact(string $text): string
    {
        return (string) preg_replace('#(://)[^/@\s]+@#', '$1***@', $text);
    }

    private function limit(string $text): string
    {
        return Str::length($text) > self::OUTPUT_LIMIT ? '…'.Str::substr($text, -self::OUTPUT_LIMIT) : $text;
    }
}
