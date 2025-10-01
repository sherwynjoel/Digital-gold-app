exports.up = function(knex) {
  return knex.schema.createTable('redemption_requests', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.uuid('catalog_item_id').references('id').inTable('redemption_catalog').onDelete('CASCADE');
    table.decimal('grams_requested', 15, 6).notNullable();
    table.decimal('total_amount', 15, 2).notNullable();
    table.enum('status', ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'returned']).defaultTo('pending');
    table.string('delivery_address', 500).notNullable();
    table.string('delivery_city', 100).notNullable();
    table.string('delivery_state', 100).notNullable();
    table.string('delivery_pincode', 10).notNullable();
    table.string('delivery_phone', 15).notNullable();
    table.string('tracking_number', 100);
    table.string('courier_name', 100);
    table.decimal('shipping_charges', 10, 2).defaultTo(0);
    table.decimal('insurance_charges', 10, 2).defaultTo(0);
    table.text('notes');
    table.json('metadata');
    table.timestamp('shipped_at');
    table.timestamp('delivered_at');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['user_id']);
    table.index(['status']);
    table.index(['created_at']);
    table.index(['tracking_number']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('redemption_requests');
};
