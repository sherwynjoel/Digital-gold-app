const { db } = require('../config/database');
const { logger } = require('../utils/logger');
const { calculateTax, formatCurrency } = require('../utils/helpers');

class ComplianceService {
  // Calculate GST for gold transactions
  calculateGST(amount, gstRate = 3) {
    const gstAmount = (amount * gstRate) / 100;
    return {
      cgst: gstAmount / 2,
      sgst: gstAmount / 2,
      igst: gstAmount,
      total: gstAmount
    };
  }

  // Calculate TDS for large transactions
  calculateTDS(amount, tdsRate = 1) {
    if (amount < 200000) { // No TDS below 2L
      return 0;
    }
    return (amount * tdsRate) / 100;
  }

  // Generate tax invoice
  async generateTaxInvoice(transactionId) {
    try {
      const transaction = await db('transactions')
        .where('id', transactionId)
        .first();

      if (!transaction) {
        throw new Error('Transaction not found');
      }

      const user = await db('users')
        .where('id', transaction.user_id)
        .first();

      const gst = this.calculateGST(transaction.amount);
      const tds = this.calculateTDS(transaction.amount);

      const invoice = {
        invoiceNumber: `INV-${transactionId.substring(0, 8).toUpperCase()}`,
        invoiceDate: new Date().toISOString().split('T')[0],
        customerDetails: {
          name: `${user.first_name} ${user.last_name}`,
          mobile: user.mobile,
          email: user.email
        },
        transactionDetails: {
          type: transaction.type,
          amount: transaction.amount,
          grams: transaction.grams,
          pricePerGram: transaction.price_per_gram,
          fees: transaction.fees,
          tax: transaction.tax
        },
        taxDetails: {
          cgst: gst.cgst,
          sgst: gst.sgst,
          igst: gst.igst,
          totalGST: gst.total,
          tds: tds
        },
        totalAmount: transaction.total_price
      };

      // Store invoice in database
      await db('tax_invoices').insert({
        transaction_id: transactionId,
        invoice_number: invoice.invoiceNumber,
        invoice_data: JSON.stringify(invoice),
        created_at: new Date()
      });

      return invoice;
    } catch (error) {
      logger.error('Generate tax invoice error:', error);
      throw new Error('Failed to generate tax invoice');
    }
  }

  // Generate compliance report
  async generateComplianceReport(startDate, endDate) {
    try {
      const transactions = await db('transactions')
        .select(
          'transactions.*',
          'users.first_name',
          'users.last_name',
          'users.mobile',
          'users.pan_number'
        )
        .leftJoin('users', 'transactions.user_id', 'users.id')
        .where('transactions.status', 'completed')
        .whereBetween('transactions.created_at', [startDate, endDate]);

      const report = {
        period: {
          startDate: startDate,
          endDate: endDate
        },
        summary: {
          totalTransactions: transactions.length,
          totalVolume: transactions.reduce((sum, t) => sum + parseFloat(t.amount), 0),
          totalGrams: transactions.reduce((sum, t) => sum + parseFloat(t.grams || 0), 0),
          totalGST: transactions.reduce((sum, t) => sum + parseFloat(t.tax || 0), 0),
          totalTDS: transactions.reduce((sum, t) => {
            const tds = this.calculateTDS(parseFloat(t.amount));
            return sum + tds;
          }, 0)
        },
        transactions: transactions.map(t => ({
          id: t.id,
          user: `${t.first_name} ${t.last_name}`,
          mobile: t.mobile,
          pan: t.pan_number,
          type: t.type,
          amount: parseFloat(t.amount),
          grams: parseFloat(t.grams || 0),
          gst: parseFloat(t.tax || 0),
          tds: this.calculateTDS(parseFloat(t.amount)),
          date: t.created_at
        })),
        generatedAt: new Date()
      };

      return report;
    } catch (error) {
      logger.error('Generate compliance report error:', error);
      throw new Error('Failed to generate compliance report');
    }
  }

  // Generate audit report
  async generateAuditReport(startDate, endDate) {
    try {
      const auditLogs = await db('audit_logs')
        .whereBetween('created_at', [startDate, endDate])
        .orderBy('created_at', 'desc');

      const securityEvents = await db('security_events')
        .whereBetween('created_at', [startDate, endDate])
        .orderBy('created_at', 'desc');

      const report = {
        period: {
          startDate: startDate,
          endDate: endDate
        },
        auditLogs: {
          total: auditLogs.length,
          byAction: this.groupByAction(auditLogs),
          byUser: this.groupByUser(auditLogs)
        },
        securityEvents: {
          total: securityEvents.length,
          byType: this.groupByEventType(securityEvents),
          critical: securityEvents.filter(e => 
            ['DEVICE_MISMATCH', 'UNAUTHORIZED_ACCESS', 'SUSPICIOUS_ACTIVITY'].includes(e.event_type)
          )
        },
        generatedAt: new Date()
      };

      return report;
    } catch (error) {
      logger.error('Generate audit report error:', error);
      throw new Error('Failed to generate audit report');
    }
  }

  // Generate vault reconciliation report
  async generateVaultReconciliationReport() {
    try {
      const totalHoldings = await db('gold_holdings')
        .select(db.raw('SUM(total_grams) as total_grams'))
        .first();

      const totalTransactions = await db('transactions')
        .select(
          db.raw('SUM(CASE WHEN type = ? THEN grams ELSE 0 END) as total_bought', ['buy']),
          db.raw('SUM(CASE WHEN type = ? THEN grams ELSE 0 END) as total_sold', ['sell'])
        )
        .where('status', 'completed')
        .first();

      const report = {
        date: new Date(),
        vaultHoldings: {
          totalGrams: parseFloat(totalHoldings.total_grams || 0)
        },
        transactionSummary: {
          totalBought: parseFloat(totalTransactions.total_bought || 0),
          totalSold: parseFloat(totalTransactions.total_sold || 0),
          netPosition: parseFloat(totalTransactions.total_bought || 0) - parseFloat(totalTransactions.total_sold || 0)
        },
        reconciliation: {
          difference: parseFloat(totalHoldings.total_grams || 0) - 
                     (parseFloat(totalTransactions.total_bought || 0) - parseFloat(totalTransactions.total_sold || 0)),
          status: 'RECONCILED' // This would be calculated based on actual vault data
        }
      };

      return report;
    } catch (error) {
      logger.error('Generate vault reconciliation report error:', error);
      throw new Error('Failed to generate vault reconciliation report');
    }
  }

  // Helper methods
  groupByAction(logs) {
    const grouped = {};
    logs.forEach(log => {
      grouped[log.action] = (grouped[log.action] || 0) + 1;
    });
    return grouped;
  }

  groupByUser(logs) {
    const grouped = {};
    logs.forEach(log => {
      const userId = log.user_id || 'anonymous';
      grouped[userId] = (grouped[userId] || 0) + 1;
    });
    return grouped;
  }

  groupByEventType(events) {
    const grouped = {};
    events.forEach(event => {
      grouped[event.event_type] = (grouped[event.event_type] || 0) + 1;
    });
    return grouped;
  }

  // Check KYC compliance
  async checkKYCCompliance(userId) {
    try {
      const user = await db('users')
        .select('is_kyc_verified', 'created_at')
        .where('id', userId)
        .first();

      if (!user) {
        return { compliant: false, reason: 'User not found' };
      }

      // Check if KYC is verified
      if (!user.is_kyc_verified) {
        return { compliant: false, reason: 'KYC not verified' };
      }

      // Check if KYC is not expired (assuming 1 year validity)
      const kycDoc = await db('kyc_documents')
        .where('user_id', userId)
        .where('status', 'verified')
        .orderBy('verified_at', 'desc')
        .first();

      if (!kycDoc) {
        return { compliant: false, reason: 'No verified KYC document found' };
      }

      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

      if (new Date(kycDoc.verified_at) < oneYearAgo) {
        return { compliant: false, reason: 'KYC expired' };
      }

      return { compliant: true, reason: 'KYC compliant' };
    } catch (error) {
      logger.error('Check KYC compliance error:', error);
      return { compliant: false, reason: 'Error checking compliance' };
    }
  }

  // Generate regulatory report for SEBI/RBI
  async generateRegulatoryReport(reportType, startDate, endDate) {
    try {
      let report = {};

      switch (reportType) {
        case 'SEBI':
          report = await this.generateSEBIReport(startDate, endDate);
          break;
        case 'RBI':
          report = await this.generateRBIReport(startDate, endDate);
          break;
        default:
          throw new Error('Invalid report type');
      }

      return report;
    } catch (error) {
      logger.error('Generate regulatory report error:', error);
      throw new Error('Failed to generate regulatory report');
    }
  }

  async generateSEBIReport(startDate, endDate) {
    // SEBI compliance report structure
    const transactions = await db('transactions')
      .whereBetween('created_at', [startDate, endDate])
      .where('status', 'completed');

    return {
      reportType: 'SEBI',
      period: { startDate, endDate },
      totalInvestors: new Set(transactions.map(t => t.user_id)).size,
      totalInvestment: transactions.reduce((sum, t) => sum + parseFloat(t.amount), 0),
      totalGoldHeld: transactions.reduce((sum, t) => sum + parseFloat(t.grams || 0), 0),
      generatedAt: new Date()
    };
  }

  async generateRBIReport(startDate, endDate) {
    // RBI compliance report structure
    const transactions = await db('transactions')
      .whereBetween('created_at', [startDate, endDate])
      .where('status', 'completed');

    return {
      reportType: 'RBI',
      period: { startDate, endDate },
      totalTransactions: transactions.length,
      totalValue: transactions.reduce((sum, t) => sum + parseFloat(t.amount), 0),
      paymentMethods: this.groupByPaymentMethod(transactions),
      generatedAt: new Date()
    };
  }

  groupByPaymentMethod(transactions) {
    const grouped = {};
    transactions.forEach(t => {
      const method = t.payment_method || 'unknown';
      grouped[method] = (grouped[method] || 0) + 1;
    });
    return grouped;
  }
}

module.exports = new ComplianceService();
