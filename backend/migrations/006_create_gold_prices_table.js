exports.up = function(knex) {
  return knex.schema.createTable('gold_prices', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.decimal('buy_price', 10, 2).notNullable();
    table.decimal('sell_price', 10, 2).notNullable();
    table.decimal('spot_price', 10, 2).notNullable();
    table.string('currency', 3).defaultTo('INR');
    table.string('source', 50).notNullable();
    table.timestamp('price_time').notNullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['price_time']);
    table.index(['created_at']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('gold_prices');
};
