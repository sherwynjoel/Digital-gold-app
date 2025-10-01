exports.up = function(knex) {
  return knex.schema.createTable('security_events', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.string('event_type', 50).notNullable();
    table.json('details');
    table.string('ip_address', 45);
    table.text('user_agent');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['user_id']);
    table.index(['event_type']);
    table.index(['created_at']);
    table.index(['ip_address']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('security_events');
};
