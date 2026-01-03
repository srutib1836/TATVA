const mysql = require('mysql2/promise');

async function testConnection() {
    // Test 1: localhost
    console.log('Testing localhost...');
    try {
        const conn1 = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: 'Bucephalus18#',
            database: 'tatva_db'
        });
        console.log('✅ localhost works!');
        await conn1.end();
    } catch (err) {
        console.log('❌ localhost failed:', err.message);
    }

    // Test 2: 127.0.0.1
    console.log('\nTesting 127.0.0.1...');
    try {
        const conn2 = await mysql.createConnection({
            host: '127.0.0.1',
            user: 'root',
            password: 'Bucephalus18#',
            database: 'tatva_db'
        });
        console.log('✅ 127.0.0.1 works!');
        await conn2.end();
    } catch (err) {
        console.log('❌ 127.0.0.1 failed:', err.message);
    }

    // Test 3: socketPath
    console.log('\nTesting socketPath...');
    try {
        const conn3 = await mysql.createConnection({
            socketPath: '/tmp/mysql.sock',
            user: 'root',
            password: 'Bucephalus18#',
            database: 'tatva_db'
        });
        console.log('✅ socketPath works!');
        await conn3.end();
    } catch (err) {
        console.log('❌ socketPath failed:', err.message);
    }
}

testConnection();