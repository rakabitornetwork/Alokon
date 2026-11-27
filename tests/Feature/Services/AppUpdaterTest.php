<?php

namespace Tests\Feature\Services;

use App\Services\AppUpdater;
use Illuminate\Contracts\Process\ProcessResult;
use Illuminate\Process\PendingProcess;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Process;
use Tests\TestCase;

class AppUpdaterTest extends TestCase
{
    private string $directory;

    /** @var list<string> */
    private array $commands = [];

    protected function setUp(): void
    {
        parent::setUp();

        $this->directory = sys_get_temp_dir().'/app-updater-'.uniqid();
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->directory);

        parent::tearDown();
    }

    /**
     * Fake every process; `$behind` is the number of pending commits and `$failing` a command fragment that exits non-zero.
     *
     * @param  list<string>  $dirtyFiles
     */
    private function fakeProcesses(int $behind = 2, ?string $failing = null, array $dirtyFiles = []): void
    {
        Process::fake(function (PendingProcess $process) use ($behind, $failing, $dirtyFiles): ProcessResult {
            $command = is_array($process->command) ? implode(' ', $process->command) : $process->command;
            $this->commands[] = $command;

            if ($failing !== null && str_contains($command, $failing)) {
                return Process::result(errorOutput: "{$failing} exploded", exitCode: 1);
            }

            return match (true) {
                str_contains($command, 'rev-parse --abbrev-ref HEAD') => Process::result("main\n"),
                str_contains($command, 'status --porcelain') => Process::result(implode("\n", $dirtyFiles)),
                str_contains($command, 'rev-list --count') => Process::result("{$behind}\n"),
                str_contains($command, 'rev-parse origin/main') => Process::result("bbb222\n"),
                str_contains($command, 'rev-parse HEAD') => Process::result("aaa111\n"),
                default => Process::result('ok'),
            };
        });
    }

    public function test_it_updates_in_order_and_brings_the_app_back_up(): void
    {
        $this->fakeProcesses();
        $updater = new AppUpdater($this->directory);

        $this->assertTrue($updater->run(skipBackup: true));

        $status = $updater->status();
        $this->assertSame('success', $status['state']);
        $this->assertSame('aaa111', $status['from']);
        $this->assertSame('bbb222', $status['to']);
        $this->assertSame(['done', 'done', 'skipped', 'done', 'done', 'done', 'done', 'done'], array_column($status['steps'], 'status'));

        $positions = array_map(
            fn (string $needle): int|false => collect($this->commands)->search(fn (string $command): bool => str_contains($command, $needle)),
            ['artisan --no-interaction down', 'pull --ff-only origin main', 'install --no-interaction', 'migrate --force', 'queue:restart', 'artisan --no-interaction up'],
        );

        $this->assertNotContains(false, $positions);
        $this->assertSame($positions, collect($positions)->sort()->values()->all());
    }

    public function test_it_does_nothing_when_already_up_to_date(): void
    {
        $this->fakeProcesses(behind: 0);
        $updater = new AppUpdater($this->directory);

        $this->assertTrue($updater->run());

        $this->assertSame('success', $updater->status()['state']);
        Process::assertNotRan(fn (PendingProcess $process): bool => str_contains(implode(' ', (array) $process->command), 'pull'));
        Process::assertNotRan(fn (PendingProcess $process): bool => str_contains(implode(' ', (array) $process->command), 'migrate'));
    }

    public function test_a_failing_step_marks_the_run_failed_and_lifts_maintenance_mode(): void
    {
        $this->fakeProcesses(failing: 'install --no-interaction');
        $updater = new AppUpdater($this->directory);

        $this->assertFalse($updater->run(skipBackup: true));

        $status = $updater->status();
        $this->assertSame('failed', $status['state']);
        $this->assertStringContainsString('exploded', $status['error']);
        $this->assertSame('failed', collect($status['steps'])->firstWhere('key', 'dependencies')['status']);
        $this->assertSame('pending', collect($status['steps'])->firstWhere('key', 'migrate')['status']);
        Process::assertRan(fn (PendingProcess $process): bool => str_contains(implode(' ', (array) $process->command), 'artisan --no-interaction up'));
        Process::assertNotRan(fn (PendingProcess $process): bool => str_contains(implode(' ', (array) $process->command), 'migrate'));
    }

    public function test_local_changes_abort_before_maintenance_mode_starts(): void
    {
        $this->fakeProcesses(dirtyFiles: [' M app/Models/User.php']);
        $updater = new AppUpdater($this->directory);

        $this->assertFalse($updater->run(skipBackup: true));

        $this->assertSame('failed', $updater->status()['state']);
        $this->assertStringContainsString('app/Models/User.php', $updater->status()['error']);
        Process::assertNotRan(fn (PendingProcess $process): bool => str_contains(implode(' ', (array) $process->command), 'artisan --no-interaction down'));
    }

    public function test_a_failed_backup_stops_the_update_before_pulling(): void
    {
        $this->fakeProcesses();
        config(['database.default' => 'sqlite', 'database.connections.sqlite.database' => $this->directory.'/missing.sqlite']);
        $updater = new AppUpdater($this->directory);

        $this->assertFalse($updater->run());

        $this->assertStringContainsString('missing.sqlite', $updater->status()['error']);
        Process::assertNotRan(fn (PendingProcess $process): bool => str_contains(implode(' ', (array) $process->command), 'pull'));
        Process::assertRan(fn (PendingProcess $process): bool => str_contains(implode(' ', (array) $process->command), 'artisan --no-interaction up'));
    }

    public function test_only_one_update_can_be_reserved_at_a_time(): void
    {
        $updater = new AppUpdater($this->directory);

        $this->assertTrue($updater->reserve());
        $this->assertTrue($updater->isBusy());
        $this->assertFalse($updater->reserve());
    }

    public function test_a_stale_reservation_does_not_block_new_updates(): void
    {
        $updater = new AppUpdater($this->directory);
        $updater->reserve();

        $this->travel(31)->minutes();

        $this->assertFalse($updater->isBusy());
        $this->assertTrue($updater->reserve());
    }

    public function test_it_redacts_credentials_from_remote_urls(): void
    {
        Process::fake(['*' => Process::result('https://ghp_secret@github.com/acme/app.git')]);

        $remote = collect((new AppUpdater($this->directory))->requirements())->firstWhere('key', 'remote');

        $this->assertStringNotContainsString('ghp_secret', $remote['detail']);
    }
}
