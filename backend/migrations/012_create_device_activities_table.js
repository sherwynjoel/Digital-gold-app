exports.up = function(knex) {
  return knex.schema.createTable('device_activities', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.uuid('device_id').references('id').inTable('user_devices').onDelete('CASCADE');
    table.string('activity_type', 100).notNullable(); // 'login', 'logout', 'transaction', 'security_event'
    table.text('activity_description');
    table.string('ip_address', 45);
    table.text('user_agent');
    table.json('metadata');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['user_id']);
    table.index(['device_id']);
    table.index(['activity_type']);
    table.index(['created_at']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('device_activities');
};
