<?php

declare(strict_types=1);

// Limpieza de los datos de prueba del sitio publicado (migración 2026_12_04_000001_limpiar_datos_de_prueba):
// qué borra, qué conserva y cuándo se niega a tocar la base.
// Corre sin servidor, sobre SQLite en memoria:
//   cd aspy && DB_CONNECTION=sqlite DB_DATABASE=:memory: vendor/bin/pest tests/Feature/LimpiezaDatosDePruebaTest.php

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

uses(RefreshDatabase::class);

const DEMOSTRACION = ['admin@aspy.com', 'carlos@aspy.com', 'prof1@aspy.com', 'staff1@aspy.com'];

beforeEach(function () {
    $this->seed();
    $this->travelTo(Carbon::parse('2026-10-14 10:00:00'));
});

/** Corre la migración de limpieza (en la preparación de la prueba ya corrió sobre la base vacía, sin efecto). */
function limpiar(): void
{
    (require database_path('migrations/2026_12_04_000001_limpiar_datos_de_prueba.php'))->up();
}

/**
 * Una base como la del sitio publicado: las 4 cuentas de demostración, las cuentas de prueba que la
 * identifican, y una cita con comprobante, pago aprobado, recibo, avisos, horario, servicio y datos bancarios.
 */
function baseComoLaPublicada($prueba): array
{
    $e = escenarioDeHorarios($prueba);
    foreach ([
        ['staff1@aspy.com', 4, 'staff'], ['prof1@aspy.com', 2, 'professional'], ['carlos@aspy.com', 3, 'client'],
        ['sec@aspy.com', 4, 'staff'], ['vmendoza@gmail.com', 3, 'client'], ['paciente.prueba@aspy.com', 3, 'client'],
    ] as [$email, $rol, $nombre]) {
        como($prueba, $e['admin'])->postJson('/api/user-account/crear', cuentaNueva($email, ['role_id' => $rol, 'role' => $nombre, 'specialty' => 'Psicología']))->assertStatus(201);
    }
    $cita = citaDePrueba($prueba, $e);
    como($prueba, $e['sec'])->putJson('/api/appointment/appointment-approve', ['appointmentId' => $cita])->assertOk();
    como($prueba, $e['admin'])->putJson('/api/bank-account', [
        'bank_name' => 'Banco de Ejemplo', 'account_type' => 'Ahorros', 'account_number' => '0000012345',
        'holder_name' => 'Fundación de prueba', 'holder_id' => '0999999999001',
    ])->assertSuccessful();
    entrar($prueba, 'carlos@aspy.com')->assertOk(); // una sesión de una cuenta que se conserva

    return $e;
}

function cuantos(string $tabla): int
{
    return DB::table($tabla)->count();
}

test('en la base del sitio publicado borra lo de prueba y conserva las 4 cuentas de demostración', function () {
    baseComoLaPublicada($this);
    foreach (['appointment', 'payment', 'payment_data', 'receipt', 'archivo_privado', 'aviso', 'worker_schedule', 'service', 'professional_service', 'bank_account'] as $t) {
        expect(cuantos($t))->toBeGreaterThan(0, "antes de limpiar debería haber filas en {$t}");
    }
    $cuentasAntes = cuantos('user_account');
    $carlosId = DB::table('user_account')->where('email', 'carlos@aspy.com')->value('user_account_id');
    $carlosPersona = DB::table('person')->where('user_id', $carlosId)->value('person_id');
    $ajustes = DB::table('ajuste')->get()->toArray();

    limpiar();

    expect(DB::table('user_account')->orderBy('email')->pluck('email')->all())->toBe(DEMOSTRACION);
    foreach (['appointment', 'appointment_report', 'payment', 'payment_data', 'receipt', 'archivo_privado', 'archivo_privado_acceso', 'aviso', 'worker_schedule', 'schedule', 'service', 'professional_service', 'bank_account'] as $t) {
        expect(cuantos($t))->toBe(0, "{$t} debería quedar vacía");
    }
    // Las 4 personas siguen con sus datos; de las demás no queda nada
    expect(cuantos('person'))->toBe(4);
    expect(DB::table('client')->where('person_id', $carlosPersona)->exists())->toBeTrue();
    expect(DB::table('phone')->where('person_id', $carlosPersona)->exists())->toBeTrue();
    $personas = DB::table('person')->pluck('person_id')->all();
    foreach (['phone', 'address', 'identification', 'client', 'professional', 'staff'] as $t) {
        expect(DB::table($t)->whereNotIn('person_id', $personas)->count())->toBe(0, "{$t} no debería tener datos de cuentas borradas");
    }
    $cuentas = DB::table('user_account')->pluck('user_account_id')->all();
    expect(DB::table('user_consents')->whereNotIn('user_id', $cuentas)->count())->toBe(0);
    expect(DB::table('personal_access_tokens')->whereNotIn('tokenable_id', $cuentas)->count())->toBe(0);
    expect(DB::table('personal_access_tokens')->where('tokenable_id', $carlosId)->exists())->toBeTrue();
    // Los ajustes del Admin no se tocan, y queda el respaldo de todo
    expect(DB::table('ajuste')->get()->toArray())->toEqual($ajustes);
    expect(DB::table('zz_respaldo_20261204_user_account')->count())->toBe($cuentasAntes);
    expect(DB::table('zz_respaldo_20261204_appointment')->count())->toBe(1);

    // Las cuentas que quedan siguen funcionando: el Admin ve que faltan los datos bancarios
    $admin = entrar($this, 'admin@aspy.com', 'ADMIN')->assertOk()->json('access_token');
    expect(collect(como($this, $admin)->getJson('/api/avisos')->assertOk()->json('pendientes'))->pluck('clave'))->toContain('datos_bancarios');
    entrar($this, 'carlos@aspy.com')->assertOk();
    entrar($this, 'vmendoza@gmail.com')->assertStatus(401);

    // Correrla otra vez no hace nada (ya no encuentra las cuentas de prueba)
    limpiar();
    expect(cuantos('user_account'))->toBe(4);
});

test('en cualquier otra base no toca nada', function () {
    citaDePrueba($this, escenarioDeHorarios($this));
    $antes = ['user_account' => cuantos('user_account'), 'appointment' => cuantos('appointment'), 'service' => cuantos('service')];

    limpiar();

    expect(['user_account' => cuantos('user_account'), 'appointment' => cuantos('appointment'), 'service' => cuantos('service')])->toBe($antes);
    expect(Schema::hasTable('zz_respaldo_20261204_user_account'))->toBeFalse();
});

test('si hay una cuenta creada desde el 4 de diciembre no borra nada: podría ser de una persona real', function () {
    baseComoLaPublicada($this);
    $this->travelTo(Carbon::parse('2026-12-04 09:00:00'));
    $admin = entrar($this, 'admin@aspy.com', 'ADMIN')->json('access_token'); // la sesión anterior ya venció
    como($this, $admin)->postJson('/api/user-account/crear', cuentaNueva('paciente.real@correo.test'))->assertStatus(201);
    $antes = ['user_account' => cuantos('user_account'), 'appointment' => cuantos('appointment'), 'service' => cuantos('service')];

    limpiar();

    expect(['user_account' => cuantos('user_account'), 'appointment' => cuantos('appointment'), 'service' => cuantos('service')])->toBe($antes);
    expect(Schema::hasTable('zz_respaldo_20261204_user_account'))->toBeFalse();
});

