require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Category = require('./models/Category');
const Transaction = require('./models/Transaction');
const Budget = require('./models/Budget');
const { createDefaultCategories } = require('./utils/defaultCategories');

const seedDatabase = async () => {
  try {
    await connectDB();

    const demoEmail = 'demo@example.com';

    // Remove previous demo user and their data so seed can be re-run safely
    const existingDemo = await User.findOne({ email: demoEmail });
    if (existingDemo) {
      await Transaction.deleteMany({ user: existingDemo._id });
      await Budget.deleteMany({ user: existingDemo._id });
      await Category.deleteMany({ user: existingDemo._id });
      await User.deleteOne({ _id: existingDemo._id });
      console.log('Cleared previous demo user data');
    }

    const user = await User.create({
      name: 'Demo User',
      email: demoEmail,
      password: 'password123',
      currency: '₹',
    });

    const categories = await createDefaultCategories(user._id);
    const categoryByName = {};
    categories.forEach((cat) => {
      categoryByName[cat.name] = cat._id;
    });

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth(); // 0-indexed
    const todayDate = now.getDate();

    const makeDate = (monthsAgo, day) => {
      const target = new Date(currentYear, currentMonth - monthsAgo, 1);
      const daysInMonth = new Date(
        target.getFullYear(),
        target.getMonth() + 1,
        0
      ).getDate();

      // Keep current-month dates on or before today
      const maxDay = monthsAgo === 0 ? Math.min(todayDate, daysInMonth) : daysInMonth;
      const safeDay = Math.min(day, maxDay);

      return new Date(target.getFullYear(), target.getMonth(), safeDay, 12, 0, 0);
    };

    // 10 realistic transactions per month across the last 6 months = 60 transactions
    const transactions = [];

    const monthlyTemplates = [
      { type: 'income', category: 'Salary', amount: 60000, day: 1, note: 'Monthly salary', paymentMethod: 'upi', isRecurring: false, recurringDay: null },
      { type: 'expense', category: 'Rent', amount: 15000, day: 2, note: 'Apartment rent', paymentMethod: 'upi', isRecurring: true, recurringDay: 2 },
      { type: 'expense', category: 'Bills', amount: 2200, day: 5, note: 'Electricity and internet bill', paymentMethod: 'upi', isRecurring: true, recurringDay: 5 },
      { type: 'expense', category: 'Food', amount: 1500, day: 7, note: 'Weekly groceries', paymentMethod: 'card', isRecurring: false, recurringDay: null },
      { type: 'expense', category: 'Travel', amount: 600, day: 10, note: 'Metro pass and cab', paymentMethod: 'upi', isRecurring: false, recurringDay: null },
      { type: 'expense', category: 'Food', amount: 450, day: 14, note: 'Lunch and coffee', paymentMethod: 'cash', isRecurring: false, recurringDay: null },
      { type: 'expense', category: 'Shopping', amount: 2500, day: 17, note: 'Clothes and essentials', paymentMethod: 'card', isRecurring: false, recurringDay: null },
      { type: 'expense', category: 'Bills', amount: 499, day: 20, note: 'Mobile phone plan', paymentMethod: 'upi', isRecurring: false, recurringDay: null },
      { type: 'expense', category: 'Food', amount: 1800, day: 24, note: 'Supermarket groceries', paymentMethod: 'card', isRecurring: false, recurringDay: null },
      { type: 'expense', category: 'Travel', amount: 1200, day: 27, note: 'Weekend trip fuel', paymentMethod: 'card', isRecurring: false, recurringDay: null },
    ];

    for (let monthsAgo = 0; monthsAgo < 6; monthsAgo += 1) {
      monthlyTemplates.forEach((item, index) => {
        // Add small realistic variation to non-fixed expenses
        let amount = item.amount;
        if (item.category === 'Food' || item.category === 'Travel' || item.category === 'Shopping') {
          amount = item.amount + ((monthsAgo * 130 + index * 70) % 400) - 100;
        }

        transactions.push({
          user: user._id,
          type: item.type,
          amount,
          category: categoryByName[item.category],
          date: makeDate(monthsAgo, item.day),
          note: item.note,
          paymentMethod: item.paymentMethod,
          // Keep recurring flags on the latest month so the cron job can clone them going forward
          isRecurring: monthsAgo === 0 ? item.isRecurring : false,
          recurringDay: monthsAgo === 0 ? item.recurringDay : null,
        });
      });
    }

    await Transaction.insertMany(transactions);

    // Create budgets for 4 categories in the current month & year
    const budgetMonth = currentMonth + 1; // 1-12
    const budgets = [
      { user: user._id, category: categoryByName['Rent'], month: budgetMonth, year: currentYear, limitAmount: 15000 },
      { user: user._id, category: categoryByName['Food'], month: budgetMonth, year: currentYear, limitAmount: 5500 },
      { user: user._id, category: categoryByName['Travel'], month: budgetMonth, year: currentYear, limitAmount: 2400 },
      { user: user._id, category: categoryByName['Shopping'], month: budgetMonth, year: currentYear, limitAmount: 2200 },
    ];

    await Budget.insertMany(budgets);

    console.log('Seed completed successfully!');
    console.log(`Created ${transactions.length} transactions and ${budgets.length} budgets.`);
    console.log(`Demo credentials -> email: ${demoEmail} | password: password123`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedDatabase();
