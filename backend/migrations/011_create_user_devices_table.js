exports.up = function(knex) {
  return knex.schema.createTable('user_devices', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.string('device_id', 255).notNullable();
    table.string('device_name', 255);
    table.string('device_type', 50); // 'mobile', 'tablet', 'desktop'
    table.string('os_version', 100);
    table.string('app_version', 50);
    table.string('device_fingerprint', 64);
    table.text('push_token');
    table.boolean('is_active').defaultTo(true);
    table.boolean('is_trusted').defaultTo(false);
    table.timestamp('last_seen').defaultTo(knex.fn.now());
    table.timestamp('trusted_at');
    table.timestamp('removed_at');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['user_id']);
    table.index(['device_id']);
    table.index(['is_active']);
    table.index(['is_trusted']);
    table.index(['last_seen']);
    
    // Unique constraint for user_id + device_id
    table.unique(['user_id', 'device_id']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('user_devices');
};
