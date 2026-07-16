function getInvoices() {
  const invoices = JSON.parse(localStorage.getItem('invoices')) || [];
  return Array.isArray(invoices) ? invoices : [];
}

function getPurchases() {
  const purchases = JSON.parse(localStorage.getItem('purchases')) || [];
  return Array.isArray(purchases) ? purchases : [];
}

function formatCurrency(value) {
  return '$' + Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const reportFilters = { month: 'all', type: 'all' };
const monthNameToIndex = {
  January: 0, February: 1, March: 2, April: 3, May: 4, June: 5,
  July: 6, August: 7, September: 8, October: 9, November: 10, December: 11
};

function getInvoiceCost(invoice) {
  if (!invoice || !invoice.products || !Array.isArray(invoice.products)) {
    return 0;
  }
  return invoice.products.reduce((sum, product) => {
    const qty = Number(product.quantity) || 0;
    const cost = Number(product.cost) || 0;
    return sum + qty * cost;
  }, 0);
}

function sortInvoicesByDateAsc(invoices) {
  return invoices.slice().sort((a, b) => {
    const dateA = new Date(a.date || 0).getTime();
    const dateB = new Date(b.date || 0).getTime();
    return dateA - dateB;
  });
}

function getFilteredTransactions() {
  const transactions = getTransactions();
  return transactions.filter(transaction => {
    if (reportFilters.month !== 'all' && transaction.date) {
      const transactionMonth = new Date(transaction.date).getMonth();
      if (transactionMonth !== monthNameToIndex[reportFilters.month]) {
        return false;
      }
    }

    if (reportFilters.type !== 'all') {
      const transactionType = (transaction.transactionType || 'Income').toLowerCase();
      if (reportFilters.type === 'Income' && transactionType !== 'income') {
        return false;
      }
      if (reportFilters.type === 'Expense' && transactionType !== 'expense') {
        return false;
      }
    }

    return true;
  });
}

function getTransactions() {
  const invoices = getInvoices().map(inv => ({
    ...inv,
    transactionType: (inv.saleStatus || 'Pending') === 'Complete' ? 'Income' : 'Expense',
    revenue: Number(inv.totalAmount || 0),
    cost: getInvoiceCost(inv),
    profit: Number(inv.totalAmount || 0) - getInvoiceCost(inv),
    saleStatus: inv.saleStatus || 'Pending'
  }));

  const purchases = getPurchases().map(purchase => ({
    ...purchase,
    transactionType: 'Expense',
    revenue: 0,
    cost: Number(purchase.total || 0),
    profit: -(Number(purchase.total || 0)),
    saleStatus: purchase.status || 'Pending',
    date: purchase.date || '',
    number: purchase.supplier || 'Purchase',
    product: purchase.product || 'Unknown',
    notes: purchase.notes || `Purchase from ${purchase.supplier || 'Unknown supplier'}`,
    products: [{ name: purchase.product || 'Unknown', quantity: Number(purchase.quantity) || 0, cost: Number(purchase.unitCost) || 0 }]
  }));

  return [...invoices, ...purchases];
}

function calculateProfitLoss() {
  const transactions = sortTransactionsByDateAsc(getFilteredTransactions());
  const completedSales = getInvoices().filter(inv => (inv.saleStatus || 'Pending') === 'Complete');

  const totalIncome = completedSales.reduce((sum, inv) => sum + Number(inv.totalAmount || 0), 0);
  const salesCost = completedSales.reduce((sum, inv) => sum + getInvoiceCost(inv), 0);
  const purchaseExpense = getPurchases().reduce((sum, purchase) => sum + Number(purchase.total || 0), 0);
  const totalExpense = salesCost + purchaseExpense;
  const netProfit = totalIncome - totalExpense;
  const profitMargin = totalIncome > 0 ? ((netProfit / totalIncome) * 100).toFixed(1) : 0;
  const salesCount = completedSales.length;
  const avgSaleValue = salesCount > 0 ? (totalIncome / salesCount).toFixed(2) : 0;
  const profitPerSale = salesCount > 0 ? (netProfit / salesCount).toFixed(2) : 0;

  document.getElementById('totalIncome').textContent = formatCurrency(totalIncome);
  document.getElementById('totalExpense').textContent = formatCurrency(totalExpense);
  document.getElementById('netProfit').textContent = formatCurrency(netProfit);
  document.getElementById('profitMargin').textContent = profitMargin + '%';

  updateAnalysisMetrics(completedSales, totalIncome, totalExpense, netProfit, salesCount, avgSaleValue, profitPerSale, profitMargin);
  renderTransactionTable(transactions.filter(transaction => (transaction.saleStatus || 'Pending') !== 'Return'));
  createCharts(completedSales);
}

function updateAnalysisMetrics(completedSales, totalIncome, totalExpense, netProfit, salesCount, avgSaleValue, profitPerSale, profitMargin) {
  document.getElementById('totalSalesRevenue').textContent = formatCurrency(totalIncome);
  document.getElementById('avgSaleValue').textContent = formatCurrency(avgSaleValue);
  document.getElementById('profitPerSale').textContent = formatCurrency(profitPerSale);

  const profitEfficiency = totalIncome > 0 ? ((netProfit / totalIncome) * 100).toFixed(1) : 0;
  document.getElementById('profitEfficiency').textContent = profitEfficiency + '%';

  const dailyRevenue = {};
  completedSales.forEach(inv => {
    const date = inv.date || 'Unknown';
    dailyRevenue[date] = (dailyRevenue[date] || 0) + Number(inv.totalAmount || 0);
  });

  const dailyDates = Object.keys(dailyRevenue).sort((a, b) => new Date(a) - new Date(b));
  const dailyValues = dailyDates.map(date => dailyRevenue[date]);

  const dailyAverage = dailyValues.length > 0 ? (dailyValues.reduce((sum, value) => sum + value, 0) / dailyValues.length).toFixed(2) : 0;
  document.getElementById('dailyAverage').textContent = formatCurrency(dailyAverage);

  if (dailyValues.length > 0) {
    const bestDay = dailyDates.reduce((best, date) => {
      return dailyRevenue[date] > dailyRevenue[best] ? date : best;
    }, dailyDates[0]);
    document.getElementById('bestDayValue').textContent = formatCurrency(dailyRevenue[bestDay]);
    document.getElementById('bestDayLabel').textContent = `Best day: ${bestDay}`;
  } else {
    document.getElementById('bestDayValue').textContent = '$0.00';
    document.getElementById('bestDayLabel').textContent = 'No completed sales yet';
  }

  const averageDailyRevenue = Number(dailyAverage) || 0;
  const projectedRevenue = averageDailyRevenue * 30;
  const margin = totalIncome > 0 ? netProfit / totalIncome : 0;
  const projectedProfit = projectedRevenue * margin;
  document.getElementById('projectedRevenue').textContent = formatCurrency(projectedRevenue);
  document.getElementById('projectedProfit').textContent = formatCurrency(projectedProfit);

  const insightsList = document.getElementById('keyInsights');
  const productContainer = document.getElementById('productPerformanceList');
  const recommendations = document.getElementById('productRecommendations');

  if (completedSales.length === 0) {
    insightsList.innerHTML = '<li class="text-gray-500">No completed sales yet to analyze.</li>';
    productContainer.innerHTML = '<div class="text-sm text-gray-500">No product performance data available yet.</div>';
    recommendations.innerHTML = '<li>• Complete sales to generate report data.</li>';
    document.getElementById('salesGrowthRate').textContent = '0%';
    return;
  }

  // Product profit aggregation
  const productStats = {};
  completedSales.forEach(inv => {
    if (!Array.isArray(inv.products)) return;
    inv.products.forEach(product => {
      const name = product.name || 'Unknown';
      const qty = Number(product.quantity) || 0;
      const revenue = Number(product.amount) || 0;
      const cost = (Number(product.cost) || 0) * qty;
      const profit = revenue - cost;

      if (!productStats[name]) {
        productStats[name] = { revenue: 0, cost: 0, profit: 0, quantity: 0 };
      }

      productStats[name].revenue += revenue;
      productStats[name].cost += cost;
      productStats[name].profit += profit;
      productStats[name].quantity += qty;
    });
  });

  const sortedProducts = Object.entries(productStats).sort(([, a], [, b]) => b.profit - a.profit);

  if (sortedProducts.length === 0) {
    productContainer.innerHTML = '<div class="text-sm text-gray-500">All completed sales are missing product cost details.</div>';
  } else {
    productContainer.innerHTML = sortedProducts.slice(0, 3).map(([name, stats]) => `
      <div class="flex items-center justify-between p-3 border rounded">
        <div>
          <p class="font-medium">${name}</p>
          <p class="text-sm text-gray-500">Sold ${stats.quantity} units</p>
        </div>
        <div class="text-right">
          <p class="font-bold ${stats.profit >= 0 ? 'text-green-600' : 'text-red-600'}">${stats.profit >= 0 ? '+' : ''}${formatCurrency(stats.profit)}</p>
          <p class="text-sm">Profit margin ${(stats.revenue > 0 ? ((stats.profit / stats.revenue) * 100).toFixed(1) : 0)}%</p>
        </div>
      </div>
    `).join('');
  }

  const bestProduct = sortedProducts[0] ? sortedProducts[0][0] : null;
  const bestProductProfit = sortedProducts[0] ? sortedProducts[0][1].profit : 0;

  insightsList.innerHTML = `
    <li class="flex items-center"><span class="w-2 h-2 bg-green-500 rounded-full mr-2"></span>Best product: ${bestProduct || 'N/A'} with ${formatCurrency(bestProductProfit)} profit.</li>
    <li class="flex items-center"><span class="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>Total completed sales: ${completedSales.length}.</li>
    <li class="flex items-center"><span class="w-2 h-2 bg-yellow-500 rounded-full mr-2"></span>Current profit margin: ${profitMargin}%.</li>
  `;

  recommendations.innerHTML = `
    <li>• Track product cost for more precise profit reporting.</li>
    <li>• Prioritize products with the highest profit margins.</li>
    <li>• Convert more pending sales to complete status.</li>
  `;

  document.getElementById('salesGrowthRate').textContent = calculateGrowthRate(dailyRevenue) + '%';
}

function calculateGrowthRate(dailyRevenue) {
  const dates = Object.keys(dailyRevenue).sort((a, b) => new Date(a) - new Date(b));
  if (dates.length < 2) return 0;

  const midpoint = Math.floor(dates.length / 2);
  const firstHalf = dates.slice(0, midpoint);
  const secondHalf = dates.slice(midpoint);

  const sumValues = arr => arr.reduce((sum, date) => sum + dailyRevenue[date], 0);
  const firstSum = sumValues(firstHalf) || 0;
  const secondSum = sumValues(secondHalf) || 0;

  if (firstSum === 0) return secondSum === 0 ? 0 : 100;
  return (((secondSum - firstSum) / firstSum) * 100).toFixed(1);
}

function sortTransactionsByDateAsc(transactions) {
  return transactions.slice().sort((a, b) => {
    const dateA = new Date(a.date || 0).getTime();
    const dateB = new Date(b.date || 0).getTime();
    return dateA - dateB;
  });
}

function renderTransactionTable(transactions) {
  const tbody = document.getElementById('reportTableBody');
  if (!tbody) return;

  if (!transactions.length) {
    tbody.innerHTML = `
      <tr class="border-b hover:bg-gray-50">
        <td class="p-3 text-center" colspan="8">No transaction data available yet.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = transactions.map(transaction => {
    const revenue = Number(transaction.revenue || 0);
    const cost = Number(transaction.cost || 0);
    const profit = Number(transaction.profit || revenue - cost);
    const products = Array.isArray(transaction.products) ? transaction.products.map(p => p.name).join(', ') : (transaction.product || 'Unknown');
    const description = transaction.notes || transaction.products?.map(p => p.name).join(', ') || 'Transaction record';
    const status = transaction.saleStatus || transaction.status || 'Pending';
    const actionLabel = transaction.transactionType === 'Expense' ? 'Purchase' : (transaction.number || 'N/A');
    const statusClass = status === 'Complete' || status === 'Received'
      ? 'bg-green-100 text-green-800'
      : status === 'Pending'
        ? 'bg-yellow-100 text-yellow-800'
        : 'bg-red-100 text-red-800';

    return `
      <tr class="border-b hover:bg-gray-50">
        <td class="p-3">${transaction.date || 'N/A'}</td>
        <td class="p-3"><span class="px-2 py-1 rounded ${statusClass}">${status}</span></td>
        <td class="p-3">${products}</td>
        <td class="p-3">${formatCurrency(revenue)}</td>
        <td class="p-3">${formatCurrency(cost)}</td>
        <td class="p-3 ${profit >= 0 ? 'text-green-600' : 'text-red-600'} font-semibold">${profit >= 0 ? '+' : ''}${formatCurrency(profit)}</td>
        <td class="p-3">${description}</td>
        <td class="p-3">${actionLabel}</td>
      </tr>
    `;
  }).join('');
}

function createCharts(completedSales) {
  const barContext = document.getElementById('revenueCostChart').getContext('2d');
  const lineContext = document.getElementById('profitTrendChart').getContext('2d');

  const labels = completedSales.map(inv => inv.date || inv.number || 'Sale');
  const revenueData = completedSales.map(inv => Number(inv.totalAmount || 0));
  const costData = completedSales.map(inv => getInvoiceCost(inv));
  const profitData = completedSales.map(inv => Number(inv.totalAmount || 0) - getInvoiceCost(inv));

  if (window.revenueCostChartInstance) {
    window.revenueCostChartInstance.destroy();
  }
  if (window.profitTrendChartInstance) {
    window.profitTrendChartInstance.destroy();
  }

  window.revenueCostChartInstance = new Chart(barContext, {
    type: 'bar',
    data: {
      labels: labels.length ? labels : ['No data'],
      datasets: [
        {
          label: 'Revenue',
          data: revenueData.length ? revenueData : [0],
          backgroundColor: 'rgba(34, 197, 94, 0.8)',
          borderColor: 'rgba(34, 197, 94, 1)',
          borderWidth: 1
        },
        {
          label: 'Cost',
          data: costData.length ? costData : [0],
          backgroundColor: 'rgba(239, 68, 68, 0.8)',
          borderColor: 'rgba(239, 68, 68, 1)',
          borderWidth: 1
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: true, position: 'top' }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { callback: value => '$' + value }
        }
      }
    }
  });

  window.profitTrendChartInstance = new Chart(lineContext, {
    type: 'line',
    data: {
      labels: labels.length ? labels : ['No data'],
      datasets: [
        {
          label: 'Profit',
          data: profitData.length ? profitData : [0],
          borderColor: 'rgba(59, 130, 246, 1)',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: 'rgba(59, 130, 246, 1)',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 6
        }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: true } },
      scales: {
        y: { ticks: { callback: value => '$' + value } }
      }
    }
  });
}

function updateFilterValues() {
  const monthSelect = document.getElementById('reportMonthFilter');
  const typeSelect = document.getElementById('reportTypeFilter');
  reportFilters.month = monthSelect ? monthSelect.value : 'all';
  reportFilters.type = typeSelect ? typeSelect.value : 'all';
}

document.addEventListener('DOMContentLoaded', function() {
  const filterButton = document.getElementById('reportFilterBtn');
  if (filterButton) {
    filterButton.addEventListener('click', function() {
      updateFilterValues();
      calculateProfitLoss();
    });
  }

  const printButton = document.getElementById('printReportBtn');
  if (printButton) {
    printButton.addEventListener('click', function() {
      window.print();
    });
  }

  calculateProfitLoss();
});