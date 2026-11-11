<?php

namespace Tests\Feature\Auth;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Fortify\Fortify;
use PragmaRX\Google2FA\Google2FA;
use Tests\Support\CareFixtures;
use Tests\TestCase;

class AdminMfaWorkflowTest extends TestCase
{
    use CareFixtures, RefreshDatabase;

    public function test_administrator_enables_confirms_and_uses_real_two_factor_recovery(): void
    {
        $admin = $this->administrator();
        $this->actingAs($admin)->withSession(['auth.password_confirmed_at' => time()])
            ->postJson('/user/two-factor-authentication')->assertOk();
        $secret = Fortify::currentEncrypter()->decrypt($admin->fresh()->two_factor_secret);
        $code = (new Google2FA)->getCurrentOtp($secret);
        $this->postJson('/user/confirmed-two-factor-authentication', ['code' => $code])->assertOk();
        $this->assertNotNull($admin->fresh()->two_factor_confirmed_at);
        $recovery = json_decode(Fortify::currentEncrypter()->decrypt($admin->fresh()->two_factor_recovery_codes), true)[0];
        $this->post('/logout')->assertRedirect();
        $this->assertGuest();
        $this->post('/login', ['email' => $admin->email, 'password' => 'password'])->assertRedirect('/two-factor-challenge');
        $this->assertGuest();
        $this->post('/two-factor-challenge', ['code' => 'not-a-valid-code'])->assertSessionHasErrors('code');
        $this->assertGuest();
        $this->post('/two-factor-challenge', ['recovery_code' => $recovery])->assertRedirect();
        $this->assertAuthenticatedAs($admin);
        $remaining = json_decode(Fortify::currentEncrypter()->decrypt($admin->fresh()->two_factor_recovery_codes), true);
        $this->assertNotContains($recovery, $remaining);
    }
}
