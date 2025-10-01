exports.up = function(knex) {
  return knex.schema.createTable('gold_holdings', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.decimal('total_grams', 15, 6).defaultTo(0);
    table.decimal('available_grams', 15, 6).defaultTo(0);
    table.decimal('locked_grams', 15, 6).defaultTo(0);
    table.decimal('average_buy_price', 10, 2);
    table.decimal('current_value', 15, 2).defaultTo(0);
    table.decimal('total_invested', 15, 2).defaultTo(0);
    table.decimal('unrealized_pnl', 15, 2).defaultTo(0);
    table.timestamp('last_updated_at').defaultTo(knex.fn.now());
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['user_id']);
    table.index(['last_updated_at']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('gold_holdings');
};
