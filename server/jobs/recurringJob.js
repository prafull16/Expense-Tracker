const cron = require('node-cron');
const Transaction = require('../models/Transaction');

const processRecurringTransactions = async (now = new Date()) => {
  try {
    const todayDay = now.getDate();
    const year = now.getFullYear();
    const month = now.getMonth();

    const startOfMonth = new Date(year, month, 1, 0, 0, 0, 0);
    const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59, 999);
    const daysInMonth = endOfMonth.getDate();

    // If today is the last day of the month (e.g. Feb 28 or Apr 30),
    // also run templates configured for later days like 29, 30, or 31.
    const dayFilter =
      todayDay === daysInMonth ? { $gte: todayDay } : todayDay;

    const recurringTemplates = await Transaction.find({
      type: 'expense',
      isRecurring: true,
      recurringDay: dayFilter,
    });

    let createdCount = 0;

    for (const template of recurringTemplates) {
      // Skip if this recurring expense already exists in the current month
      const alreadyCreatedThisMonth = await Transaction.exists({
        user: template.user,
        type: 'expense',
        category: template.category,
        amount: template.amount,
        note: template.note,
        date: { $gte: startOfMonth, $lte: endOfMonth },
      });

      if (!alreadyCreatedThisMonth) {
        await Transaction.create({
          user: template.user,
          type: 'expense',
          amount: template.amount,
          category: template.category,
          date: now,
          note: template.note || 'Monthly recurring expense',
          paymentMethod: template.paymentMethod,
          // Generated entries stay non-recurring so only the original template repeats
          isRecurring: false,
          recurringDay: null,
        });
        createdCount += 1;
      }
    }

    if (createdCount > 0) {
      console.log(`Recurring job created ${createdCount} transaction(s)`);
    }
  } catch (error) {
    console.error('Recurring job error:', error.message);
  }
};

const startRecurringJob = () => {
  // Runs every day at 00:00 (midnight)
  cron.schedule('0 0 * * *', () => {
    processRecurringTransactions();
  });
  console.log('Recurring expense cron job scheduled (daily at 00:00)');
};

module.exports = { startRecurringJob, processRecurringTransactions };
