exports.up = function(knex) {
  return knex.schema.createTable('transactions', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.enum('type', ['buy', 'sell', 'sip', 'redemption', 'refund']).notNullable();
    table.enum('status', ['pending', 'processing', 'completed', 'failed', 'cancelled']).defaultTo('pending');
    table.decimal('amount', 15, 2).notNullable();
    table.decimal('grams', 15, 6);
    table.decimal('price_per_gram', 10, 2);
    table.decimal('total_price', 15, 2);
    table.decimal('fees', 10, 2).defaultTo(0);
    table.decimal('tax', 10, 2).defaultTo(0);
    table.string('payment_method', 50);
    table.string('payment_id', 255);
    table.string('razorpay_order_id', 255);
    table.string('razorpay_payment_id', 255);
    table.string('razorpay_signature', 500);
    table.text('notes');
    table.json('metadata');
    table.timestamp('processed_at');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['user_id']);
    table.index(['type']);
    table.index(['status']);
    table.index(['created_at']);
    table.index(['payment_id']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('transactions');
};
