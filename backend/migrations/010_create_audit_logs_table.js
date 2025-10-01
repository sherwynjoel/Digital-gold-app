exports.up = function(knex) {
  return knex.schema.createTable('audit_logs', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('SET NULL');
    table.string('action', 100).notNullable();
    table.json('request_data');
    table.json('response_data');
    table.string('ip_address', 45);
    table.text('user_agent');
    table.string('device_fingerprint', 64);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['user_id']);
    table.index(['action']);
    table.index(['created_at']);
    table.index(['ip_address']);
    table.index(['device_fingerprint']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('audit_logs');
};
