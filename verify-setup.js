#!/usr/bin/env node

// Setup Verification Script for Alif Madrassa
// Run: node verify-setup.js

const fs = require('fs');
const path = require('path');

console.log('\n🔍 Alif Madrassa - Setup Verification\n');
console.log('=' .repeat(50));

let allGood = true;

// Check 1: Node version
console.log('\n1. Checking Node.js version...');
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);
if (majorVersion >= 18) {
  console.log(`   ✅ Node.js ${nodeVersion} (Good!)`);
} else {
  console.log(`   ❌ Node.js ${nodeVersion} (Need 18+)`);
  allGood = false;
}

// Check 2: Package.json
console.log('\n2. Checking package.json...');
if (fs.existsSync('./package.json')) {
  console.log('   ✅ package.json found');
  const pkg = require('./package.json');
  console.log(`   ✅ Project: ${pkg.name}`);
} else {
  console.log('   ❌ package.json not found');
  allGood = false;
}

// Check 3: Node modules
console.log('\n3. Checking dependencies...');
if (fs.existsSync('./node_modules')) {
  console.log('   ✅ node_modules folder exists');
} else {
  console.log('   ❌ node_modules not found');
  console.log('   → Run: npm install');
  allGood = false;
}

// Check 4: Source files
console.log('\n4. Checking source files...');
const requiredFiles = [
  'src/App.jsx',
  'src/main.jsx',
  'src/index.css',
  'src/services/firebase.js',
  'src/pages/Login.jsx'
];

requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`   ✅ ${file}`);
  } else {
    console.log(`   ❌ ${file} missing`);
    allGood = false;
  }
});

// Check 5: Firebase config
console.log('\n5. Checking Firebase configuration...');
const firebasePath = './src/services/firebase.js';
if (fs.existsSync(firebasePath)) {
  const firebaseContent = fs.readFileSync(firebasePath, 'utf8');
  
  if (firebaseContent.includes('YOUR_API_KEY')) {
    console.log('   ⚠️  Firebase config not updated yet');
    console.log('   → Update src/services/firebase.js with your Firebase config');
  } else {
    console.log('   ✅ Firebase config appears to be set');
  }
}

// Check 6: Vite config
console.log('\n6. Checking build configuration...');
if (fs.existsSync('./vite.config.js')) {
  console.log('   ✅ vite.config.js found');
} else {
  console.log('   ❌ vite.config.js missing');
  allGood = false;
}

// Check 7: Tailwind config
console.log('\n7. Checking Tailwind CSS...');
if (fs.existsSync('./tailwind.config.js')) {
  console.log('   ✅ tailwind.config.js found');
} else {
  console.log('   ❌ tailwind.config.js missing');
  allGood = false;
}

// Summary
console.log('\n' + '='.repeat(50));
if (allGood) {
  console.log('\n✨ Setup looks good! Ready to run.\n');
  console.log('Next steps:');
  console.log('1. Update Firebase config in src/services/firebase.js');
  console.log('2. Run: npm run dev');
  console.log('3. Open: http://localhost:3000\n');
} else {
  console.log('\n⚠️  Some issues found. Please fix them first.\n');
  console.log('Common fixes:');
  console.log('- Run: npm install');
  console.log('- Make sure you\'re in the alif-madrassa folder');
  console.log('- Check Node.js version (need 18+)\n');
}

console.log('For detailed help, see TROUBLESHOOTING.md\n');
