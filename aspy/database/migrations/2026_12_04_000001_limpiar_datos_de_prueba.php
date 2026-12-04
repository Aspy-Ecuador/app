<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

/**
 * Deja la base del sitio publicado lista para que la fundación cargue sus datos reales
 * (pedido del dueño, 2026-12-04).
 *
 * Borra todo lo que se creó para probar: citas, pagos, recibos, reportes, archivos privados,
 * avisos, horarios, servicios, la cuenta bancaria de ejemplo y todas las cuentas de prueba.
 * Conserva las 4 cuentas de demostración (el dueño las quitará después), con sus datos
 * personales y su consentimiento, y los ajustes del Admin y los catálogos.
 *
 * Protecciones:
 * - Solo actúa en la base del sitio publicado: la reconoce por sus cuentas de prueba conocidas
 *   (SENAS). En cualquier otra base (SQLite de demo o de pruebas, la otra base de Railway) no hace nada.
 * - No borra nada si encuentra una cuenta creada desde CORTE (podría ser de una persona real)
 *   o más cuentas de las que se esperan: lo deja anotado en el log y sigue sin tocar la base.
 * - Antes de borrar copia cada tabla a zz_respaldo_20261204_<tabla>, y todo va en una transacción:
 *   si algo falla, no queda nada a medias.
 *
 * Una vez aplicada, ya no encuentra sus SENAS: es repetible sin riesgo (va en migrar-al-arrancar.sh).
 */
return new class extends Migration
{
    /** Las cuentas que se conservan (decisión del dueño, 2026-12-04). */
    private const CONSERVAR = ['admin@aspy.com', 'staff1@aspy.com', 'prof1@aspy.com', 'carlos@aspy.com'];

    /** Cuentas que solo existen juntas en la base del sitio publicado: si falta una, no es esa base. */
    private const SENAS = [
        'admin@aspy.com', 'staff1@aspy.com', 'prof1@aspy.com', 'carlos@aspy.com',
        'sec@aspy.com', 'vmendoza@gmail.com', 'paciente.prueba@aspy.com',
    ];

    /** Una cuenta creada desde esta fecha podría ser de una persona real: entonces no se borra nada. */
    private const CORTE = '2026-12-04 00:00:00';

    /** En la base publicada había 13 cuentas (9 de prueba). Muchas más significa que algo cambió. */
    private const MAXIMO_A_BORRAR = 40;

    private const RESPALDO = 'zz_respaldo_20261204_';

    /** Tablas que se vacían por completo (en orden: primero las que apuntan a otras). */
    private const VACIAR = [
        'archivo_privado_acceso', 'archivo_privado', 'aviso',
        'appointment_report', 'appointment', 'receipt', 'payment', 'payment_data',
        'worker_schedule', 'schedule', 'professional_service', 'service', 'bank_account',
    ];

    /** Datos de cada persona, que se borran solo para las cuentas que no se conservan. */
    private const DE_LA_PERSONA = ['phone', 'address', 'identification', 'client', 'professional', 'staff'];

    public function up(): void
    {
        $cuentas = DB::table('user_account')->pluck('email')->map(fn ($e) => strtolower((string) $e))->all();
        if (array_diff(self::SENAS, $cuentas)) {
            return; // No es la base del sitio publicado (o ya se limpió): no se toca nada.
        }

        $conservar = DB::table('user_account')
            ->whereIn(DB::raw('lower(email)'), self::CONSERVAR)
            ->pluck('user_account_id')->all();
        $aBorrar = DB::table('user_account')->whereNotIn('user_account_id', $conservar);

        $recientes = (clone $aBorrar)->where('creation_date', '>=', self::CORTE)->pluck('email')->all();
        $cantidad = (clone $aBorrar)->count();
        if (count($conservar) !== count(self::CONSERVAR) || $recientes || $cantidad > self::MAXIMO_A_BORRAR) {
            $motivo = $recientes
                ? 'hay cuentas creadas desde el ' . self::CORTE . ': ' . implode(', ', $recientes)
                : "se iban a borrar {$cantidad} cuentas (máximo " . self::MAXIMO_A_BORRAR . ')';
            Log::warning("Limpieza de datos de prueba: NO se borró nada porque {$motivo}.");
            echo "AVISO: la limpieza de los datos de prueba no se aplicó: {$motivo}.\n";
            return;
        }

        $tablas = array_values(array_filter(
            array_merge(self::VACIAR, self::DE_LA_PERSONA, ['person', 'user_consents', 'personal_access_tokens', 'user_account']),
            fn ($t) => Schema::hasTable($t),
        ));

        DB::transaction(function () use ($tablas, $conservar) {
            // 1. Respaldo de todo lo que se va a tocar
            foreach ($tablas as $t) {
                if (! Schema::hasTable(self::RESPALDO . $t)) {
                    DB::statement('CREATE TABLE ' . self::RESPALDO . $t . ' AS SELECT * FROM ' . $t);
                }
            }

            // 2. Lo que se creó para probar, completo
            foreach (self::VACIAR as $t) {
                if (Schema::hasTable($t)) {
                    DB::table($t)->delete();
                }
            }

            // 3. Las cuentas de prueba y sus datos
            $personas = DB::table('person')
                ->where(fn ($q) => $q->whereNull('user_id')->orWhereNotIn('user_id', $conservar))
                ->pluck('person_id')->all();
            foreach (self::DE_LA_PERSONA as $t) {
                if (Schema::hasTable($t)) {
                    DB::table($t)->whereIn('person_id', $personas)->delete();
                }
            }
            DB::table('person')->whereIn('person_id', $personas)->delete();
            if (Schema::hasTable('user_consents')) {
                DB::table('user_consents')->whereNotIn('user_id', $conservar)->delete();
            }
            DB::table('personal_access_tokens')->whereNotIn('tokenable_id', $conservar)->delete();
            DB::table('user_account')->whereNotIn('user_account_id', $conservar)->delete();
        });

        Log::info('Limpieza de datos de prueba aplicada: quedan ' . count($conservar) . ' cuentas; respaldo en tablas ' . self::RESPALDO . '*.');
        echo "Limpieza de los datos de prueba aplicada (respaldo en " . self::RESPALDO . "*).\n";
    }

    public function down(): void
    {
        // No se deshace sola: el respaldo queda en las tablas zz_respaldo_20261204_*.
    }
};
