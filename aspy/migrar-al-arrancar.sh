#!/bin/sh
# Aplica las migraciones pendientes cada vez que arranca el contenedor: el despliegue (Railway)
# no tiene otro paso para hacerlo, y sin ellas el código nuevo falla contra una base vieja.
# Nunca impide que el sitio arranque: si algo falla, el aviso queda en el log del despliegue.
M=database/migrations

if ! timeout 120 php artisan migrate --force; then
  # Pasa si la base se creó sin registrar las migraciones iniciales (que no se pueden repetir).
  # Estas sí se pueden repetir: revisan qué falta antes de crear nada.
  echo "AVISO: 'migrate' falló. Se aplican solo las migraciones repetibles."
  timeout 120 php artisan migrate --force \
    --path=$M/2026_10_05_000000_add_is_available_columns.php \
    --path=$M/2026_10_06_000000_add_payment_amount_and_bank_account.php \
    --path=$M/2026_10_06_000001_add_occupation_other.php \
    --path=$M/2026_10_08_000001_alinear_nombres_de_estados.php \
    --path=$M/2026_10_08_000002_archivos_privados.php \
    --path=$M/2026_10_08_000004_consentimiento_detallado.php \
    --path=$M/2026_10_08_000005_archivo_privado_eliminar_el.php \
    --path=$M/2026_10_08_000006_motivo_de_rechazo_y_ajustes.php \
    --path=$M/2026_10_10_000001_enlace_de_cita_virtual.php \
    --path=$M/2026_10_11_000001_modalidad_y_aprobacion_de_horarios.php \
    --path=$M/2026_10_11_000002_avisos.php \
    --path=$M/2026_12_04_000001_limpiar_datos_de_prueba.php \
    || echo "AVISO: tampoco se pudieron aplicar. Revisa la conexión a la base de datos."
fi

# migrate corre como root y puede crear archivos (log, caché) que PHP-FPM (www-data) no podría escribir después
chown -R www-data:www-data storage bootstrap/cache 2>/dev/null || true
