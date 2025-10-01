exports.up = function(knex) {
  return knex.schema.createTable('users', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('mobile', 15).unique().notNullable();
    table.string('email', 255).unique();
    table.string('password_hash').notNullable();
    table.string('first_name', 100).notNullable();
    table.string('last_name', 100).notNullable();
    table.date('date_of_birth');
    table.enum('gender', ['male', 'female', 'other']);
    table.string('pin_hash');
    table.boolean('is_verified').defaultTo(false);
    table.boolean('is_kyc_verified').defaultTo(false);
    table.boolean('is_active').defaultTo(true);
    table.string('device_id', 255);
    table.string('fcm_token', 500);
    table.json('preferences');
    table.timestamp('last_login_at');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['mobile']);
    table.index(['email']);
    table.index(['is_active']);
    table.index(['created_at']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('users');
};
