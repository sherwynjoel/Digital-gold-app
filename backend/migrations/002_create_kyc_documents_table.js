exports.up = function(knex) {
  return knex.schema.createTable('kyc_documents', function(table) {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.uuid('user_id').references('id').inTable('users').onDelete('CASCADE');
    table.string('aadhaar_number', 12);
    table.string('pan_number', 10);
    table.string('aadhaar_file_path', 500);
    table.string('pan_file_path', 500);
    table.string('selfie_file_path', 500);
    table.enum('status', ['pending', 'verified', 'rejected', 'expired']).defaultTo('pending');
    table.text('rejection_reason');
    table.json('verification_data');
    table.string('external_kyc_id', 255);
    table.timestamp('verified_at');
    table.timestamp('expires_at');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Indexes
    table.index(['user_id']);
    table.index(['status']);
    table.index(['aadhaar_number']);
    table.index(['pan_number']);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('kyc_documents');
};
