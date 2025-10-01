exports.up = function(knex) {
  return knex.schema.createTable('redemption_catalog', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('name', 255).notNullable();
    table.text('description');
    table.decimal('weight_grams', 10, 6).notNullable();
    table.decimal('purity', 5, 2).defaultTo(99.9);
    table.decimal('making_charges', 10, 2).defaultTo(0);
    table.decimal('total_price', 15, 2).notNullable();
    table.string('category', 100);
    table.string('image_url', 500);
    table.json('images');
    table.boolean('is_available').defaultTo(true);
    table.integer('stock_quantity').defaultTo(0);
    table.decimal('min_redemption_grams', 10, 6).defaultTo(1);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['category']);
    table.index(['is_available']);
    table.index(['weight_grams']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('redemption_catalog');
};
