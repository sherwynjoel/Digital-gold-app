exports.up = function(knex) {
  return knex.schema.createTable('sip_plans', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.decimal('amount', 10, 2).notNullable();
    table.enum('frequency', ['daily', 'weekly', 'monthly']).notNullable();
    table.integer('day_of_month').defaultTo(1);
    table.integer('day_of_week').defaultTo(1);
    table.boolean('is_active').defaultTo(true);
    table.date('start_date').notNullable();
    table.date('end_date');
    table.integer('total_installments');
    table.integer('completed_installments').defaultTo(0);
    table.string('payment_method', 50);
    table.string('upi_autopay_id', 255);
    table.timestamp('next_execution_at');
    table.timestamp('last_executed_at');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['user_id']);
    table.index(['is_active']);
    table.index(['next_execution_at']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('sip_plans');
};
