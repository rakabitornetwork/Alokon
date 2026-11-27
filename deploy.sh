#!/usr/bin/env bash
#
# SI ALOKON — skrip deploy/pembaruan untuk server produksi.
#
# Pemakaian:
#   bash deploy.sh [opsi]
#
# Opsi:
#   --branch NAMA        Branch Git yang ditarik (default: main)
#   --skip-pull          Jangan menjalankan git pull (mis. kode diunggah via rsync)
#   --skip-build         Jangan build aset frontend (public/build sudah diunggah)
#   --skip-backup        Jangan backup database sebelum migrasi
#   --keep-node-modules  Jangan hapus node_modules setelah build
#   --dry-run            Tampilkan langkah tanpa menjalankannya
#   -h, --help           Tampilkan bantuan ini
#
set -Eeuo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BRANCH="main"
SKIP_PULL=false
SKIP_BUILD=false
SKIP_BACKUP=false
KEEP_NODE_MODULES=false
DRY_RUN=false
BACKUP_RETENTION_DAYS=14
APP_IS_DOWN=false

if [[ -t 1 ]]; then
    BOLD=$'\e[1m' GREEN=$'\e[32m' YELLOW=$'\e[33m' RED=$'\e[31m' RESET=$'\e[0m'
else
    BOLD="" GREEN="" YELLOW="" RED="" RESET=""
fi

step() { printf '\n%s==> %s%s\n' "$BOLD" "$1" "$RESET"; }
info() { printf '    %s\n' "$1"; }
warn() { printf '%s    ! %s%s\n' "$YELLOW" "$1" "$RESET"; }
fail() { printf '%s    ✗ %s%s\n' "$RED" "$1" "$RESET" >&2; exit 1; }

# Run a command, or only print it in dry-run mode.
run() {
    if $DRY_RUN; then
        printf '    [dry-run] %s\n' "$*"
    else
        "$@"
    fi
}

usage() {
    sed -n '3,16p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
    exit 0
}

while [[ $# -gt 0 ]]; do
    case "$1" in
        --branch) BRANCH="${2:?--branch membutuhkan nama branch}"; shift 2 ;;
        --skip-pull) SKIP_PULL=true; shift ;;
        --skip-build) SKIP_BUILD=true; shift ;;
        --skip-backup) SKIP_BACKUP=true; shift ;;
        --keep-node-modules) KEEP_NODE_MODULES=true; shift ;;
        --dry-run) DRY_RUN=true; shift ;;
        -h|--help) usage ;;
        *) fail "Opsi tidak dikenal: $1 (lihat --help)" ;;
    esac
done

# Bring the application back online if any step fails after maintenance mode starts.
on_error() {
    local exit_code=$?
    printf '\n%s✗ Deploy gagal (kode %s) pada baris %s.%s\n' "$RED" "$exit_code" "${BASH_LINENO[0]}" "$RESET" >&2

    if $APP_IS_DOWN && ! $DRY_RUN; then
        php artisan up >/dev/null 2>&1 && warn "Aplikasi diaktifkan kembali (php artisan up). Periksa error di atas."
    fi

    exit "$exit_code"
}
trap on_error ERR

cd "$APP_DIR"

# Read a value from the merged Laravel configuration (works with or without config cache).
config_value() {
    php artisan tinker --execute "echo config('$1');" 2>/dev/null | tail -n 1
}

# ---------------------------------------------------------------------------
step "Pemeriksaan awal"
# ---------------------------------------------------------------------------
[[ -f artisan ]] || fail "File artisan tidak ditemukan di $APP_DIR."
[[ -f .env ]] || fail "File .env belum ada. Salin dari .env.example lalu jalankan php artisan key:generate."
command -v php >/dev/null || fail "PHP tidak ditemukan."
command -v composer >/dev/null || fail "Composer tidak ditemukan."

PHP_VERSION="$(php -r 'echo PHP_MAJOR_VERSION.".".PHP_MINOR_VERSION;')"
info "Direktori : $APP_DIR"
info "PHP       : $PHP_VERSION"

if ! grep -qE '^APP_KEY=.+' .env; then
    fail "APP_KEY kosong. Jalankan: php artisan key:generate"
fi

if ! grep -qE '^APP_ENV=production' .env; then
    warn "APP_ENV bukan 'production'. Periksa .env sebelum melanjutkan."
fi

if grep -qE '^APP_DEBUG=true' .env; then
    warn "APP_DEBUG=true. Detail error akan terlihat oleh publik; set APP_DEBUG=false."
fi

$DRY_RUN && warn "Mode dry-run: tidak ada perubahan yang dilakukan."

# ---------------------------------------------------------------------------
step "Mengaktifkan mode pemeliharaan"
# ---------------------------------------------------------------------------
run php artisan down --retry=30 --refresh=15
APP_IS_DOWN=true

# ---------------------------------------------------------------------------
step "Mengambil kode terbaru"
# ---------------------------------------------------------------------------
if $SKIP_PULL; then
    info "Dilewati (--skip-pull)."
elif [[ -d .git ]]; then
    run git fetch --prune origin
    run git checkout "$BRANCH"
    run git pull --ff-only origin "$BRANCH"
else
    info "Bukan repositori Git — kode diasumsikan sudah diunggah (mis. via rsync)."
fi

# ---------------------------------------------------------------------------
step "Menginstal dependensi PHP"
# ---------------------------------------------------------------------------
run composer install --no-dev --optimize-autoloader --no-interaction --prefer-dist
run php artisan optimize:clear

# ---------------------------------------------------------------------------
step "Backup database"
# ---------------------------------------------------------------------------
if $SKIP_BACKUP; then
    info "Dilewati (--skip-backup)."
else
    BACKUP_DIR="$APP_DIR/storage/app/private/backups"
    TIMESTAMP="$(date +%Y%m%d-%H%M%S)"
    DB_CONNECTION="$(config_value database.default)"
    run mkdir -p "$BACKUP_DIR"

    case "$DB_CONNECTION" in
        mysql|mariadb)
            command -v mysqldump >/dev/null || fail "mysqldump tidak ditemukan (apt install mysql-client), atau gunakan --skip-backup."
            DB_HOST="$(config_value "database.connections.$DB_CONNECTION.host")"
            DB_PORT="$(config_value "database.connections.$DB_CONNECTION.port")"
            DB_NAME="$(config_value "database.connections.$DB_CONNECTION.database")"
            DB_USER="$(config_value "database.connections.$DB_CONNECTION.username")"
            BACKUP_FILE="$BACKUP_DIR/$DB_NAME-$TIMESTAMP.sql.gz"
            info "MySQL '$DB_NAME' → $BACKUP_FILE"

            if ! $DRY_RUN; then
                MYSQL_PWD="$(config_value "database.connections.$DB_CONNECTION.password")" \
                    mysqldump --single-transaction --no-tablespaces -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" "$DB_NAME" \
                    | gzip > "$BACKUP_FILE"
            fi
            ;;
        pgsql)
            command -v pg_dump >/dev/null || fail "pg_dump tidak ditemukan, atau gunakan --skip-backup."
            DB_HOST="$(config_value database.connections.pgsql.host)"
            DB_PORT="$(config_value database.connections.pgsql.port)"
            DB_NAME="$(config_value database.connections.pgsql.database)"
            DB_USER="$(config_value database.connections.pgsql.username)"
            BACKUP_FILE="$BACKUP_DIR/$DB_NAME-$TIMESTAMP.sql.gz"
            info "PostgreSQL '$DB_NAME' → $BACKUP_FILE"

            if ! $DRY_RUN; then
                PGPASSWORD="$(config_value database.connections.pgsql.password)" \
                    pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" "$DB_NAME" | gzip > "$BACKUP_FILE"
            fi
            ;;
        sqlite)
            DB_FILE="$(config_value database.connections.sqlite.database)"
            BACKUP_FILE="$BACKUP_DIR/database-$TIMESTAMP.sqlite.gz"
            info "SQLite '$DB_FILE' → $BACKUP_FILE"

            if [[ -f "$DB_FILE" ]] && ! $DRY_RUN; then
                gzip -c "$DB_FILE" > "$BACKUP_FILE"
            fi
            ;;
        *)
            warn "Koneksi '$DB_CONNECTION' tidak didukung untuk backup otomatis; dilewati."
            ;;
    esac

    if ! $DRY_RUN; then
        find "$BACKUP_DIR" -type f -name '*.gz' -mtime +"$BACKUP_RETENTION_DAYS" -delete
    fi
fi

# ---------------------------------------------------------------------------
step "Migrasi database"
# ---------------------------------------------------------------------------
run php artisan migrate --force

# ---------------------------------------------------------------------------
step "Build aset frontend"
# ---------------------------------------------------------------------------
if $SKIP_BUILD; then
    info "Dilewati (--skip-build)."
    [[ -f public/build/manifest.json ]] || warn "public/build/manifest.json tidak ada — halaman tidak akan tampil tanpa aset."
elif command -v npm >/dev/null; then
    run npm ci --no-audit --no-fund
    run npm run build

    if ! $KEEP_NODE_MODULES; then
        run rm -rf node_modules
    fi
elif [[ -f public/build/manifest.json ]]; then
    warn "npm tidak ditemukan; memakai aset yang sudah ada di public/build."
else
    fail "npm tidak ditemukan dan public/build belum ada. Instal Node.js atau unggah public/build lalu pakai --skip-build."
fi

# ---------------------------------------------------------------------------
step "Izin folder"
# ---------------------------------------------------------------------------
run chmod -R ug+rwX storage bootstrap/cache

if getent group www-data >/dev/null && id -nG | grep -qw www-data; then
    run chgrp -R www-data storage bootstrap/cache
else
    info "Lewati chgrp: pengguna $(id -un) bukan anggota grup www-data."
fi

# ---------------------------------------------------------------------------
step "Optimasi Laravel"
# ---------------------------------------------------------------------------
run php artisan optimize

# ---------------------------------------------------------------------------
step "Memuat ulang PHP-FPM"
# ---------------------------------------------------------------------------
FPM_SERVICE="php${PHP_VERSION}-fpm"

if command -v systemctl >/dev/null && systemctl list-units --type=service --all 2>/dev/null | grep -q "$FPM_SERVICE"; then
    if $DRY_RUN; then
        run sudo -n systemctl reload "$FPM_SERVICE"
    elif sudo -n systemctl reload "$FPM_SERVICE" 2>/dev/null; then
        info "$FPM_SERVICE dimuat ulang."
    else
        warn "Tidak ada akses sudo tanpa sandi. Jalankan manual: sudo systemctl reload $FPM_SERVICE"
    fi
else
    info "Layanan $FPM_SERVICE tidak ditemukan; dilewati."
fi

# ---------------------------------------------------------------------------
step "Menonaktifkan mode pemeliharaan"
# ---------------------------------------------------------------------------
run php artisan up
APP_IS_DOWN=false

# ---------------------------------------------------------------------------
step "Pemeriksaan kesehatan"
# ---------------------------------------------------------------------------
APP_URL="$(config_value app.url)"

if $DRY_RUN; then
    info "[dry-run] curl ${APP_URL%/}/up"
elif command -v curl >/dev/null && [[ -n "$APP_URL" ]]; then
    HTTP_STATUS="$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "${APP_URL%/}/up" || true)"

    if [[ "$HTTP_STATUS" == "200" ]]; then
        info "${APP_URL%/}/up → HTTP 200"
    else
        warn "${APP_URL%/}/up → HTTP ${HTTP_STATUS:-tidak ada respons}. Periksa storage/logs/laravel.log."
    fi
fi

printf '\n%s✓ Deploy selesai.%s\n' "$GREEN" "$RESET"
