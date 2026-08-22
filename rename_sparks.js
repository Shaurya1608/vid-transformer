const fs = require('fs');
const path = require('path');

const files = [
  path.join(__dirname, 'frontend/src/app/dashboard/agency/page.js'),
  path.join(__dirname, 'frontend/src/app/dashboard/user/page.js')
];

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  
  // State variables and fields
  content = content.replace(/tokenBalance/g, 'sparkBalance');
  content = content.replace(/tokensUsed/g, 'sparksUsed');
  content = content.replace(/bulkTokenAmount/g, 'bulkSparkAmount');
  content = content.replace(/setBulkTokenAmount/g, 'setBulkSparkAmount');
  content = content.replace(/handleBuyBulkTokens/g, 'handleBuyBulkSparks');
  content = content.replace(/handleUseTokens/g, 'handleUseSparks');
  content = content.replace(/handleBuyTokens/g, 'handleBuySparks');
  content = content.replace(/Token Management/g, 'Spark Management');
  content = content.replace(/Token Purchase/g, 'Spark Purchase');
  content = content.replace(/totalTokenPurchases/g, 'totalSparkPurchases');
  content = content.replace(/totalTokensUsed/g, 'totalSparksUsed');
  
  // API endpoints
  content = content.replace(/\/use-tokens/g, '/use-sparks');
  content = content.replace(/\/distribute-tokens/g, '/distribute-sparks');
  content = content.replace(/\/create-token-order/g, '/create-spark-order');
  content = content.replace(/\/agency-token-order/g, '/agency-spark-order');

  // UI Texts
  content = content.replace(/Tokens/g, 'Sparks ⚡');
  content = content.replace(/tokens/g, 'sparks');
  content = content.replace(/Token/g, 'Spark');
  // Revert JWT token replacements
  content = content.replace(/localStorage\.getItem\('spark'\)/g, "localStorage.getItem('token')");
  content = content.replace(/localStorage\.removeItem\('spark'\)/g, "localStorage.removeItem('token')");
  content = content.replace(/const spark =/g, "const token =");
  content = content.replace(/if \(!spark\)/g, "if (!token)");
  content = content.replace(/Authorization: \`Bearer \$\{spark\}\`/g, "Authorization: `Bearer ${token}`");
  
  fs.writeFileSync(file, content);
});
console.log('Renamed in frontend successfully');
