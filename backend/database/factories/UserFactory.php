<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

class UserFactory extends Factory
{
    public function definition(): array
    {
        return [
            'pseudo' => fake()->unique()->userName(),
            'email' => fake()->unique()->safeEmail(),
            'phone' => '+228' . fake()->numerify('9########'),
            'password' => 'password',
            'role' => 'client',
            'country' => 'TG',
            'city' => 'Lomé',
            'identity_verified' => false,
            'provider_status' => null,
        ];
    }

    public function provider(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => 'provider',
            'provider_status' => 'pending',
        ]);
    }

    public function admin(): static
    {
        return $this->state(fn (array $attributes) => [
            'role' => 'admin',
        ]);
    }
}
